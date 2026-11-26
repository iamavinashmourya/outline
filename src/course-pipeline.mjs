import { randomUUID } from "node:crypto";
import { config } from "./config.mjs";
import {
  createGeneratedCourse,
  listPendingJobs,
  markJobFailed,
  reserveBuildSourceSeconds,
  saveJob,
  updateJob,
  updateVideoLessonsInDb,
  updateCourseBuildStatus,
  updateCourseFurtherReading,
  setJobPriorityVideo,
  runTransaction,
  db
} from "./db.mjs";
import {
  createFallbackLessons,
  createFallbackMilestones,
  extractDescriptionChapters,
  fetchNvidiaVideoOutline,
  fetchSupadataTranscript,
  fetchYouTubeSource,
  generateLessonsForVideo,
  searchFurtherReading,
  sendEmail
} from "./providers.mjs";

const activeBuilds = new Set();
const queuedBuilds = [];
const maxConcurrentBuilds = 2;
let queueSequence = 0;
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

// Native vanilla async concurrency pool (zero external dependencies)
async function asyncPool(concurrency, items, iteratorFn) {
  const ret = [];
  const executing = new Set();
  for (const item of items) {
    const p = Promise.resolve().then(() => iteratorFn(item));
    ret.push(p);
    executing.add(p);
    const clean = () => executing.delete(p);
    p.then(clean).catch(clean);
    if (executing.size >= concurrency) {
      await Promise.race(executing);
    }
  }
  return Promise.all(ret);
}

