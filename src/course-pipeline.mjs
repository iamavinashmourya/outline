import { randomUUID } from "node:crypto";
import { config } from "./config.mjs";
import { createGeneratedCourse, listPendingJobs, markJobFailed, reserveBuildSourceSeconds, saveJob, updateJob } from "./db.mjs";
import { fetchNvidiaVideoOutline, fetchSupadataTranscript, fetchYouTubeSource, generateLessonsForVideo, searchFurtherReading, sendEmail } from "./providers.mjs";

const activeBuilds = new Set();
const queuedBuilds = [];
const maxConcurrentBuilds = 2;
let queueSequence = 0;
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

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
    status: "queued", courseSlug: null, error: null, steps: initialSteps() };
  saveJob(job, config.buildLimits, minutesPerDay);
  enqueue(job, { accountId, sourceUrl, parsed, title, creator, minutesPerDay });
  return job.id;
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
    if (source.wasTruncated) source.description = "The playlist was limited to the first " + config.maxPlaylistVideos + " videos by server configuration.";
    setStep(job, "metadata", "completed", source.videos.length + " video(s), " + Math.round(source.totalSeconds / 60) + " minutes.");

    setStep(job, "captions", "running", "Trying Supadata transcripts. NVIDIA Nemotron will analyze public video URLs when transcript access is unavailable.");
    const allLessons = [];
    const transcriptSources = new Set();
    for (const [videoIndex, video] of source.videos.entries()) {
      let transcript = null;
      try { transcript = await fetchSupadataTranscript(video); }
      catch (error) {
        if (error.status !== 429 && error.status !== 503 && error.status !== 502) throw error;
        if (!config.nvidia.apiKey) throw error;
      }
      if (!transcript) transcript = await fetchNvidiaVideoOutline(video);
      transcriptSources.add(transcript.provider);
      const lessonRows = await generateLessonsForVideo(video, transcript, allLessons.length);
      allLessons.push(...lessonRows);
      setStep(job, "captions", "running", "Processed " + (videoIndex + 1) + " of " + source.videos.length + " video(s); content source: " + transcript.provider + ".");
      setStep(job, "lessons", "running", "Generated " + allLessons.length + " lesson(s) so far with NVIDIA Nemotron " + config.nvidia.model + ".");
    }
    setStep(job, "captions", "completed", "Content sources used: " + [...transcriptSources].join(", ") + ".");
    setStep(job, "lessons", "completed", allLessons.length + " lessons include teaching notes and a generated quiz.");

    const courseTitle = source.title || input.parsed.kind + " course";
    let furtherReading = [];
    if (config.tavily.apiKey) {
      setStep(job, "reading", "running", "Searching for up to 10 high-quality references.");
      const selected = allLessons.slice(0, 10);
      for (const lesson of selected) {
        try {
          const rows = await searchFurtherReading(courseTitle, lesson.title);
          furtherReading.push(...rows.map(row => ({ ...row, lessonNumber: lesson.number })));
        } catch (error) {
          console.error("Tavily search failed:", error.message);
        }
      }
      const uniqueReading = [...new Map(furtherReading.map(item => [item.url, item])).values()];
      furtherReading = uniqueReading;
      setStep(job, "reading", "completed", furtherReading.length + " source link(s) found.");
    } else {
      setStep(job, "reading", "skipped", "TAVILY_API_KEY is not configured; course creation does not depend on web search.");
    }

    setStep(job, "save", "running", "Writing source videos, generated course content and quizzes to SQLite.");
    const course = createGeneratedCourse({ accountId: input.accountId, sourceKind: input.parsed.kind,
      sourceId: input.parsed.id, sourceUrl: input.sourceUrl, title: courseTitle, creator: source.creator,
      minutesPerDay: input.minutesPerDay,
      description: source.description || "A learning path generated from " + source.videos.length + " public YouTube video(s).",
      videos: source.videos, lessons: allLessons, furtherReading });
    job.courseSlug = course.slug;
    job.status = "completed";
    job.error = null;
    setStep(job, "save", "completed", "Your private course is ready.");
    updateJob(job);
    const account = await import("./db.mjs").then(module => module.accountById(input.accountId));
    if (account?.email && account.emailVerified) {
      try {
        await sendEmail({ to: account.email, subject: "Your CourseIt course is ready",
          html: "<p>Your course <strong>" + escapeHtml(course.title) + "</strong> is ready to study.</p><p><a href=\"" + config.appBaseUrl + "/courses/" + encodeURIComponent(course.slug) + "\">Open your course</a></p>",
          text: "Your course " + course.title + " is ready: " + config.appBaseUrl + "/courses/" + encodeURIComponent(course.slug),
          idempotencyKey: "course-ready/" + job.id });
      } catch (error) { console.error("Course ready email failed:", error.message); }
    }
  } catch (error) {
    job.status = "failed";
    job.error = error?.message || "Course generation failed.";
    for (const step of job.steps) if (step.status === "running" || step.status === "queued") {
      step.status = "failed";
      if (!step.detail) step.detail = job.error;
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
    const job = { ...saved, courseSlug: null, error: null, steps: initialSteps() };
    job.status = "queued";
    updateJob(job);
    enqueue(job, { accountId: saved.accountId, sourceUrl: saved.sourceUrl, parsed, title: "", creator: "",
      minutesPerDay: saved.minutesPerDay || config.defaultMinutesPerDay });
  }
}