export function parseYouTubeSource(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (/[\u0000-\u0020]/.test(value) || !["https:", "http:"].includes(url.protocol)) return null;
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return /^[A-Za-z0-9_-]{11}$/.test(id || "") ? { id, kind: "video", videoId: id, canonicalUrl: "https://www.youtube.com/watch?v=" + id } : null;
  }
  if (!["youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)) return null;
  const segments = url.pathname.split("/").filter(Boolean);
  const videoId = url.searchParams.get("v") || (["embed", "shorts", "live"].includes(segments[0]) ? segments[1] : null);
  if (/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) return { id: videoId, kind: "video", videoId, canonicalUrl: "https://www.youtube.com/watch?v=" + videoId };
  const playlistId = url.searchParams.get("list");
  if ((segments[0] === "playlist" || playlistId) && /^[A-Za-z0-9_-]{10,80}$/.test(playlistId || "")) {
    return { id: playlistId, kind: "playlist", videoId: null, canonicalUrl: "https://www.youtube.com/playlist?list=" + playlistId };
  }
  return null;
}

const initialSteps = () => [
  { id: "validate", label: "Validate the YouTube source", status: "queued", detail: "" },
  { id: "metadata", label: "Load public video metadata", status: "queued", detail: "" },
  { id: "captions", label: "Read or analyze video content", status: "queued", detail: "" },
  { id: "lessons", label: "Generate lessons, notes and quizzes", status: "queued", detail: "" },
  { id: "reading", label: "Find further reading", status: "queued", detail: "" },
  { id: "save", label: "Save your private course", status: "queued", detail: "" }
];

function setStep(job, id, status, detail = "") {
  const step = job.steps.find(item => item.id === id);
  if (!step) return;
  step.status = status;
  step.detail = String(detail).slice(0, 600);
  updateJob(job);
}

function pumpQueue() {
  while (activeBuilds.size < maxConcurrentBuilds && queuedBuilds.length) {
    const item = queuedBuilds.shift();
    activeBuilds.add(item.job.id);
    processBuild(item.job, item.input).catch(() => {}).finally(() => {
      activeBuilds.delete(item.job.id);
      pumpQueue();
    });
  }
}

function enqueue(job, input) {
  queuedBuilds.push({ job, input, sequence: queueSequence++ });
  queuedBuilds.sort((a, b) => a.sequence - b.sequence);
  pumpQueue();
}

export function beginCourseBuild({ accountId, sourceUrl, parsed, title = "", creator = "", minutesPerDay = config.defaultMinutesPerDay }) {
  const job = { id: randomUUID(), accountId, sourceUrl, providerMode: "configured-providers",
    status: "queued", courseSlug: null, courseId: null, error: null, steps: initialSteps(), checkpoint: { completedVideoIds: [], totalVideos: 0 } };
  saveJob(job, config.buildLimits, minutesPerDay);
  enqueue(job, { accountId, sourceUrl, parsed, title, creator, minutesPerDay });
  return job.id;
}

export function prioritizeVideoInJob(courseSlug, videoId, accountId = null) {
  return setJobPriorityVideo(courseSlug, videoId, accountId);
}

async function getTranscriptForVideo(video) {
  // Tier 1: YouTube description chapters (instant, high accuracy)
  const descChapters = extractDescriptionChapters(video.description, video.durationSeconds);

  // Tier 2: Try Supadata if configured
  if (config.supadata.apiKey) {
    try {
      const transcript = await fetchSupadataTranscript(video);
      if (transcript?.segments?.length) return transcript;
    } catch (error) {
      console.warn(`Supadata unavailable for video ${video.id} (${video.title}): ${error.message}.`);
    }
  }

  // If Supadata returned no segments or timed out, use description chapters
  if (descChapters) return descChapters;

  // Tier 3: If still no transcript, generate outline via NVIDIA Nemotron
  if (config.nvidia.apiKey) {
    try {
      const transcript = await fetchNvidiaVideoOutline(video);
      if (transcript?.segments?.length) return transcript;
    } catch (error) {
      console.warn(`NVIDIA outline unavailable for video ${video.id} (${video.title}): ${error.message}.`);
    }
  }

  // Tier 4: Fallback milestones
  return createFallbackMilestones(video);
}

async function processBuild(job, input) {
  try {
    job.status = "running";
    updateJob(job);
    setStep(job, "validate", "completed", "Public YouTube " + input.parsed.kind + " URL accepted.");

    setStep(job, "metadata", "running", "Retrieving source metadata from the YouTube Data API.");
    const source = await fetchYouTubeSource(input.parsed);
    reserveBuildSourceSeconds(job.id, input.accountId, source.totalSeconds, config.buildLimits);
    if (input.title) source.title = input.title.trim().slice(0, 180);
    if (input.creator) source.creator = input.creator.trim().slice(0, 180);
    if (source.wasTruncated) source.description = "The playlist was adapted to the first " + source.videos.length + " video(s) (" + Math.round(source.totalSeconds / 3600) + " hours) by course capacity.";
    job.sourceMeta = {
      title: source.title,
      creator: source.creator,
      kind: input.parsed.kind,
      videosCount: source.videos.length,
      totalSeconds: source.totalSeconds,
      wasTruncated: Boolean(source.wasTruncated)
    };
    job.checkpoint = job.checkpoint || { completedVideoIds: [], totalVideos: source.videos.length };
    job.checkpoint.totalVideos = source.videos.length;
    updateJob(job);

    // =========================================================================
    // PHASE 1: INSTANT COURSE SCAFFOLD (Fast Lane: Time-to-First-Click < 20s)
    // =========================================================================
    let course = null;
    if (job.courseId) {
      const existing = db.prepare("SELECT id, slug FROM courses WHERE id=?").get(job.courseId);
      if (existing) course = existing;
    }

    if (!course) {
      setStep(job, "metadata", "running", "Generating instant course syllabus scaffold...");
      const scaffoldLessons = [];
      for (const video of source.videos) {
        const descChapters = extractDescriptionChapters(video.description, video.durationSeconds);
        const milestones = descChapters || createFallbackMilestones(video);
        const fallbackLessons = createFallbackLessons(video, milestones, scaffoldLessons.length);
        scaffoldLessons.push(...fallbackLessons.map(l => ({ ...l, synthesisState: "scaffold" })));
      }

      const courseTitle = source.title || input.parsed.kind + " course";
      course = createGeneratedCourse({
        accountId: input.accountId,
        sourceKind: input.parsed.kind,
        sourceId: input.parsed.id,
        sourceUrl: input.sourceUrl,
        title: courseTitle,
        creator: source.creator,
        minutesPerDay: input.minutesPerDay,
        description: source.description || "A learning path generated from " + source.videos.length + " public YouTube video(s).",
        videos: source.videos,
        lessons: scaffoldLessons,
        furtherReading: [],
        buildStatus: "scaffold"
      });

      job.courseId = course.id;
      job.courseSlug = course.slug;
      updateJob(job);

      setStep(job, "metadata", "completed", source.videos.length + " video(s), " + Math.round(source.totalSeconds / 60) + " minutes (syllabus scaffold created).");
      setStep(job, "save", "running", "Syllabus scaffold saved to SQLite. Course unlocked.");
    }

    // =========================================================================
    // PHASE 2: PRIORITY SYNTHESIS OF DAY 1 (Fast Lane: Playable in < 45s)
    // =========================================================================
    const day1Lessons = scaffoldLessons.filter(l => l.dayNumber === 1);
    const day1VideoIds = [...new Set(day1Lessons.map(l => l.videoId))];
    const day1Videos = source.videos.filter(v => day1VideoIds.includes(v.id));

    setStep(job, "captions", "running", "Synthesizing Day 1 speech and interactive recall quizzes (" + day1Videos.length + " video(s))...");

    for (const video of day1Videos) {
      const transcript = await getTranscriptForVideo(video);
      let synthesized = [];
      try {
        synthesized = await generateLessonsForVideo(video, transcript, 0);
      } catch (err) {
        console.warn(`Day 1 AI lesson generation fallback for video ${video.id}: ${err.message}`);
        synthesized = createFallbackLessons(video, transcript, 0);
      }
      updateVideoLessonsInDb(course.id, video.id, synthesized);
      if (!job.checkpoint.completedVideoIds.includes(video.id)) {
        job.checkpoint.completedVideoIds.push(video.id);
      }
      updateJob(job);
    }

    updateCourseBuildStatus(course.id, "day1_ready");
    setStep(job, "captions", "completed", "Day 1 speech extracted and analyzed.");
    setStep(job, "lessons", "running", "Day 1 ready to study! Synthesizing remaining days in background (" + job.checkpoint.completedVideoIds.length + " of " + source.videos.length + " videos complete)...");

    // =========================================================================
    // PHASE 3: BACKGROUND WORKER POOL (Deep Lane: Days 2..N with Concurrency)
    // =========================================================================
    let remainingVideos = source.videos.filter(v => !job.checkpoint.completedVideoIds.includes(v.id));

    if (remainingVideos.length) {
      const queue = [...remainingVideos];
      const inFlight = new Set();
      const worker = async () => {
        while (queue.length > 0) {
          let activeVideo = null;
          if (job.priorityVideoId) {
            const pIdx = queue.findIndex(v => v.id === job.priorityVideoId && !job.checkpoint.completedVideoIds.includes(v.id) && !inFlight.has(v.id));
            if (pIdx !== -1) {
              activeVideo = queue.splice(pIdx, 1)[0];
              job.priorityVideoId = null;
            }
          }
          if (!activeVideo) {
            activeVideo = queue.shift();
          }
          if (!activeVideo) break;
          if (job.checkpoint.completedVideoIds.includes(activeVideo.id)) continue;

          inFlight.add(activeVideo.id);
          try {
            const transcript = await getTranscriptForVideo(activeVideo);
            let synthesized = [];
            try {
              synthesized = await generateLessonsForVideo(activeVideo, transcript, 0);
            } catch (err) {
              console.warn(`Background AI generation fallback for video ${activeVideo.id}: ${err.message}`);
              synthesized = createFallbackLessons(activeVideo, transcript, 0);
            }

            updateVideoLessonsInDb(course.id, activeVideo.id, synthesized);
            if (!job.checkpoint.completedVideoIds.includes(activeVideo.id)) {
              job.checkpoint.completedVideoIds.push(activeVideo.id);
            }
            updateJob(job);

            const doneCount = job.checkpoint.completedVideoIds.length;
            setStep(job, "lessons", "running", `Synthesized Video ${doneCount} of ${source.videos.length} ("${(activeVideo.title || "").slice(0, 28)}..."). Updating in real time.`);
          } finally {
            inFlight.delete(activeVideo.id);
          }
        }
      };

      const concurrency = Math.min(2, queue.length);
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
    }

    setStep(job, "lessons", "completed", "All " + source.videos.length + " video(s) fully synthesized with AI notes and quizzes.");

    // =========================================================================
    // PHASE 4: FINALIZATION (Tavily Reading Search, Email, Course Status 100%)
    // =========================================================================
    let furtherReading = [];
    if (config.tavily.apiKey) {
      setStep(job, "reading", "running", "Searching for up to 10 high-quality references.");
      const selected = scaffoldLessons.slice(0, 10);
      for (const lesson of selected) {
        try {
          const rows = await searchFurtherReading(courseTitle, lesson.title);
          furtherReading.push(...rows.map(row => ({ ...row, lessonNumber: lesson.number })));
        } catch (error) {
          console.error("Tavily search failed:", error.message);
        }
      }
      furtherReading = [...new Map(furtherReading.map(item => [item.url, item])).values()];
      setStep(job, "reading", "completed", furtherReading.length + " source link(s) found.");
      updateCourseFurtherReading(course.id, furtherReading);
    } else {
      setStep(job, "reading", "skipped", "TAVILY_API_KEY is not configured; course creation does not depend on web search.");
    }

    updateCourseBuildStatus(course.id, "completed");
    job.status = "completed";
    job.error = null;
    setStep(job, "save", "completed", "Your private course is 100% ready.");
    updateJob(job);

    const account = await import("./db.mjs").then(module => module.accountById(input.accountId));
    if (account?.email && account.emailVerified) {
      try {
        await sendEmail({
          to: account.email,
          subject: "Your Outline course is ready",
          html: "<p>Your course <strong>" + escapeHtml(course.title) + "</strong> is completely synthesized.</p><p><a href=\"" + config.appBaseUrl + "/courses/" + encodeURIComponent(course.slug) + "\">Open your course</a></p>",
          text: "Your course " + course.title + " is ready: " + config.appBaseUrl + "/courses/" + encodeURIComponent(course.slug),
          idempotencyKey: "course-ready/" + job.id
        });
      } catch (error) { console.error("Course ready email failed:", error.message); }
    }
  } catch (error) {
    job.status = "failed";
    job.error = error?.message || "Course generation failed.";
    let failureMarked = false;
    for (const step of job.steps) {
      if (step.status === "running") {
        step.status = "failed";
        step.detail = job.error;
        failureMarked = true;
      } else if (step.status === "queued") {
        if (!failureMarked) {
          step.status = "failed";
          step.detail = job.error;
          failureMarked = true;
        } else {
          step.status = "cancelled";
          step.detail = "Not started — stopped due to previous step.";
        }
      }
    }
    try { updateJob(job); } catch { markJobFailed(job.id, job.error); }
    console.error("Course build failed:", job.id, job.error);
  }
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

export function resumeCourseBuilds() {
  for (const saved of listPendingJobs()) {
    const parsed = parseYouTubeSource(saved.sourceUrl);
    if (!parsed) { markJobFailed(saved.id, "Saved YouTube URL is invalid. Submit the source again."); continue; }
    const existingCourse = saved.courseId ? db.prepare("SELECT id, slug FROM courses WHERE id=?").get(saved.courseId) : null;
    const job = { ...saved, error: null };
    if (!existingCourse) {
      job.courseSlug = null;
      job.courseId = null;
      job.steps = initialSteps();
    }
    job.status = "queued";
    updateJob(job);
    enqueue(job, { accountId: saved.accountId, sourceUrl: saved.sourceUrl, parsed, title: "", creator: "",
      minutesPerDay: saved.minutesPerDay || config.defaultMinutesPerDay });
  }
}
