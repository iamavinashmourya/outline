import { resolveAvatarSrc, PRESET_ARCHETYPES, AVATAR_CATEGORIES, getPresetArchetype } from "./avatar.js";

const app = document.getElementById("app");
const state = { theme: "light", format: "video", pace: 90, day: 1, lessonTab: "study-notes", menuOpen: false, session: null, sessionResolved: false, previousPath: "", lastDiscoveryRoute: "/#courses", dashboard: null, notes: [], allNotes: [], inbox: [], inboxOpenDetails: new Set(), recentCourses: [], communityRoadmaps: [], sidebarCollapsed: false, config: null, lesson: null, placement: null, placementSummary: null, placementLoading: false, placementRetaking: false, placementError: "", placementChoice: null, placementSkipChoice: false, placementBusy: false, placementView: "full", placementShowDays: false, placementPace: 90, placementPaceChanged: false, roadmapView: null, roadmapError: "", roadmapLoading: false, roadmapEditing: false, avatarCategory: "all" };
if (typeof window !== "undefined") window.state = state;

function renderAvatarMarkup(userOrName, size = "sm", extraClass = "") {
  const userObj = typeof userOrName === "object" && userOrName !== null ? userOrName : null;
  let cachedAvatar = null;
  try { cachedAvatar = localStorage.getItem("courseit-user-avatar"); } catch {}
  const avatarVal = userObj?.avatarUrl || cachedAvatar || userObj?.id || (typeof userOrName === "string" ? userOrName : null);
  const displayName = userObj?.displayName || (typeof userOrName === "string" ? userOrName : "Learner");
  const lod = (size === "xs" || size === "sm") ? "micro" : "macro";
  const src = resolveAvatarSrc(avatarVal, displayName, { lod });
  return '<span class="user-avatar-wrap avatar-' + size + (extraClass ? ' ' + extraClass : '') + '">' +
    '<img src="' + escapeHTML(src) + '" class="user-avatar-img" alt="" loading="lazy">' +
  '</span>';
}
let courses = [];
let youtubePlayer = null;
let youtubeApiPromise = null;
let youtubePlayerReady = false;
let pendingSeekSeconds = null;
let youtubeProgressTimer = null;
let inboxPollTimer = null;
let coursePollTimer = null;
let watchedSecondsThisLesson = 0;
let lastReportedWatchedSeconds = 0;
let lastWatchSyncAttemptedSeconds = 0;
let lastWatchedPlayerTime = null;
let videoProgressSaving = false;

function formatRelativeTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (isNaN(diffSec) || diffSec < 45) return "just now";
  if (diffSec < 3600) return Math.floor(diffSec / 60) + "m ago";
  if (diffSec < 86400) return Math.floor(diffSec / 3600) + "h ago";
  if (diffSec < 604800) return Math.floor(diffSec / 86400) + "d ago";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function announceA11y(text) {
  if (!text) return;
  let announcer = document.getElementById("a11y-status-announcer");
  if (!announcer) {
    announcer = document.createElement("div");
    announcer.id = "a11y-status-announcer";
    announcer.className = "visually-hidden a11y-live-region";
    announcer.setAttribute("aria-live", "polite");
    announcer.setAttribute("aria-atomic", "true");
    document.body.appendChild(announcer);
  }
  announcer.textContent = text;
}

function calculateProgress(item) {
  if (!item) return 0;
  if (item.status === "completed") return 100;
  if (!item.steps?.length) return item.status === "failed" ? 100 : 15;
  const weights = { validate: 10, metadata: 20, captions: 40, lessons: 80, reading: 90, save: 100 };
  let current = 5;
  for (const step of item.steps) {
    if (step.status === "completed" || step.status === "done" || step.status === "skipped") {
      current = Math.max(current, weights[step.id] || 15);
    } else if (step.status === "running") {
      const target = weights[step.id] || 25;
      const prev = weights[step.id] ? target - 15 : current;
      let interpolated = prev + 5;
      if (step.id === "lessons" && step.detail) {
        const vidMatch = step.detail.match(/(?:Video\s+|across\s+)(\d+)\s+of\s+(\d+)/i);
        if (vidMatch) {
          const vCur = Number(vidMatch[1]);
          const vTotal = Number(vidMatch[2]);
          if (vTotal > 0) {
            const partMatch = step.detail.match(/Part\s+(\d+)\/(\d+)/i);
            const pFrac = (partMatch && Number(partMatch[2]) > 0) ? (Number(partMatch[1]) - 1) / Number(partMatch[2]) : 0;
            const ratio = Math.max(0, Math.min(1, ((vCur - 1) + pFrac) / vTotal));
            interpolated = Math.max(interpolated, 40 + Math.round(ratio * 40));
          }
        }
      }
      current = Math.max(current, interpolated);
    }
  }
  return item.status === "failed" ? 100 : Math.min(95, Math.max(5, current));
}

function renderBuildStepper(job) {
  const steps = job.steps || [];
  return steps.map((step, idx) => {
    const isCompleted = step.status === "completed" || step.status === "done";
    const isRunning = step.status === "running";
    const isFailed = step.status === "failed" || step.status === "error";
    const isCancelled = step.status === "cancelled";
    const isSkipped = step.status === "skipped";

    let iconHtml = '';
    let pillText = 'Queued';
    let pillClass = 'step-pill-queued';

    if (isCompleted) {
      iconHtml = '<svg class="step-icon step-icon-done" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd"/></svg>';
      pillText = 'Completed';
      pillClass = 'step-pill-done';
    } else if (isRunning) {
      iconHtml = '<span class="step-spinner" aria-hidden="true"></span>';
      pillText = 'In progress';
      pillClass = 'step-pill-running';
    } else if (isFailed) {
      iconHtml = '<svg class="step-icon step-icon-failed" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd"/></svg>';
      pillText = 'Failed';
      pillClass = 'step-pill-failed';
    } else if (isCancelled || isSkipped) {
      iconHtml = '<span class="step-dash" aria-hidden="true">—</span>';
      pillText = isSkipped ? 'Skipped' : 'Cancelled';
      pillClass = 'step-pill-skipped';
    } else {
      iconHtml = '<span class="step-number" aria-hidden="true">' + (idx + 1) + '</span>';
    }

    const statusClass = isCompleted ? 'completed' : isRunning ? 'running' : isFailed ? 'failed' : (isCancelled || isSkipped) ? 'cancelled' : 'queued';

    return '<li class="job-step ' + statusClass + '">' +
      '<div class="job-step-indicator">' + iconHtml + '</div>' +
      '<div class="job-step-content">' +
        '<div class="job-step-header">' +
          '<strong class="job-step-label">' + escapeHTML(step.label) + '</strong>' +
          '<span class="step-pill ' + pillClass + '">' + pillText + '</span>' +
        '</div>' +
        '<p class="job-step-detail">' + escapeHTML(step.detail || (isRunning ? 'Processing...' : 'Waiting in queue')) + '</p>' +
      '</div>' +
    '</li>';
  }).join("");
}

let activePollGeneration = 0;
let completionCountdownTimer = null;
let lastRenderedStepsHash = "";

function stopActiveBuildTracking() {
  activePollGeneration++;
  if (completionCountdownTimer) {
    clearInterval(completionCountdownTimer);
    completionCountdownTimer = null;
  }
}

function updateLiveBuildUI(job) {
  if (!job) return;
  const pct = calculateProgress(job);

  // 1. Studio Status Card (#build-status)
  const status = document.getElementById("build-status");
  if (status && status.hidden && job.status !== "failed") {
    status.hidden = false;
  }

  const progressBar = document.getElementById("build-progress-bar");
  if (progressBar) {
    progressBar.style.width = pct + "%";
    progressBar.parentElement?.setAttribute("aria-valuenow", String(pct));
  }

  const percentBadge = document.getElementById("build-status-percent");
  if (percentBadge) percentBadge.textContent = pct + "%";

  const stageDesc = document.getElementById("build-status-stage");
  const runningStepIndex = (job.steps || []).findIndex(s => s.status === "running");
  const runningStep = runningStepIndex >= 0 ? job.steps[runningStepIndex] : null;
  if (stageDesc) {
    if (runningStep) {
      stageDesc.textContent = "Stage " + (runningStepIndex + 1) + " of " + job.steps.length + " · " + runningStep.label;
    } else if (job.status === "completed") {
      stageDesc.textContent = "All 6 stages completed successfully!";
    } else if (job.status === "failed") {
      stageDesc.textContent = "Generation stopped.";
    }
  }

  const heading = document.getElementById("build-status-heading");
  if (heading && job.status !== "completed" && job.status !== "failed") {
    heading.textContent = "Building your course";
  }

  // 2. Source Target Banner
  if (job.sourceMeta) {
    const banner = document.getElementById("build-target-banner");
    const bTitle = document.getElementById("build-target-title");
    const bKind = document.getElementById("build-target-kind");
    const bMeta = document.getElementById("build-target-meta");
    if (banner && bTitle) {
      bTitle.textContent = job.sourceMeta.title || "YouTube Course";
      if (bKind) bKind.textContent = job.sourceMeta.kind === "playlist" ? "Playlist" : "Single Video";
      if (bMeta) {
        const parts = [];
        if (job.sourceMeta.videosCount) parts.push(job.sourceMeta.videosCount + " video(s)");
        if (job.sourceMeta.totalSeconds) parts.push(Math.round(job.sourceMeta.totalSeconds / 60) + " mins");
        if (job.sourceMeta.wasTruncated) parts.push("adapted to fair-use capacity");
        bMeta.textContent = parts.join(" · ");
      }
      banner.hidden = false;
    }
  }

  // 3. Stepper List
  const stepList = document.getElementById("build-steps");
  if (stepList && job.steps?.length) {
    const stepsHash = job.steps.map(s => s.id + ":" + s.status).join("|");
    if (stepsHash !== lastRenderedStepsHash) {
      lastRenderedStepsHash = stepsHash;
      stepList.innerHTML = renderBuildStepper(job);
    } else {
      // In-place text update of details
      const detailEls = stepList.querySelectorAll(".job-step-detail");
      job.steps.forEach((s, idx) => {
        if (detailEls[idx]) {
          const detailText = s.detail || (s.status === "running" ? "Processing..." : "Waiting in queue");
          if (detailEls[idx].textContent !== detailText) {
            detailEls[idx].textContent = detailText;
          }
        }
      });
    }
  }

  // 4. Sidebar Active Build Card
  const sidebarPct = document.getElementById("sidebar-build-pct");
  if (sidebarPct) sidebarPct.textContent = pct + "%";
  const sidebarBarFill = document.getElementById("sidebar-build-bar-fill");
  if (sidebarBarFill) sidebarBarFill.style.width = pct + "%";
}

function handleBuildSuccess(job, options = {}) {
  const targetSlug = job.course?.slug || job.courseSlug;
  const heading = document.getElementById("build-status-heading");
  const stageDesc = document.getElementById("build-status-stage");
  const percentBadge = document.getElementById("build-status-percent");
  const iconWrap = document.getElementById("build-status-icon-wrap");
  const progressBar = document.getElementById("build-progress-bar");

  if (heading) heading.textContent = "Your course is ready! 🎉";
  if (stageDesc) stageDesc.textContent = "All 6 stages synthesized. Your study plan and quizzes are ready.";
  if (percentBadge) percentBadge.textContent = "100%";
  if (progressBar) {
    progressBar.style.width = "100%";
    progressBar.parentElement?.setAttribute("aria-valuenow", "100");
  }
  if (iconWrap) {
    iconWrap.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" style="color: var(--color-success)" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"/></svg>';
  }

  // Clear active build persistence in localStorage
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem("courseit-active-build");
  } catch {}

  if (job.course && Array.isArray(courses)) {
    const existingIndex = courses.findIndex(c => c.slug === job.course.slug);
    if (existingIndex >= 0) courses[existingIndex] = job.course;
    else courses.unshift(job.course);
  }

  // Show Celebration Card (#build-success-card)
  const successCard = document.getElementById("build-success-card");
  if (successCard && targetSlug) {
    const startBtn = document.getElementById("completion-start-btn");
    const planBtn = document.getElementById("completion-plan-btn");
    const completionDesc = document.getElementById("completion-desc");
    const lessonCount = job.course?.lessonCount || (job.course?.lessons ? job.course.lessons.length : 0);

    if (completionDesc && lessonCount) {
      completionDesc.innerHTML = 'We’ve extracted <strong>' + lessonCount + ' lessons</strong>, structured a daily study schedule, and prepared active recall quizzes.';
    }

    const takePlacement = Boolean(options.takePlacementTest);
    const destUrl = takePlacement
      ? "/build/" + encodeURIComponent(targetSlug) + "/test"
      : "/courses/" + encodeURIComponent(targetSlug) + "?built=1";

    if (startBtn) {
      startBtn.href = destUrl;
      startBtn.textContent = takePlacement ? "Start placement test →" : "Start lesson 1 →";
    }
    if (planBtn) {
      planBtn.href = "/courses/" + encodeURIComponent(targetSlug);
    }
    successCard.hidden = false;

    // Auto-countdown (6 seconds) with cancel protection
    let secondsRemaining = 6;
    const countdownText = document.getElementById("completion-countdown-text");
    const cancelBtn = document.getElementById("completion-cancel-btn");

    if (completionCountdownTimer) clearInterval(completionCountdownTimer);

    cancelBtn?.addEventListener("click", () => {
      if (completionCountdownTimer) {
        clearInterval(completionCountdownTimer);
        completionCountdownTimer = null;
      }
      const wrap = document.getElementById("completion-countdown-wrap");
      if (wrap) wrap.innerHTML = '<span>Auto-navigation paused. Explore your course when ready.</span>';
    });

    completionCountdownTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      secondsRemaining--;
      if (countdownText) {
        countdownText.textContent = "Opening " + (takePlacement ? "placement test" : "course") + " in " + secondsRemaining + "s...";
      }
      if (secondsRemaining <= 0) {
        clearInterval(completionCountdownTimer);
        completionCountdownTimer = null;
        if (typeof location !== "undefined" && (location.pathname === "/new" || location.pathname === "/dashboard")) {
          navigateTo(destUrl);
        }
      }
    }, 1000);
  } else if (targetSlug && typeof location !== "undefined" && location.pathname === "/new") {
    const destUrl = options.takePlacementTest
      ? "/build/" + encodeURIComponent(targetSlug) + "/test"
      : "/courses/" + encodeURIComponent(targetSlug) + "?built=1";
    navigateTo(destUrl);
  }
}

function handleBuildError(error) {
  const heading = document.getElementById("build-status-heading");
  const iconWrap = document.getElementById("build-status-icon-wrap");
  const percentBadge = document.getElementById("build-status-percent");
  const errorMsg = document.getElementById("build-error-message");
  const errorTech = document.getElementById("build-error-tech");
  const errorTechDetail = document.getElementById("build-error-tech-detail");
  const errorCard = document.getElementById("build-error-card");
  const buildForm = document.getElementById("build-course-form");
  const button = buildForm?.querySelector('button[type="submit"]');

  if (heading) heading.textContent = "Course build interrupted";
  if (iconWrap) {
    iconWrap.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="var(--color-danger)" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd"/></svg>';
  }
  if (percentBadge) percentBadge.textContent = "Halted";

  let friendlyMsg = "We encountered an issue during course generation.";
  const raw = error?.message || "";
  if (raw.includes("not valid JSON") || raw.includes("Nemotron") || raw.includes("AI")) {
    friendlyMsg = "The AI service encountered a temporary response formatting issue while synthesizing lessons. You can retry immediately.";
  } else if (raw.includes("Build limit reached for this hour")) {
    friendlyMsg = "Build limit reached for this hour. Please wait a moment or try again shortly.";
  } else if (raw.includes("video-hour fair-use allowance")) {
    friendlyMsg = "This source exceeds your remaining monthly video-hour quota. You can build shorter courses or wait for your quota to reset.";
  } else if (raw.includes("rolling 30-day free build allowance")) {
    friendlyMsg = "You have reached your 30-day course build allowance limit.";
  } else if (raw.includes("exceeds the") && raw.includes("hour")) {
    friendlyMsg = "This source exceeds the maximum course duration limit configured for fair use.";
  } else if (raw.includes("playlist was not found") || raw.includes("not public")) {
    friendlyMsg = "The requested YouTube video or playlist could not be accessed. Please ensure the link is public or unlisted.";
  } else if (raw.includes("API key is missing")) {
    friendlyMsg = "Provider credentials are not fully configured on the server. Please check your settings.";
  } else if (raw) {
    friendlyMsg = raw;
  }

  if (errorMsg) errorMsg.textContent = friendlyMsg;
  if (errorTech && errorTechDetail) {
    errorTechDetail.textContent = raw || "No technical trace available";
    errorTech.hidden = !raw;
  }
  if (errorCard) errorCard.hidden = false;

  if (button) button.disabled = false;
  document.querySelectorAll(".inspiration-chip").forEach(chip => chip.disabled = false);

  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem("courseit-active-build");
  } catch {}

  const retryBtn = document.getElementById("build-retry-btn");
  if (retryBtn) retryBtn.onclick = () => {
    if (errorCard) errorCard.hidden = true;
    buildForm?.requestSubmit();
  };
  const resetBtn = document.getElementById("build-reset-btn");
  if (resetBtn) resetBtn.onclick = () => {
    stopActiveBuildTracking();
    if (errorCard) errorCard.hidden = true;
    const status = document.getElementById("build-status");
    if (status) status.hidden = true;
    const urlInput = document.getElementById("build-url");
    if (urlInput) {
      urlInput.value = "";
      urlInput.focus();
    }
  };
}

async function trackActiveBuild(jobId, options = {}) {
  const currentGen = ++activePollGeneration;

  // Persist session in localStorage with timestamp
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("courseit-active-build", JSON.stringify({
        jobId,
        takePlacementTest: Boolean(options.takePlacementTest),
        customPace: options.customPace || null,
        startedAt: Date.now()
      }));
    }
  } catch {}

  const buildForm = document.getElementById("build-course-form");
  const submitBtn = buildForm?.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  document.querySelectorAll(".inspiration-chip").forEach(chip => chip.disabled = true);

  const status = document.getElementById("build-status");
  if (status) status.hidden = false;

  let consecutiveNetworkErrors = 0;
  let lastActiveStepIndex = -1;

  for (let attempt = 0; attempt < 1200; attempt++) {
    if (currentGen !== activePollGeneration) return; // Cancel obsolete loop

    let jobResp;
    try {
      jobResp = await api("/api/generation-jobs/" + encodeURIComponent(jobId));
      consecutiveNetworkErrors = 0;
    } catch (netErr) {
      consecutiveNetworkErrors++;
      if (consecutiveNetworkErrors >= 15) {
        handleBuildError(netErr);
        return;
      }
      const stageDesc = document.getElementById("build-status-stage");
      if (stageDesc) stageDesc.textContent = "Reconnecting to live build pipeline...";
      const backoff = Math.min(10000, 2000 + (consecutiveNetworkErrors * 1000));
      await new Promise(r => setTimeout(r, backoff));
      continue;
    }

    if (currentGen !== activePollGeneration) return;

    const job = jobResp?.job;
    if (!job) break;

    const pct = calculateProgress(job);
    const runningStepIndex = (job.steps || []).findIndex(s => s.status === "running");
    if (runningStepIndex >= 0 && runningStepIndex !== lastActiveStepIndex) {
      lastActiveStepIndex = runningStepIndex;
      announceA11y("Build progress: " + job.steps[runningStepIndex].label + " (" + pct + "%)");
    }

    updateLiveBuildUI(job);

    if (job.status === "completed") {
      handleBuildSuccess(job, options);
      return;
    }

    if (job.status === "failed") {
      handleBuildError(new Error(job.error || "Course generation stopped."));
      return;
    }

    await new Promise(r => setTimeout(r, 1000));
  }
}

function matchesFilter(item, filter) {
  if (!filter || filter === "all") return true;
  if (filter === "running") return item.status === "running" || item.status === "queued";
  if (filter === "completed") return item.status === "completed";
  if (filter === "failed") return item.status === "failed";
  return true;
}

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
}[character]));

const iconCap = '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M2 8.2 16 2l14 6.2L16 14.5 2 8.2Z" fill="currentColor"/><path d="M7 11.1v6.1c4.8 3.4 13.2 3.4 18 0v-6.1l-9 4-9-4Z" fill="currentColor"/><path d="M29 9v7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const iconMoon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/></svg>';

const tickIconSvg = (size = 12, strokeWidth = 2.4, cls = "tab-tick-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.2L5.4 10.1L11.5 3.8"/></svg>';

const playIconSvg = (size = 12, cls = "lesson-play-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="4.2 3.5, 10.8 7, 4.2 10.5"/></svg>';

const lockIconSvg = (size = 12, cls = "lesson-lock-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="8" height="6.5" rx="1.5"/><path d="M4.5 6V4a2.5 2.5 0 0 1 5 0v2"/></svg>';

const editIconSvg = (size = 13) =>
  '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';

const trashIconSvg = (size = 13) =>
  '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';

const globeIconSvg = (size = 14, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';

const mapPinIconSvg = (size = 15, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';

const bookIconSvg = (size = 14, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';

const linkIconSvg = (size = 14, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

const creatorIconSvg = (size = 14, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 10 4.553-2.276A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14v-4z"/><rect width="11" height="12" x="2" y="6" rx="2"/></svg>';

const usersIconSvg = (size = 15, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';

const capIconSvg = (size = 14, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>';

const sproutIconSvg = (size = 15, strokeWidth = 2, cls = "roadmap-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-13"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>';

const sparkleIconSvg = (size = 14, cls = "settings-icon-svg") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>';

const clockIconSvg = (size = 13, strokeWidth = 2, cls = "settings-nav-icon") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

const chartBarIconSvg = (size = 13, strokeWidth = 2, cls = "settings-nav-icon") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>';

const bellIconSvg = (size = 13, strokeWidth = 2, cls = "settings-nav-icon") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';

const userShieldIconSvg = (size = 13, strokeWidth = 2, cls = "settings-nav-icon") =>
  '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

const playerPlaySvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>';

const playerPauseSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="4" height="16" rx="1"/><rect x="15" y="4" width="4" height="16" rx="1"/></svg>';

const playerRewind10Svg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 5V1L7 5l5 4V6a6 6 0 1 1-6 6" />' +
    '<text x="12" y="14.5" font-size="7" font-weight="700" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle" fill="currentColor" stroke="none">10</text>' +
  '</svg>';

const playerForward10Svg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 5V1l5 4-5 4V6a6 6 0 1 0 6 6" />' +
    '<text x="12" y="14.5" font-size="7" font-weight="700" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle" fill="currentColor" stroke="none">10</text>' +
  '</svg>';

const playerVolumeHighSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';

const playerVolumeLowSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

const playerVolumeMuteSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

const playerCcSvg = (active = false) =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
    '<path d="M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H5V6h14v12zM8.5 15h2c.28 0 .5-.22.5-.5v-1H9.5v.5h-1v-4h1v.5H11v-1c0-.28-.22-.5-.5-.5h-2c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1zm7 0h2c.28 0 .5-.22.5-.5v-1h-1.5v.5h-1v-4h1v.5H18v-1c0-.28-.22-.5-.5-.5h-2c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1z"/>' +
    (active ? '<rect x="4" y="21" width="16" height="2.5" rx="1.25" fill="var(--color-accent)"/>' : '') +
  '</svg>';

const playerGearSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
    '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54A.484.484 0 0 0 13.92 2h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>' +
  '</svg>';

const playerTheaterSvg = (inTheater = false) =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
    (inTheater
      ? '<path d="M19 7H5c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-3 7H8v-4h8v4z"/>'
      : '<path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/>') +
  '</svg>';

const playerFullscreenExpandSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';

const playerFullscreenCompressSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>';

function heroLandscapeSvg() {
  return '<div class="hero-landscape-wrap" aria-hidden="true">' +
    '<svg class="hero-landscape-svg" viewBox="0 0 1440 480" fill="none" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="heroSky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="var(--color-sky-top)"/>' +
          '<stop offset="100%" stop-color="var(--color-sky-bottom)"/>' +
        '</linearGradient>' +
        '<linearGradient id="heroLake" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="var(--color-sky-top)" stop-opacity="0.8"/>' +
          '<stop offset="100%" stop-color="var(--color-paper-2)"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="1440" height="480" fill="url(#heroSky)"/>' +
      '<path d="M290 85 Q302 75 315 85 Q328 75 340 85" stroke="var(--color-ink)" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.6"/>' +
      '<path d="M345 108 Q355 99 365 108 Q375 99 385 108" stroke="var(--color-ink)" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.5"/>' +
      '<path d="M1090 170 Q1102 160 1115 170 Q1128 160 1140 170" stroke="var(--color-ink)" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.6"/>' +
      '<path d="M1135 192 Q1145 184 1155 192 Q1165 184 1175 192" stroke="var(--color-ink)" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.5"/>' +
      '<g class="landscape-clouds">' +
        '<path d="M-60 130 C-30 85 40 75 80 105 C120 70 200 80 230 125 C270 125 300 165 280 200 C250 225 50 230 -60 210 Z" fill="var(--color-cloud-1)" opacity="0.9"/>' +
        '<path d="M-20 150 C0 115 50 105 90 135 C130 110 180 120 200 155 C220 160 230 185 210 205 Z" fill="var(--color-cloud-2)" opacity="0.75"/>' +
        '<path d="M1180 100 C1220 60 1290 60 1330 90 C1370 65 1440 80 1460 125 C1490 135 1510 175 1480 210 C1450 230 1240 235 1160 205 C1140 170 1150 120 1180 100 Z" fill="var(--color-cloud-1)" opacity="0.9"/>' +
        '<path d="M1210 130 C1240 95 1300 95 1340 115 C1380 105 1420 130 1420 165 Z" fill="var(--color-cloud-2)" opacity="0.75"/>' +
      '</g>' +
      '<polygon points="-80,480 190,170 440,480" fill="var(--color-mountain-far)"/>' +
      '<polygon points="190,170 220,220 190,235 160,220" fill="var(--color-white)"/>' +
      '<polygon points="840,480 1220,160 1520,480" fill="var(--color-mountain-far)"/>' +
      '<polygon points="1220,160 1255,210 1220,225 1185,210" fill="var(--color-white)"/>' +
      '<polygon points="120,480 490,210 860,480" fill="var(--color-mountain-mid)"/>' +
      '<polygon points="490,210 528,265 490,280 452,265" fill="var(--color-paper-2)"/>' +
      '<polygon points="620,480 990,190 1360,480" fill="var(--color-mountain-mid)"/>' +
      '<polygon points="990,190 1028,245 990,260 952,245" fill="var(--color-paper-2)"/>' +
      '<polygon points="-120,480 280,265 680,480" fill="var(--color-mountain-near)"/>' +
      '<polygon points="680,480 1130,275 1580,480" fill="var(--color-mountain-near)"/>' +
      '<rect x="0" y="410" width="1440" height="70" fill="url(#heroLake)"/>' +
      '<g class="pine-forest-row" fill="var(--color-forest-tree)">' +
        Array.from({ length: 72 }, (_, i) => '<polygon points="' + (i * 20) + ',430 ' + (i * 20 + 10) + ',395 ' + (i * 20 + 20) + ',430"/>').join("") +
      '</g>' +
      '<polygon points="30,440 45,365 60,440" fill="var(--color-forest-pine)"/>' +
      '<polygon points="65,445 80,380 95,445" fill="var(--color-forest-pine)"/>' +
      '<polygon points="1350,440 1365,365 1380,440" fill="var(--color-forest-pine)"/>' +
      '<polygon points="1385,445 1400,380 1415,445" fill="var(--color-forest-pine)"/>' +
    '</svg>' +
    '<div class="hero-preview-frame">' +
      '<div class="hero-preview-bar"><span class="preview-dot"></span><span class="preview-dot"></span><span class="preview-dot"></span><span class="hero-preview-url">courseit.xyz/live</span></div>' +
      '<div class="hero-preview-screen"><div class="hero-preview-chip"><span class="preview-chip-title">Python for AI · 2h 40m</span><span class="preview-status-pill">Interactive course</span></div></div>' +
    '</div>' +
  '</div>';
}

function dashboardLandscapeSvg() {
  return '<div class="dashboard-banner-art" aria-hidden="true">' +
    '<svg class="dashboard-banner-svg" viewBox="0 0 1200 240" fill="none" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="dashSky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="var(--color-sky-top)"/>' +
          '<stop offset="100%" stop-color="var(--color-sky-bottom)"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="1200" height="240" fill="url(#dashSky)"/>' +
      '<polygon points="-40,240 180,80 400,240" fill="var(--color-mountain-far)"/>' +
      '<polygon points="180,80 205,115 180,125 155,115" fill="var(--color-white)"/>' +
      '<polygon points="320,240 600,60 880,240" fill="var(--color-mountain-mid)"/>' +
      '<polygon points="600,60 630,95 600,105 570,95" fill="var(--color-paper-2)"/>' +
      '<polygon points="760,240 1020,70 1280,240" fill="var(--color-mountain-far)"/>' +
      '<polygon points="1020,70 1050,105 1020,115 990,105" fill="var(--color-white)"/>' +
      '<polygon points="100,240 380,110 660,240" fill="var(--color-mountain-near)"/>' +
      '<g fill="var(--color-forest-tree)">' +
        Array.from({ length: 60 }, (_, i) => '<polygon points="' + (i * 20) + ',215 ' + (i * 20 + 10) + ',185 ' + (i * 20 + 20) + ',215"/>').join("") +
      '</g>' +
      '<rect x="0" y="205" width="1200" height="35" fill="var(--color-meadow-grass)"/>' +
      '<g fill="var(--color-white)" opacity="0.85">' +
        '<circle cx="80" cy="220" r="2.5"/><circle cx="160" cy="225" r="2"/><circle cx="280" cy="218" r="3"/><circle cx="420" cy="224" r="2.5"/><circle cx="580" cy="219" r="2"/><circle cx="740" cy="226" r="3"/><circle cx="890" cy="221" r="2.5"/><circle cx="1060" cy="224" r="2"/>' +
      '</g>' +
      '<polygon points="980,225 1000,135 1020,225" fill="var(--color-forest-pine)"/>' +
      '<polygon points="1025,230 1045,150 1065,230" fill="var(--color-forest-pine)"/>' +
      '<polygon points="1070,230 1088,160 1106,230" fill="var(--color-forest-pine)"/>' +
      '<polygon points="1110,235 1130,140 1150,235" fill="var(--color-forest-pine)"/>' +
    '</svg>' +
  '</div>';
}

const bySlug = slug => courses.find(course => course.slug === slug);
const policyHref = (kind, fallback) => state.config?.legalPolicies?.[kind] ? escapeHTML(state.config.legalPolicies[kind]) : fallback;
function isProtectedRoute(pathname) {
  const normalized = (pathname || "").replace(/\/+$/, "") || "/";
  return [
    "/new",
    "/dashboard",
    "/my-courses",
    "/roadmaps",
    "/notes",
    "/inbox",
    "/settings",
    "/profile"
  ].includes(normalized) ||
    /^\/build\/[^/]+\/?$/.test(normalized) ||
    /^\/build\/[^/]+\/test\/?$/.test(normalized) ||
    /^\/courses\/[^/]+\/\d+\/?$/.test(normalized);
}
function getCourseBackNavigation() {
  if (state.session) {
    return { href: "/my-courses", label: "Back to courses" };
  }
  if (state.previousPath === "/community" || state.lastDiscoveryRoute === "/community") {
    return { href: "/community", label: "Back to Community" };
  }
  return { href: "/#courses", label: "Back to courses" };
}
async function api(path, options = {}) {
  const response = await fetch(path, { credentials: "same-origin", ...options, headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "The request failed.");
  return payload;
}
const jsonBody = value => JSON.stringify(value);
function currentDailyMinutes() {
  let savedLocal = null;
  try {
    const raw = localStorage.getItem("courseit-universal-pace");
    if (raw !== null) savedLocal = Number(raw);
  } catch {}
  const value = Number(state.dashboard?.account?.dailyMinutes ?? state.session?.dailyMinutes ?? (Number.isInteger(savedLocal) && savedLocal >= 5 && savedLocal <= 480 ? savedLocal : 30));
  return Number.isInteger(value) && value >= 5 && value <= 480 ? value : 30;
}
function paceSelectOptions(selected) {
  const universal = currentDailyMinutes();
  const selectedMinutes = selected === "inherit" || !selected ? universal : (Number(selected) || universal);
  const standardChoices = [15, 30, 45, 60, 90, 120];
  const choicesSet = new Set(standardChoices);
  choicesSet.add(universal);
  if (Number.isInteger(selectedMinutes) && selectedMinutes >= 5 && selectedMinutes <= 480) {
    choicesSet.add(selectedMinutes);
  }
  const choices = Array.from(choicesSet).sort((a, b) => a - b);
  return choices.map(minutes => {
    const isUniversal = minutes === universal;
    const isSelected = selected === "inherit" || !selected ? isUniversal : selectedMinutes === minutes;
    let label = minutes + ' min/day';
    if (isUniversal) {
      label += ' · Universal setting';
    } else if (minutes === selectedMinutes && !standardChoices.includes(minutes)) {
      label += ' · Custom';
    }
    const optVal = isUniversal ? "inherit" : String(minutes);
    return '<option value="' + optVal + '"' + (isSelected ? ' selected' : '') + '>' + escapeHTML(label) + '</option>';
  }).join("") + '<option value="custom">Custom minutes…</option>';
}
function getRecentsStorageKey() {
  const accountId = state.session?.id || state.dashboard?.account?.id;
  return accountId ? "courseit-local-recents-" + accountId : null;
}

function loadRecentCourses() {
  const key = getRecentsStorageKey();
  if (!key) {
    state.recentCourses = [];
    return;
  }
  try {
    state.recentCourses = JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    state.recentCourses = [];
  }
}

function rememberRecent(slug) {
  const course = bySlug(slug);
  if (!state.session || !slug || (!course?.isOwner && !course?.isEnrolled)) return;
  state.recentCourses = [slug, ...state.recentCourses.filter(value => value !== slug)].slice(0, 5);
  const key = getRecentsStorageKey();
  if (key) {
    try { localStorage.setItem(key, JSON.stringify(state.recentCourses)); } catch {}
  }
}
const brand = () => '<a class="brand header-brand" href="/" aria-label="CourseIt home"><span class="brand-crest" aria-hidden="true">' + iconCap + '<span class="crest-glow"></span></span><span class="brand-wordmark">CourseIt</span><span class="brand-sub-badge">v2.4</span></a>';

function header() {
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";
  const isAuth = Boolean(state.session);
  const accountName = state.dashboard?.account?.displayName || state.session?.displayName || "Learner";

  return '<header class="site-header architectural-header" role="banner">' +
    '<div class="header-container container">' +
      '<div class="header-brand-group">' +
        brand() +
      '</div>' +
      '<nav class="main-nav architectural-nav" aria-label="Main navigation">' +
        '<a class="nav-link' + (currentPath === '/' ? ' is-active' : '') + '" href="/#features">Features</a>' +
        '<a class="nav-link" href="/#how-it-works">How It Works</a>' +
        '<a class="nav-link" href="/#courses">Courses</a>' +
        '<a class="nav-link' + (currentPath === '/pricing' ? ' is-active' : '') + '" href="/pricing">Pricing</a>' +
        '<a class="nav-link' + (currentPath === '/community' ? ' is-active' : '') + '" href="/community">Community</a>' +
      '</nav>' +
      '<div class="header-right-actions">' +
        '<div class="header-telemetry-pill" title="NVIDIA Nemotron 70B Orchestration Active" aria-hidden="true">' +
          '<span class="telemetry-dot live-radar"><span class="radar-ping"></span></span>' +
          '<span class="telemetry-text">Nemotron 70B</span>' +
        '</div>' +
        '<button class="header-icon-button theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">' +
          '<svg class="theme-icon-light" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
          '<svg class="theme-icon-dark" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
        '</button>' +
        (isAuth
          ? '<a class="header-avatar-btn" href="/dashboard" aria-label="Go to Workspace">' +
              renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "sm", "header-avatar-inner") +
              '<span class="header-user-name">' + escapeHTML(accountName.split(' ')[0]) + '</span>' +
            '</a>'
          : '<a class="header-nav-ghost-btn" href="/login">Sign In</a>' +
            '<a class="button button-primary header-cta-btn" href="/login?callbackUrl=/new">Start Learning Free</a>'
        ) +
        '<button class="header-icon-button mobile-nav-toggle" id="mobile-nav-toggle" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mobile-nav-drawer">' +
          '<svg class="hamburger-open-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="5" x2="17" y2="5"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="15" x2="17" y2="15"/></svg>' +
          '<svg class="hamburger-close-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" hidden><line x1="4" y1="4" x2="16" y2="16"/><line x1="16" y1="4" x2="4" y2="16"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div class="mobile-nav-drawer" id="mobile-nav-drawer" hidden aria-hidden="true">' +
      '<div class="mobile-nav-backdrop" id="mobile-nav-backdrop"></div>' +
      '<div class="mobile-nav-content">' +
        '<div class="mobile-nav-header">' +
          '<div class="mobile-nav-brand">' +
            '<span class="brand-crest" aria-hidden="true">' + iconCap + '</span>' +
            '<span class="brand-wordmark">CourseIt</span>' +
          '</div>' +
          '<button class="mobile-nav-close-btn" id="mobile-nav-close" type="button" aria-label="Close navigation">' +
            '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="4" x2="16" y2="16"/><line x1="16" y1="4" x2="4" y2="16"/></svg>' +
          '</button>' +
        '</div>' +
        '<nav class="mobile-nav-links" aria-label="Mobile main navigation">' +
          '<a class="mobile-nav-link" href="/#features">Features</a>' +
          '<a class="mobile-nav-link" href="/#how-it-works">How It Works</a>' +
          '<a class="mobile-nav-link" href="/#courses">Courses</a>' +
          '<a class="mobile-nav-link" href="/pricing">Pricing</a>' +
          '<a class="mobile-nav-link" href="/community">Community</a>' +
          '<a class="mobile-nav-link" href="/about">About CourseIt</a>' +
        '</nav>' +
        '<div class="mobile-nav-footer">' +
          (isAuth
            ? '<a class="button button-primary button-full" href="/dashboard">Open Workspace</a>'
            : '<a class="button button-quiet button-full" href="/login">Sign In</a>' +
              '<a class="button button-primary button-full" href="/login?callbackUrl=/new">Start Learning Free</a>'
          ) +
        '</div>' +
      '</div>' +
    '</div>' +
  '</header>';
}

function footer() {
  const currentYear = new Date().getFullYear();
  const privacyLink = policyHref("privacy", "/privacy");
  const termsLink = policyHref("terms", "/terms");
  const privacyTarget = state.config?.legalPolicies?.privacy ? ' target="_blank" rel="noreferrer"' : '';
  const termsTarget = state.config?.legalPolicies?.terms ? ' target="_blank" rel="noreferrer"' : '';
  const supportEmail = state.config?.supportEmail ? escapeHTML(state.config.supportEmail) : null;

  return '<footer class="site-footer editorial-footer" role="contentinfo">' +
    '<div class="footer-bg-motion" aria-hidden="true">' +
      '<div class="footer-aurora-glow footer-aurora-1"></div>' +
      '<div class="footer-aurora-glow footer-aurora-2"></div>' +
      '<div class="footer-aurora-glow footer-aurora-3"></div>' +
      '<div class="footer-kinetic-mesh">' +
        '<svg class="footer-motion-wave-svg" viewBox="0 0 1440 220" fill="none" preserveAspectRatio="none">' +
          '<path class="footer-wave-drift-1" d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,154.7C1248,149,1344,107,1392,85.3L1440,64L1440,220L1392,220C1344,220,1248,220,1152,220C1056,220,960,220,864,220C768,220,672,220,576,220C480,220,384,220,288,220C192,220,96,220,48,220L0,220Z"/>' +
          '<path class="footer-wave-drift-2" d="M0,160L48,149.3C96,139,192,117,288,122.7C384,128,480,160,576,165.3C672,171,768,149,864,138.7C960,128,1056,128,1152,138.7C1248,149,1344,171,1392,181.3L1440,192L1440,220L1392,220C1344,220,1248,220,1152,220C1056,220,960,220,864,220C768,220,672,220,576,220C480,220,384,220,288,220C192,220,96,220,48,220L0,220Z"/>' +
        '</svg>' +
      '</div>' +
      '<div class="footer-ambient-particles">' +
        '<span class="footer-particle p-1"></span>' +
        '<span class="footer-particle p-2"></span>' +
        '<span class="footer-particle p-3"></span>' +
        '<span class="footer-particle p-4"></span>' +
        '<span class="footer-particle p-5"></span>' +
      '</div>' +
    '</div>' +
    '<div class="footer-top-grid container">' +
      '<div class="footer-brand-col">' +
        '<a class="footer-brand" href="/" aria-label="CourseIt home">' +
          '<span class="brand-crest" aria-hidden="true">' + iconCap + '<span class="crest-glow"></span></span>' +
          '<span class="brand-wordmark">CourseIt</span>' +
        '</a>' +
        '<p class="footer-mission-statement">' +
          'The autonomous video-to-mastery workspace. CourseIt transforms public YouTube videos and lectures into structured curriculums, active-recall quizzes, and habit-forming daily study passes.' +
        '</p>' +
        '<div class="footer-telemetry-pill" aria-label="System status">' +
          '<span class="telemetry-dot live-radar"><span class="radar-ping"></span></span>' +
          '<span class="telemetry-label">Nemotron 70B Engine Online</span>' +
        '</div>' +
      '</div>' +
      '<div class="footer-nav-col">' +
        '<h4 class="footer-col-title">Product</h4>' +
        '<ul class="footer-nav-list">' +
          '<li><a href="/#features"><span class="nav-link-text">Curriculum Builder</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="/#features"><span class="nav-link-text">Adaptive Placement</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="/#features"><span class="nav-link-text">Timestamp Quizzes</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="/#courses"><span class="nav-link-text">Course Library</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="/pricing"><span class="nav-link-text">Free Access Plan</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
        '</ul>' +
      '</div>' +
      '<div class="footer-nav-col">' +
        '<h4 class="footer-col-title">Platform &amp; Legal</h4>' +
        '<ul class="footer-nav-list">' +
          '<li><a href="' + privacyLink + '"' + privacyTarget + '><span class="nav-link-text">Privacy Policy</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="' + termsLink + '"' + termsTarget + '><span class="nav-link-text">Terms of Service</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="/about"><span class="nav-link-text">Security Architecture</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="/community"><span class="nav-link-text">Open Community</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
        '</ul>' +
      '</div>' +
      '<div class="footer-nav-col">' +
        '<h4 class="footer-col-title">Connect</h4>' +
        '<ul class="footer-nav-list">' +
          '<li><a href="/about"><span class="nav-link-text">About CourseIt</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          (supportEmail ? '<li><a href="mailto:' + supportEmail + '"><span class="nav-link-text">Contact Support</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' : '') +
          '<li><a href="/community"><span class="nav-link-text">Community Roadmaps</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
          '<li><a href="https://github.com" target="_blank" rel="noreferrer"><span class="nav-link-text">GitHub Repository</span><span class="link-arrow" aria-hidden="true">→</span></a></li>' +
        '</ul>' +
      '</div>' +
    '</div>' +
    '<div class="footer-bottom-bar container">' +
      '<div class="footer-bottom-inner">' +
        '<p class="footer-copyright">© ' + currentYear + ' CourseIt Learning Workspace. Built for autonomous lifelong mastery.</p>' +
        '<div class="footer-disclaimer-badges">' +
          '<span class="footer-disclaimer-pill">Videos play via YouTube Embedded Player API. Creators retain all views &amp; monetization.</span>' +
          '<span class="footer-disclaimer-pill highlight">Zero tracking cookies · Local SQLite data sovereignty</span>' +
          '<button class="footer-back-to-top-btn" id="footer-back-to-top" type="button" aria-label="Scroll back to top">' +
            '<span class="btn-text">Back to top</span>' +
            '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M4 10l6-6 6 6"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</footer>';
}

function getCourseCategory(slug) {
  if (!slug) return "all";
  if (slug.includes("agentic") || slug.includes("python-for-ai")) return "ai";
  if (slug.includes("full-stack") || slug.includes("backend")) return "web";
  if (slug.includes("excel")) return "productivity";
  return "cs";
}

function courseCard(course, showProgress = false) {
  const src = course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : "";
  const completion = showProgress ? courseCompletion(course) : null;
  const badgeText = course.isLocalPreview ? "Local sample" : (course.isGenerated ? (course.visibility === "public" ? "Public course" : "Private course") : "");
  const badgeClass = course.visibility === "public" ? "is-public" : (course.isLocalPreview ? "is-sample" : "is-private");
  const statusAttr = completion ? (completion.done ? "completed" : "in-progress") : "all";
  const searchTxt = escapeHTML([course.title, course.creator || ""].join(" ").toLowerCase());
  const creatorInitial = course.creator ? escapeHTML(course.creator.trim().charAt(0).toUpperCase()) : "C";
  const percent = completion ? (completion.total ? Math.round(completion.completed / completion.total * 100) : 0) : 0;

  return '<a class="course-card" href="/courses/' + escapeHTML(course.slug) + '" data-my-course-card data-status="' + statusAttr + '" data-search-text="' + searchTxt + '" data-category="' + getCourseCategory(course.slug) + '">' +
    '<div class="course-card-image">' +
      (src ? '<img src="' + src + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<div class="course-card-empty-thumb"></div>') +
      '<div class="card-play-overlay" aria-hidden="true"><span class="card-play-btn"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><polygon points="7,4 20,12 7,20"/></svg></span></div>' +
      (course.duration ? '<span class="card-duration-badge">' + clockIconSvg(11, 2, "card-duration-icon") + '<span>' + escapeHTML(course.duration) + '</span></span>' : '') +
    '</div>' +
    '<div class="course-card-body">' +
      '<div class="course-card-topmeta">' +
        (badgeText ? '<span class="local-badge ' + badgeClass + '">' + escapeHTML(badgeText) + '</span>' : '<span></span>') +
        (course.lessonCount ? '<span class="course-lesson-count">' + bookIconSvg(12, 2, "course-meta-icon") + '<span>' + escapeHTML(course.lessonCount) + ' lessons</span></span>' : '') +
      '</div>' +
      '<h3 class="course-card-title">' + escapeHTML(course.title) + '</h3>' +
      (course.creator ? '<div class="course-creator"><span class="creator-avatar" aria-hidden="true">' + creatorInitial + '</span><span class="course-creator-name">' + escapeHTML(course.creator) + '</span></div>' : '') +
      (completion
        ? '<div class="course-card-completion' + (completion.done ? ' is-complete' : '') + '">' +
            '<div class="course-card-progress-label">' +
              '<span>' + (completion.done ? tickIconSvg(12, 2.2, "progress-tick-svg") + '<span>Course completed</span>' : completion.completed + ' of ' + completion.total + ' lessons completed') + '</span>' +
              '<strong class="progress-percent-val">' + percent + '%</strong>' +
            '</div>' +
            '<span class="course-card-progress-track"><span class="course-card-progress-fill" style="width:' + percent + '%"></span></span>' +
          '</div>'
        : '<div class="course-card-footer-action"><span>Explore curriculum</span><span class="footer-action-arrow">→</span></div>'
      ) +
    '</div></a>';
}

let homeTimers = [];

function clearHomeTimers() {
  if (homeTimers && homeTimers.length) {
    homeTimers.forEach(id => clearTimeout(id));
    homeTimers = [];
  }
}

function homePage() {
  const cards = courses.map(course => courseCard(course, false)).join("");
  return header() +
  '<main id="main" class="special-home-page">' +
    // Section 1: Hero & Interactive Course Launcher
    '<section class="special-hero">' +
      '<div class="special-hero-glow" aria-hidden="true"></div>' +
      '<div class="container special-hero-inner">' +
        '<div class="hero-kicker">' +
          '<span class="nemotron-badge">' +
            '<span class="nemotron-dot" aria-hidden="true"></span>' +
            'Autonomous Video-to-Mastery · Powered by NVIDIA Nemotron' +
          '</span>' +
        '</div>' +
        '<h1 class="special-hero-title">' +
          'Turn any YouTube video into<br>' +
          'a course you <span class="hero-serif-highlight">actually finish.</span>' +
        '</h1>' +
        '<p class="special-hero-subtitle">' +
          'Paste any YouTube link or playlist. CourseIt generates structured lessons, AI study notes, diagnostic placement tests, and a daily pace that fits your real schedule.' +
        '</p>' +
        '<div class="special-launcher-card studio-command-console">' +
        '<div class="launcher-mode-tabs" role="tablist" aria-label="Course generation mode">' +
        '<button class="launcher-mode-tab is-active" data-launcher-mode="full" type="button" role="tab" aria-selected="true">' +
        '<span class="mode-tab-icon">⚡</span>' +
        '<span class="mode-tab-text">Full Curriculum</span>' +
        '<span class="mode-tab-badge">Comprehensive</span>' +
        '</button>' +
        '<button class="launcher-mode-tab" data-launcher-mode="placement" type="button" role="tab" aria-selected="false">' +
        '<span class="mode-tab-icon">🎯</span>' +
        '<span class="mode-tab-text">Diagnostic Skip</span>' +
        '<span class="mode-tab-badge save">Save 50%+</span>' +
        '</button>' +
        '<button class="launcher-mode-tab" data-launcher-mode="paced" type="button" role="tab" aria-selected="false">' +
        '<span class="mode-tab-icon">⏱️</span>' +
        '<span class="mode-tab-text">Daily Paced Habit</span>' +
        '<span class="mode-tab-badge">15-30m/day</span>' +
        '</button>' +
        '</div>' +
        '<form class="special-launcher-form studio-command-form" id="special-launcher-form">' +
        '<div class="studio-command-bar">' +
        '<div class="studio-command-prefix" aria-hidden="true">' +
        '<svg class="special-yt-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">' +
        '<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>' +
        '</svg>' +
        '<span class="prefix-label">YouTube URL</span>' +
        '</div>' +
        '<input id="special-launcher-input" class="studio-command-input" type="url" placeholder="Paste YouTube video or playlist URL (e.g. https://www.youtube.com/playlist?list=...)" required autocomplete="off" spellcheck="false" />' +
        '<button class="studio-command-clear" id="special-launcher-clear" type="button" aria-label="Clear URL" hidden>✕</button>' +
        '<button class="button button-primary studio-command-submit" id="special-launcher-submit" type="submit">' +
        '<span class="submit-text">Build My Course</span>' +
        '<svg class="submit-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="16" height="16"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
        '</button>' +
        '</div>' +
        '</form>' +
        '<div class="special-launcher-starters-deck">' +
        '<span class="starter-label">Or explore curated masterclasses:</span>' +
        '<div class="starter-chips-cluster">' +
        '<button class="starter-chip" data-url="https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg" type="button">' +
        '<span class="starter-chip-icon python">🐍</span>' +
        '<span class="starter-chip-title">Python 3 Masterclass</span>' +
        '<span class="starter-chip-tag">100 Days</span>' +
        '</button>' +
        '<button class="starter-chip" data-url="https://www.youtube.com/playlist?list=PLlasXeu85E9cQ32gLCvAvr9vNaUccPVNP" type="button">' +
        '<span class="starter-chip-icon react">⚛️</span>' +
        '<span class="starter-chip-title">React &amp; Next.js 15</span>' +
        '<span class="starter-chip-tag">Modern</span>' +
        '</button>' +
        '<button class="starter-chip" data-url="https://www.youtube.com/playlist?list=PL9ooVrP1hQOEfIeKk8ehnpDgnr_mvg_pB" type="button">' +
        '<span class="starter-chip-icon docker">🐳</span>' +
        '<span class="starter-chip-title">Docker &amp; Kubernetes</span>' +
        '<span class="starter-chip-tag">DevOps</span>' +
        '</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    // Section 2: Stageshow Interactive Showcase Triad (id="features")
    '<section class="section special-stageshow-section" id="features">' +
      '<div class="container">' +
        '<div class="section-head text-center">' +
          '<p class="eyebrow">Stageshow Interactive Preview</p>' +
          '<h2 class="section-title">The three superpowers that make you <span class="hero-serif-highlight">actually finish.</span></h2>' +
          '<p class="section-copy">Click through CourseIt\'s signature learning innovations in real time.</p>' +
        '</div>' +
        '<div class="stageshow-switcher-deck" role="tablist" aria-label="CourseIt signature learning superpowers">' +
          '<button class="stageshow-tile is-active" data-stage-tab="placement" type="button" role="tab" aria-selected="true" id="tab-stage-placement" aria-controls="stage-view-placement">' +
            '<div class="stageshow-tile-header">' +
              '<span class="stageshow-tile-num">01</span>' +
              '<span class="stageshow-tile-badge save">SAVE 50%</span>' +
            '</div>' +
            '<div class="stageshow-tile-content">' +
              '<strong class="stageshow-tile-title">Adaptive Placement</strong>' +
              '<span class="stageshow-tile-benefit">Skip what you already know</span>' +
            '</div>' +
            '<div class="stageshow-tile-indicator"></div>' +
          '</button>' +
          '<button class="stageshow-tile" data-stage-tab="player" type="button" role="tab" aria-selected="false" id="tab-stage-player" aria-controls="stage-view-player">' +
            '<div class="stageshow-tile-header">' +
              '<span class="stageshow-tile-num">02</span>' +
              '<span class="stageshow-tile-badge focus">AD-FREE</span>' +
            '</div>' +
            '<div class="stageshow-tile-content">' +
              '<strong class="stageshow-tile-title">Bounded Video Player</strong>' +
              '<span class="stageshow-tile-benefit">Zero algorithmic rabbit holes</span>' +
            '</div>' +
            '<div class="stageshow-tile-indicator"></div>' +
          '</button>' +
          '<button class="stageshow-tile" data-stage-tab="quiz" type="button" role="tab" aria-selected="false" id="tab-stage-quiz" aria-controls="stage-view-quiz">' +
            '<div class="stageshow-tile-header">' +
              '<span class="stageshow-tile-num">03</span>' +
              '<span class="stageshow-tile-badge recall">RETENTION</span>' +
            '</div>' +
            '<div class="stageshow-tile-content">' +
              '<strong class="stageshow-tile-title">Timestamp Replay Quiz</strong>' +
              '<span class="stageshow-tile-benefit">Active recall with 1-click jump</span>' +
            '</div>' +
            '<div class="stageshow-tile-indicator"></div>' +
          '</button>' +
        '</div>' +
        '<div class="stageshow-stage-window" id="stageshow-stage-window">' +
          '<div class="stage-browser-chrome">' +
            '<div class="stage-chrome-dots"><span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span></div>' +
            '<div class="stage-chrome-pill">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>' +
              '<span id="stage-chrome-url">courseit.xyz/courses/react-mastery/placement</span>' +
            '</div>' +
            '<div class="stage-telemetry-pill">' +
              '<span class="stage-live-dot"></span>' +
              '<span>1080p · Synchronized</span>' +
            '</div>' +
          '</div>' +
          '<div class="stage-canvas-wrap" id="stage-canvas-wrap">' +
            // View 1: Placement Test
            '<div class="stage-view stage-view-placement is-active" id="stage-view-placement">' +
              '<div class="stage-placement-grid">' +
                '<div class="stage-syllabus-rail">' +
                  '<div class="stage-syllabus-delta">' +
                    '<del class="tour-strike-time">6h 02m</del>' +
                    '<strong class="tour-fast-time" id="stage-fast-time">2h 40m for you</strong>' +
                  '</div>' +
                  '<div class="stage-syllabus-items">' +
                    '<div class="stage-syl-item is-known" id="stage-syl-item-1"><span>JSX Fundamentals</span><span class="status-pill status-known">● Known</span></div>' +
                    '<div class="stage-syl-item is-known" id="stage-syl-item-2"><span>Components &amp; Props</span><span class="status-pill status-known">● Known</span></div>' +
                    '<div class="stage-syl-item is-tolearn" id="stage-syl-item-3"><span>State with useState</span><span class="status-pill status-tolearn">● To Learn</span></div>' +
                    '<div class="stage-syl-item is-skeleton"><span class="stage-bar stage-bar-lg"></span><span class="stage-bar stage-bar-sm"></span></div>' +
                  '</div>' +
                '</div>' +
                '<div class="stage-placement-card">' +
                  '<span class="stage-card-eyebrow">DIAGNOSTIC TEST · QUESTION 2 OF 3</span>' +
                  '<h3 class="stage-placement-question">Which keyword pauses execution until the promise settles?</h3>' +
                  '<div class="stage-placement-options">' +
                    '<button class="stage-opt-btn" data-correct="false" type="button"><span class="opt-key">A</span><span>defer</span></button>' +
                    '<button class="stage-opt-btn is-correct" data-correct="true" type="button"><span class="opt-key">B</span><span>await</span><span class="opt-tag" id="stage-saved-tag">✓ SAVED 45m</span></button>' +
                    '<button class="stage-opt-btn" data-correct="false" type="button"><span class="opt-key">C</span><span>yield</span></button>' +
                  '</div>' +
                  '<p class="stage-placement-footnote">Takes those lessons out of your syllabus so you skip straight to what you need.</p>' +
                '</div>' +
              '</div>' +
            '</div>' +

            // View 2: Bounded Player
            '<div class="stage-view stage-view-player" id="stage-view-player">' +
              '<div class="stage-player-surface">' +
                '<div class="stage-player-hud">' +
                  '<span class="stage-hud-badge">Lesson 4 · State &amp; Lifecycle</span>' +
                  '<span class="stage-hud-time" id="stage-player-hud-time">04:18 / 12:45</span>' +
                '</div>' +
                '<div class="stage-player-captions" id="stage-player-captions">' +
                  '<div class="speech-waveform-bars" aria-hidden="true">' +
                    '<span class="s-bar s-1"></span><span class="s-bar s-2"></span><span class="s-bar s-3"></span><span class="s-bar s-4"></span>' +
                  '</div>' +
                  '<span class="caption-text-content">"React schedules a re-render whenever you invoke the state setter function..."</span>' +
                '</div>' +
                '<div class="stage-player-controls-bar">' +
                  '<button class="stage-player-btn-play" id="stage-player-play-btn" type="button" aria-label="Play/Pause">▶</button>' +
                  '<div class="stage-player-track"><div class="stage-player-fill" id="stage-player-track-fill" style="width: 38%"><span class="stage-player-playhead"></span></div></div>' +
                  '<span class="stage-player-speed">1.25x</span>' +
                  '<div class="stage-player-format-toggle">' +
                    '<button class="format-btn is-active" id="format-btn-video" type="button">Video</button>' +
                    '<button class="format-btn" id="format-btn-notes" type="button">AI Notes</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            // View 3: Timestamp Replay Checkpoint Quiz
            '<div class="stage-view stage-view-quiz" id="stage-view-quiz">' +
              '<div class="stage-quiz-workspace">' +
                '<div class="stage-quiz-card">' +
                  '<span class="stage-card-eyebrow">CHECKPOINT QUIZ · LESSON 4</span>' +
                  '<h3 class="stage-quiz-question">Why does the same prompt give different answers?</h3>' +
                  '<div class="stage-quiz-choices">' +
                    '<div class="stage-quiz-choice is-wrong" id="stage-quiz-choice-1">' +
                      '<span class="choice-marker">✕</span>' +
                      '<span>The model forgets earlier tokens in the context window</span>' +
                    '</div>' +
                    '<div class="stage-quiz-choice" id="stage-quiz-choice-2">' +
                      '<span class="choice-marker">○</span>' +
                      '<span>Non-zero temperature introduces probabilistic sampling</span>' +
                    '</div>' +
                  '</div>' +
                  '<div class="stage-replay-banner">' +
                    '<p class="replay-copy">Missed it? Jump directly to the exact lesson moment:</p>' +
                    '<button class="button button-primary button-small stage-replay-action-btn" id="stage-replay-jump-btn" type="button">' +
                      '<span aria-hidden="true">▶</span> Replay 03:12 that explains it' +
                    '</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    // Section 3: Tactile Daily Pace & Streak Simulator
    '<section class="section special-pace-section">' +
      '<div class="container">' +
        '<div class="special-pace-box">' +
          '<div class="special-pace-info">' +
            '<span class="special-kicker"><svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" class="kicker-icon" aria-hidden="true"><circle cx="10" cy="10" r="7"/><polyline points="10 6 10 10 13 12"/></svg> HABIT TELEMETRY</span>' +
            '<h2 class="special-title">A plan tailored to <span class="hero-serif-highlight">your available time.</span></h2>' +
            '<p class="special-copy">Choose how much you want to study each day. CourseIt schedules the exact lessons you need.</p>' +
          '</div>' +
          '<div class="special-pace-interactive">' +
            '<div class="pace-control" role="group" aria-label="Minutes per day">' +
              '<span class="pace-label">Minutes per day</span>' +
              '<button class="pace-button" data-pace="15" type="button" aria-pressed="false">15m</button>' +
              '<button class="pace-button" data-pace="30" type="button" aria-pressed="false">30m</button>' +
              '<button class="pace-button is-selected" data-pace="45" type="button" aria-pressed="true">45m</button>' +
              '<button class="pace-button" data-pace="60" type="button" aria-pressed="false">60m</button>' +
              '<button class="pace-button" data-pace="90" type="button" aria-pressed="false">90m</button>' +
            '</div>' +
            '<div class="special-pace-summary" id="demo-summary" aria-live="polite">' +
              '<span class="summary-highlight" id="pace-preview-calc">4h course · finished in 5 days</span>' +
              '<span class="summary-streak" id="pace-preview-streak">🔥 5-day active study streak</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    // Section 4: The 4 Pillars Bento Grid (id="how-it-works")
    '<section class="section special-bento-section" id="how-it-works">' +
      '<div class="container">' +
        '<div class="section-head text-center">' +
          '<p class="eyebrow">The 4 Pillars</p>' +
          '<h2 class="section-title">Built entirely around how humans <span class="hero-serif-highlight">actually learn.</span></h2>' +
        '</div>' +
        '<div class="special-bento-grid">' +
          '<article class="special-bento-card special-span-7">' +
            '<div class="card-kicker">DISTRACTION-FREE FOCUS</div>' +
            '<h3>Bounded Custom Player with AI Notes</h3>' +
            '<p>No comment sections, no recommended video traps, no banner advertisements. Watch the lecture, follow along with synchronized notes Nemotron writes from the spoken audio, and stay in flow.</p>' +
            '<div class="bento-badge-strip">' +
              '<span class="bento-chip">Zero YouTube Ads</span>' +
              '<span class="bento-chip">Frosted Controls</span>' +
              '<span class="bento-chip">Synchronized Transcripts</span>' +
            '</div>' +
          '</article>' +
          '<article class="special-bento-card special-span-5">' +
            '<div class="card-kicker">ACTIVE RECALL</div>' +
            '<h3>Miss One, Replay the Exact Moment</h3>' +
            '<p>End-of-lesson checkpoint quizzes test your core understanding. If you get a question wrong, one click jumps the video straight to the exact 10 seconds that explains it.</p>' +
            '<div class="bento-badge-strip">' +
              '<span class="bento-chip">Instant Video Jump</span>' +
              '<span class="bento-chip">Verifiable Mastery</span>' +
            '</div>' +
          '</article>' +
          '<article class="special-bento-card special-span-5">' +
            '<div class="card-kicker">TIME SOVEREIGNTY</div>' +
            '<h3>Skip What You Already Know</h3>' +
            '<p>Don\'t re-watch JavaScript syntax if you already know it. A 2-minute diagnostic test strikes mastered concepts off your plan, slashing a 6-hour playlist down to 2.5 hours.</p>' +
            '<div class="bento-badge-strip">' +
              '<span class="bento-chip">50%+ Time Saved</span>' +
              '<span class="bento-chip">Adaptive Syllabus</span>' +
            '</div>' +
          '</article>' +
          '<article class="special-bento-card special-span-7">' +
            '<div class="card-kicker">DATA SOVEREIGNTY</div>' +
            '<h3>100% Private, Local-First &amp; Exportable</h3>' +
            '<p>Your notes, quizzes, roadmaps, and progress are stored in your own local SQLite database. No tracking cookies, no monetization algorithms, and 1-click full JSON export anytime.</p>' +
            '<div class="bento-badge-strip">' +
              '<span class="bento-chip">SQLite Architecture</span>' +
              '<span class="bento-chip">1-Click JSON Export</span>' +
              '<span class="bento-chip">Zero Tracking</span>' +
            '</div>' +
          '</article>' +
        '</div>' +
      '</div>' +
    '</section>' +

    // Section 5: Filterable Starter Catalog (id="courses")
    '<section class="section special-catalog-section" id="courses">' +
      '<div class="container">' +
        '<div class="section-head text-center">' +
          '<p class="eyebrow">Curated Curriculums</p>' +
          '<h2 class="section-title">Jump into a ready-to-learn masterclass.</h2>' +
          '<p class="section-copy">Handcrafted playlists with lessons, quizzes, and AI study notes already built.</p>' +
        '</div>' +
        '<div class="special-catalog-filters" role="tablist" aria-label="Curriculum categories">' +
          '<button class="special-cat-filter is-active" data-cat-filter="all" type="button">All Curriculums</button>' +
          '<button class="special-cat-filter" data-cat-filter="ai" type="button">AI &amp; LLMs</button>' +
          '<button class="special-cat-filter" data-cat-filter="web" type="button">Web &amp; Full-Stack</button>' +
          '<button class="special-cat-filter" data-cat-filter="cs" type="button">CS &amp; Systems</button>' +
          '<button class="special-cat-filter" data-cat-filter="productivity" type="button">Productivity</button>' +
        '</div>' +
        '<div class="course-grid" id="special-course-grid">' +
          cards +
        '</div>' +
      '</div>' +
    '</section>' +

    // Section 6: CourseIt vs Passive YouTube Comparison Matrix
    '<section class="section special-comparison-section">' +
      '<div class="container">' +
        '<div class="section-head text-center">' +
          '<p class="eyebrow">The Difference</p>' +
          '<h2 class="section-title">Why video learners switch to <span class="hero-serif-highlight">CourseIt.</span></h2>' +
        '</div>' +
        '<div class="special-matrix-wrapper">' +
          '<table class="special-matrix-table">' +
            '<thead>' +
              '<tr>' +
                '<th>Learning Dimension</th>' +
                '<th>Passive YouTube</th>' +
                '<th>Traditional MOOCs</th>' +
                '<th class="matrix-highlight-col">CourseIt</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              '<tr>' +
                '<td><strong>Focus Environment</strong></td>' +
                '<td>Sidebar algorithmic rabbit holes &amp; ads</td>' +
                '<td>Clunky forums, rigid lockouts</td>' +
                '<td class="matrix-highlight-col"><strong>Bounded player, zero ads, frosted UI</strong></td>' +
              '</tr>' +
              '<tr>' +
                '<td><strong>Diagnostic Skips</strong></td>' +
                '<td>Manual scrubbing through hours of video</td>' +
                '<td>Locked behind weekly drip releases</td>' +
                '<td class="matrix-highlight-col"><strong>Adaptive test cuts duration 50%+</strong></td>' +
              '</tr>' +
              '<tr>' +
                '<td><strong>Active Recall</strong></td>' +
                '<td>None (passive binge watching)</td>' +
                '<td>Generic quizzes with zero video context</td>' +
                '<td class="matrix-highlight-col"><strong>Miss a quiz → 1-click video replay jump</strong></td>' +
              '</tr>' +
              '<tr>' +
                '<td><strong>Study Notes</strong></td>' +
                '<td>Manual pen &amp; paper or fragmented apps</td>' +
                '<td>Static downloadable PDFs</td>' +
                '<td class="matrix-highlight-col"><strong>AI synchronized notes from spoken words</strong></td>' +
              '</tr>' +
              '<tr>' +
                '<td><strong>Data Sovereignty</strong></td>' +
                '<td>Tracked &amp; monetized via ad profile</td>' +
                '<td>Trapped behind subscription paywalls</td>' +
                '<td class="matrix-highlight-col"><strong>100% Local SQLite + full JSON export</strong></td>' +
              '</tr>' +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
    '</section>' +

    // Section 7: Editorial Closing Invitation Hero
    '<section class="section special-closing-section">' +
      '<div class="container special-closing-box">' +
        '<div class="special-closing-content">' +
          '<h2 class="closing-title">Your next course starts today.</h2>' +
          '<p class="closing-copy">Paste any YouTube video or playlist and start lesson 1 while the rest of the course builds in the background.</p>' +
        '</div>' +
        '<div class="special-closing-action">' +
          '<a class="button button-primary button-large special-closing-btn" href="' + (state.session ? '/new' : '/login?callbackUrl=/new') + '">' +
            '<span>Start Learning Free</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="18" height="18"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
          '</a>' +
          '<span class="closing-subtext">Free tier · Instant local setup · No credit card</span>' +
        '</div>' +
      '</div>' +
    '</section>' +
  '</main>' + footer() + '<div class="toast" id="toast" role="status" hidden></div>';
}


function pricingPage() {
  const limits = state.config?.freeLimits || { builds: 5, monthlyHours: 30, courseHours: 10 };
  const startLink = state.session ? "/dashboard" : "/login";
  const questions = [
    ["What is included?", "Course building, generated courses, the public catalog, notes, quizzes, roadmaps, and progress are available without a subscription."],
    ["Are there fair-use limits?", "To protect the app's provider quota, each account can start " + limits.builds + " builds and use " + limits.monthlyHours + " video hours in a rolling 30-day period. One source can be up to " + limits.courseHours + " hours."],
    ["Do I need to enter a payment method?", "No. This app has no checkout, paid plans, or payment collection. The app operator may separately pay for its AI, transcript, and video API accounts."]
  ];
  const content = '<main id="main" class="workspace-page">' +
    '<section class="container page-intro"><p class="eyebrow">Free access</p><h1>Learn and build courses. <span class="accent">No payment required.</span></h1><p>Every learner feature is included at no charge. Sign in to build a course, join the starter catalog, take notes, and track your progress.</p></section>' +
    '<section class="container section-tight"><article class="price-card is-featured free-plan-card"><p class="eyebrow">For every learner</p><h2>Free</h2><div class="price">$0 <small>always</small></div><div class="price-limit">Fair use: ' + limits.builds + ' builds · ' + limits.monthlyHours + ' video hours per rolling 30 days · up to ' + limits.courseHours + ' hours per source</div><ul class="check-list"><li>Build private courses from YouTube links</li><li>Join public courses and share courses you create</li><li>Lessons, quizzes, notes, placement tests and roadmaps</li></ul><a class="button button-primary" href="' + startLink + '">' + (state.session ? 'Go to my learning' : 'Start learning free') + '</a></article></section>' +
    '<section class="section faq-section"><div class="container"><div class="section-head"><p class="eyebrow">Questions</p><h2 class="section-title">Free access details.</h2></div><div class="faq-list">' + questions.map(item => '<article class="faq-item"><h3>' + item[0] + '</h3><p>' + item[1] + '</p></article>').join("") + '</div></div></section>' +
  '</main>' + footer();
  return content;
}

function authPage() {
  const callback = new URLSearchParams(location.search).get("callbackUrl");
  const returnTo = callback && callback.startsWith("/") && !callback.startsWith("//") ? callback : "/dashboard";
  const authError = new URLSearchParams(location.search).get("authError");
  const errorText = authError === "provider-not-configured" ? "This sign-in provider has not been configured by the app owner yet."
    : authError === "cancelled" ? "Sign-in was cancelled. You can try again."
      : authError ? "Sign-in could not be completed. Check the provider callback settings and try again." : "";
  const providerButton = (name, provider, icon) => state.config?.oauth?.[provider]
    ? '<a class="button button-quiet auth-provider" href="/auth/' + provider + '?returnTo=' + encodeURIComponent(returnTo) + '"><span class="provider-icon" aria-hidden="true">' + icon + '</span>Continue with ' + name + '</a>'
    : '<button class="button button-quiet auth-provider" type="button" disabled title="Configure ' + name + ' OAuth in the server .env file"><span class="provider-icon" aria-hidden="true">' + icon + '</span>Continue with ' + name + '</button>';
  return header() + '<main id="main" class="auth-stage"><section class="auth-card">' +
    '<p class="eyebrow">No distraction between your studies</p><h1>Pick up where you <em>left off.</em></h1><p>Your streak, your plan and your notes are waiting.</p>' +
    (errorText ? '<p class="notice" role="alert">' + escapeHTML(errorText) + '</p>' : '') +
    providerButton("Google", "google", "G") + providerButton("GitHub", "github", "◉") + providerButton("X", "x", "X") +
    (state.config?.allowDemoAuth ? '<div class="local-auth-divider"><span>Development only</span></div><button class="button button-primary auth-demo" type="button">Continue with demo learner</button><p class="local-auth-note">Demo accounts are disabled in production.</p>' : '') +
    '<p class="auth-legal">By continuing you agree to our <a href="' + policyHref("terms", "/terms") + '"' + (state.config?.legalPolicies?.terms ? ' target="_blank" rel="noreferrer"' : '') + '>Terms and Conditions</a> and <a href="' + policyHref("privacy", "/privacy") + '"' + (state.config?.legalPolicies?.privacy ? ' target="_blank" rel="noreferrer"' : '') + '>Privacy policy</a>.</p>' +
    (callback ? '<p class="callback-note">Requested page: ' + escapeHTML(callback) + '</p>' : "") +
    '<p class="notice" id="auth-notice" role="status" hidden></p>' +
  '</section></main>' + footer();
}

const sidebarIcons = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M8 7h8"/><path d="M8 11h6"/></svg>',
  roadmap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
  notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  community: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
};

function dashboardCourses() {
  const data = state.dashboard;
  return [...new Map([...(data?.enrolledCourses || []), ...(data?.courses || [])].map(course => [course.slug, course])).values()];
}

function sidebarLink(label, href, icon, active, badge = "") {
  return '<a class="sidebar-link' + (active === href ? ' is-active' : '') + '" href="' + href + '"' + (active === href ? ' aria-current="page"' : '') + '><span class="sidebar-icon">' + sidebarIcons[icon] + '</span><span class="sidebar-link-label">' + label + '</span>' + (badge ? '<span class="sidebar-link-badge">' + escapeHTML(badge) + '</span>' : '') + '</a>';
}

function defaultBreadcrumbsForRoute(active) {
  if (!active || active === "/" || active === "/login") return [];
  const crumbs = [{ label: "Workspace", href: "/dashboard" }];
  if (active === "/dashboard") {
    crumbs.push({ label: "Today", href: "/dashboard" });
  } else if (active === "/my-courses") {
    crumbs.push({ label: "My courses", href: "/my-courses" });
  } else if (active === "/roadmaps") {
    crumbs.push({ label: "Roadmaps", href: "/roadmaps" });
  } else if (active === "/notes") {
    crumbs.push({ label: "Study notes", href: "/notes" });
  } else if (active === "/inbox") {
    crumbs.push({ label: "Activity ledger", href: "/inbox" });
  } else if (active === "/community") {
    crumbs.push({ label: "Community", href: "/community" });
  } else if (active === "/settings") {
    crumbs.push({ label: "Settings & Pace", href: "/settings" });
  } else if (active === "/new") {
    crumbs.push({ label: "Course Studio", href: "/new" });
  } else if (active.startsWith("/courses/")) {
    crumbs.push({ label: "My courses", href: "/my-courses" });
    if (state.course) {
      crumbs.push({ label: state.course.title || "Course", href: "/courses/" + encodeURIComponent(state.course.slug) });
    }
  } else if (active.startsWith("/roadmaps/")) {
    crumbs.push({ label: "Roadmaps", href: "/roadmaps" });
    if (state.roadmapView) {
      crumbs.push({ label: state.roadmapView.name || "Roadmap", href: "/roadmaps/" + encodeURIComponent(state.roadmapView.id) });
    }
  } else if (active.startsWith("/build/")) {
    crumbs.push({ label: "Course Studio", href: "/new" });
    crumbs.push({ label: "Placement Diagnostic", href: "#" });
  }
  return crumbs;
}

function workspaceTopHeader(breadcrumbs, active) {
  const name = state.dashboard?.account?.displayName || state.session?.displayName || "Learner";
  const email = state.dashboard?.account?.email || state.session?.email || "";
  const initial = (name.trim().charAt(0) || "L").toUpperCase();
  const hasActiveBuilds = Boolean(state.inbox?.some(job => job.status === "queued" || job.status === "running"));

  const breadcrumbItems = (breadcrumbs && breadcrumbs.length > 0)
    ? breadcrumbs
    : defaultBreadcrumbsForRoute(active);

  const breadcrumbChevron = '<svg class="breadcrumb-chevron-svg" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>';
  const breadcrumbMarkup = breadcrumbItems.map((item, index) => {
    const isLast = index === breadcrumbItems.length - 1;
    if (isLast) {
      return '<li class="breadcrumb-item"><span aria-current="page">' + escapeHTML(item.label) + '</span></li>';
    }
    return '<li class="breadcrumb-item"><a href="' + item.href + '">' + escapeHTML(item.label) + '</a></li><li class="breadcrumb-separator" aria-hidden="true">' + breadcrumbChevron + '</li>';
  }).join("");

  return '<header class="workspace-top-header" role="banner" aria-label="Workspace top bar">' +
    '<div class="header-left">' +
      '<button class="header-icon-button mobile-menu-toggle" type="button" data-mobile-sidebar-toggle aria-label="Toggle navigation drawer" title="Open navigation">' +
        '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="5" x2="17" y2="5"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="15" x2="17" y2="15"/></svg>' +
      '</button>' +
      '<nav class="header-breadcrumbs" aria-label="Breadcrumb navigation">' +
        '<ol class="breadcrumb-list">' + breadcrumbMarkup + '</ol>' +
      '</nav>' +
    '</div>' +
    '<div class="header-right">' +
      '<a class="header-icon-button header-notifications" href="/inbox" aria-label="Activity ledger and build notifications" title="Activity & Notifications">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>' +
        (hasActiveBuilds ? '<span class="active-beacon-dot" title="Build running"></span>' : '') +
      '</a>' +
      '<button class="header-icon-button theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">' +
        '<svg class="theme-icon-light" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
        '<svg class="theme-icon-dark" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
      '</button>' +
      '<a class="header-avatar-btn" href="/profile" aria-label="My profile" title="My profile">' +
        renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "sm", "header-avatar-inner") +
      '</a>' +
    '</div>' +
  '</header>';
}

function appSidebar(active) {
  const coursesForShelf = dashboardCourses();
  const activityOrder = [...(state.dashboard?.progress || [])].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))).map(row => row.courseSlug);
  const recentSlugs = [...new Set([...(state.recentCourses || []), ...activityOrder, ...coursesForShelf.filter(course => course.isEnrolled).map(course => course.slug), ...coursesForShelf.filter(course => course.isGenerated).map(course => course.slug)])];
  const recent = recentSlugs.map(slug => coursesForShelf.find(course => course.slug === slug))
    .filter((course, index, rows) => course && rows.findIndex(row => row?.slug === course.slug) === index)
    .filter(course => (course.isOwner || course.isEnrolled) && !courseCompletion(course).done).slice(0, 3);

  const recentMarkup = recent.length
    ? recent.map(course => {
      const completion = courseCompletion(course);
      const percent = completion.total ? Math.round(completion.completed / completion.total * 100) : 0;
      const thumb = course.videoId
        ? '<img src="https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/default.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">'
        : '<span>' + escapeHTML((course.title || "C").slice(0, 1).toUpperCase()) + '</span>';
      return '<a class="sidebar-recent-row" data-sidebar-recent="' + escapeHTML(course.slug) + '" href="/courses/' + encodeURIComponent(course.slug) + '" title="' + escapeHTML(course.title) + '">' +
        '<span class="sidebar-recent-thumb">' + thumb + '</span>' +
        '<span class="sidebar-recent-title">' + escapeHTML(course.title) + '</span>' +
        '<span class="sidebar-recent-stat">' + percent + '%</span>' +
      '</a>';
    }).join("")
    : "";

  const activeBuild = (state.inbox || []).find(j => j.status === "running" || j.status === "queued");
  const activePct = activeBuild ? calculateProgress(activeBuild) : 0;
  const activeBuildMarkup = activeBuild ? (
    '<div class="sidebar-section active-build-section">' +
      '<div class="sidebar-section-label">Active Build</div>' +
      '<a href="/new" class="sidebar-active-build-card" title="Click to view live generation progress">' +
        '<div class="active-build-head">' +
          '<span class="active-build-dot" aria-hidden="true"></span>' +
          '<span class="active-build-kicker">Generating</span>' +
          '<span class="active-build-pct" id="sidebar-build-pct">' + activePct + '%</span>' +
        '</div>' +
        '<strong class="active-build-title">' + escapeHTML(activeBuild.sourceMeta?.title || activeBuild.sourceUrl || "In progress") + '</strong>' +
        '<div class="active-build-bar"><span id="sidebar-build-bar-fill" style="width: ' + activePct + '%"></span></div>' +
      '</a>' +
    '</div>'
  ) : '';

  const name = state.dashboard?.account?.displayName || "Local Learner";
  const email = state.dashboard?.account?.email || state.session?.email || "";
  const planName = "Free plan";

  const buildUsage = state.dashboard?.buildUsage || {};
  const freeLimits = state.config?.freeLimits || {};
  const usedSeconds = Number(buildUsage.videoSecondsUsed ?? buildUsage.videoSecondsTotal ?? ((buildUsage.videoHoursUsed || 0) * 3600));
  const limitHours = Number(buildUsage.videoHoursLimit ?? freeLimits.maxVideoHoursPerMonth ?? 30);
  const usedBuilds = Number(buildUsage.buildsUsed ?? buildUsage.buildCount ?? 0);
  const limitBuilds = Number(buildUsage.buildsLimit ?? freeLimits.maxBuildsPerMonth ?? 5);

  let usedTimeDisplay = "0h";
  if (usedSeconds >= 3600) {
    const hrs = Math.round((usedSeconds / 3600) * 10) / 10;
    usedTimeDisplay = hrs + "h";
  } else if (usedSeconds > 0) {
    const mins = Math.max(1, Math.round(usedSeconds / 60));
    usedTimeDisplay = mins + "m";
  }

  const limitSeconds = limitHours * 3600;
  const hoursPct = limitSeconds ? Math.min(100, Math.max(usedSeconds > 0 ? 3 : 0, Math.round((usedSeconds / limitSeconds) * 100))) : 0;
  const usageClass = hoursPct > 90 ? " is-danger" : hoursPct > 70 ? " is-warning" : "";

  const buildsPct = limitBuilds ? Math.min(100, Math.round((usedBuilds / limitBuilds) * 100)) : 0;
  let buildMeterMarkup = '';
  if (limitBuilds <= 8) {
    buildMeterMarkup = '<div class="usage-build-pips" aria-hidden="true">' +
      Array.from({ length: limitBuilds }, (_, i) => '<span class="usage-build-pip' + (i < usedBuilds ? ' is-used' : '') + '"></span>').join("") +
    '</div>';
  } else {
    buildMeterMarkup = '<div class="usage-build-track" role="progressbar" aria-valuenow="' + buildsPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + usedBuilds + ' of ' + limitBuilds + ' builds used" title="' + usedBuilds + ' of ' + limitBuilds + ' builds used (' + buildsPct + '%)">' +
      '<span class="usage-build-fill' + (buildsPct > 90 ? ' is-danger' : buildsPct > 70 ? ' is-warning' : '') + '" style="width: ' + buildsPct + '%;"></span>' +
    '</div>';
  }

  return '<aside class="app-sidebar">' +
    '<div class="sidebar-header">' +
      '<a class="sidebar-brand" href="/dashboard" aria-label="CourseIt workspace">' +
        '<span class="sidebar-brand-tile">' +
          '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>' +
        '</span>' +
        '<span class="sidebar-wordmark">CourseIt</span>' +
      '</a>' +
      '<button class="sidebar-collapse" type="button" data-sidebar-toggle aria-expanded="' + String(!state.sidebarCollapsed) + '" aria-label="Toggle sidebar (Ctrl+B)" title="Toggle sidebar (Ctrl+B)">' +
        '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2.5"/><path d="M8 3v14"/></svg>' +
      '</button>' +
    '</div>' +
    '<div class="sidebar-action-wrap">' +
      '<a class="new-course-button" href="/new" title="Create a new course">' +
        '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>' +
        '<span class="sidebar-link-label">New course</span>' +
        '<kbd class="sidebar-kbd">C</kbd>' +
      '</a>' +
    '</div>' +
    '<div class="sidebar-nav-container">' +
      '<div class="sidebar-section">' +
        '<div class="sidebar-section-label">Learning</div>' +
        '<nav class="sidebar-nav" aria-label="Learning navigation">' +
          sidebarLink("Today", "/dashboard", "today", active) +
          sidebarLink("My courses", "/my-courses", "courses", active, coursesForShelf.length || "") +
          sidebarLink("Roadmaps", "/roadmaps", "roadmap", active) +
        '</nav>' +
      '</div>' +
      '<div class="sidebar-section">' +
        '<div class="sidebar-section-label">Study Tools</div>' +
        '<nav class="sidebar-nav" aria-label="Study tools navigation">' +
          sidebarLink("Notes", "/notes", "notes", active) +
          sidebarLink("Inbox", "/inbox", "inbox", active) +
          sidebarLink("Community", "/community", "community", active) +
        '</nav>' +
      '</div>' +
      (activeBuildMarkup || '') +
      (recentMarkup ? '<div class="sidebar-section">' +
        '<div class="sidebar-section-label">Recents</div>' +
        '<div class="sidebar-recents">' + recentMarkup + '</div>' +
      '</div>' : '') +
    '</div>' +
    '<div class="sidebar-footer-group">' +
      '<div class="sidebar-usage-card" role="region" aria-label="Studio video quota">' +
        '<div class="usage-card-header">' +
          '<span class="usage-label">Video quota</span>' +
          '<strong class="usage-value">' + usedTimeDisplay + ' <span class="usage-limit">/ ' + limitHours + 'h</span></strong>' +
        '</div>' +
        '<div class="usage-progress-bar" role="progressbar" aria-valuenow="' + hoursPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Video quota used: ' + usedTimeDisplay + ' of ' + limitHours + ' hours">' +
          '<span class="usage-progress-fill' + usageClass + '" style="width: ' + hoursPct + '%;"></span>' +
        '</div>' +
        '<div class="usage-card-footer">' +
          '<span class="usage-builds-text">' + usedBuilds + ' of ' + limitBuilds + ' builds used</span>' +
          buildMeterMarkup +
        '</div>' +
      '</div>' +
      '<div class="sidebar-profile-wrap">' +
        '<button class="sidebar-profile" type="button" data-profile-toggle aria-expanded="false" title="Account settings">' +
          '<span class="profile-avatar">' +
            renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "sm", "sidebar-avatar-img") +
          '</span>' +
          '<span class="profile-text">' +
            '<strong>' + escapeHTML(name) + '</strong>' +
            '<small>' + escapeHTML(planName) + '</small>' +
          '</span>' +
          '<svg class="profile-chevron-svg" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>' +
        '</button>' +
        '<div class="sidebar-profile-menu" hidden>' +
          '<div class="sidebar-profile-identity">' +
            '<div class="profile-identity-avatar">' +
              renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "sm", "profile-popover-avatar") +
            '</div>' +
            '<div class="profile-identity-meta">' +
              '<strong class="profile-identity-name">' + escapeHTML(name) + '</strong>' +
              (email ? '<span class="profile-identity-email">' + escapeHTML(email) + '</span>' : '') +
              '<span class="profile-identity-badge">' + escapeHTML(planName) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="profile-menu-divider"></div>' +
          '<a class="profile-menu-link" href="/profile">' +
            '<svg class="profile-menu-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
            '<span>My Profile</span>' +
          '</a>' +
          '<a class="profile-menu-link" href="/settings">' +
            '<svg class="profile-menu-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>' +
            '<span>Settings &amp; Pace</span>' +
          '</a>' +
          '<div class="profile-menu-divider"></div>' +
          '<button class="profile-menu-link is-danger" type="button" data-logout>' +
            '<svg class="profile-menu-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
            '<span>Sign out</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</aside>';
}

function appShell(content, active, breadcrumbs = []) {
  const isCollapsed = Boolean(state.sidebarCollapsed);
  const mobileNav = '<nav class="mobile-bottom-nav" aria-label="Mobile navigation">' +
    '<a class="mobile-nav-item' + (active === '/dashboard' ? ' is-active' : '') + '" href="/dashboard">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
      '<span>Today</span>' +
    '</a>' +
    '<a class="mobile-nav-item' + (active === '/my-courses' ? ' is-active' : '') + '" href="/my-courses">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>' +
      '<span>Courses</span>' +
    '</a>' +
    '<a class="mobile-nav-item' + (active === '/new' ? ' is-active' : '') + '" href="/new">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>' +
      '<span>New</span>' +
    '</a>' +
    '<a class="mobile-nav-item' + (active === '/roadmaps' ? ' is-active' : '') + '" href="/roadmaps">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>' +
      '<span>Roadmaps</span>' +
    '</a>' +
    '<a class="mobile-nav-item' + (active === '/inbox' ? ' is-active' : '') + '" href="/inbox">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v14H4zM4 14h4l2 2h4l2-2h4"/><line x1="8" y1="9" x2="16" y2="9"/></svg>' +
      '<span>Inbox</span>' +
    '</a>' +
  '</nav>';

  return '<div class="workspace-shell' + (isCollapsed ? ' is-collapsed' : ' is-expanded') + '" id="workspace-shell">' +
    appSidebar(active) +
    '<div class="workspace-main" id="workspace-main">' +
      workspaceTopHeader(breadcrumbs, active) +
      '<div class="workspace-content-scroll">' +
        content +
      '</div>' +
      mobileNav +
    '</div>' +
    '<div class="workspace-drawer-backdrop" data-close-drawer></div>' +
  '</div>';
}

function buildCourseForm(compact = false) {
  const prefillUrl = typeof location !== "undefined" ? (new URLSearchParams(location.search).get("url") || "") : "";
  return '<form class="dashboard-build-form' + (compact ? ' build-form-compact' : '') + '" id="build-course-form">' +
    '<div class="build-input-wrap">' +
      '<label class="visually-hidden" for="build-url">YouTube video or playlist URL</label>' +
      '<span class="build-input-icon" aria-hidden="true">' +
        '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>' +
      '</span>' +
      '<input id="build-url" name="url" type="url" placeholder="youtube.com/playlist?list=... or video link" value="' + escapeHTML(prefillUrl) + '" required maxlength="2048">' +
      '<button class="button button-primary build-submit-btn" type="submit"><span>Build my course</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button>' +
    '</div>' +
    '<p class="course-build-caption">' +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
      '<span>All courses are private by default. Share with Community whenever you choose.</span>' +
    '</p>' +
  '</form>' +
  '<section class="build-status-card" id="build-status" hidden>' +
    '<div class="build-status-header">' +
      '<div class="build-status-title-group">' +
        '<div class="build-status-icon-wrap" id="build-status-icon-wrap" aria-hidden="true">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="step-icon-spinning"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>' +
        '</div>' +
        '<div>' +
          '<h2 class="build-status-heading" id="build-status-heading">Building your course</h2>' +
          '<p class="build-status-sub" id="build-status-stage">Initializing pipeline...</p>' +
        '</div>' +
      '</div>' +
      '<div class="build-status-badge" id="build-status-percent">0%</div>' +
    '</div>' +
    '<div class="build-progress-bar-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
      '<div class="build-progress-bar" id="build-progress-bar" style="width: 0%"></div>' +
    '</div>' +
    '<div class="build-target-banner" id="build-target-banner" hidden>' +
      '<span class="build-target-badge" id="build-target-kind">Course</span>' +
      '<div class="build-target-info">' +
        '<strong class="build-target-title" id="build-target-title">Loading source title...</strong>' +
        '<span class="build-target-meta" id="build-target-meta"></span>' +
      '</div>' +
    '</div>' +
    '<ol id="build-steps" class="build-stepper-list"></ol>' +
    '<div class="build-completion-card" id="build-success-card" hidden>' +
      '<div class="completion-hero">' +
        '<span class="completion-sparkle" aria-hidden="true">✨</span>' +
        '<h3 id="completion-title">Your course is ready!</h3>' +
        '<p id="completion-desc">We’ve prepared lessons, structured a daily study schedule, and generated interactive quizzes.</p>' +
      '</div>' +
      '<div class="completion-actions">' +
        '<a class="button button-primary" id="completion-start-btn" href="#">Start lesson 1 →</a>' +
        '<a class="button button-quiet" id="completion-plan-btn" href="#">View syllabus</a>' +
      '</div>' +
      '<div class="completion-countdown-wrap" id="completion-countdown-wrap">' +
        '<span id="completion-countdown-text">Opening your course in 6s...</span>' +
        '<button type="button" class="completion-countdown-btn" id="completion-cancel-btn">Stay on this page</button>' +
      '</div>' +
    '</div>' +
    '<div class="build-error-card" id="build-error-card" role="alert" hidden>' +
      '<div class="build-error-header">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
        '<strong>Course build stopped</strong>' +
      '</div>' +
      '<p class="build-error-message" id="build-error-message"></p>' +
      '<details class="build-error-tech" id="build-error-tech" hidden>' +
        '<summary>View technical diagnostics</summary>' +
        '<pre class="build-error-tech-pre" id="build-error-tech-detail"></pre>' +
      '</details>' +
      '<div class="build-error-actions">' +
        '<button type="button" class="button button-primary button-small" id="build-retry-btn">Retry build</button>' +
        '<button type="button" class="button button-quiet button-small" id="build-reset-btn">Try another URL</button>' +
      '</div>' +
    '</div>' +
  '</section>';
}

function appPageIntro(eyebrow, title, description = "") {
  return '<div class="workspace-page-heading"><h1>' + eyebrow + '</h1><p class="workspace-heading-title">' + title + '</p>' + (description ? '<p>' + description + '</p>' : '') + '</div>';
}

function createCoursePage() {
  if (!state.session) return authPage();
  const content = 
    '<main id="main" class="workspace-page new-course-page">' +
      '<div class="studio-landscape-wrap" aria-hidden="true">' +
        dashboardLandscapeSvg() +
      '</div>' +
      '<section class="studio-hero-card">' +
        '<div class="studio-hero-content">' +
          '<span class="welcome-pill">Alpine Course Studio</span>' +
          '<h1>Turn any playlist into an <em>intentional study sanctuary.</em></h1>' +
          '<p class="studio-hero-desc">Paste a public YouTube video, lecture, or multi-part series. CourseIt analyzes transcripts, structures daily study passes, and generates active recall quizzes.</p>' +
          buildCourseForm(true) +
          '<div class="studio-inspiration-bar">' +
            '<span class="inspiration-label">Try a starter series:</span>' +
            '<div class="inspiration-chips">' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=UrsmFxEIp5k" data-title="Python Complete Guide" data-creator="Programming with Mosh">Python 3 Complete</button>' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=_itqpLVS660" data-title="Backend AI & System Design" data-creator="FreeCodeCamp">Backend & AI Architecture</button>' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=ygXn5nV5qFc" data-title="Python for AI Beginners" data-creator="Edureka">Python for AI</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="studio-pillars-section">' +
        '<h2 class="visually-hidden">How CourseIt Structures Learning</h2>' +
        '<div class="studio-pillars-grid">' +
          '<article class="studio-pillar-card">' +
            '<span class="pillar-step">01 · DISTILL</span>' +
            '<h3>Intelligent Syllabus Sift</h3>' +
            '<p>Strips video padding, sponsor segments, and repetitive intros to isolate key conceptual milestones.</p>' +
          '</article>' +
          '<article class="studio-pillar-card">' +
            '<span class="pillar-step">02 · SCHEDULE</span>' +
            '<h3>Personalized Study Passes</h3>' +
            '<p>Recalculates overwhelming multi-hour runtimes into bite-sized 30 to 90 minute daily study commitments.</p>' +
          '</article>' +
          '<article class="studio-pillar-card">' +
            '<span class="pillar-step">03 · RETAIN</span>' +
            '<h3>Active Timestamp Recall</h3>' +
            '<p>Embeds quizzes and interactive study notes synchronized directly to exact video timestamps.</p>' +
          '</article>' +
        '</div>' +
      '</section>' +
      '<footer class="studio-trust-strip">' +
        '<span>✓ Private by default</span>' +
        '<span>✓ Zero distraction & ads</span>' +
        '<span>✓ Timestamp-anchored notes</span>' +
        '<span>✓ Full JSON export ready</span>' +
      '</footer>' +
    '</main>';
  return appShell(content, "/new", [{ label: "Workspace", href: "/dashboard" }, { label: "Course Studio", href: "/new" }]);
}

function weekTrackerMarkup(stats) {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const now = new Date();
  const currentDayIndex = (now.getDay() + 6) % 7; // 0=Mon ... 6=Sun
  const activeToday = Boolean(stats?.activeToday);
  const streak = Number(stats?.streakDays) || 0;

  const checkSvg = '<svg class="streak-check-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const flamePendingSvg = '<svg class="streak-flame-icon-pending" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 23c-4.97 0-9-3.8-9-8.5C3 9.4 6.7 4.9 9.3 2.5c.4-.4 1-.2 1.2.3.8 1.9 2 4.1 3.5 5.2.4.3 1 .1 1.1-.4.4-1.8.8-3.6 1.4-4.8.2-.4.8-.5 1.1-.2 2.8 2.6 5.5 7.1 5.5 11.9 0 4.7-4.03 8.5-9 8.5zm0-15c-1.5 1.5-2.5 3.4-2.8 5.4-.1.7.5 1.3 1.2 1.2 1.3-.2 2.6.2 3.5 1.1.5.5 1.4.1 1.4-.6 0-2.3-1.3-5.2-3.3-7.1z"/></svg>';

  return '<div class="week-tracker" role="group" aria-label="7-day study activity">' +
    days.map((dayLabel, index) => {
      const isPast = index < currentDayIndex;
      const isToday = index === currentDayIndex;
      let statusClass = "is-upcoming";
      let statusAria = "Upcoming";
      let content = "";

      if (isToday) {
        if (activeToday) {
          statusClass = "is-completed is-today";
          statusAria = "Completed today";
          content = checkSvg;
        } else {
          statusClass = "is-pending is-today";
          statusAria = "Pending today";
          content = flamePendingSvg;
        }
      } else if (isPast) {
        const daysAgo = currentDayIndex - index;
        if (streak > daysAgo) {
          statusClass = "is-completed";
          statusAria = "Completed";
          content = checkSvg;
        } else {
          statusClass = "is-missed";
          statusAria = "Missed";
          content = '<span class="streak-dot-missed" aria-hidden="true"></span>';
        }
      } else {
        statusClass = "is-upcoming";
        statusAria = "Upcoming";
        content = '<span class="streak-dot-upcoming" aria-hidden="true"></span>';
      }

      return '<div class="week-day-col ' + statusClass + '" title="' + dayNames[index] + ': ' + statusAria + '">' +
        '<span class="week-day-label">' + dayLabel + '</span>' +
        '<div class="week-day-box" aria-label="' + statusAria + '">' +
          content +
        '</div>' +
        '<span class="week-day-indicator">' +
          (isToday ? '<span class="week-today-tag' + (activeToday ? ' is-done' : '') + '">TODAY</span>' : '') +
        '</span>' +
      '</div>';
    }).join("") +
    '</div>';
}

function dashboardMetricCard(iconSvg, kicker, value, caption, badge = "") {
  return '<article class="dashboard-metric-card ticket-card">' +
    '<div class="metric-card-top">' +
      '<span class="metric-kicker ticket-kicker">' + kicker + '</span>' +
      '<div class="metric-icon-wrap" aria-hidden="true">' + iconSvg + '</div>' +
    '</div>' +
    '<div class="metric-card-value-wrap">' +
      '<strong class="metric-value">' + value + '</strong>' +
      (badge ? '<span class="metric-badge">' + badge + '</span>' : '') +
    '</div>' +
    '<p class="metric-caption"><small>' + caption + '</small></p>' +
  '</article>';
}

function dashboardPage() {
  if (!state.session) return authPage();
  const data = state.dashboard;
  const shelf = dashboardCourses();
  const progressOrder = [...(data?.progress || [])]
    .filter(row => row.status !== "skipped")
    .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
    .map(row => row.courseSlug);
  const startedSlugs = [...new Set([...(state.recentCourses || []), ...progressOrder])];
  const startedCourse = shelf.length
    ? (startedSlugs.map(slug => shelf.find(course => course.slug === slug)).find(Boolean) || shelf[0])
    : null;
  if (startedCourse) return activeLearningDashboard(startedCourse, shelf);

  const realCommunity = courses.filter(c => c.isGenerated && c.visibility === "public");
  const featured = realCommunity.slice(0, 3);
  const localAndEnrolled = [...(data?.enrolledCourses || []), ...(data?.courses || [])];
  const uniqueCourses = [...new Map(localAndEnrolled.map(course => [course.slug, course])).values()];
  const firstName = state.session?.displayName?.trim().split(/\s+/)[0];
  const greeting = firstName && firstName.toLowerCase() !== "local" ? firstName : "today";
  const dateFormatted = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(new Date()).toUpperCase();
  const dailyMins = currentDailyMinutes();

  const content = '<main id="main" class="workspace-page dashboard-page dashboard-fresh-page">' +
    '<header class="dashboard-greeting-header">' +
      '<div class="greeting-left">' +
        '<span class="dashboard-date-kicker">' + dateFormatted + '</span>' +
        '<h1 class="dashboard-heading">What should we learn, <em>' + escapeHTML(greeting) + '?</em></h1>' +
        '<p class="dashboard-subheading">Paste a YouTube lecture or playlist. We’ll build a structured daily syllabus tailored to your pace.</p>' +
      '</div>' +
      '<div class="greeting-badge-wrap">' +
        '<div class="pace-status-pill">' +
          '<span class="pulse-beacon-dot" aria-hidden="true"></span>' +
          '<span>Daily pace: <strong>' + dailyMins + ' min/day</strong></span>' +
        '</div>' +
      '</div>' +
    '</header>' +

    '<section class="dashboard-next-course dashboard-fresh-builder">' +
      '<div class="builder-card-header">' +
        '<div class="builder-eyebrow-row">' +
          '<div class="builder-kicker">COURSE STUDIO</div>' +
          '<span class="builder-ai-pill">' +
            '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>' +
            '<span>AI Curriculum Engine</span>' +
          '</span>' +
        '</div>' +
        '<h2>Create your first course</h2>' +
        '<p class="builder-desc">Enter any public YouTube video or playlist URL below. We’ll build a structured daily syllabus tailored to your pace.</p>' +
      '</div>' +
      buildCourseForm(false) +
      '<div class="dashboard-starter-bar">' +
        '<span class="starter-label">Try a starter series:</span>' +
        '<div class="inspiration-chips">' +
          '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=UrsmFxEIp5k" data-title="Python Complete Guide" data-creator="Programming with Mosh">Python 3 Complete</button>' +
          '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=_itqpLVS660" data-title="Backend AI & System Design" data-creator="FreeCodeCamp">System Design & AI</button>' +
          '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=ygXn5nV5qFc" data-title="Python for AI Beginners" data-creator="Edureka">Python for AI</button>' +
        '</div>' +
      '</div>' +
    '</section>' +

    (featured.length ? '<section class="dashboard-shelf popular-section">' +
      '<div class="dashboard-shelf-heading popular-heading-row">' +
        '<div class="popular-heading-left">' +
          '<div class="shelf-title-wrap">' +
            '<h2>Explore community courses</h2>' +
          '</div>' +
          '<p class="shelf-subtitle">Real-time courses generated from public YouTube lectures.</p>' +
        '</div>' +
        '<a class="shelf-browse-all-btn" href="/community">' +
          '<span>Browse all courses & roadmaps</span>' +
          '<span class="browse-arrow" aria-hidden="true">→</span>' +
        '</a>' +
      '</div>' +
      '<div class="course-grid fresh-community-grid">' + featured.map(course => courseCard(course, false)).join("") + '</div>' +
    '</section>' : '') +

    (uniqueCourses.length ? '<section class="workspace-lower-section"><div class="section-head"><p class="eyebrow">Your learning</p><h2>Pick up where you left off.</h2></div><div class="course-grid">' + uniqueCourses.map(course => courseCard(course, true)).join("") + '</div></section>' : '') +
  '</main>';

  return appShell(content, "/dashboard");
}

function formatWatchedTime(seconds) {
  const minutes = Math.floor((Number(seconds) || 0) / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours ? hours + "h " + remainingMinutes + "m" : minutes + "m";
}

function calculateDashboardSubtitle(course, completion) {
  if (completion.done) return "Course fully completed! Review notes or explore next steps.";
  const lessons = course.lessons || Object.values(course.lessonsByDay || {}).flat();
  const currentLessonNum = (completion.completed || 0) + 1;
  const currentLesson = lessons.find(l => l.number === currentLessonNum) || lessons[0];
  const currentDayNumber = currentLesson?.dayNumber || 1;
  const dayLessons = lessons.filter(l => l.dayNumber === currentDayNumber);
  const dayCompleted = dayLessons.filter(l => lessonIsComplete(course, l)).length;
  const remainingInDay = Math.max(0, dayLessons.length - dayCompleted);
  return 'Day ' + currentDayNumber + ' · ' + remainingInDay + ' lesson' + (remainingInDay === 1 ? '' : 's') + ' left to meet today’s pace.';
}

function activeLearningDashboard(course, shelf) {
  const stats = state.dashboard?.stats || {};
  const completion = courseCompletion(course);
  const firstName = state.dashboard?.account?.displayName?.trim().split(/\s+/)[0] || (state.session?.displayName?.trim().split(/\s+/)[0] || "Learner");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dateFormatted = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(new Date()).toUpperCase();
  const streak = Number(stats.streakDays) || 0;
  const streakCaption = streak === 0 ? "Complete a lesson to start your streak." : (stats.activeToday
    ? "Today counts! You're on track."
    : "Study 1 lesson today to keep your streak!");
  const quizScore = stats.quizScore === null || stats.quizScore === undefined ? "—" : Number(stats.quizScore) + "%";
  const lessonsThisWeek = Number(stats.lessonsThisWeek) || (Number(stats.completedLessons) || 0);
  const recentCourses = [course, ...shelf.filter(item => item.slug !== course.slug)];
  const courseCards = recentCourses.map(item => courseCard(item, true)).join("");
  const title = calculateDashboardSubtitle(course, completion);
  const isDone = Boolean(completion.done);
  const nextLessonNumber = !isDone && completion.completed < completion.total ? completion.completed + 1 : 1;

  const allLessons = course.lessons || Object.values(course.lessonsByDay || {}).flat();
  const currentLesson = allLessons.find(l => l.number === nextLessonNumber) || allLessons[0];
  const lessonTitle = currentLesson?.title ? currentLesson.title : "Lesson " + nextLessonNumber;
  const currentDay = currentLesson?.dayNumber || 1;
  const totalDays = course.dayCount || Object.keys(course.lessonsByDay || {}).length || 1;
  const percentComplete = completion.total ? Math.round((completion.completed / completion.total) * 100) : 0;
  const dailyMins = currentDailyMinutes();

  const streakIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
  const clockIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  const bookIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="m9 10 2 2 4-4"/></svg>';
  const targetIcon = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>';

  const content = '<main id="main" class="workspace-page dashboard-page dashboard-active-page">' +
    '<header class="dashboard-greeting-header">' +
      '<div class="greeting-left">' +
        '<span class="dashboard-date-kicker">' + dateFormatted + '</span>' +
        '<h1 class="dashboard-heading">' + greeting + ', ' + escapeHTML(firstName) + '.</h1>' +
        '<p class="dashboard-subheading">' + escapeHTML(title) + '</p>' +
      '</div>' +
      '<div class="greeting-badge-wrap">' +
        '<div class="pace-status-pill">' +
          '<span class="pulse-beacon-dot" aria-hidden="true"></span>' +
          '<span><strong>' + streak + 'd streak</strong> · Daily pace: <strong>' + dailyMins + ' min/day</strong></span>' +
        '</div>' +
      '</div>' +
    '</header>' +

    '<section class="dashboard-bento-hero" aria-label="Active learning focus">' +
      '<article class="dashboard-focus-card">' +
        '<div class="focus-card-header">' +
          '<div class="focus-eyebrow-row">' +
            '<span class="focus-kicker">CURRENT FOCUS · DAY ' + currentDay + ' OF ' + totalDays + '</span>' +
            '<span class="focus-status-badge">' + (completion.done ? 'Completed' : 'In Progress') + '</span>' +
          '</div>' +
          '<h2 class="focus-course-title" title="' + escapeHTML(course.title) + '">' + escapeHTML(course.title) + '</h2>' +
          (course.creator ? '<p class="focus-course-creator">By ' + escapeHTML(course.creator) + '</p>' : '') +
        '</div>' +

        '<div class="focus-target-module">' +
          '<div class="focus-target-info">' +
            '<div class="focus-play-circle" aria-hidden="true">' +
              (isDone
                ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
                : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>') +
            '</div>' +
            '<div class="focus-target-text">' +
              (isDone
                ? '<span class="target-sublabel" style="color: var(--color-accent); font-weight: 600;">Course syllabus 100% completed</span>' +
                  '<strong class="target-name">All ' + completion.total + ' lessons completed · review anytime or revisit notes</strong>'
                : '<span class="target-sublabel">Next up · Lesson ' + nextLessonNumber + '</span>' +
                  '<strong class="target-name">' + escapeHTML(lessonTitle) + '</strong>') +
            '</div>' +
          '</div>' +
          '<div class="focus-progress-block">' +
            '<div class="focus-progress-labels">' +
              '<span>' + (isDone ? 'All lessons completed' : completion.completed + ' of ' + completion.total + ' lessons finished') + '</span>' +
              '<strong>' + percentComplete + '%</strong>' +
            '</div>' +
            '<div class="focus-progress-track" role="progressbar" aria-valuenow="' + percentComplete + '" aria-valuemin="0" aria-valuemax="100">' +
              '<span class="focus-progress-fill" style="width: ' + percentComplete + '%;"></span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="focus-actions-row">' +
          (isDone
            ? '<a class="button button-primary focus-primary-cta" href="/courses/' + encodeURIComponent(course.slug) + '/1">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>' +
                '<span>Review course</span>' +
              '</a>'
            : '<a class="button button-primary focus-primary-cta" href="/courses/' + encodeURIComponent(course.slug) + '/' + nextLessonNumber + '">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>' +
                '<span>Continue lesson ' + nextLessonNumber + '</span>' +
              '</a>') +
          '<div class="focus-action-chips">' +
            '<a class="focus-chip" href="/courses/' + encodeURIComponent(course.slug) + '#plan-section">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>' +
              '<span>Syllabus</span>' +
            '</a>' +
            '<a class="focus-chip" href="/notes">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' +
              '<span>Notes</span>' +
            '</a>' +
            '<a class="focus-chip" href="/courses/' + encodeURIComponent(course.slug) + '/' + (isDone ? '1' : nextLessonNumber) + '#quiz">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
              '<span>Quiz</span>' +
            '</a>' +
          '</div>' +
        '</div>' +
      '</article>' +

      '<article class="dashboard-cadence-card">' +
        '<div class="cadence-card-top">' +
          '<span class="cadence-kicker">MOMENTUM & STREAK</span>' +
          '<span class="streak-mini-pill">' + streak + ' ' + (streak === 1 ? 'day' : 'days') + '</span>' +
        '</div>' +
        '<div class="cadence-value-row">' +
          '<strong class="cadence-big-mins">' + dailyMins + '<span class="cadence-unit">m</span></strong>' +
          '<span class="cadence-unit-label">daily study target</span>' +
        '</div>' +
        '<div class="cadence-week-block">' +
          weekTrackerMarkup(stats) +
        '</div>' +
        '<div class="cadence-status-pill ' + (stats.activeToday ? 'is-complete' : 'is-pending') + '">' +
          (stats.activeToday ? '✓ Today counts! Goal achieved' : 'Study 1 lesson today to keep your streak!') +
        '</div>' +
        '<div class="cadence-card-footer">' +
          '<a class="cadence-settings-link" href="/settings">Adjust daily pace in Settings →</a>' +
        '</div>' +
      '</article>' +
    '</section>' +

    '<section class="dashboard-metric-strip ticket-stat-strip" aria-label="Learning momentum and metrics">' +
      dashboardMetricCard(streakIcon, "STREAK", streak + ' ' + (streak === 1 ? 'day' : 'days'), escapeHTML(streakCaption)) +
      dashboardMetricCard(clockIcon, "WATCHED THIS WEEK", formatWatchedTime(stats.watchedSecondsThisWeek), "Video time in the last 7 days.") +
      dashboardMetricCard(bookIcon, "LESSONS THIS WEEK", String(lessonsThisWeek), "Lessons completed in the last 7 days.") +
      dashboardMetricCard(targetIcon, "QUIZ SCORE", escapeHTML(quizScore), Number(stats.quizAttempts) ? stats.quizAttempts + ' quiz attempts' : 'Complete a quiz to see your score.') +
    '</section>' +

    '<section class="dashboard-next-course">' +
      '<div class="builder-card-header">' +
        '<div class="builder-kicker">COURSE STUDIO</div>' +
        '<h2>What do you want to learn next?</h2>' +
        '<p class="builder-desc">Paste any YouTube lecture or playlist URL. We’ll transcribe audio, structure daily modules, and generate practice quizzes.</p>' +
      '</div>' +
      buildCourseForm(true) +
    '</section>' +

    '<section class="dashboard-shelf">' +
      '<div class="dashboard-shelf-heading">' +
        '<div class="shelf-title-wrap">' +
          '<h2>My <em>courses.</em></h2>' +
          '<span class="shelf-count-pill">' + recentCourses.length + ' ' + (recentCourses.length === 1 ? 'course' : 'courses') + '</span>' +
        '</div>' +
        '<a class="shelf-view-all" href="/my-courses">View all</a>' +
      '</div>' +
      '<div class="course-grid">' + courseCards + '</div>' +
    '</section>' +
  '</main>';

  return appShell(content, "/dashboard");
}

function myCoursesPage() {
  if (!state.session) return authPage();
  const data = state.dashboard;
  const mine = [...(data?.enrolledCourses || []), ...(data?.courses || [])];
  const unique = [...new Map(mine.map(course => [course.slug, course])).values()];
  const completedList = unique.filter(c => courseCompletion(c).done);
  const inProgressList = unique.filter(c => !courseCompletion(c).done);

  const toolbar = unique.length ? (
    '<div class="my-courses-toolbar">' +
      '<div class="my-courses-tabs" role="tablist" aria-label="Course status">' +
        '<button type="button" class="my-courses-tab is-active" data-my-course-tab="all">All courses <span class="tab-count">(' + unique.length + ')</span></button>' +
        '<button type="button" class="my-courses-tab" data-my-course-tab="in-progress">In progress <span class="tab-count">(' + inProgressList.length + ')</span></button>' +
        '<button type="button" class="my-courses-tab" data-my-course-tab="completed">Completed <span class="tab-count">(' + completedList.length + ')</span></button>' +
      '</div>' +
      '<div class="my-courses-search-wrap">' +
        '<label class="my-courses-search-label">' +
          '<span class="visually-hidden">Search your courses</span>' +
          '<input type="search" data-my-courses-search placeholder="Search your courses by title or creator…" autocomplete="off">' +
        '</label>' +
      '</div>' +
    '</div>'
  ) : '';

  const emptyState = 
    '<div class="empty-state my-courses-empty-card">' +
      '<div class="studio-landscape-wrap" aria-hidden="true" style="height: 6rem; margin-bottom: -1rem;">' + dashboardLandscapeSvg() + '</div>' +
      '<h2>Your learning shelf is open</h2>' +
      '<p>You haven’t enrolled in any courses yet. Transform a YouTube lecture or playlist in the Course Studio, or discover curated syllabi in The Commons.</p>' +
      '<div class="empty-state-actions" style="display:flex; justify-content:center; gap:0.75rem; margin-top:1rem; flex-wrap:wrap;">' +
        '<a class="button button-primary" href="/new">Build a course</a>' +
        '<a class="button button-quiet" href="/community">Explore Community</a>' +
      '</div>' +
    '</div>';

  const noResults = '<div class="empty-state my-courses-no-results" hidden><p>No courses match your filter or search query.</p></div>';

  const content = '<main id="main" class="workspace-page my-courses-page">' +
    appPageIntro("My courses", "Your learning shelf.", "Courses you joined and private courses you built are kept here.") +
    toolbar +
    (unique.length ? '<div class="course-grid" data-my-courses-grid>' + unique.map(course => courseCard(course, true)).join("") + '</div>' + noResults : emptyState) +
  '</main>';

  return appShell(content, "/my-courses", [{ label: "Workspace", href: "/dashboard" }, { label: "My courses", href: "/my-courses" }]);
}

function renderRoadmapJourneyCard(roadmap, owned) {
  const totalCourses = roadmap.courses?.length || 0;
  const completedCourses = (roadmap.courses || []).filter(c => (c.progressPercent || 0) >= 100).length;
  const progressPercent = totalCourses ? Math.round(completedCourses / totalCourses * 100) : 0;
  const statusLabel = progressPercent === 100 ? 'Completed' : progressPercent > 0 ? 'In progress' : 'Not started';
  const statusClass = progressPercent === 100 ? 'is-completed' : progressPercent > 0 ? 'is-in-progress' : 'is-not-started';
  const stageCount = roadmap.stages?.length || 0;
  const learnerCount = Number(roadmap.learnerCount || 0);

  const stageChips = (roadmap.stages || []).slice(0, 3).map(stage => {
    const count = stage.courses?.length || 0;
    const stageDone = count > 0 && stage.courses.every(c => (c.progressPercent || 0) >= 100);
    return '<div class="milestone-chip' + (stageDone ? ' is-done' : count === 0 ? ' is-empty' : '') + '">' +
      '<span class="milestone-num">' + stage.number + '</span>' +
      '<span class="milestone-title">' + escapeHTML(stage.title) + '</span>' +
      '<span class="milestone-count">' + (count > 0 ? count + (count === 1 ? ' crs' : ' crs') : 'Empty') + '</span>' +
    '</div>';
  }).join("");
  const moreStages = stageCount > 3 ? '<span class="milestone-more">+' + (stageCount - 3) + ' more</span>' : '';

  const deleteAction = owned ? (
    '<button class="roadmap-icon-button roadmap-card-delete-btn" type="button" data-delete-roadmap-trigger="' + escapeHTML(roadmap.id) + '" data-roadmap-name="' + escapeHTML(roadmap.name) + '" aria-label="Delete ' + escapeHTML(roadmap.name) + '" title="Delete roadmap">' +
      trashIconSvg(13) +
    '</button>'
  ) : '<span class="roadmap-enrolled-label">' + tickIconSvg(12, 2.2) + ' Enrolled</span>';

  const ctaText = totalCourses > 0 ? 'Continue path →' : '＋ Add courses →';
  const searchText = [roadmap.name, roadmap.ownerName || '', ...(roadmap.stages || []).map(s => s.title)].join(' ').toLowerCase();

  return '<article class="roadmap-card roadmap-journey-card" data-roadmap-card data-tab-type="' + (owned ? 'created' : 'following') + '" data-search-text="' + escapeHTML(searchText) + '">' +
    '<header class="roadmap-journey-header">' +
      '<div class="roadmap-journey-badges">' +
        '<span class="roadmap-visibility-pill ' + (roadmap.visibility === 'public' ? 'is-public' : 'is-private') + '">' +
          '<span class="visibility-dot" aria-hidden="true"></span>' +
          '<span>' + (roadmap.visibility === 'public' ? 'Public' : 'Private') + '</span>' +
        '</span>' +
        '<span class="roadmap-author-badge">' + (owned ? 'Created by you' : 'By ' + escapeHTML(roadmap.ownerName || 'Learner')) + '</span>' +
      '</div>' +
      '<div class="roadmap-journey-actions">' + deleteAction + '</div>' +
    '</header>' +
    '<div class="roadmap-journey-body">' +
      '<h3 class="roadmap-journey-title">' +
        '<a href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' + escapeHTML(roadmap.name) + '</a>' +
      '</h3>' +
      '<p class="roadmap-journey-meta">' +
        stageCount + (stageCount === 1 ? ' stage' : ' stages') + ' · ' +
        totalCourses + (totalCourses === 1 ? ' course' : ' courses') + ' · ' +
        learnerCount + (learnerCount === 1 ? ' learner' : ' learners') +
      '</p>' +
      '<div class="roadmap-journey-progress-wrap" role="progressbar" aria-valuenow="' + progressPercent + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + escapeHTML(roadmap.name) + ' progress: ' + progressPercent + '%">' +
        '<div class="roadmap-journey-progress-track">' +
          '<span class="roadmap-journey-progress-fill" style="width: ' + progressPercent + '%;"></span>' +
        '</div>' +
        '<div class="roadmap-journey-progress-labels">' +
          '<span class="progress-pct">' + progressPercent + '% complete</span>' +
          '<span class="progress-status ' + statusClass + '">' + statusLabel + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="roadmap-milestone-rail" aria-label="Milestone breakdown">' +
        stageChips + moreStages +
      '</div>' +
    '</div>' +
    '<footer class="roadmap-journey-footer">' +
      '<a class="button button-primary button-small roadmap-journey-btn" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' +
        '<span>' + ctaText + '</span>' +
      '</a>' +
    '</footer>' +
  '</article>';
}

function roadmapsPage() {
  if (!state.session) return authPage();
  const roadmaps = state.dashboard?.roadmaps || [];
  const enrolledRoadmaps = state.dashboard?.enrolledRoadmaps || [];
  const totalCount = roadmaps.length + enrolledRoadmaps.length;
  const activeTab = state.roadmapFilterTab || "all";
  const searchQuery = state.roadmapSearchQuery || "";

  if (totalCount === 0) {
    const zeroContent = 
      '<main id="main" class="workspace-page roadmap-index-page">' +
        '<div class="roadmap-page-header">' +
          appPageIntro("Roadmaps", "Plan what comes next.", "Group courses into stages and follow one learning path at a time.") +
          '<div class="roadmap-header-action">' +
            '<a class="button button-quiet" href="/community?tab=roadmaps">' + globeIconSvg(14) + '<span>Explore Community</span></a>' +
          '</div>' +
        '</div>' +
        '<section class="empty-state roadmaps-empty-card">' +
          '<div class="studio-landscape-wrap" aria-hidden="true" style="height: 6.5rem; margin-bottom: -1rem;">' + dashboardLandscapeSvg() + '</div>' +
          '<h2>Your learning roadmap deck is clear</h2>' +
          '<p>Group YouTube courses into sequential stages to master complex skills step-by-step.</p>' +
          '<form class="roadmap-zero-form" id="roadmap-zero-form">' +
            '<div class="roadmap-input-shell">' +
              '<span class="roadmap-input-icon">' + mapPinIconSvg(15) + '</span>' +
              '<label class="visually-hidden" for="roadmap-zero-name">Roadmap name</label>' +
              '<input id="roadmap-zero-name" name="name" maxlength="100" required placeholder="e.g. Full-Stack AI Engineer, Cloud Architecture…" autocomplete="off">' +
              '<button class="button button-primary" type="submit">Create roadmap</button>' +
            '</div>' +
            '<div class="roadmap-starter-presets">' +
              '<span class="presets-label">Starter suggestions:</span>' +
              '<button type="button" class="roadmap-preset-chip" data-roadmap-preset="Full-Stack Web Development">Full-Stack Web Development</button>' +
              '<button type="button" class="roadmap-preset-chip" data-roadmap-preset="Cloud Infrastructure &amp; DevOps">Cloud Infrastructure &amp; DevOps</button>' +
              '<button type="button" class="roadmap-preset-chip" data-roadmap-preset="AI &amp; LLM Systems">AI &amp; LLM Systems</button>' +
              '<button type="button" class="roadmap-preset-chip" data-roadmap-preset="System Architecture">System Architecture</button>' +
            '</div>' +
          '</form>' +
          '<div class="roadmaps-empty-community-bridge">' +
            '<span>Or explore community learning tracks:</span> ' +
            '<a class="button button-quiet button-small" href="/community?tab=roadmaps">' + globeIconSvg(14) + '<span>Explore Community Roadmaps</span></a>' +
          '</div>' +
        '</section>' +
      '</main>';
    return appShell(zeroContent, "/roadmaps", [{ label: "Workspace", href: "/dashboard" }, { label: "Roadmaps", href: "/roadmaps" }]);
  }

  const creatorDeck = 
    '<section class="roadmap-creator-deck">' +
      '<div class="roadmap-creator-head">' +
        '<div class="roadmap-creator-lead">' +
          '<span class="roadmap-creator-badge">' + mapPinIconSvg(14) + '</span>' +
          '<strong>Start a new learning roadmap</strong>' +
        '</div>' +
        '<span class="roadmap-creator-hint">Group courses into milestones and master skills in sequence</span>' +
      '</div>' +
      '<form class="roadmap-creator-form" id="roadmap-form">' +
        '<div class="roadmap-input-shell">' +
          '<label class="visually-hidden" for="roadmap-name">Roadmap name</label>' +
          '<input id="roadmap-name" name="name" maxlength="100" required placeholder="Name your roadmap (e.g. Distributed Systems, Rust Mastery)…" autocomplete="off">' +
          '<button class="button button-primary" type="submit">＋ Create path</button>' +
        '</div>' +
      '</form>' +
    '</section>';

  const toolbar = 
    '<div class="roadmap-toolbar">' +
      '<div class="roadmap-tabs" role="tablist" aria-label="Roadmap filter">' +
        '<button type="button" class="roadmap-tab' + (activeTab === "all" ? ' is-active' : '') + '" data-roadmap-tab="all" role="tab" aria-selected="' + (activeTab === "all") + '">' +
          'All roadmaps <span class="tab-count">(' + totalCount + ')</span>' +
        '</button>' +
        '<button type="button" class="roadmap-tab' + (activeTab === "created" ? ' is-active' : '') + '" data-roadmap-tab="created" role="tab" aria-selected="' + (activeTab === "created") + '">' +
          'Created by you <span class="tab-count">(' + roadmaps.length + ')</span>' +
        '</button>' +
        (enrolledRoadmaps.length > 0 ? (
          '<button type="button" class="roadmap-tab' + (activeTab === "following" ? ' is-active' : '') + '" data-roadmap-tab="following" role="tab" aria-selected="' + (activeTab === "following") + '">' +
            'Following <span class="tab-count">(' + enrolledRoadmaps.length + ')</span>' +
          '</button>'
        ) : '') +
      '</div>' +
      '<div class="roadmap-search-wrap">' +
        '<label class="visually-hidden" for="roadmap-search">Search roadmaps</label>' +
        '<input type="search" id="roadmap-search" class="roadmap-search-input" data-roadmap-search placeholder="Search roadmaps by title or creator…" autocomplete="off" value="' + escapeHTML(searchQuery) + '">' +
      '</div>' +
    '</div>';

  const cards = roadmaps.map(r => renderRoadmapJourneyCard(r, true))
    .concat(enrolledRoadmaps.map(r => renderRoadmapJourneyCard(r, false)))
    .join("");

  const grid = '<div class="roadmap-journey-grid" data-roadmap-grid>' + cards + '</div>';
  const noResults = '<div class="empty-state roadmaps-no-results" hidden><p>No roadmaps match your search or filter.</p></div>';

  const deleteDialog = 
    '<dialog id="roadmap-delete-index-dialog" class="roadmap-delete-stage-dialog" aria-labelledby="delete-roadmap-dialog-title">' +
      '<form id="roadmap-delete-index-form" method="dialog">' +
        '<div class="dialog-header">' +
          '<h3 id="delete-roadmap-dialog-title">Delete Roadmap</h3>' +
          '<button type="button" class="icon-button dialog-close" data-close-delete-roadmap-dialog aria-label="Close dialog">✕</button>' +
        '</div>' +
        '<input type="hidden" name="deleteRoadmapId" id="delete-roadmap-id-input">' +
        '<div class="roadmap-dialog-body">' +
          '<p id="delete-roadmap-prompt" class="roadmap-delete-prompt">Are you sure you want to delete <strong id="delete-roadmap-name-prompt"></strong>? Its stages will be removed, but your courses will remain safe on your shelf.</p>' +
        '</div>' +
        '<div class="dialog-actions">' +
          '<button type="button" class="button button-quiet" data-close-delete-roadmap-dialog>Cancel</button>' +
          '<button type="submit" class="button button-danger">Delete Roadmap</button>' +
        '</div>' +
      '</form>' +
    '</dialog>';

  const content = 
    '<main id="main" class="workspace-page roadmap-index-page">' +
      '<div class="roadmap-page-header">' +
        appPageIntro("Roadmaps", "Plan what comes next.", "Group courses into stages and follow one learning path at a time.") +
        '<div class="roadmap-header-action">' +
          '<a class="button button-quiet" href="/community?tab=roadmaps">' + globeIconSvg(14) + '<span>Explore Community</span></a>' +
        '</div>' +
      '</div>' +
      creatorDeck +
      toolbar +
      grid +
      noResults +
      deleteDialog +
    '</main>';

  return appShell(content, "/roadmaps", [{ label: "Workspace", href: "/dashboard" }, { label: "Roadmaps", href: "/roadmaps" }]);
}

function roadmapStagePayload(roadmap) {
  return (roadmap?.stages || []).map(stage => ({
    title: stage.title,
    courseSlugs: (stage.courses || []).map(course => course.slug)
  }));
}

function roadmapCourseRow(course, editing) {
  const thumbnail = course.thumbnailUrl || (course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : '');
  const image = thumbnail ? '<img src="' + escapeHTML(thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span>' + escapeHTML((course.title || 'C').slice(0, 1).toUpperCase()) + '</span>';
  const title = course.canView
    ? '<a href="/courses/' + encodeURIComponent(course.slug) + '">' + escapeHTML(course.title) + '</a>'
    : '<span class="roadmap-private-course-title">' + escapeHTML(course.title) + '</span>';
  const progress = '<span class="roadmap-course-percent">' + (course.progressPercent || 0) + '%</span>';
  return '<article class="roadmap-course-row"><span class="roadmap-course-thumb">' + image + '</span><span class="roadmap-course-copy">' + title + '<small>' + escapeHTML(course.creator || 'Course creator') + ' · ' + escapeHTML(course.duration || '') + (course.canView ? '' : ' · Private course') + '</small></span>' + progress + (editing ? '<button class="roadmap-remove-course" type="button" data-roadmap-remove-course="' + escapeHTML(course.slug) + '" aria-label="Remove ' + escapeHTML(course.title) + '">×</button>' : '') + '</article>';
}

function communityCourseCard(course) {
  const thumbnail = course.thumbnailUrl || (course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : '');
  const image = thumbnail
    ? '<img src="' + escapeHTML(thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer">'
    : '<span class="community-card-placeholder">' + escapeHTML((course.title || 'C').slice(0, 1).toUpperCase()) + '</span>';
  const creator = course.sharedBy || (course.isGenerated ? course.creator : 'CourseIt');
  const durationBadge = course.duration ? '<span class="community-badge-duration">' + escapeHTML(course.duration) + '</span>' : '';
  const lessonsBadge = course.lessonCount ? '<span class="community-badge-lessons">' + course.lessonCount + ' lessons</span>' : '';
  const action = course.isEnrolled
    ? '<a class="button button-primary button-small community-card-btn" href="/courses/' + encodeURIComponent(course.slug) + '">' + (course.isOwner ? 'Your course' : 'Continue learning') + '</a>'
    : '<a class="button button-secondary button-small community-card-btn" href="/courses/' + encodeURIComponent(course.slug) + '">Preview course</a>';
  const learnerCount = Number(course.learnerCount ?? course.learners ?? 0);

  return '<article class="community-course-card' + (course.isEnrolled ? ' is-enrolled' : '') + '" data-community-card data-search-text="' + escapeHTML([course.title, creator, course.creator].join(' ').toLowerCase()) + '">' +
    '<a class="community-course-media" href="/courses/' + encodeURIComponent(course.slug) + '">' +
      '<div class="community-course-image">' + image + '</div>' +
      '<div class="community-media-badges">' + durationBadge + lessonsBadge + '</div>' +
    '</a>' +
    '<div class="community-course-body">' +
      '<div class="community-course-header">' +
        '<a class="community-course-title-link" href="/courses/' + encodeURIComponent(course.slug) + '">' +
          '<h3>' + escapeHTML(course.title) + '</h3>' +
        '</a>' +
        '<p class="community-course-creator">by ' + escapeHTML(course.creator || 'Video creator') + '</p>' +
      '</div>' +
      '<div class="community-ticket-footer">' +
        '<span class="community-ticket-kicker">Added by ' + escapeHTML(creator) + '</span>' +
        '<span class="community-ticket-learners">' + learnerCount + (learnerCount === 1 ? ' learner' : ' learners') + '</span>' +
      '</div>' +
      '<div class="community-card-action">' + action + '</div>' +
    '</div>' +
  '</article>';
}

function communityRoadmapCard(roadmap) {
  const coursesInRoadmap = roadmap.courses || [];
  const thumbs = coursesInRoadmap.slice(0, 4).map(course => {
    const source = course.thumbnailUrl || (course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : '');
    return source ? '<img src="' + escapeHTML(source) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span>' + escapeHTML((course.title || 'C').slice(0, 1)) + '</span>';
  }).join('');
  const completed = coursesInRoadmap.filter(course => (course.progressPercent || 0) >= 100).length;
  const progress = roadmap.isEnrolled ? Math.round(completed / Math.max(1, coursesInRoadmap.length) * 100) : 0;
  const learnerCount = Number(roadmap.learnerCount || 0);

  return '<article class="community-roadmap-card' + (roadmap.isEnrolled ? ' is-enrolled' : '') + '" data-community-card data-search-text="' + escapeHTML([roadmap.name, roadmap.ownerName, ...coursesInRoadmap.map(course => course.title)].join(' ').toLowerCase()) + '">' +
    '<a class="community-roadmap-media" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' +
      '<div class="community-roadmap-collage">' + (thumbs || '<span class="community-roadmap-empty">▱</span>') + '</div>' +
      '<div class="community-media-badges">' +
        '<span class="community-badge-lessons">' + roadmap.stages.length + (roadmap.stages.length === 1 ? ' stage' : ' stages') + '</span>' +
        '<span class="community-badge-duration">' + coursesInRoadmap.length + (coursesInRoadmap.length === 1 ? ' course' : ' courses') + '</span>' +
      '</div>' +
    '</a>' +
    '<div class="community-roadmap-body">' +
      '<div class="community-roadmap-header">' +
        '<a class="community-roadmap-title-link" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' +
          '<h3>' + escapeHTML(roadmap.name) + '</h3>' +
        '</a>' +
        '<p class="community-roadmap-creator">Curated by ' + escapeHTML(roadmap.ownerName || 'CourseIt learner') + '</p>' +
      '</div>' +
      (roadmap.isEnrolled ? '<div class="community-roadmap-progress"><span>Your progress</span><strong>' + progress + '%</strong><i><span style="width:' + progress + '%"></span></i></div>' : '') +
      '<div class="community-ticket-footer">' +
        '<span class="community-ticket-kicker">' + learnerCount + (learnerCount === 1 ? ' learner following' : ' learners following') + '</span>' +
        '<a class="button button-quiet button-small" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' + (roadmap.isEnrolled ? 'Continue →' : 'Explore →') + '</a>' +
      '</div>' +
    '</div>' +
  '</article>';
}

function roadmapDetailPage(roadmap, error = "") {
  if (state.roadmapLoading) {
    const loading = '<main id="main" class="roadmap-detail-page"><p class="empty-state">Opening roadmap…</p></main>';
    return state.session ? appShell(loading, "/roadmaps") : header() + loading + footer();
  }
  if (!roadmap) {
    const missing = '<main id="main" class="roadmap-detail-page"><a class="roadmap-back-link" href="' + (state.session ? '/roadmaps' : '/community?tab=roadmaps') + '">← ' + (state.session ? 'All roadmaps' : 'Community roadmaps') + '</a><section class="empty-state"><h1>Roadmap unavailable</h1><p>' + escapeHTML(error || "This roadmap is private or could not be found.") + '</p>' + (!state.session ? '<a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(location.pathname + location.search) + '">Sign in</a>' : '') + '</section></main>';
    return state.session ? appShell(missing, "/roadmaps") : header() + missing + footer();
  }
  const owner = roadmap.isOwner;
  const editing = owner && state.roadmapEditing;
  const totalCourses = roadmap.courses.length;
  const completedCourses = roadmap.courses.filter(course => course.progressPercent >= 100).length;
  const progressPercent = totalCourses ? Math.round(completedCourses / totalCourses * 100) : 0;
  const creators = [...new Set(roadmap.courses.map(course => course.creator).filter(Boolean))];
  const shelfCourses = (state.dashboard?.courses || []).concat(state.dashboard?.enrolledCourses || []);
  const availableShelf = shelfCourses.filter(c => !roadmap.courses.some(rc => rc.slug === c.slug));
  const shelfOptions = availableShelf.map(c => '<option value="' + escapeHTML(c.slug) + '">' + escapeHTML(c.title) + '</option>').join("");
  const stages = roadmap.stages.map(stage => {
    const done = stage.courses.length > 0 && stage.courses.every(course => course.progressPercent >= 100);
    const stageActions = owner ? '<div class="roadmap-stage-buttons"><button class="roadmap-icon-button" type="button" data-roadmap-stage-edit="' + stage.number + '" aria-label="Rename ' + escapeHTML(stage.title) + '" title="Rename stage">' + editIconSvg(13) + '</button><button class="roadmap-icon-button roadmap-delete-btn" type="button" data-roadmap-stage-delete="' + stage.number + '" aria-label="Delete ' + escapeHTML(stage.title) + '" title="Delete stage">' + trashIconSvg(13) + '</button></div>' : '';
    const courses = stage.courses.map(course => roadmapCourseRow(course, owner)).join("");
    const emptyForLearner = '<p class="roadmap-stage-empty">No courses scheduled in this stage yet.</p>';
    const emptyForOwner = '<div class="roadmap-stage-empty-guidance">' +
      '<span class="roadmap-stage-empty-icon">' + mapPinIconSvg(15) + '</span>' +
      '<div class="roadmap-stage-empty-text">' +
        '<strong>Stage ' + stage.number + ' is currently empty</strong>' +
        '<p>Add your first course below to establish this milestone in your roadmap.</p>' +
      '</div>' +
    '</div>';
    const coursesContent = courses || (owner ? emptyForOwner : emptyForLearner);
    const addForm = owner ? (
      '<form class="roadmap-add-course-form" data-roadmap-add-form data-roadmap-id="' + escapeHTML(roadmap.id) + '" data-stage-number="' + stage.number + '">' +
        '<div class="roadmap-add-box">' +
          '<div class="roadmap-add-box-head">' +
            '<div class="roadmap-add-box-title">' +
              '<span class="roadmap-add-plus-badge">＋</span>' +
              '<strong>Add course to Stage ' + stage.number + '</strong>' +
            '</div>' +
            '<span class="roadmap-add-box-hint">Add from your enrolled library or import any YouTube video/playlist</span>' +
          '</div>' +
          '<div class="roadmap-add-channels">' +
            (shelfOptions ? (
              '<div class="roadmap-add-channel roadmap-channel-shelf">' +
                '<label class="roadmap-channel-label" for="roadmap-shelf-' + stage.number + '">' +
                  '<span class="channel-icon">' + bookIconSvg(14) + '</span>' +
                  '<span>From your course library</span>' +
                '</label>' +
                '<div class="roadmap-channel-row">' +
                  '<div class="roadmap-custom-select-wrap">' +
                    '<select id="roadmap-shelf-' + stage.number + '" name="shelfSlug" class="roadmap-shelf-select">' +
                      '<option value="">Choose an existing course…</option>' +
                      shelfOptions +
                    '</select>' +
                    '<span class="roadmap-select-chevron" aria-hidden="true">▾</span>' +
                  '</div>' +
                  '<button class="button button-primary roadmap-channel-btn" type="submit" data-submit-type="shelf">Add course</button>' +
                '</div>' +
              '</div>' +
              '<div class="roadmap-channels-separator" aria-hidden="true">' +
                '<span class="separator-line"></span>' +
                '<span class="separator-badge">OR IMPORT WITH LINK</span>' +
                '<span class="separator-line"></span>' +
              '</div>'
            ) : '') +
            '<div class="roadmap-add-channel roadmap-channel-url">' +
              '<label class="roadmap-channel-label" for="roadmap-course-' + stage.number + '">' +
                '<span class="channel-icon">' + linkIconSvg(14) + '</span>' +
                '<span>Import YouTube course or playlist</span>' +
              '</label>' +
              '<div class="roadmap-channel-row">' +
                '<div class="roadmap-custom-input-wrap">' +
                  '<input id="roadmap-course-' + stage.number + '" name="url" type="url" maxlength="2048" placeholder="https://youtube.com/watch?v=... or playlist URL" class="roadmap-url-input">' +
                '</div>' +
                '<button class="button button-primary roadmap-channel-btn" type="submit" data-submit-type="url">Build &amp; add</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<p class="roadmap-add-error" data-roadmap-build-error hidden role="alert"></p>' +
        '</div>' +
      '</form>'
    ) : '';
    return '<section class="roadmap-stage-card">' +
      '<header class="roadmap-stage-header">' +
        '<div class="roadmap-stage-title-wrap">' +
          '<span class="roadmap-stage-number">' + stage.number + '</span>' +
          '<div class="roadmap-stage-heading">' +
            '<h2>' + escapeHTML(stage.title) + '</h2>' +
            '<p>' + stage.courses.length + (stage.courses.length === 1 ? ' course' : ' courses') + (done ? ' · finished' : '') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="roadmap-stage-actions">' +
          '<span class="roadmap-stage-status' + (done ? ' is-done' : !stage.courses.length ? ' is-empty' : ' is-in-progress') + '">' + (done ? tickIconSvg(11, 2.2) + ' Done' : stage.courses.length ? 'In progress' : 'No courses yet') + '</span>' +
          stageActions +
        '</div>' +
      '</header>' +
      '<div class="roadmap-stage-courses">' + coursesContent + '</div>' + addForm +
    '</section>';
  }).join("");
  const nameControl = editing ? (
    '<form class="roadmap-rename-form" id="roadmap-name-form">' +
      '<div class="roadmap-rename-input-wrap">' +
        '<label class="visually-hidden" for="roadmap-name-edit">Roadmap name</label>' +
        '<input id="roadmap-name-edit" class="roadmap-rename-input" name="name" maxlength="100" required value="' + escapeHTML(roadmap.name) + '" autofocus>' +
      '</div>' +
      '<div class="roadmap-rename-actions">' +
        '<button class="button button-primary roadmap-rename-save-btn" type="submit">Save name</button>' +
        '<button class="button button-quiet roadmap-rename-cancel-btn" type="button" data-roadmap-rename-cancel>Cancel</button>' +
      '</div>' +
    '</form>'
  ) : '';
  const copyRoadmapLink = roadmap.visibility === 'public' ? '<button class="button button-quiet roadmap-action-share-btn" type="button" data-roadmap-share><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span>Share link</span></button>' : '';
  const editButton = '<button class="button ' + (editing ? 'button-primary' : 'button-quiet') + ' roadmap-action-edit-btn" type="button" data-roadmap-edit>' +
    (editing ? tickIconSvg(13, 2.2) + '<span>Done editing</span>' : editIconSvg(13) + '<span>Edit roadmap</span>') +
  '</button>';
  const actions = '<div class="roadmap-detail-actions">' + (owner
    ? (roadmap.visibility === 'public'
      ? copyRoadmapLink + '<button class="button button-quiet button-small" type="button" data-roadmap-visibility="private">Remove from community</button>'
      : '<button class="button button-primary roadmap-action-community-btn" type="button" data-roadmap-community-share><span class="community-icon">' + globeIconSvg(14) + '</span><span>Share in community</span></button>') + editButton
    : copyRoadmapLink + (!state.session ? '<a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(location.pathname + location.search) + '">Sign in to enroll</a>' : !roadmap.isEnrolled ? '<button class="button button-primary" type="button" data-enroll-roadmap="' + escapeHTML(roadmap.id) + '">＋ Enroll in roadmap</button>' : '<span class="roadmap-enrolled-label">' + tickIconSvg(12, 2.2) + ' Enrolled</span>')) + '</div>';
  const creatorsMarkup = creators.length ? (
    '<ul class="roadmap-creators-list">' +
      creators.map(creator => '<li><span class="roadmap-creator-avatar">' + renderAvatarMarkup(creator, "sm") + '</span><span class="roadmap-creator-name">' + escapeHTML(creator) + '</span></li>').join('') +
    '</ul>'
  ) : (
    '<div class="roadmap-aside-empty"><span class="roadmap-aside-empty-icon">' + usersIconSvg(16) + '</span><p>Course creators will appear here automatically as you add courses.</p></div>'
  );
  const learnersMarkup = roadmap.learners?.length ? (
    '<ul class="roadmap-learners-list">' +
      roadmap.learners.map(learner => '<li><span class="roadmap-learner-avatar">' + renderAvatarMarkup(learner, "sm") + '</span><span class="roadmap-learner-name">' + escapeHTML(learner.displayName || 'Learner') + '</span></li>').join('') +
    '</ul>'
  ) : (
    '<div class="roadmap-aside-empty"><span class="roadmap-aside-empty-icon">' + sproutIconSvg(16) + '</span><p>' + (roadmap.isEnrolled || owner ? 'No other learners following this path yet. Share it with your community!' : 'Enroll to join learners following this roadmap.') + '</p></div>'
  );
  const enrollHint = state.session && !owner && !roadmap.isEnrolled ? '<article class="roadmap-enroll-card"><strong>Follow this learning path</strong><p>Enrolling adds its public courses to your learning shelf and tracks your progress here.</p><button class="button button-primary" type="button" data-enroll-roadmap="' + escapeHTML(roadmap.id) + '">Enroll in roadmap</button></article>' : '';
  const stageAction = owner ? (
    '<button class="add-roadmap-stage" type="button" data-roadmap-add-stage>' +
      '<span class="add-stage-circle" aria-hidden="true">' +
        '<span class="add-stage-plus">＋</span>' +
      '</span>' +
      '<div class="add-stage-text">' +
        '<strong>Add Stage ' + (roadmap.stages.length + 1) + '</strong>' +
        '<small>Create the next learning milestone in this roadmap</small>' +
      '</div>' +
    '</button>'
  ) : '';
  const stageDialogs = owner ? (
    '<dialog id="roadmap-stage-dialog" class="roadmap-stage-dialog" aria-labelledby="stage-dialog-title">' +
      '<form id="roadmap-stage-form" method="dialog">' +
        '<div class="dialog-header">' +
          '<h3 id="stage-dialog-title">Rename Stage</h3>' +
          '<button type="button" class="icon-button dialog-close" data-close-stage-dialog aria-label="Close dialog">✕</button>' +
        '</div>' +
        '<input type="hidden" name="stageNumber" id="stage-number-input">' +
        '<div class="roadmap-dialog-body">' +
          '<label for="stage-title-input" class="roadmap-dialog-label">Stage Title</label>' +
          '<input type="text" id="stage-title-input" name="stageTitle" maxlength="100" required class="roadmap-dialog-input" placeholder="e.g. Core Foundations">' +
          '<p class="roadmap-dialog-hint">Name this milestone clearly to describe what learners will master.</p>' +
        '</div>' +
        '<div class="dialog-actions">' +
          '<button type="button" class="button button-quiet" data-close-stage-dialog>Cancel</button>' +
          '<button type="submit" class="button button-primary">Save Stage</button>' +
        '</div>' +
      '</form>' +
    '</dialog>' +
    '<dialog id="roadmap-delete-stage-dialog" class="roadmap-delete-stage-dialog" aria-labelledby="delete-stage-dialog-title">' +
      '<form id="roadmap-delete-stage-form" method="dialog">' +
        '<div class="dialog-header">' +
          '<h3 id="delete-stage-dialog-title">Delete Stage</h3>' +
          '<button type="button" class="icon-button dialog-close" data-close-delete-stage-dialog aria-label="Close dialog">✕</button>' +
        '</div>' +
        '<input type="hidden" name="deleteStageNumber" id="delete-stage-number-input">' +
        '<div class="roadmap-dialog-body">' +
          '<p id="delete-stage-prompt" class="roadmap-delete-prompt">Are you sure you want to delete this stage? Its courses will move to the nearest remaining stage.</p>' +
        '</div>' +
        '<div class="dialog-actions">' +
          '<button type="button" class="button button-quiet" data-close-delete-stage-dialog>Cancel</button>' +
          '<button type="submit" class="button button-danger">Delete Stage</button>' +
        '</div>' +
      '</form>' +
    '</dialog>'
  ) : '';
  const detail = '<main id="main" class="roadmap-detail-page">' +
    '<div class="roadmap-topbar">' +
      '<a class="roadmap-back-link" href="' + (state.session ? '/roadmaps' : '/community?tab=roadmaps') + '">' +
        '<svg class="roadmap-back-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>' +
        '<span>' + (state.session ? 'All roadmaps' : 'Community roadmaps') + '</span>' +
      '</a>' +
    '</div>' +
    '<div class="roadmap-title-row">' +
      '<div class="roadmap-title-main">' +
        '<div class="roadmap-meta-bar">' +
          '<span class="roadmap-type-tag">Roadmap</span>' +
          '<span class="roadmap-meta-dot" aria-hidden="true">/</span>' +
          '<span class="roadmap-author-badge">' + (owner ? 'Created by you' : 'By ' + escapeHTML(roadmap.ownerName || 'A Learner')) + '</span>' +
          '<span class="roadmap-visibility-pill ' + (roadmap.visibility === 'public' ? 'is-public' : 'is-private') + '">' +
            '<span class="visibility-dot" aria-hidden="true"></span>' +
            '<span>' + (roadmap.visibility === 'public' ? 'Public' : 'Private') + '</span>' +
          '</span>' +
        '</div>' +
        (nameControl || '<h1>' + escapeHTML(roadmap.name) + '</h1>') +
      '</div>' +
      actions +
    '</div>' +
    '<div class="roadmap-detail-grid">' +
      '<section class="roadmap-stages">' + stages + stageAction + '</section>' +
      '<aside class="roadmap-aside">' +
        enrollHint +
        '<article class="roadmap-progress-ticket">' +
          '<div class="roadmap-ticket-header">' +
            '<span class="roadmap-ticket-kicker">ROADMAP PROGRESS</span>' +
            '<span class="roadmap-ticket-status-pill">' + (progressPercent === 100 ? 'Completed' : progressPercent > 0 ? 'In progress' : 'Not started') + '</span>' +
          '</div>' +
          '<div class="roadmap-ticket-hero">' +
            '<strong class="roadmap-ticket-pct">' + progressPercent + '%</strong>' +
            '<span class="roadmap-ticket-meta">' + completedCourses + ' of ' + totalCourses + (totalCourses === 1 ? ' course' : ' courses') + ' finished</span>' +
          '</div>' +
          '<div class="roadmap-ticket-progress-track" aria-hidden="true">' +
            '<span class="roadmap-ticket-progress-fill" style="width: ' + progressPercent + '%;"></span>' +
          '</div>' +
          '<div class="roadmap-ticket-footer">' +
            '<span class="roadmap-ticket-stat"><span>Stages</span><b>' + roadmap.stages.length + '</b></span>' +
            '<span class="roadmap-ticket-divider"></span>' +
            '<span class="roadmap-ticket-stat"><span>Total Courses</span><b>' + totalCourses + '</b></span>' +
          '</div>' +
        '</article>' +
        '<article class="roadmap-aside-card roadmap-creators-card">' +
          '<div class="roadmap-aside-head">' +
            '<div class="roadmap-aside-title"><span class="roadmap-aside-icon">' + creatorIconSvg(15) + '</span><h2>Creators</h2></div>' +
            '<span class="roadmap-count-badge">' + creators.length + '</span>' +
          '</div>' +
          creatorsMarkup +
        '</article>' +
        '<article class="roadmap-aside-card roadmap-learners-card">' +
          '<div class="roadmap-aside-head">' +
            '<div class="roadmap-aside-title"><span class="roadmap-aside-icon">' + capIconSvg(15) + '</span><h2>Learners</h2></div>' +
            '<span class="roadmap-count-badge">' + Number(roadmap.learnerCount || 0) + '</span>' +
          '</div>' +
          learnersMarkup +
        '</article>' +
        (!state.session ? '<article class="roadmap-signin-card"><p>Sign in to enroll, save course progress, take quizzes, and add notes.</p><a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(location.pathname + location.search) + '">Sign in to learn</a></article>' : '') +
      '</aside>' +
    '</div>' +
    stageDialogs +
  '</main>';
  const breadcrumbs = [
    { label: "Workspace", href: "/dashboard" },
    { label: "Roadmaps", href: "/roadmaps" },
    { label: roadmap.name, href: "/roadmaps/" + roadmap.id }
  ];
  return state.session ? appShell(detail, "/roadmaps", breadcrumbs) : header() + detail + footer();
}

function notesPage() {
  if (!state.session) return authPage();
  const notes = state.allNotes || [];
  const uniqueCourses = [];
  const courseSeen = new Set();
  for (const n of notes) {
    if (n.courseSlug && !courseSeen.has(n.courseSlug)) {
      courseSeen.add(n.courseSlug);
      uniqueCourses.push({ slug: n.courseSlug, title: n.courseTitle || n.courseSlug });
    }
  }

  const courseSelectOptions = uniqueCourses.map(c => '<option value="' + escapeHTML(c.slug) + '">' + escapeHTML(c.title) + '</option>').join("");

  const toolbar = notes.length ? (
    '<div class="notes-toolbar-card">' +
      '<div class="notes-filter-wrap">' +
        '<label class="notes-select-field">' +
          '<span class="visually-hidden">Filter by course</span>' +
          '<select data-notes-course-filter aria-label="Filter notes by course">' +
            '<option value="">All courses (' + notes.length + ' notes)</option>' +
            courseSelectOptions +
          '</select>' +
        '</label>' +
      '</div>' +
      '<div class="notes-search-wrap">' +
        '<label class="notes-search-field">' +
          '<span class="visually-hidden">Search notes</span>' +
          '<input type="search" data-notes-search placeholder="Search notes text…" autocomplete="off">' +
        '</label>' +
      '</div>' +
    '</div>'
  ) : '';

  const markup = notes.map(note => {
    const mins = Math.floor(note.videoSecond / 60);
    const secs = String(note.videoSecond % 60).padStart(2, "0");
    const formattedTime = mins + ':' + secs;
    return '<article class="all-note-card" data-note-card data-course-slug="' + escapeHTML(note.courseSlug || '') + '" data-note-body="' + escapeHTML((note.body || '') + ' ' + (note.courseTitle || '') + ' ' + (note.lessonTitle || '')) + '">' +
      '<div class="note-card-main">' +
        '<div class="note-card-header">' +
          '<a class="note-course-link" href="/courses/' + encodeURIComponent(note.courseSlug) + '/' + note.lessonNumber + '">' +
            '<span class="note-course-tag">' + escapeHTML(note.courseTitle || 'Course') + '</span>' +
            '<span class="note-lesson-title">Lesson ' + note.lessonNumber + ' · ' + escapeHTML(note.lessonTitle || '') + '</span>' +
          '</a>' +
          '<a class="note-timestamp-chip" href="/courses/' + encodeURIComponent(note.courseSlug) + '/' + note.lessonNumber + '?t=' + note.videoSecond + '" title="Seek video to ' + formattedTime + '">' +
            '▶ ' + formattedTime +
          '</a>' +
        '</div>' +
        '<p class="note-card-body">' + escapeHTML(note.body) + '</p>' +
      '</div>' +
      '<button class="icon-button note-delete-btn" type="button" data-delete-note="' + escapeHTML(note.id) + '" aria-label="Delete note" title="Delete note">×</button>' +
    '</article>';
  }).join("");

  const emptyState = 
    '<div class="empty-state notes-empty-card">' +
      '<div class="studio-landscape-wrap" aria-hidden="true" style="height: 6rem; margin-bottom: -1rem;">' + dashboardLandscapeSvg() + '</div>' +
      '<h2>Your notebook is empty</h2>' +
      '<p>Capture insights and code snippets while watching any video lesson. Every note automatically records your playback timestamp so you can jump back with one click.</p>' +
      '<div class="empty-state-actions" style="display:flex; justify-content:center; gap:0.75rem; margin-top:1rem;">' +
        '<a class="button button-primary" href="/dashboard">Go to Dashboard</a>' +
      '</div>' +
    '</div>';

  const noResults = '<div class="empty-state notes-no-results" hidden><p>No notes match your course filter or search query.</p></div>';

  const content = '<main id="main" class="workspace-page notes-page">' +
    appPageIntro("Notes", "Your notes, in one place.", "Your saved notes are private to your account.") +
    toolbar +
    (notes.length ? '<div class="all-notes-list" data-notes-list>' + markup + '</div>' + noResults : emptyState) +
  '</main>';

  return appShell(content, "/notes", [{ label: "Workspace", href: "/dashboard" }, { label: "Notes", href: "/notes" }]);
}

const CANONICAL_STEPS = [
  { id: "validate", label: "Source" },
  { id: "metadata", label: "Metadata" },
  { id: "captions", label: "Transcripts" },
  { id: "lessons", label: "Lessons" },
  { id: "reading", label: "Reading" },
  { id: "save", label: "Save" }
];

function extractYouTubeId(url) {
  if (!url) return null;
  const match = String(url).match(/(?:v=|youtu\.be\/|embed\/|playlist\?list=)([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function resolveJobThumbnail(item) {
  if (item.course?.thumbnailUrl) return item.course.thumbnailUrl;
  const videoId = item.course?.videoId || extractYouTubeId(item.sourceUrl);
  if (videoId) return 'https://i.ytimg.com/vi/' + encodeURIComponent(videoId) + '/mqdefault.jpg';
  return null;
}

function humanizeJobError(rawError) {
  const err = String(rawError || "").trim();
  if (!err) return { summary: "An unexpected error occurred during course generation.", technical: "" };
  if (err.includes("reading 'length'") || err.includes("transcripts") || err.includes("caption")) {
    return {
      summary: "YouTube closed captions were restricted or unavailable for this video.",
      suggestion: "Try retrying in Studio with AI transcription fallback enabled.",
      technical: err
    };
  }
  if (err.includes("quota") || err.includes("429") || err.includes("rate limit")) {
    return {
      summary: "YouTube API quota or generation rate limit reached.",
      suggestion: "Wait a few moments or retry during off-peak hours.",
      technical: err
    };
  }
  if (err.includes("private") || err.includes("unavailable") || err.includes("not found")) {
    return {
      summary: "The YouTube video or playlist is private, age-restricted, or removed.",
      suggestion: "Check the source link and confirm public access.",
      technical: err
    };
  }
  return {
    summary: err.length > 120 ? err.slice(0, 120) + "…" : err,
    suggestion: "Review the pipeline diagnostic trace below for details.",
    technical: err
  };
}

function renderMicroStepper(item) {
  const stepsMap = new Map((item.steps || []).map(s => [s.id, s]));
  const isFailed = item.status === "failed";
  const isCompleted = item.status === "completed";

  let activeStepLabel = isCompleted ? "All 6 pipeline steps completed" : (item.status === "queued" ? "Queued in studio…" : "Processing…");

  const dotsHtml = CANONICAL_STEPS.map((stepDef, idx) => {
    const s = stepsMap.get(stepDef.id);
    let dotState = "is-queued";
    if (isCompleted || s?.status === "completed") {
      dotState = "is-done";
    } else if (s?.status === "running") {
      dotState = "is-active";
      activeStepLabel = s.label || stepDef.label;
    } else if (s?.status === "failed" || (isFailed && (!s || s.status === "running"))) {
      dotState = "is-failed";
      activeStepLabel = "Failed at: " + (s?.label || stepDef.label);
    }

    const lineHtml = idx < CANONICAL_STEPS.length - 1
      ? '<span class="stepper-line' + (dotState === "is-done" ? " is-done" : dotState === "is-active" ? " is-active" : "") + '"></span>'
      : "";
    return '<span class="stepper-dot ' + dotState + '" title="' + escapeHTML(stepDef.label + (s?.detail ? ': ' + s.detail : '')) + '"></span>' + lineHtml;
  }).join("");

  return (
    '<div class="inbox-micro-stepper" aria-label="Pipeline progress">' +
      '<div class="stepper-dots">' + dotsHtml + '</div>' +
      '<span class="stepper-label">' + escapeHTML(activeStepLabel) + '</span>' +
    '</div>'
  );
}

function inboxCard(item) {
  state.inboxOpenDetails ||= new Set();
  const isCompleted = item.status === "completed";
  const isRunning = item.status === "running";
  const isQueued = item.status === "queued";
  const isFailed = item.status === "failed";
  const percent = calculateProgress(item);

  let badgeMarkup = "";
  if (isCompleted) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-completed"><span class="badge-icon">✓</span> Ready to Learn</span>';
  } else if (isRunning) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-running"><span class="inbox-beacon" aria-hidden="true"></span> Transforming (' + percent + '%)</span>';
  } else if (isQueued) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-queued"><span class="inbox-beacon" aria-hidden="true"></span> Queued</span>';
  } else if (isFailed) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-failed"><span class="badge-icon">⚠</span> Needs Attention</span>';
  }

  const titleText = item.course?.title || item.sourceMeta?.title || (item.sourceUrl ? "Course from YouTube" : "Course build");
  const titleLink = item.course?.slug
    ? '<a href="/courses/' + encodeURIComponent(item.course.slug) + '">' + escapeHTML(titleText) + '</a>'
    : '<span class="inbox-card-plain-title">' + escapeHTML(titleText) + '</span>';

  const metaParts = [];
  if (item.updatedAt || item.createdAt) metaParts.push(formatRelativeTime(item.updatedAt || item.createdAt));
  if (item.course?.lessonCount) metaParts.push(item.course.lessonCount + ' lessons');
  if (item.course?.duration) metaParts.push(item.course.duration);
  if (item.providerMode) metaParts.push(escapeHTML(item.providerMode));

  const thumbUrl = resolveJobThumbnail(item);
  const thumbMarkup = thumbUrl
    ? '<div class="inbox-card-thumb"><img src="' + escapeHTML(thumbUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="inbox-thumb-duration">' + escapeHTML(item.course?.duration || "Video") + '</span></div>'
    : '<div class="inbox-card-thumb is-fallback"><div class="inbox-thumb-placeholder" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg></div></div>';

  let actionMarkup = "";
  if (isCompleted && item.course?.slug) {
    actionMarkup = '<a class="button button-primary button-small inbox-action-btn" href="/courses/' + encodeURIComponent(item.course.slug) + '">Study Now →</a>';
  } else if (isRunning || isQueued) {
    actionMarkup = '<a class="button button-quiet button-small inbox-action-btn" href="/new">View Live Studio →</a>';
  } else if (isFailed) {
    actionMarkup = 
      '<div class="inbox-failed-actions">' +
        '<a class="button button-primary button-small inbox-action-btn" href="/new?url=' + encodeURIComponent(item.sourceUrl || "") + '">Retry in Studio ↻</a>' +
        '<button type="button" class="button button-quiet button-small inbox-dismiss-btn" data-dismiss-job="' + escapeHTML(item.id) + '" title="Dismiss build from ledger">Dismiss ×</button>' +
      '</div>';
  }

  const isDrawerOpen = state.inboxOpenDetails.has(item.id);
  const err = humanizeJobError(item.error);

  let stepsTimelineHtml = "";
  if (item.steps && item.steps.length > 0) {
    stepsTimelineHtml = item.steps.map((step, sIdx) => {
      const stepDone = step.status === "completed";
      const stepActive = step.status === "running";
      const stepFail = step.status === "failed";
      const icon = stepDone ? "✓" : stepActive ? "⏳" : stepFail ? "✕" : "○";
      return (
        '<li class="inbox-timeline-item inbox-step-' + escapeHTML(step.status) + '">' +
          '<span class="timeline-bullet" aria-hidden="true">' + icon + '</span>' +
          '<div class="timeline-text">' +
            '<strong>Step ' + (sIdx + 1) + ': ' + escapeHTML(step.label) + '</strong>' +
            (step.detail ? '<small>' + escapeHTML(step.detail) + '</small>' : '') +
          '</div>' +
        '</li>'
      );
    }).join("");
  }

  const diagnosticDrawerMarkup = 
    '<div class="inbox-diagnostic-drawer" id="inbox-diag-' + escapeHTML(item.id) + '"' + (isDrawerOpen ? '' : ' hidden') + '>' +
      (isFailed ? 
        '<div class="inbox-human-error">' +
          '<div class="error-msg-row"><strong>Cause:</strong> ' + escapeHTML(err.summary) + '</div>' +
          (err.suggestion ? '<div class="error-suggest-row"><strong>Suggested action:</strong> ' + escapeHTML(err.suggestion) + '</div>' : '') +
          (err.technical ? '<details class="inbox-tech-details"><summary>View technical diagnostic log</summary><pre><code>' + escapeHTML(err.technical) + '</code></pre></details>' : '') +
        '</div>' : '') +
      '<div class="inbox-timeline-header">Pipeline Trace (' + (item.steps?.length || 0) + ' steps)</div>' +
      '<ol class="inbox-step-timeline">' + stepsTimelineHtml + '</ol>' +
    '</div>';

  return (
    '<article class="inbox-card inbox-card-' + escapeHTML(item.status) + '" id="inbox-item-' + escapeHTML(item.id) + '" data-job-status="' + escapeHTML(item.status) + '">' +
      '<div class="inbox-card-main">' +
        thumbMarkup +
        '<div class="inbox-card-body">' +
          '<div class="inbox-card-row-top">' +
            '<h2 class="inbox-card-title">' + titleLink + '</h2>' +
            badgeMarkup +
          '</div>' +
          '<div class="inbox-card-meta">' + metaParts.map(p => '<span>' + p + '</span>').join(' <span class="meta-dot">·</span> ') + '</div>' +
          renderMicroStepper(item) +
        '</div>' +
        '<div class="inbox-card-side-actions">' +
          actionMarkup +
          '<button type="button" class="inbox-toggle-diag-btn' + (isDrawerOpen ? ' is-open' : '') + '" data-toggle-diag="' + escapeHTML(item.id) + '" aria-expanded="' + (isDrawerOpen ? 'true' : 'false') + '" aria-controls="inbox-diag-' + escapeHTML(item.id) + '">' +
            '<span>' + (isDrawerOpen ? 'Hide Trace' : 'Diagnostics') + '</span>' +
            '<svg class="diag-chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6l4 4 4-4"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      diagnosticDrawerMarkup +
    '</article>'
  );
}

function inboxEmptyState(filter) {
  if (filter === "running") {
    return '<div class="inbox-empty-card"><h2>No builds in progress</h2><p>Your queued and active transformations will show live progress here.</p><a class="button button-primary button-small" href="/new">Build a new course →</a></div>';
  }
  if (filter === "failed") {
    return '<div class="inbox-empty-card"><h2>No failed builds</h2><p>All your course generations completed cleanly with zero errors.</p></div>';
  }
  if (filter === "completed") {
    return '<div class="inbox-empty-card"><h2>No completed courses yet</h2><p>Turn your favorite YouTube playlists into structured study courses.</p><a class="button button-primary button-small" href="/new">Build your first course →</a></div>';
  }
  return '<div class="inbox-empty-card"><div class="studio-landscape-wrap" aria-hidden="true" style="height: 6rem; margin-bottom: -1rem;">' + dashboardLandscapeSvg() + '</div><h2>Your studio ledger is clear</h2><p>Paste a YouTube lecture or playlist in the Course Studio. We’ll transcribe the audio, structure daily study passes, and track generation progress right here.</p><a class="button button-primary" href="/new">Build your first course →</a></div>';
}

function inboxPage() {
  if (!state.session) return authPage();
  const items = state.inbox || [];
  const urlFilter = typeof location !== "undefined" ? (new URLSearchParams(location.search).get("filter") || "all") : "all";
  const activeFilter = ["all", "running", "completed", "failed"].includes(urlFilter) ? urlFilter : "all";

  const totalCount = items.length;
  const runningCount = items.filter(i => i.status === "running" || i.status === "queued").length;
  const completedCount = items.filter(i => i.status === "completed").length;
  const failedCount = items.filter(i => i.status === "failed").length;

  const filteredItems = items.filter(item => matchesFilter(item, activeFilter));

  const filterTab = (id, label, count) => 
    '<button type="button" class="inbox-filter-tab' + (activeFilter === id ? ' is-active' : '') + '" data-inbox-filter="' + id + '" role="tab" aria-selected="' + (activeFilter === id ? 'true' : 'false') + '">' + label + ' <span class="tab-count">(' + count + ')</span></button>';

  const clearFailedBtn = failedCount > 0
    ? '<button type="button" class="button button-quiet button-small inbox-clear-failed-btn" data-clear-failed-jobs title="Permanently delete all failed jobs from ledger">Clear Failed Builds (' + failedCount + ')</button>'
    : '';

  const content = 
    '<main id="main" class="workspace-page inbox-page">' +
      '<div class="inbox-header">' +
        '<div class="inbox-header-top">' +
          '<div class="inbox-title-group">' +
            '<span class="welcome-pill">Studio Ledger</span>' +
            '<h1>Build Activity & <em>Transformations.</em></h1>' +
            '<p>Track real-time YouTube transcript parsing, AI lesson synthesis, and completed study plans.</p>' +
          '</div>' +
          (clearFailedBtn ? '<div class="inbox-header-actions">' + clearFailedBtn + '</div>' : '') +
        '</div>' +
        '<div class="inbox-metric-strip" role="region" aria-label="Build activity statistics">' +
          '<div class="metric-pill"><strong>' + totalCount + '</strong> Total Builds</div>' +
          '<div class="metric-pill' + (runningCount > 0 ? ' is-active-metric' : '') + '"><span class="inbox-beacon" aria-hidden="true"></span><strong>' + runningCount + '</strong> In Progress</div>' +
          '<div class="metric-pill"><span class="metric-icon metric-icon-done">✓</span><strong>' + completedCount + '</strong> Ready to Learn</div>' +
          '<div class="metric-pill' + (failedCount > 0 ? ' is-failed-metric' : '') + '"><span class="metric-icon metric-icon-warn">⚠</span><strong>' + failedCount + '</strong> Needs Attention</div>' +
        '</div>' +
      '</div>' +
      '<nav class="inbox-filter-bar" role="tablist" aria-label="Build status filters">' +
        filterTab("all", "All Activity", totalCount) +
        filterTab("running", "In Progress", runningCount) +
        filterTab("completed", "Ready to Learn", completedCount) +
        filterTab("failed", "Needs Attention", failedCount) +
      '</nav>' +
      '<div class="inbox-ledger-list" id="inbox-ledger-list" aria-live="polite">' +
        (filteredItems.length ? filteredItems.map(inboxCard).join("") : inboxEmptyState(activeFilter)) +
      '</div>' +
    '</main>';
  return appShell(content, "/inbox", [{ label: "Workspace", href: "/dashboard" }, { label: "Inbox", href: "/inbox" }]);
}


function renderConsistencyHeatmap(stats, weeksCount = 52) {
  const heatmap = stats?.activityHeatmap || {};
  const today = new Date();
  const dayOfWeek = (today.getDay() + 6) % 7; // 0=Mon ... 6=Sun
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + (6 - dayOfWeek)); // End on Sunday of current week
  
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - (weeksCount * 7 - 1));
  
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const days = [];
  const cur = new Date(startDate);
  
  // Track month positions per week column
  const weekStartMonths = [];
  let lastMonth = -1;
  let lastCol = -10;

  for (let w = 0; w < weeksCount; w++) {
    let monthLabelForWeek = null;
    for (let d = 0; d < 7; d++) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const dt = String(cur.getDate()).padStart(2, '0');
      const dateStr = y + "-" + m + "-" + dt;
      const count = heatmap[dateStr] || 0;
      
      let level = 0;
      if (count >= 6) level = 3;
      else if (count >= 3) level = 2;
      else if (count >= 1) level = 1;
      
      const dayDate = cur.getDate();
      const dayMonth = cur.getMonth();
      if ((dayDate >= 1 && dayDate <= 7) && dayMonth !== lastMonth && (w - lastCol >= 3)) {
        monthLabelForWeek = monthNames[dayMonth];
        lastMonth = dayMonth;
        lastCol = w;
      }

      days.push({
        date: dateStr,
        displayDate: cur.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        count: count,
        level: level,
        isFuture: cur > today
      });
      cur.setDate(cur.getDate() + 1);
    }
    weekStartMonths.push(monthLabelForWeek);
  }

  // Generate cells markup (7 rows x weeksCount columns)
  const cellsMarkup = days.map(d => {
    return '<div class="heatmap-cell level-' + (d.isFuture ? '0 is-future' : d.level) + '" ' +
      'data-heatmap-cell ' +
      'data-date="' + d.date + '" ' +
      'data-display="' + d.displayDate + '" ' +
      'data-count="' + d.count + '" ' +
      'aria-label="' + d.displayDate + ': ' + d.count + ' study activities">' +
    '</div>';
  }).join("");

  // Generate month labels precisely positioned by percentage directly under week columns
  const monthsRowMarkup = weekStartMonths.reduce((acc, m, idx) => {
    if (m) {
      const leftPct = ((idx / weeksCount) * 100).toFixed(2);
      acc.push('<span class="heatmap-month-label" style="left: ' + leftPct + '%;">' + m + '</span>');
    }
    return acc;
  }, []).join("");

  return '<div class="heatmap-scroll-wrap">' +
    '<div class="heatmap-inner" style="--heatmap-cols: ' + weeksCount + ';">' +
      '<div class="heatmap-grid" role="img" aria-label="Study activity heatmap across ' + weeksCount + ' weeks">' +
        cellsMarkup +
      '</div>' +
      '<div class="heatmap-months-row">' + monthsRowMarkup + '</div>' +
    '</div>' +
  '</div>';
}

function profilePage() {
  if (!state.session) {
    location.assign("/login?callbackUrl=/profile");
    return "";
  }

  const account = state.dashboard?.account || state.session.user || {};
  const stats = state.dashboard?.stats || {};
  const enrolledCourses = state.dashboard?.enrolledCourses || [];
  const roadmaps = state.dashboard?.enrolledRoadmaps || state.dashboard?.roadmaps || [];
  const completedCount = Number(state.dashboard?.completedLessons) || 0;
  const noteCount = Number(state.dashboard?.noteCount) || 0;
  const streak = Number(stats.streakDays) || 0;
  const bestStreak = Number(stats.bestStreakDays) || streak;
  const activeDays = Number(stats.activeDaysCount) || (streak > 0 ? streak : 1);
  const totalContributions = Number(stats.totalContributions) || (completedCount + (Number(stats.quizAttempts) || 0));
  const quizAttempts = Number(stats.quizAttempts) || 0;
  const quizScore = Number(stats.quizScore) || 0;
  const watchedSecs = Number(stats.watchedSecondsThisWeek) || 0;
  const studyMinsThisWeek = Math.round(watchedSecs / 60);

  const name = account.displayName || account.name || "Learner";
  const initial = name.charAt(0).toUpperCase();
  const email = account.email || "learner@courseit.app";
  const joinDate = account.createdAt ? new Date(account.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "Nov 2026";
  const dailyMins = currentDailyMinutes();

  let resumeHref = "/#courses";
  if (enrolledCourses.length > 0) {
    const activeCourse = enrolledCourses.find(c => (c.progress?.completed || 0) < (c.lessonCount || 1)) || enrolledCourses[0];
    const nextLessonNum = Math.min((activeCourse.lessonCount || 1), (activeCourse.progress?.completed || 0) + 1);
    resumeHref = "/courses/" + encodeURIComponent(activeCourse.slug) + "/" + nextLessonNum;
  }

  const breadcrumbs = [
    { label: "Workspace", href: "/dashboard" },
    { label: "Profile", href: "/profile" }
  ];

  const content = '<main id="main" class="workspace-page profile-page-container">' +
    '<!-- Profile Hero Card -->' +
    '<section class="profile-hero-card">' +
      '<div class="profile-hero-top">' +
        '<div class="profile-hero-main">' +
          '<div class="profile-avatar-wrap">' +
            '<div class="profile-avatar-large" aria-hidden="true">' + renderAvatarMarkup(account, "xl", "profile-hero-avatar-img") + '</div>' +
            '<span class="profile-avatar-status" title="Active Learner"></span>' +
          '</div>' +
          '<div class="profile-hero-details">' +
            '<div class="profile-hero-name-row">' +
              '<h1 class="profile-hero-name">' + escapeHTML(name) + '</h1>' +
              '<span class="profile-tier-badge">Learner · Free Access</span>' +
            '</div>' +
            '<p class="profile-meta">' +
              '<span class="profile-meta-email">' + escapeHTML(email) + '</span>' +
              '<span class="profile-meta-sep">·</span>' +
              '<span>Member since ' + joinDate + '</span>' +
            '</p>' +
          '</div>' +
        '</div>' +
        '<div class="profile-hero-actions">' +
          '<a class="button button-quiet button-small" href="/settings">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' +
            '<span>Settings &amp; Pace</span>' +
          '</a>' +
          '<a class="button button-primary button-small" href="/new">Build Course</a>' +
        '</div>' +
      '</div>' +
      '<div class="profile-badges-row profile-hero-metrics">' +
        '<span class="profile-badge-pill">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>' +
          '<span><strong>' + completedCount + ' ' + (completedCount === 1 ? 'lesson' : 'lessons') + '</strong> completed</span>' +
        '</span>' +
        '<span class="profile-badge-pill">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>' +
          '<span><strong>' + quizAttempts + '</strong> ' + (quizAttempts === 1 ? 'quiz' : 'quizzes') + (quizScore ? ' (' + quizScore + '%)' : '') + '</span>' +
        '</span>' +
        '<span class="profile-badge-pill">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' +
          '<span><strong>' + noteCount + '</strong> ' + (noteCount === 1 ? 'note' : 'notes') + '</span>' +
        '</span>' +
        '<span class="profile-badge-pill">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
          '<span><strong>' + studyMinsThisWeek + 'm</strong> this week</span>' +
        '</span>' +
        '<span class="profile-badge-pill">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>' +
          '<span>Goal: <strong>' + dailyMins + ' min/day</strong></span>' +
        '</span>' +
        '<span class="profile-badge-pill is-streak">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M12 23c-4.97 0-9-3.8-9-8.5C3 9.4 6.7 4.9 9.3 2.5c.4-.4 1-.2 1.2.3.8 1.9 2 4.1 3.5 5.2.4.3 1 .1 1.1-.4.4-1.8.8-3.6 1.4-4.8.2-.4.8-.5 1.1-.2 2.8 2.6 5.5 7.1 5.5 11.9 0 4.7-4.03 8.5-9 8.5zm0-15c-1.5 1.5-2.5 3.4-2.8 5.4-.1.7.5 1.3 1.2 1.2 1.3-.2 2.6.2 3.5 1.1.5.5 1.4.1 1.4-.6 0-2.3-1.3-5.2-3.3-7.1z"/></svg>' +
          '<span>Streak: <strong>' + streak + ' ' + (streak === 1 ? 'day' : 'days') + '</strong> (Best: ' + bestStreak + ')</span>' +
        '</span>' +
      '</div>' +
    '</section>' +

    '<!-- 12-Month Consistency Heatmap Card -->' +
    '<section class="consistency-card" aria-label="Consistency activity heatmap">' +
      '<div class="consistency-header">' +
        '<div class="consistency-kicker-wrap">' +
          '<span class="consistency-kicker">CONSISTENCY ACTIVITY</span>' +
          '<span class="consistency-subtitle">Daily study sessions, completed lessons & quiz practices</span>' +
        '</div>' +
        '<div class="consistency-header-right">' +
          '<div class="consistency-platform-badge">' +
            '<span class="pulse-dot" aria-hidden="true"></span>' +
            '<span>CourseIt Studio Connected</span>' +
          '</div>' +
          '<select class="consistency-select" id="consistency-range-select" aria-label="Select consistency timeframe">' +
            '<option value="52" selected>12 Months</option>' +
            '<option value="26">6 Months</option>' +
            '<option value="13">3 Months</option>' +
          '</select>' +
        '</div>' +
      '</div>' +

      '<div class="consistency-filters">' +
        '<button type="button" class="consistency-chip is-active" data-consistency-filter="all">All Activity</button>' +
        '<button type="button" class="consistency-chip" data-consistency-filter="courseit">' +
          '<span class="chip-platform-dot"></span>CourseIt Studio' +
        '</button>' +
      '</div>' +

      '<!-- Heatmap Grid Container -->' +
      '<div id="consistency-heatmap-container">' +
        renderConsistencyHeatmap(stats, 52) +
      '</div>' +

      '<!-- Bottom Metrics Strip -->' +
      '<div class="consistency-stats-strip">' +
        '<div class="consistency-stat-item">' +
          '<strong class="consistency-stat-num">' + totalContributions + '</strong>' +
          '<span class="consistency-stat-label consistency-stat-label-range">Contributions · 12 mos</span>' +
        '</div>' +
        '<div class="consistency-stat-item">' +
          '<strong class="consistency-stat-num">' + activeDays + '</strong>' +
          '<span class="consistency-stat-label">Active days</span>' +
        '</div>' +
        '<div class="consistency-stat-item">' +
          '<strong class="consistency-stat-num">' + bestStreak + '</strong>' +
          '<span class="consistency-stat-label">Best streak</span>' +
        '</div>' +
        '<div class="consistency-stat-item">' +
          '<strong class="consistency-stat-num">' + completedCount + '</strong>' +
          '<span class="consistency-stat-label">Lessons completed</span>' +
        '</div>' +
        '<div class="consistency-legend">' +
          '<span>Less</span>' +
          '<span class="legend-cell level-0" title="0 activities"></span>' +
          '<span class="legend-cell level-1" title="1-2 activities"></span>' +
          '<span class="legend-cell level-2" title="3-5 activities"></span>' +
          '<span class="legend-cell level-3" title="6+ activities"></span>' +
          '<span>More</span>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<!-- 7-Day Momentum Streak Bento Card -->' +
    '<section class="profile-momentum-section">' +
      '<div class="profile-momentum-card card">' +
        '<div class="momentum-grid">' +
          '<!-- Left Hero Column: Streak Showcase & CTA -->' +
          '<div class="momentum-hero-panel">' +
            '<div class="momentum-hero-badge">' +
              '<div class="momentum-flame-wrap">' +
                '<svg class="momentum-flame-svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 23c-4.97 0-9-3.8-9-8.5C3 9.4 6.7 4.9 9.3 2.5c.4-.4 1-.2 1.2.3.8 1.9 2 4.1 3.5 5.2.4.3 1 .1 1.1-.4.4-1.8.8-3.6 1.4-4.8.2-.4.8-.5 1.1-.2 2.8 2.6 5.5 7.1 5.5 11.9 0 4.7-4.03 8.5-9 8.5zm0-15c-1.5 1.5-2.5 3.4-2.8 5.4-.1.7.5 1.3 1.2 1.2 1.3-.2 2.6.2 3.5 1.1.5.5 1.4.1 1.4-.6 0-2.3-1.3-5.2-3.3-7.1z"/></svg>' +
              '</div>' +
              '<div class="momentum-hero-meta">' +
                '<strong class="momentum-hero-num">' + streak + '</strong>' +
                '<span class="momentum-hero-unit">' + (streak === 1 ? 'DAY STREAK' : 'DAYS STREAK') + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="momentum-hero-body">' +
              '<span class="momentum-hero-best">Personal best: <strong>' + bestStreak + ' ' + (bestStreak === 1 ? 'day' : 'days') + '</strong></span>' +
              '<p class="momentum-hero-prompt">' +
                (stats.activeToday
                  ? '✓ <strong>Streak protected for today!</strong> Daily habit complete.'
                  : 'Study <strong>1 lesson today</strong> to keep your streak burning!') +
              '</p>' +
            '</div>' +
            '<a class="button ' + (stats.activeToday ? 'button-secondary' : 'button-primary') + ' button-small momentum-hero-cta" href="' + resumeHref + '">' +
              (stats.activeToday ? 'Keep Learning →' : 'Resume Lesson →') +
            '</a>' +
          '</div>' +

          '<!-- Right Panel: The 7-Day Ribbon -->' +
          '<div class="momentum-tracker-panel">' +
            '<div class="momentum-panel-header">' +
              '<div class="momentum-panel-title-row">' +
                '<h3 class="momentum-panel-title">7-Day Momentum Tracker</h3>' +
                '<span class="momentum-status-tag ' + (stats.activeToday ? 'is-complete' : 'is-pending') + '">' +
                  (stats.activeToday ? 'Goal Achieved Today' : 'Today Pending') +
                '</span>' +
              '</div>' +
              '<p class="momentum-panel-desc">Daily consistency unlocks long-term retention. Complete at least one lesson each day.</p>' +
            '</div>' +
            '<div class="momentum-ribbon-wrap">' +
              weekTrackerMarkup(stats) +
            '</div>' +
            '<div class="momentum-panel-footer">' +
              '<span class="momentum-footer-stat">' +
                '<span class="momentum-dot-active" aria-hidden="true"></span>' +
                'Daily pace target: <strong>' + dailyMins + ' min/day</strong>' +
              '</span>' +
              '<span class="momentum-footer-sep" aria-hidden="true">·</span>' +
              '<span class="momentum-footer-stat">Watched this week: <strong>' + studyMinsThisWeek + 'm</strong></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<!-- Enrolled Courses Shelf -->' +
    '<section class="profile-shelf-section">' +
      '<div class="shelf-header">' +
        '<h2>My Learning Shelf</h2>' +
        '<span class="shelf-count">' + enrolledCourses.length + ' ' + (enrolledCourses.length === 1 ? 'course' : 'courses') + '</span>' +
      '</div>' +
      (enrolledCourses.length ?
        '<div class="course-grid">' + enrolledCourses.map(c => courseCard(c, true)).join("") + '</div>' :
        '<div class="empty-shelf-card"><p>No enrolled courses yet.</p><a class="button button-primary button-small" href="/#courses">Browse Starter Catalog</a></div>') +
    '</section>' +

    '<!-- Followed Roadmaps Shelf -->' +
    (roadmaps.length ?
      '<section class="profile-shelf-section">' +
        '<div class="shelf-header">' +
          '<h2>My Followed Roadmaps</h2>' +
          '<span class="shelf-count">' + roadmaps.length + ' ' + (roadmaps.length === 1 ? 'path' : 'paths') + '</span>' +
        '</div>' +
        '<div class="roadmap-grid">' + roadmaps.map(r => roadmapCard(r)).join("") + '</div>' +
      '</section>' : '') +
  '</main>';

  return appShell(content, "/profile", breadcrumbs);
}

function settingsPage() {
  if (!state.session) return authPage();
  const data = state.dashboard;
  const account = data?.account || state.session || {};
  const emailStatus = new URLSearchParams(location.search).get("email");
  const dailyMinutes = Number(account.dailyMinutes) || currentDailyMinutes();
  const dailyChoices = [15, 30, 45, 60, 90];
  const customPace = !dailyChoices.includes(dailyMinutes);

  // Weekly cadence projection calculations
  const weeklyHours = ((dailyMinutes * 7) / 60).toFixed(1);
  let tierName = "Steady Momentum";
  let tierSub = "~7–10 lessons / week";
  if (dailyMinutes < 30) {
    tierName = "Gentle Pace";
    tierSub = "~3–5 lessons / week";
  } else if (dailyMinutes <= 45) {
    tierName = "Steady Momentum";
    tierSub = "~7–10 lessons / week";
  } else if (dailyMinutes <= 75) {
    tierName = "Accelerated Track";
    tierSub = "~12–15 lessons / week";
  } else {
    tierName = "Intense Sprint";
    tierSub = "~18+ lessons / week";
  }

  // Anchor Navigation
  const anchorNav = '<nav class="settings-anchor-nav" role="navigation" aria-label="Settings section anchors">' +
    '<a class="settings-anchor-pill" href="#section-avatar">' + sparkleIconSvg(13) + '<span>Avatar Studio</span></a>' +
    '<a class="settings-anchor-pill" href="#section-cadence">' + clockIconSvg(13) + '<span>Study Cadence</span></a>' +
    '<a class="settings-anchor-pill" href="#section-quota">' + chartBarIconSvg(13) + '<span>Quota & Plan</span></a>' +
    '<a class="settings-anchor-pill" href="#section-notifications">' + bellIconSvg(13) + '<span>Notifications</span></a>' +
    '<a class="settings-anchor-pill" href="#section-account">' + userShieldIconSvg(13) + '<span>Account Profile</span></a>' +
  '</nav>';

  // Tier 1 - Card A: Daily Learning Pace
  const paceOptions = dailyChoices.map(minutes =>
    '<label class="pace-choice' + (dailyMinutes === minutes ? ' is-selected' : '') + '">' +
      '<input type="radio" name="minutesPerDay" value="' + minutes + '"' + (dailyMinutes === minutes ? ' checked' : '') + '>' +
      '<span>' + minutes + ' min</span>' +
    '</label>'
  ).join("");

  const paceMarkup = '<section class="settings-card settings-span-7" id="section-cadence">' +
    '<div class="settings-card-head">' +
      '<span class="settings-card-kicker">STUDY CADENCE</span>' +
      '<h2>Daily learning time</h2>' +
      '<p>Every course without its own pace follows this setting. Study plans and milestones adjust automatically.</p>' +
    '</div>' +
    '<form id="daily-pace-form" class="daily-pace-card-inner" data-current-minutes="' + dailyMinutes + '">' +
      '<div class="cadence-weekly-projection" id="cadence-weekly-projection" aria-live="polite">' +
        '<div class="projection-metric">' +
          '<strong class="projection-hours" id="projection-hours">' + weeklyHours + ' hrs / week</strong>' +
          '<span class="projection-sub">Estimated commitment</span>' +
        '</div>' +
        '<div class="projection-divider" aria-hidden="true"></div>' +
        '<div class="projection-tier">' +
          '<span class="projection-tier-name" id="projection-tier-name">' + tierName + '</span>' +
          '<span class="projection-tier-sub" id="projection-tier-sub">' + tierSub + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="pace-choice-list" role="radiogroup" aria-label="Minutes per day choices">' +
        '<label class="pace-choice' + (customPace ? ' is-selected' : '') + '">' +
          '<input type="radio" name="minutesPerDay" value="custom"' + (customPace ? ' checked' : '') + '>' +
          '<span>Custom</span>' +
        '</label>' +
        paceOptions +
      '</div>' +
      '<div class="custom-pace-field"' + (customPace ? '' : ' hidden') + '>' +
        '<label for="custom-daily-minutes"><strong>Custom minutes / day</strong><span>(5 to 480 min)</span></label>' +
        '<input id="custom-daily-minutes" name="customMinutes" type="number" min="5" max="480" step="1" value="' + dailyMinutes + '"' + (customPace ? '' : ' disabled') + '>' +
      '</div>' +
      '<div class="daily-pace-save-row">' +
        '<span class="daily-pace-current-hint">Configured: <strong>' + dailyMinutes + ' min / day</strong></span>' +
        '<button class="button button-primary" id="save-daily-pace" type="submit" disabled>Save changes</button>' +
      '</div>' +
    '</form>' +
  '</section>';

  // Tier 1 - Card B: Studio Quota & Plan
  const usage = data?.buildUsage;
  let quotaContent = '';
  if (usage) {
    const buildsUsed = Number(usage.buildsUsed) || 0;
    const buildsLimit = Number(usage.buildsLimit) || 5;
    const videoHoursUsed = Number(usage.videoHoursUsed) || 0;
    const videoHoursLimit = Number(usage.videoHoursLimit) || 30;
    const videoPct = Math.min(100, Math.round((videoHoursUsed / videoHoursLimit) * 100));

    let pipsHtml = '';
    const maxPips = Math.min(buildsLimit, 10);
    for (let i = 1; i <= maxPips; i++) {
      pipsHtml += '<span class="usage-build-pip' + (i <= buildsUsed ? ' is-used' : '') + '"></span>';
    }

    quotaContent = '<div class="quota-meters-wrap">' +
      '<div class="quota-meter-item">' +
        '<div class="quota-meter-header">' +
          '<span>Video processed (rolling 30 days)</span>' +
          '<strong>' + videoHoursUsed + 'h <span class="usage-value-limit">/ ' + videoHoursLimit + 'h</span></strong>' +
        '</div>' +
        '<div class="usage-progress-bar" role="progressbar" aria-valuenow="' + videoHoursUsed + '" aria-valuemin="0" aria-valuemax="' + videoHoursLimit + '" aria-label="Video hours processed">' +
          '<span class="usage-progress-fill" style="width: ' + videoPct + '%;"></span>' +
        '</div>' +
      '</div>' +
      '<div class="quota-meter-item">' +
        '<div class="quota-meter-header">' +
          '<span>Monthly AI course builds</span>' +
          '<strong>' + buildsUsed + ' <span class="usage-value-limit">/ ' + buildsLimit + ' used</span></strong>' +
        '</div>' +
        '<div class="usage-build-pips" aria-label="' + buildsUsed + ' of ' + buildsLimit + ' builds used">' + pipsHtml + '</div>' +
      '</div>' +
      '<div class="quota-foot-note">' +
        '<small>Max per course: <strong>' + (usage.perCourseHoursLimit || 10) + ' hours</strong> · 30-day fair-use window</small>' +
      '</div>' +
    '</div>';
  } else {
    quotaContent = '<p class="empty-state">Usage telemetry will appear once your first course build completes.</p>';
  }

  const accessMarkup = '<section class="settings-card settings-plan-card settings-span-5" id="section-quota">' +
    '<div class="settings-card-head">' +
      '<span class="settings-card-kicker">STUDIO QUOTA</span>' +
      '<h2>Fair-Use Plan</h2>' +
      '<p>Generous quotas for local course generation and transcript ingestion.</p>' +
    '</div>' +
    '<div class="plan-guarantee-pill">' +
      '<span class="plan-badge-icon">' + sparkleIconSvg(14) + '</span>' +
      '<span>100% Free & Open Access · Zero Billing</span>' +
    '</div>' +
    quotaContent +
    '<div class="plan-footer-note">' +
      '<small>CourseIt is free software. No payments, invoices, or subscriptions required.</small>' +
    '</div>' +
  '</section>';

  // Tier 2 - Card C: Email & Notifications
  const emailNotice = emailStatus === "verified"
    ? '<div class="settings-notice notice-success">Email verified. Account messages can now reach you.</div>'
    : emailStatus === "expired"
      ? '<div class="settings-notice notice-warning">Verification link expired. Request a new one below.</div>'
      : '';

  const emailMarkup = '<section class="settings-card settings-email-card settings-span-6" id="section-notifications">' +
    '<div class="settings-card-head">' +
      '<span class="settings-card-kicker">COMMUNICATION</span>' +
      '<h2>Email & Notifications</h2>' +
      '<p>Manage email preferences and account alerts.</p>' +
    '</div>' +
    emailNotice +
    '<div class="settings-pref-row">' +
      '<div class="settings-pref-info">' +
        '<strong>Product announcements & feature news</strong>' +
        '<p>Occasional notes about new synthesis models and study tools.</p>' +
        '<small>Critical account and security notices are always delivered.</small>' +
      '</div>' +
      '<label class="setting-switch" for="email-announcements">' +
        '<span class="visually-hidden">Receive announcements and product news</span>' +
        '<input id="email-announcements" type="checkbox" role="switch" aria-checked="' + (account.emailAnnouncements !== false) + '"' + (account.emailAnnouncements !== false ? ' checked' : '') + '>' +
        '<span class="setting-switch-track"><span class="setting-switch-thumb"></span></span>' +
      '</label>' +
    '</div>' +
    '<div class="settings-verification-bar">' +
      '<span class="verification-status-pill ' + (account.emailVerified ? 'is-verified' : 'is-unverified') + '">' +
        (account.emailVerified ? tickIconSvg(11, 2.4, "verification-tick-svg") + '<span>Verified email</span>' : '<span class="status-dot is-optional"></span><span>Unverified email</span>') +
      '</span>' +
      (!account.emailVerified && account.email ? '<button class="button button-quiet button-sm" type="button" data-resend-verification>Resend verification link</button>' : '') +
    '</div>' +
  '</section>';

  // Tier 2 - Personalization: Avatar Studio
  let cachedAvatar = null;
  try { cachedAvatar = localStorage.getItem("courseit-user-avatar"); } catch {}
  const currentAvatarVal = String(account.avatarUrl || cachedAvatar || "");
  let currentArchetypeName = "Procedural Vector";
  let currentArchetypeKicker = "Algorithmic Identity";
  if (currentAvatarVal.startsWith("preset:")) {
    const p = getPresetArchetype(currentAvatarVal.slice(7));
    if (p) {
      currentArchetypeName = p.name;
      currentArchetypeKicker = p.kicker;
    }
  } else if (currentAvatarVal.startsWith("monogram:")) {
    currentArchetypeName = "Classic Monogram";
    currentArchetypeKicker = "Serif Typography";
  } else if (currentAvatarVal.startsWith("https://") || currentAvatarVal.startsWith("data:image/")) {
    currentArchetypeName = "Custom Photo";
    currentArchetypeKicker = "Personal Upload";
  }

  const categoryFilter = state.avatarCategory || "all";
  const categoryTabs = AVATAR_CATEGORIES.map(cat =>
    '<button class="avatar-category-tab' + (categoryFilter === cat.id ? ' is-active' : '') + '" type="button" data-avatar-cat="' + cat.id + '">' +
      escapeHTML(cat.label) +
    '</button>'
  ).join("");

  const filteredPresets = categoryFilter === "all"
    ? PRESET_ARCHETYPES
    : PRESET_ARCHETYPES.filter(p => p.category === categoryFilter);

  const presetCards = filteredPresets.map(preset => {
    const isActive = currentAvatarVal === ("preset:" + preset.id);
    const previewSrc = resolveAvatarSrc("preset:" + preset.id, "Learner", { lod: "micro" });
    return '<button class="avatar-preset-card' + (isActive ? ' is-active' : '') + '" type="button" data-avatar-preset="' + preset.id + '" title="' + escapeHTML(preset.name) + '">' +
      '<div class="preset-thumb-wrap">' +
        '<img src="' + escapeHTML(previewSrc) + '" alt="' + escapeHTML(preset.name) + '" loading="lazy">' +
      '</div>' +
      '<strong class="preset-name">' + escapeHTML(preset.name) + '</strong>' +
      '<span class="preset-kicker">' + escapeHTML(preset.kicker) + '</span>' +
    '</button>';
  }).join("");

  const avatarMarkup = '<section class="settings-card settings-span-12" id="section-avatar">' +
    '<div class="settings-card-head">' +
      '<span class="settings-card-kicker">PERSONALIZATION</span>' +
      '<h2>Avatar Studio</h2>' +
      '<p>Choose a curated archetype, roll a fresh procedural vector, or customize your avatar identity across CourseIt.</p>' +
    '</div>' +
    '<div class="avatar-studio-layout">' +
      '<div class="avatar-studio-showcase">' +
        '<div class="avatar-showcase-ring">' +
          renderAvatarMarkup(account, "2xl", "avatar-studio-preview-img") +
        '</div>' +
        '<div class="avatar-showcase-meta">' +
          '<strong id="avatar-current-name">' + escapeHTML(currentArchetypeName) + '</strong>' +
          '<span id="avatar-current-kicker">' + escapeHTML(currentArchetypeKicker) + '</span>' +
        '</div>' +
        '<div class="avatar-showcase-actions">' +
          '<button class="button button-primary avatar-roll-btn" type="button" data-avatar-roll="true">' +
            '🎲 Roll Random' +
          '</button>' +
          '<button class="button button-quiet" type="button" data-avatar-monogram="' + escapeHTML((account.displayName || "L").slice(0, 1).toUpperCase()) + '">' +
            'Classic Monogram' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div class="avatar-studio-picker">' +
        '<div class="avatar-category-tabs" role="tablist">' +
          categoryTabs +
        '</div>' +
        '<div class="avatar-presets-grid" id="avatar-presets-grid">' +
          presetCards +
        '</div>' +
        '<form class="avatar-custom-form" id="avatar-custom-form">' +
          '<div class="avatar-custom-header">' +
            '<div class="avatar-custom-title-group">' +
              '<span class="avatar-custom-icon">🔗</span>' +
              '<strong class="avatar-custom-title">Custom Photo URL</strong>' +
            '</div>' +
            '<span class="avatar-custom-hint">(HTTPS link or data URI)</span>' +
          '</div>' +
          '<div class="avatar-custom-input-row">' +
            '<input id="custom-avatar-url" name="customUrl" type="text" placeholder="https://..." maxlength="65536" autocomplete="off" spellcheck="false">' +
            '<button class="button button-primary avatar-custom-btn" type="submit">Apply Photo</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>' +
  '</section>';

  // Tier 3 - Card D: Account Profile & Security
  const monogram = (account.displayName || account.email || "Learner").trim().charAt(0).toUpperCase();
  const accountMarkup = '<section class="settings-card settings-account-card settings-span-6" id="section-account">' +
    '<div class="settings-card-head">' +
      '<span class="settings-card-kicker">SECURITY</span>' +
      '<h2>Account Profile</h2>' +
      '<p>Manage identity, data sovereignty, and session security.</p>' +
    '</div>' +
    '<div class="settings-profile-row">' +
      '<div class="settings-avatar-wrap">' + renderAvatarMarkup(account, "lg") + '</div>' +
      '<div class="settings-profile-info">' +
        '<strong>' + escapeHTML(account.displayName || "Learner") + '</strong>' +
        '<p>' + (account.email ? escapeHTML(account.email) : 'No email address on this account.') + '</p>' +
        '<small>Sign-in provider: <strong>' + escapeHTML(account.authMode || "Local") + '</strong></small>' +
      '</div>' +
    '</div>' +
    '<div class="settings-actions">' +
      '<a class="button button-quiet" href="/api/account/export">Download my data</a>' +
      '<button class="button button-quiet" type="button" data-logout>Sign out</button>' +
      '<button class="button button-quiet button-danger-quiet" type="button" data-delete-account>Delete my account</button>' +
    '</div>' +
  '</section>';

  // Deletion Dialog
  const deleteDialog = '<dialog id="delete-account-dialog" class="settings-delete-dialog"><form id="delete-account-form"><p class="eyebrow">ACCOUNT</p><h2>Delete your account?</h2><p>This permanently removes your account, courses you built, progress, notes, and roadmaps.</p><label for="delete-reason">Why are you leaving?</label><select id="delete-reason" name="reasonCode" required><option value="">Choose a reason</option><option value="not_using">I’m not using CourseIt</option><option value="found_alternative">I found another learning tool</option><option value="technical_issues">I had technical problems</option><option value="privacy">I have privacy concerns</option><option value="too_many_emails">I don’t want these emails</option><option value="other">Other reason</option></select><small>Your reason is stored without your account identity to help improve the service.</small><label class="delete-confirm-check"><input type="checkbox" name="confirmDelete" required><span>I understand this cannot be undone.</span></label><div class="settings-actions"><button class="button button-quiet" type="button" data-close-delete>Cancel</button><button class="button button-danger" type="submit">Delete account and data</button></div></form></dialog>';

  const content = '<main id="main" class="workspace-page settings-page">' +
    appPageIntro("Settings", 'Learn at <em>your pace.</em>', "Manage your daily learning pace, studio fair-use quota, and account security.") +
    anchorNav +
    '<div class="settings-bento-grid">' +
      avatarMarkup +
      paceMarkup +
      accessMarkup +
      emailMarkup +
      accountMarkup +
    '</div>' +
    deleteDialog +
  '</main>';

  return appShell(content, "/settings", [{ label: "Workspace", href: "/dashboard" }, { label: "Settings", href: "/settings" }]);
}

function communityPage() {
  const tab = new URLSearchParams(location.search).get('tab') === 'roadmaps' ? 'roadmaps' : 'courses';
  const publicCoursesBySource = new Map();
  for (const course of courses.filter(item => item.visibility === 'public' && item.isGenerated && item.inCommunity)) {
    let identity = '';
    try {
      const source = new URL(course.sourceUrl || '', location.origin);
      const playlistId = source.searchParams.get('list');
      identity = playlistId && course.sourceKind !== 'video' ? 'playlist:' + playlistId : '';
    } catch {}
    if (!identity) identity = course.videoId ? 'video:' + course.videoId : 'course:' + course.slug;
    const previous = publicCoursesBySource.get(identity);
    if (!previous || Number(course.lessonCount) > Number(previous.lessonCount) || (Number(course.lessonCount) === Number(previous.lessonCount) && course.isGenerated && !previous.isGenerated)) {
      publicCoursesBySource.set(identity, course);
    }
  }
  const publicCourses = [...publicCoursesBySource.values()];
  const publicRoadmaps = state.communityRoadmaps || [];
  const courseTab = '<a class="community-tab' + (tab === 'courses' ? ' is-active' : '') + '" href="/community">Courses <span>' + publicCourses.length + '</span></a>';
  const roadmapTab = '<a class="community-tab' + (tab === 'roadmaps' ? ' is-active' : '') + '" href="/community?tab=roadmaps">Roadmaps <span>' + publicRoadmaps.length + '</span></a>';
  const cards = tab === 'courses' ? publicCourses.map(communityCourseCard).join('') : publicRoadmaps.map(communityRoadmapCard).join('');
  const emptyText = tab === 'courses' ? 'No public courses have been shared yet.' : 'No public roadmaps have been shared yet.';
  const grid = '<div class="community-grid" data-community-grid>' + (cards || '<p class="empty-state community-no-results">' + emptyText + '</p>') + '</div>';

  const heroActions = state.session
    ? '<a class="button button-primary" href="/new">＋ Share a course</a><a class="button button-quiet" href="/roadmaps">＋ New roadmap</a>'
    : '<a class="button button-primary" href="/login?callbackUrl=/new">Sign in to share</a><a class="button button-quiet" href="/login?callbackUrl=/community">Sign in</a>';

  const topicStrip = tab === 'courses' ? '<div class="community-topic-strip" role="group" aria-label="Filter courses by topic">' +
    '<button type="button" class="community-topic-chip is-active" data-topic-chip data-topic-query="">All</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="python">Python & AI</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="backend">Backend & Systems</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="web">Web & Frontend</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="foundation">Foundations</button>' +
  '</div>' : '';

  const tools = '<div class="community-toolbar-card">' +
    '<div class="community-tabs" role="tablist" aria-label="Community content">' + courseTab + roadmapTab + '</div>' +
    '<div class="community-search-wrap">' +
      '<label class="community-search">' +
        '<span aria-hidden="true">⌕</span>' +
        '<span class="visually-hidden">Search ' + tab + '</span>' +
        '<input type="search" data-community-search placeholder="Search ' + tab + ' or creators…" autocomplete="off">' +
      '</label>' +
    '</div>' +
  '</div>';

  const content = '<main id="main" class="workspace-page community-page">' +
    '<div class="community-landscape-wrap" aria-hidden="true">' + dashboardLandscapeSvg() + '</div>' +
    '<div class="community-hero-card">' +
      '<div class="community-hero-content">' +
        '<span class="welcome-pill">The Commons</span>' +
        '<h1>Learn what others are <em>learning.</em></h1>' +
        '<p>Explore public video courses, verified syllabi, and modular roadmaps shared by self-directed learners worldwide.</p>' +
      '</div>' +
      '<div class="community-hero-actions">' + heroActions + '</div>' +
    '</div>' +
    tools +
    topicStrip +
    grid +
  '</main>';

  return state.session ? appShell(content, "/community") : header() + content + footer();
}

function courseProgressRows(slug) {
  return (state.dashboard?.progress || []).filter(row => row.courseSlug === slug);
}

function lessonIsComplete(course, lesson) {
  return courseProgressRows(course.slug).some(row => row.lessonNumber === lesson.number && (row.status === "completed" || row.videoCompleted)) ||
    (state.lesson?.courseSlug === course.slug && state.lesson?.number === lesson.number && (state.lesson?.progress?.status === "completed" || state.lesson?.progress?.videoCompleted));
}

function dayCompletion(course, day) {
  const lessons = course.lessonsByDay?.[String(day)] || [];
  const completed = lessons.filter(lesson => lessonIsComplete(course, lesson)).length;
  return { total: lessons.length, completed, done: lessons.length > 0 && completed === lessons.length };
}

function courseCompletion(course) {
  const lessons = Object.values(course.lessonsByDay || {}).flat();
  const completed = lessons.filter(lesson => lessonIsComplete(course, lesson)).length;
  return { total: lessons.length, completed, done: lessons.length > 0 && completed === lessons.length };
}

function setProgressState(progress) {
  if (!progress) return;
  if (state.dashboard) {
    state.dashboard.progress ||= [];
    const prior = state.dashboard.progress.find(row => row.courseSlug === progress.courseSlug && row.lessonNumber === progress.lessonNumber);
    const wasCompleted = prior?.status === "completed";
    if (prior) Object.assign(prior, progress); else state.dashboard.progress.push(progress);
    if (!wasCompleted && progress.status === "completed") state.dashboard.completedLessons = (state.dashboard.completedLessons || 0) + 1;
  }
  if (state.lesson?.courseSlug === progress.courseSlug && state.lesson?.number === progress.lessonNumber) state.lesson.progress = progress;
  const videoActivity = document.querySelector("[data-video-activity]");
  if (videoActivity) {
    const watched = Boolean(progress.videoCompleted || progress.status === "completed");
    videoActivity.innerHTML = watched ? tickIconSvg(12, 2.2) + "<span>Video watched</span>" : "<span>Video not completed</span>";
    videoActivity.classList.toggle("is-complete", watched);
  }
  const quizActivity = document.querySelector("[data-quiz-activity]");
  if (quizActivity) {
    const quizDone = Boolean(progress.quizCompleted || progress.status === "completed");
    quizActivity.innerHTML = quizDone ? tickIconSvg(12, 2.2) + "<span>Quiz complete</span>" : "<span>Quiz remaining</span>";
    quizActivity.classList.toggle("is-complete", quizDone);
    const quizToolStatus = document.querySelector("[data-quiz-tool-status]");
    if (quizToolStatus) {
      const questionCount = Number(quizToolStatus.dataset.questionCount) || 0;
      quizToolStatus.textContent = quizDone ? "Completed" : questionCount + " question" + (questionCount === 1 ? "" : "s");
    }
  }
  const course = bySlug(progress.courseSlug);
  if (!course) return;
  const completeButton = document.querySelector("[data-complete-lesson]");
  if (completeButton && Number(completeButton.dataset.lesson) === progress.lessonNumber) {
    const complete = progress.status === "completed" || Boolean(progress.videoCompleted);
    completeButton.innerHTML = complete ? tickIconSvg(14, 2.2) + "<span>Completed</span>" : tickIconSvg(14, 2.2) + "<span>Mark as completed</span>";
    completeButton.disabled = complete;
  }
  const doneCount = courseProgressRows(course.slug).filter(row => row.status === "completed" || row.videoCompleted).length;
  const courseCount = document.getElementById("lesson-completion-count");
  if (courseCount) courseCount.textContent = "Lesson " + progress.lessonNumber + " of " + course.lessonCount + " · " + doneCount + " done";
  const currentDay = Number(state.lesson?.dayNumber || state.day || 1);
  const dayStatus = document.getElementById("lesson-day-progress");
  const day = dayCompletion(course, currentDay);
  if (dayStatus) dayStatus.textContent = "Day " + currentDay + " · " + (day.done ? "Complete" : day.completed + " of " + day.total + " complete");
  const outline = document.getElementById("lesson-outline-rows");
  if (outline && state.lesson) outline.innerHTML = lessonOutlineRows(course, state.day, state.lesson.number);
  document.querySelectorAll("[data-lesson-day]").forEach(button => {
    const number = Number(button.dataset.lessonDay);
    button.innerHTML = '<span>Day ' + number + '</span>' + (dayCompletion(course, number).done ? '<span class="day-tab-icon">' + tickIconSvg(12, 2.4) + '</span>' : number === state.day ? '<span class="day-tab-icon">•</span>' : '');
  });
  document.querySelectorAll("[data-day]").forEach(button => {
    const number = Number(button.dataset.day);
    button.innerHTML = '<span>Day ' + number + '</span>' + (dayCompletion(course, number).done ? '<span class="day-tab-icon">' + tickIconSvg(12, 2.4) + '</span>' : number === state.day ? '<span class="day-tab-icon">•</span>' : '');
  });
  const overall = courseCompletion(course);
  const progressLabel = document.getElementById("course-progress-label");
  if (progressLabel) progressLabel.textContent = overall.completed + " of " + overall.total + " lessons completed";
  const progressPercent = document.getElementById("course-progress-percent");
  if (progressPercent) progressPercent.textContent = (overall.total ? Math.round(overall.completed / overall.total * 100) : 0) + "%";
  const courseDone = document.getElementById("course-complete-label");
  if (courseDone) courseDone.hidden = !overall.done;
  const progressTrack = document.querySelector(".course-progress-track span");
  if (progressTrack) progressTrack.style.width = (overall.total ? Math.round(overall.completed / overall.total * 100) : 0) + "%";
  if (overall.done) {
    [...document.querySelectorAll(".sidebar-recent-row")].find(link => link.dataset.sidebarRecent === course.slug)?.remove();
    const sidebarRecents = document.querySelector(".sidebar-recents");
    if (sidebarRecents && !sidebarRecents.querySelector(".sidebar-recent-row")) sidebarRecents.innerHTML = '<p>Courses you start will show up here.</p>';
  }
  const selectedDayStatus = document.getElementById("course-day-status");
  const selectedDay = dayCompletion(course, state.day || 1);
  if (selectedDayStatus) {
    selectedDayStatus.textContent = selectedDay.done ? "Day complete" : "Today";
    selectedDayStatus.classList.toggle("is-complete", selectedDay.done);
  }
  const dayTitle = document.getElementById("day-title");
  if (dayTitle) dayTitle.textContent = "Day " + (state.day || 1);
  const rows = document.getElementById("lesson-rows");
  if (rows) rows.innerHTML = lessonRows(course, state.day || 1);
}

function renderCustomVideoPlayer(lesson, course, videoId, next) {
  if (!videoId) return '<p class="preview-note">No video player is available for this lesson.</p>';
  const start = Math.max(0, Number(lesson.startSeconds) || 0);
  const end = Math.max(0, Number(lesson.endSeconds) || 0);
  const duration = Math.max(1, Number(lesson.durationSeconds) || (end > start ? end - start : 60));
  const nextHref = next ? '/courses/' + encodeURIComponent(course.slug) + '/' + next.number : '';
  const initialCc = (typeof localStorage !== "undefined" && localStorage.getItem("courseit-player-cc") === "true");

  const embedSrc = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) +
    '?enablejsapi=1&origin=' + encodeURIComponent(location.origin) +
    '&widget_referrer=' + encodeURIComponent(location.origin) +
    '&controls=0&disablekb=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&playsinline=1' +
    '&start=' + start + (end > start ? '&end=' + end : '');

  return '<div class="custom-player-stage" id="custom-player-stage">' +
    '<div class="player-ambient-glow is-hidden" id="player-ambient-glow" aria-hidden="true"></div>' +
    '<div class="lesson-player custom-video-player-container" id="custom-player-container" tabindex="0" role="region" aria-label="Video lesson player">' +
      '<div class="custom-player-top-scrim" aria-hidden="true"></div>' +
      '<div class="custom-video-frame-wrapper">' +
        '<iframe id="lesson-youtube-player"' +
          ' data-video-id="' + escapeHTML(videoId) + '"' +
          ' data-course="' + escapeHTML(course.slug) + '"' +
          ' data-lesson="' + lesson.number + '"' +
          ' data-start-seconds="' + start + '"' +
          ' data-end-seconds="' + end + '"' +
          ' data-watch-seconds="' + duration + '"' +
          ' data-next-href="' + escapeHTML(nextHref) + '"' +
          ' src="' + embedSrc + '"' +
          ' title="' + escapeHTML(lesson.title) + '"' +
          ' loading="lazy"' +
          ' referrerpolicy="strict-origin-when-cross-origin"' +
          ' allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"' +
          ' tabindex="-1">' +
        '</iframe>' +
        '<div class="custom-video-click-overlay" id="player-click-overlay" title="Click to play / pause, double-click for fullscreen"></div>' +
      '</div>' +

      '<div class="custom-player-center-action is-hidden" id="player-center-action" aria-hidden="true">' +
        '<div class="center-play-icon" id="center-play-icon">▶</div>' +
      '</div>' +
      '<div class="custom-player-buffering-spinner is-hidden" id="player-buffering-spinner" aria-hidden="true">' +
        '<div class="spinner-ring"></div>' +
      '</div>' +

      '<div class="custom-player-ended-overlay is-hidden" id="player-ended-overlay">' +
        '<div class="ended-card">' +
          '<div class="ended-badge-glow">' +
            '<span class="ended-badge-icon" aria-hidden="true">' + tickIconSvg(15, 2.5) + '</span>' +
            '<span>Module completed</span>' +
          '</div>' +
          '<h3 class="ended-title">' + escapeHTML(lesson.title) + '</h3>' +
          '<p class="ended-summary">You’ve mastered this section. Keep your study momentum going strong.</p>' +
          '<div class="ended-actions">' +
            '<button class="button ended-btn-replay" type="button" id="btn-replay-module"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg><span>Replay module</span></button>' +
            (nextHref ? '<a class="button button-primary ended-btn-next" href="' + escapeHTML(nextHref) + '" id="btn-next-lesson"><span>Next lesson</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></a>' : '<button class="button button-primary ended-btn-next" type="button" id="btn-finish-course" data-complete-lesson data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '"><span>Complete course</span></button>') +
          '</div>' +
          '<div class="ended-countdown-chip" id="ended-autoplay-timer">' +
            '<span class="countdown-pulse-dot" aria-hidden="true"></span>' +
            '<span class="countdown-label">' + (nextHref ? 'Autoplaying next lesson in 3s...' : 'Lesson complete.') + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="custom-player-bottom-scrim" aria-hidden="true"></div>' +

      '<div class="custom-player-controls" id="custom-player-controls">' +
        '<div class="player-scrubber-track" id="player-scrubber" role="slider" aria-label="Module timeline" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">' +
          '<div class="scrubber-buffer-bar" id="scrubber-buffer"></div>' +
          '<div class="scrubber-play-bar" id="scrubber-play"></div>' +
          '<div class="scrubber-thumb" id="scrubber-thumb"></div>' +
          '<div class="scrubber-hover-preview is-hidden" id="scrubber-tooltip">0:00</div>' +
        '</div>' +

        '<div class="player-controls-row">' +
          '<div class="controls-group-left">' +
            '<button class="player-btn" type="button" id="player-btn-play" aria-label="Play (Space)">' + playerPlaySvg() + '</button>' +
            '<button class="player-btn" type="button" id="player-btn-rewind" aria-label="Rewind 10 seconds (J or Left Arrow)">' + playerRewind10Svg() + '</button>' +
            '<button class="player-btn" type="button" id="player-btn-forward" aria-label="Forward 10 seconds (L or Right Arrow)">' + playerForward10Svg() + '</button>' +
            '<div class="player-volume-group">' +
              '<button class="player-btn" type="button" id="player-btn-mute" aria-label="Mute (M)">' + playerVolumeHighSvg() + '</button>' +
              '<div class="player-volume-slider-wrapper">' +
                '<input type="range" class="player-volume-slider" id="player-volume-slider" min="0" max="100" value="100" aria-label="Volume">' +
              '</div>' +
            '</div>' +
            '<div class="player-time-display" id="player-time-display">' +
              '<span id="player-time-current">0:00</span> / <span id="player-time-duration">0:00</span>' +
            '</div>' +
          '</div>' +

          '<div class="controls-group-right">' +
            '<button class="player-btn' + (initialCc ? ' is-active' : '') + '" type="button" id="player-btn-cc" aria-label="Subtitles (C)" aria-pressed="' + String(initialCc) + '">' + playerCcSvg(initialCc) + '</button>' +
            '<div class="player-settings-wrapper">' +
              '<button class="player-btn" type="button" id="player-btn-settings" aria-label="Settings" aria-expanded="false" aria-haspopup="true">' + playerGearSvg() + '</button>' +
              '<div class="player-settings-menu is-hidden" id="player-settings-menu" role="menu">' +
                '<div id="settings-panel-main" class="settings-panel">' +
                  '<div class="settings-menu-header">Playback Settings</div>' +
                  '<button type="button" class="settings-menu-item" data-open-panel="speed">' +
                    '<span>Playback speed</span><span class="settings-value" id="current-speed-label">1x</span>' +
                  '</button>' +
                  '<button type="button" class="settings-menu-item" data-open-panel="quality">' +
                    '<span>Quality</span><span class="settings-value" id="current-quality-label">Auto</span>' +
                  '</button>' +
                  '<button type="button" class="settings-menu-item" data-open-panel="audio">' +
                    '<span>Audio track</span><span class="settings-value" id="current-audio-label">Original</span>' +
                  '</button>' +
                  '<div class="settings-menu-item settings-toggle-row" id="player-toggle-ambient" role="switch" aria-checked="true" tabindex="0">' +
                    '<span>Ambient mode</span>' +
                    '<span class="settings-switch" aria-hidden="true"><span class="settings-switch-thumb"></span></span>' +
                  '</div>' +
                  '<div class="settings-menu-item settings-toggle-row" id="player-toggle-stable-volume" role="switch" aria-checked="true" tabindex="0">' +
                    '<span>Stable volume</span>' +
                    '<span class="settings-switch" aria-hidden="true"><span class="settings-switch-thumb"></span></span>' +
                  '</div>' +
                '</div>' +

                '<div id="settings-panel-speed" class="settings-panel is-hidden">' +
                  '<button type="button" class="submenu-back" data-back-panel="main">← Playback speed</button>' +
                  '<div class="submenu-options">' +
                    ['0.5', '0.75', '1', '1.25', '1.5', '1.75', '2'].map(s =>
                      '<button type="button" class="submenu-item' + (s === '1' ? ' is-selected' : '') + '" data-speed="' + s + '">' + (s === '1' ? 'Normal (1x)' : s + 'x') + '</button>'
                    ).join('') +
                  '</div>' +
                '</div>' +

                '<div id="settings-panel-quality" class="settings-panel is-hidden">' +
                  '<button type="button" class="submenu-back" data-back-panel="main">← Quality</button>' +
                  '<div class="submenu-options" id="quality-options-list">' +
                    '<button type="button" class="submenu-item is-selected" data-quality="auto">Auto (recommended)</button>' +
                    '<button type="button" class="submenu-item" data-quality="hd1080">1080p (HD)</button>' +
                    '<button type="button" class="submenu-item" data-quality="hd720">720p (HD)</button>' +
                    '<button type="button" class="submenu-item" data-quality="large">480p</button>' +
                    '<button type="button" class="submenu-item" data-quality="medium">360p</button>' +
                    '<button type="button" class="submenu-item" data-quality="small">240p</button>' +
                    '<button type="button" class="submenu-item" data-quality="tiny">144p</button>' +
                  '</div>' +
                '</div>' +

                '<div id="settings-panel-audio" class="settings-panel is-hidden">' +
                  '<button type="button" class="submenu-back" data-back-panel="main">← Audio track</button>' +
                  '<div class="submenu-options" id="audio-options-list">' +
                    '<button type="button" class="submenu-item is-selected" data-audio-track="default">Original (Default)</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<button class="player-btn" type="button" id="player-btn-theater" aria-label="Theater mode (T)">' + playerTheaterSvg() + '</button>' +
            '<button class="player-btn" type="button" id="player-btn-fullscreen" aria-label="Fullscreen (F)">' + playerFullscreenExpandSvg() + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function lessonPage(course, lessonNumber) {
  const lesson = state.lesson || Object.values(course.lessonsByDay || {}).flat().find(row => row.number === Number(lessonNumber));
  if (!lesson) return notFoundPage();
  const videoId = lesson.videoId || course.videoId;
  const start = Math.max(0, Number(lesson.startSeconds) || 0);
  const allLessons = Object.values(course.lessonsByDay || {}).flat().sort((a, b) => a.number - b.number);
  const currentIndex = allLessons.findIndex(row => row.number === lesson.number);
  const previous = allLessons[currentIndex - 1];
  const next = allLessons[currentIndex + 1];
  const doneCount = (state.dashboard?.progress || []).filter(row => row.courseSlug === course.slug && (row.status === "completed" || row.videoCompleted)).length;
  const completed = lesson.progress?.status === "completed" || Boolean(lesson.progress?.videoCompleted);
  const isPending = lesson.synthesisState === "scaffold" || lesson.synthesisState === "synthesizing";
  if (isPending && lesson.videoId && typeof api === "function") {
    api("/api/courses/" + encodeURIComponent(course.slug) + "/prioritize-video", {
      method: "POST",
      body: { videoId: lesson.videoId }
    }).catch(() => {});
  }
  const completionButton = isPending
    ? '<button class="button button-secondary" type="button" disabled title="Available once lesson notes and quiz are synthesized"><span>Synthesizing notes & quiz...</span></button>'
    : (completed
      ? '<button class="button button-primary" type="button" data-complete-lesson disabled>' + tickIconSvg(14, 2.2) + '<span>Completed</span></button>'
      : '<button class="button button-primary" type="button" data-complete-lesson data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '">' + tickIconSvg(14, 2.2) + '<span>Mark as completed</span></button>');
  const media = renderCustomVideoPlayer(lesson, course, videoId, next);
  const notes = state.notes.map(note => '<article class="saved-note"><div><button class="note-time" type="button" data-seek-time="' + Math.max(0, Number(note.videoSecond) || 0) + '" aria-label="Jump to saved note at ' + Math.floor(note.videoSecond / 60) + ' minutes ' + (note.videoSecond % 60) + ' seconds">' + Math.floor(note.videoSecond / 60) + ':' + String(note.videoSecond % 60).padStart(2, "0") + '</button><p>' + escapeHTML(note.body) + '</p></div><button class="icon-button" type="button" aria-label="Delete note" data-delete-note="' + escapeHTML(note.id) + '">×</button></article>').join("");
  const quiz = lesson.quiz || {};
  const quizQuestions = Array.isArray(quiz.questions) ? quiz.questions : quiz.question ? [quiz] : [];
  const videoWatched = Boolean(lesson.progress?.videoCompleted || completed);
  const quizCompleted = quizQuestions.length === 0 || Boolean(lesson.progress?.quizCompleted || completed);
  const activityStatus = '<div class="lesson-activity-status"><span data-video-activity class="' + (videoWatched ? 'is-complete' : '') + '">' + (videoWatched ? tickIconSvg(12, 2.2) + '<span>Video watched</span>' : '<span>Video not completed</span>') + '</span>' + (quizQuestions.length ? '<span data-quiz-activity class="' + (quizCompleted ? 'is-complete' : '') + '">' + (quizCompleted ? tickIconSvg(12, 2.2) + '<span>Quiz complete</span>' : '<span>Quiz remaining</span>') + '</span>' : '') + '</div>';
  const quizMarkup = quizQuestions.length
    ? quizQuestions.map((question, index) => '<div class="quiz-question" role="group" aria-labelledby="quiz-q-' + index + '-title"><p class="quiz-question-title" id="quiz-q-' + index + '-title"><span class="quiz-q-num">' + (index + 1) + '.</span> ' + escapeHTML(question.question) + '</p><div class="quiz-options-group">' + (question.options || []).map((option, optionIndex) => '<label class="quiz-option"><input type="radio" name="question-' + index + '" value="' + optionIndex + '" required><span class="quiz-option-label">' + escapeHTML(option) + '</span></label>').join("") + '</div><div class="quiz-question-result" data-question-result="' + index + '" aria-live="polite"></div></div>').join("")
    : (isPending
      ? '<div class="quiz-pending-box"><span class="step-spinner" aria-hidden="true"></span><p style="margin-top: 0.5rem">Interactive recall quiz is synthesizing in the background. It will unlock when ready.</p></div>'
      : '<p class="text-muted">No quiz for this lesson.</p>');
  const day = Math.max(1, Number(lesson.dayNumber) || 1);
  state.day = day;
  const days = Math.max(1, Number(course.planDays) || 1);
  const dayTabs = Array.from({ length: days }, (_, index) => {
    const isDone = dayCompletion(course, index + 1).done;
    const isCurrent = index + 1 === day;
    return '<button class="lesson-day-tab' + (isCurrent ? ' is-active' : '') + '" type="button" role="tab" data-lesson-day="' + (index + 1) + '" aria-selected="' + isCurrent + '" aria-pressed="' + isCurrent + '"><span>Day ' + (index + 1) + '</span>' + (isDone ? '<span class="day-tab-icon">' + tickIconSvg(12, 2.4) + '</span>' : isCurrent ? '<span class="day-tab-icon">•</span>' : '') + '</button>';
  }).join("");
  const lessonRows = lessonOutlineRows(course, day, lesson.number);
  const video = (course.videos || []).find(row => row.id === videoId);
  const videoUrl = video?.sourceUrl || course.sourceUrl || 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId || '');
  const creatorInitial = String(course.creator || 'C').trim().slice(0, 1).toUpperCase();
  const pendingBanner = isPending
    ? '<div class="synthesis-pending-banner"><span class="step-spinner" aria-hidden="true"></span><div><strong>AI Study Guide is synthesizing in the background...</strong><p>Video playback is active. Key concepts, teaching notes, and interactive quizzes will unlock in ~25s.</p></div></div>'
    : '';
  const lessonText = isPending
    ? pendingBanner + (lesson.contentMarkdown ? renderMarkdown(lesson.contentMarkdown) : '<p class="text-muted">Outline: ' + escapeHTML(lesson.summary || "Interactive study guide synthesizing...") + '</p>')
    : (lesson.contentMarkdown ? renderMarkdown(lesson.contentMarkdown) : '<p>Study notes are not available for this lesson yet.</p>');
  const notePaneActive = state.lessonTab === 'my-notes';
  const noteForm = '<form id="note-form" class="note-form" data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '"><label for="note-timestamp">Video time (seconds)</label><div class="note-time-input"><input id="note-timestamp" name="videoSecond" type="number" min="0" value="' + start + '"><button class="button button-quiet button-small" type="button" data-use-current-time>Use current time</button></div><label for="note-body">Note</label><textarea id="note-body" name="body" maxlength="2000" required></textarea><button class="button button-quiet" type="submit">Save note</button></form>';
  let autoplayEnabled = true;
  try { const savedAutoplay = localStorage.getItem('courseit-autoplay-next'); if (savedAutoplay !== null) autoplayEnabled = savedAutoplay === 'true'; } catch {}
  let theaterMode = Boolean(state.theaterMode);
  try { if (state.theaterMode === undefined) theaterMode = localStorage.getItem('courseit-theater-mode') === 'true'; } catch {}

  const theaterButton = '<button class="header-icon-button" type="button" data-theater-toggle aria-label="Toggle theater mode (T)" title="Toggle theater mode (T)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></button>';

  const lessonReading = (course.furtherReading || []).filter(item => !item.lessonNumber || item.lessonNumber === lesson.number);
  const lessonReadingHtml = lessonReading.length ?
    '<div class="lesson-reading-card">' +
      '<h4><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg> Recommended Documentation & Reading</h4>' +
      '<ul>' + lessonReading.map(item => '<li><a href="' + escapeHTML(item.url) + '" target="_blank" rel="noreferrer">' + escapeHTML(item.title) + ' ↗</a>' + (item.snippet ? '<span>' + escapeHTML(item.snippet) + '</span>' : '') + '</li>').join('') + '</ul>' +
    '</div>' : '';

  const content = '<main id="main" class="workspace-page lesson-page">' +
    '<header class="lesson-topbar">' +
      '<a class="lesson-course-back" href="/courses/' + encodeURIComponent(course.slug) + '"><span aria-hidden="true">←</span><span>' + escapeHTML(course.title) + '</span></a>' +
      '<div class="lesson-top-actions">' +
        completionButton +
        theaterButton +
        '<nav class="lesson-step-nav" aria-label="Lesson navigation">' +
          (previous ? '<a href="/courses/' + encodeURIComponent(course.slug) + '/' + previous.number + '" aria-label="Previous lesson" title="Previous lesson">‹</a>' : '<span aria-disabled="true" aria-label="No previous lesson">‹</span>') +
          (next ? '<a href="/courses/' + encodeURIComponent(course.slug) + '/' + next.number + '" aria-label="Next lesson" title="Next lesson">›</a>' : '<span aria-disabled="true" aria-label="No next lesson">›</span>') +
        '</nav>' +
      '</div>' +
    '</header>' +
    '<div class="lesson-workspace' + (theaterMode ? ' is-theater' : '') + '">' +
      '<section class="lesson-main-column">' +
        media +
        '<label class="autoplay-control"><span>Autoplay next lesson</span><input id="lesson-autoplay" type="checkbox"' + (autoplayEnabled ? ' checked' : '') + '><span class="autoplay-switch" aria-hidden="true"></span></label>' +
        '<p class="eyebrow lesson-counter">Lesson ' + lesson.number + ' · ' + escapeHTML(lesson.duration) + '</p>' +
        '<h1 class="lesson-title">' + escapeHTML(lesson.title) + '</h1>' +
        '<p class="lesson-summary">' + escapeHTML(lesson.summary) + '</p>' +
        activityStatus +
        '<div class="lesson-instructor">' +
          '<span class="instructor-avatar">' + escapeHTML(creatorInitial) + '</span>' +
          '<div><strong>' + escapeHTML(course.creator || 'Course creator') + '</strong><small>Video creator</small></div>' +
          '<a class="button button-quiet button-small" href="' + escapeHTML(videoUrl) + '" target="_blank" rel="noreferrer">Open YouTube ↗</a>' +
        '</div>' +
        '<div class="lesson-content-tabs" role="tablist" aria-label="Lesson notes">' +
          '<button type="button" role="tab" data-lesson-tab="my-notes" aria-selected="' + notePaneActive + '">My notes</button>' +
          '<button type="button" role="tab" data-lesson-tab="study-notes" aria-selected="' + !notePaneActive + '">Study notes</button>' +
        '</div>' +
        '<section id="my-notes-pane" class="lesson-tab-pane"' + (notePaneActive ? '' : ' hidden') + '>' +
          '<div class="saved-notes">' + (notes || '<p class="empty-state">No notes saved for this lesson.</p>') + '</div>' +
          noteForm +
        '</section>' +
        '<article id="study-notes-pane" class="lesson-content lesson-study-notes study-notes-markdown"' + (notePaneActive ? ' hidden' : '') + '>' +
          lessonText +
          lessonReadingHtml +
        '</article>' +
        (quizQuestions.length ? '<dialog id="lesson-quiz-dialog" class="lesson-quiz-dialog" aria-labelledby="lesson-quiz-title"><div class="quiz-dialog-head"><div><p class="quiz-eyebrow">Lesson ' + lesson.number + '</p><h2 id="lesson-quiz-title">Quiz</h2></div><button type="button" class="quiz-close" data-close-quiz aria-label="Close quiz"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg></button></div><p class="quiz-prompt">Get one wrong and we’ll replay the exact moment that explains it.</p><p id="quiz-score" class="quiz-score">0 / ' + quizQuestions.length + ' right</p><form id="lesson-quiz-form" data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '">' + quizMarkup + '<div id="quiz-results" class="quiz-results" role="status"></div><button class="button button-primary quiz-submit-btn" type="submit">Check answers</button></form></dialog><div id="quiz-docked-pill" class="quiz-docked-pill" hidden><span class="beacon-dot"></span><span>Quiz docked · Reviewing video</span><button type="button" data-resume-quiz>Resume Quiz ↗</button></div>' : '') +
      '</section>' +
      '<aside class="lesson-course-sidebar">' +
        '<section class="lesson-outline-card">' +
          '<div class="outline-course-heading">' +
            '<h2>' + escapeHTML(course.title) + '</h2>' +
            '<p id="lesson-completion-count">Lesson ' + lesson.number + ' of ' + course.lessonCount + ' · ' + doneCount + ' done</p>' +
            '<p id="lesson-day-progress">Day ' + day + ' · ' + (dayCompletion(course, day).done ? 'Complete' : dayCompletion(course, day).completed + ' of ' + dayCompletion(course, day).total + ' complete') + '</p>' +
          '</div>' +
          '<div class="lesson-day-tabs" role="tablist" aria-label="Course days">' + dayTabs + '</div>' +
          '<div class="lesson-outline-rows" id="lesson-outline-rows">' + lessonRows + '</div>' +
        '</section>' +
        '<section class="study-tools-card">' +
          '<h2>Study tools</h2>' +
          '<div class="study-tool-grid">' +
            '<button type="button" class="study-tool" data-open-quiz' + (quizQuestions.length ? '' : ' disabled') + '>' +
              '<svg class="study-tool-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="3.5"/><path d="M7 10.5l2 2 4.5-4.5"/></svg>' +
              '<strong>Quiz</strong>' +
              '<small data-quiz-tool-status data-question-count="' + quizQuestions.length + '">' + (quizQuestions.length ? quizCompleted ? 'Completed' : quizQuestions.length + ' question' + (quizQuestions.length === 1 ? '' : 's') : isPending ? 'Synthesizing…' : 'No quiz') + '</small>' +
            '</button>' +
            '<button type="button" class="study-tool" data-open-notes>' +
              '<svg class="study-tool-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 3.5A2 2 0 016.5 2h7a2 2 0 012 2v12.5a2 2 0 01-2 2h-7a2 2 0 01-2-2v-13z"/><line x1="7.5" y1="6.5" x2="12.5" y2="6.5"/><line x1="7.5" y1="10" x2="12.5" y2="10"/><line x1="7.5" y1="13.5" x2="10.5" y2="13.5"/></svg>' +
              '<strong>My notes</strong>' +
              '<small>Pinned to moments</small>' +
            '</button>' +
            '<button type="button" class="study-tool is-coming" disabled>' +
              '<span class="soon-pill">Soon</span>' +
              '<svg class="study-tool-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="13" height="13" rx="3"/><line x1="7" y1="10" x2="13" y2="10"/></svg>' +
              '<strong>Day test</strong>' +
              '<small>The whole day</small>' +
            '</button>' +
            '<button type="button" class="study-tool is-coming" disabled>' +
              '<span class="soon-pill">Soon</span>' +
              '<svg class="study-tool-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 15.5h9a2 2 0 001.9-1.37l1.6-4.5A2 2 0 0016.1 7h-9a2 2 0 00-1.9 1.37l-1.6 4.5A2 2 0 005.5 15.5z"/></svg>' +
              '<strong>Flashcards</strong>' +
              '<small>Key ideas</small>' +
            '</button>' +
          '</div>' +
        '</section>' +
      '</aside>' +
    '</div>' +
  '</main>';
  const breadcrumbs = [
    { label: "Workspace", href: "/dashboard" },
    { label: "My courses", href: "/my-courses" },
    { label: course.title, href: "/courses/" + encodeURIComponent(course.slug) },
    { label: "Day " + day + " · Lesson " + lesson.number, href: "#" }
  ];
  return appShell(content, "/courses/" + course.slug, breadcrumbs);
}

function lessonOutlineRows(course, day, currentNumber) {
  const lessons = course.lessonsByDay[String(day)] || [];
  if (!lessons.length) return '<p class="preview-note">No lessons are scheduled for this day.</p>';
  return lessons.map(lesson => {
    const completed = lessonIsComplete(course, lesson);
    const thumbnail = lesson.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(lesson.videoId) + '/mqdefault.jpg' : course.thumbnailUrl;
    return '<a class="lesson-outline-row' + (completed ? ' is-completed' : '') + (lesson.number === Number(currentNumber) ? ' is-current' : '') + '" href="/courses/' + encodeURIComponent(course.slug) + '/' + lesson.number + '"' + (lesson.number === Number(currentNumber) ? ' aria-current="page"' : '') + '>' +
      '<span class="outline-status" aria-label="Lesson ' + lesson.number + '">' + lesson.number + '</span>' +
      (thumbnail ? '<img src="' + escapeHTML(thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="outline-thumbnail">▶</span>') +
      '<span class="outline-lesson-title">' + escapeHTML(lesson.title) + '</span>' +
      '<span class="outline-complete" aria-hidden="true">' + (completed ? tickIconSvg(12, 2.2, "outline-tick-svg") : '') + '</span>' +
    '</a>';
  }).join('');
}

function renderMarkdown(markdown) {
  const raw = String(markdown || "").replace(/\r\n?/g, "\n");
  const codeBlocks = [];
  const textWithoutCode = raw.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const index = codeBlocks.length;
    codeBlocks.push({ lang: lang || "code", code });
    return `__CODE_BLOCK_${index}__`;
  });

  const normalized = textWithoutCode.replace(/([^\n])\s+(#{1,3}\s)/g, "$1\n\n$2");
  const escaped = escapeHTML(normalized);

  let rendered = escaped.split(/\n{2,}/).map(block => {
    const lines = block.split("\n");
    const inline = value => value.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
    if (block.startsWith("&gt; [!NOTE]")) {
      return '<aside class="callout-note"><strong>Note:</strong> ' + inline(block.replace("&gt; [!NOTE]", "").trim()) + '</aside>';
    }
    if (block.startsWith("&gt; [!TIP]")) {
      return '<aside class="callout-tip"><strong>Tip:</strong> ' + inline(block.replace("&gt; [!TIP]", "").trim()) + '</aside>';
    }
    if (block.startsWith("&gt; [!IMPORTANT]")) {
      return '<aside class="callout-important"><strong>Important:</strong> ' + inline(block.replace("&gt; [!IMPORTANT]", "").trim()) + '</aside>';
    }
    if (/^###\s/.test(lines[0])) return '<h3>' + inline(lines[0].slice(4)) + '</h3>' + (lines.length > 1 ? '<p>' + inline(lines.slice(1).join(" ")) + '</p>' : '');
    if (/^##\s/.test(lines[0])) return '<h2>' + inline(lines[0].slice(3)) + '</h2>' + (lines.length > 1 ? '<p>' + inline(lines.slice(1).join(" ")) + '</p>' : '');
    if (/^#\s/.test(lines[0])) return '<h2>' + inline(lines[0].slice(2)) + '</h2>' + (lines.length > 1 ? '<p>' + inline(lines.slice(1).join(" ")) + '</p>' : '');
    if (lines.every(line => /^[-*]\s/.test(line))) return '<ul>' + lines.map(line => '<li>' + inline(line.slice(2)) + '</li>').join("") + '</ul>';
    if (lines.every(line => /^\d+\.\s/.test(line))) return '<ol>' + lines.map(line => '<li>' + inline(line.replace(/^\d+\.\s/, "")) + '</li>').join("") + '</ol>';
    return '<p>' + inline(lines.join("<br>")) + '</p>';
  }).join("");

  rendered = rendered.replace(/__CODE_BLOCK_(\d+)__/g, (_, idx) => {
    const item = codeBlocks[Number(idx)];
    if (!item) return "";
    return '<div class="code-block-container">' +
      '<div class="code-block-header"><span>' + escapeHTML(item.lang) + '</span><button type="button" class="code-copy-btn" data-copy-code>Copy</button></div>' +
      '<pre><code class="language-' + escapeHTML(item.lang) + '">' + escapeHTML(item.code.trim()) + '</code></pre>' +
    '</div>';
  });

  return rendered;
}

function placementTime(seconds) {
  const totalMinutes = Math.max(0, Math.round((Number(seconds) || 0) / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? hours + "h " + String(minutes).padStart(2, "0") + "m" : totalMinutes + "m";
}

function placementDayPlan(lessons, includedNumbers, minutesPerDay) {
  const included = new Set(includedNumbers);
  const days = [];
  let seconds = 0;
  for (const lesson of lessons.filter(item => included.has(item.number))) {
    const duration = Number(lesson.durationSeconds) || 300;
    if (!days.length || (seconds > 0 && seconds + duration > minutesPerDay * 60)) {
      days.push({ lessons: [], seconds: 0 });
      seconds = 0;
    }
    days.at(-1).lessons.push(lesson);
    days.at(-1).seconds += duration;
    seconds += duration;
  }
  return days;
}

function placementPage(course, attempt = state.placement, error = state.placementError) {
  if (!course) return notFoundPage();
  if (state.placementRetaking && attempt) return '<main id="main" class="placement-page"><header class="placement-topbar"><a class="button button-quiet" href="/courses/' + escapeHTML(course.slug) + '">← Back to course</a></header><section class="placement-loading"><span class="placement-pill">Your previous result is saved</span><h1>Preparing a fresh test.</h1><p>Nemotron is writing a new set of questions. This can take a little while. You can return to your last result while it is being prepared.</p><span class="placement-loader" aria-hidden="true"></span><a class="button button-quiet" href="/build/' + encodeURIComponent(course.slug) + '/test?result=' + encodeURIComponent(attempt.id) + '" data-placement-return>Return to previous result</a></section></main>';
  if (!attempt || attempt.status === "in_progress") {
    if (state.placementLoading || !attempt) return '<main id="main" class="placement-page"><header class="placement-topbar"><a class="button button-quiet" href="/courses/' + escapeHTML(course.slug) + '">← Back to course</a></header><section class="placement-loading"><span class="placement-pill">Step 2 of 2 · Your placement test</span><h1>Loading your test.</h1><p>' + escapeHTML(error || "Your first visit prepares 10 questions. Reopening resumes this saved test; retake to get new questions.") + '</p>' + (error ? '<button type="button" class="button button-primary" data-placement-retry>Try again</button>' : '<span class="placement-loader" aria-hidden="true"></span>') + '</section></main>';
    const index = Math.min(attempt.currentIndex || 0, attempt.questions.length - 1);
    const question = attempt.questions[index];
    const lesson = attempt.lessons.find(item => item.number === question.lessonNumber);
    const progress = Array.from({ length: attempt.totalQuestions }, (_, item) => '<span class="placement-progress-segment' + (item < index ? ' is-done' : item === index ? ' is-current' : '') + '" aria-hidden="true"></span>').join("");
    const options = question.options.map((option, optionIndex) => '<button type="button" class="placement-answer' + (state.placementChoice === optionIndex ? ' is-selected' : '') + '" data-placement-answer="' + optionIndex + '" role="radio" aria-checked="' + (state.placementChoice === optionIndex) + '" aria-pressed="' + (state.placementChoice === optionIndex) + '"><span class="placement-answer-letter">' + String.fromCharCode(65 + optionIndex) + '</span><span class="placement-answer-text">' + escapeHTML(option) + '</span></button>').join("");
    const skipped = '<button type="button" class="placement-answer placement-skip-answer' + (state.placementSkipChoice ? ' is-selected' : '') + '" data-placement-skip-answer role="radio" aria-checked="' + state.placementSkipChoice + '" aria-pressed="' + state.placementSkipChoice + '"><span class="placement-answer-letter">?</span><span class="placement-answer-text">Skip this question</span></button>';
    const content = '<main id="main" class="placement-page">' +
      '<header class="placement-topbar">' +
        '<a class="button button-quiet button-small placement-back-btn" href="/courses/' + escapeHTML(course.slug) + '">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>' +
          '<span>Back to course</span>' +
        '</a>' +
        '<div class="placement-topbar-center">' +
          '<span class="placement-topbar-kicker">Placement Test</span>' +
          '<span class="placement-topbar-title" title="' + escapeHTML(course.title) + '">' + escapeHTML(course.title) + '</span>' +
        '</div>' +
        '<button type="button" class="placement-skip-test-btn" data-placement-skip-test>' +
          '<span>Skip test</span>' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>' +
        '</button>' +
      '</header>' +
      '<section class="placement-question-wrap">' +
        '<div class="placement-question-meta">' +
          '<span class="placement-pill">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
            '<span>Step 2 of 2 · Question ' + (index + 1) + ' of ' + attempt.totalQuestions + '</span>' +
          '</span>' +
          '<span class="placement-covers-badge">Lesson ' + question.lessonNumber + ' · ' + escapeHTML(lesson?.title || question.lessonTitle) + '</span>' +
        '</div>' +
        '<div class="placement-progress" role="progressbar" aria-valuenow="' + (index + 1) + '" aria-valuemin="1" aria-valuemax="' + attempt.totalQuestions + '" aria-label="Question ' + (index + 1) + ' of ' + attempt.totalQuestions + '">' + progress + '</div>' +
        '<h1 class="placement-question-title">' + escapeHTML(question.question) + '</h1>' +
        '<div class="placement-answers" role="radiogroup" aria-label="Answer options">' + options + skipped + '</div>' +
        '<footer class="placement-card-footer">' +
          '<div class="placement-hint">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
            '<span>No score to beat. Skipping keeps this lesson in your plan.</span>' +
          '</div>' +
          '<button type="button" class="button button-primary placement-next-btn" data-placement-next' + (state.placementChoice === null && !state.placementSkipChoice ? ' disabled' : '') + '>' +
            '<span>' + (index === attempt.totalQuestions - 1 ? 'See my results' : 'Next question') + '</span>' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>' +
          '</button>' +
        '</footer>' +
        (error ? '<p class="placement-error" role="alert">' + escapeHTML(error) + '</p>' : '') +
      '</section>' +
    '</main>';
    return content;
  }

  const includedNumbers = attempt.lessons.filter(lesson => lesson.included).map(lesson => lesson.number);
  const includedSet = new Set(includedNumbers);
  const knownLessons = attempt.lessons.filter(lesson => lesson.known);
  const otherLessons = attempt.lessons.filter(lesson => !lesson.known);
  const skippedKnownCount = knownLessons.filter(lesson => !lesson.included).length;
  const activePace = state.placementPace || attempt.minutesPerDay || currentDailyMinutes();
  const viewLessons = state.placementView === "full" ? attempt.lessons.length : includedNumbers.length;
  const viewSeconds = state.placementView === "full" ? attempt.totalDurationSeconds : attempt.lessons.filter(lesson => includedSet.has(lesson.number)).reduce((total, lesson) => total + (lesson.durationSeconds || 300), 0);
  const planNumbers = state.placementView === "full" ? attempt.lessons.map(lesson => lesson.number) : includedNumbers;
  const planDays = placementDayPlan(attempt.lessons, planNumbers, activePace);
  const lessonToggle = lesson => '<label class="placement-result-lesson' + (lesson.included ? '' : ' is-excluded') + '">' +
    '<span class="placement-result-number">' + String(lesson.number).padStart(2, "0") + '</span>' +
    '<div class="placement-result-title"><strong title="' + escapeHTML(lesson.title) + '">' + escapeHTML(lesson.title) + '</strong><span class="placement-lesson-duration">' + escapeHTML(lesson.duration || placementTime(lesson.durationSeconds)) + '</span></div>' +
    '<input type="checkbox" class="placement-toggle-input visually-hidden" data-placement-toggle="' + lesson.number + '"' + (lesson.included ? ' checked' : '') + ' aria-label="' + (lesson.included ? 'Keep ' : 'Add ') + escapeHTML(lesson.title) + '">' +
    '<span class="placement-toggle-switch" aria-hidden="true"></span>' +
  '</label>';
  const dayMarkup = state.placementShowDays ? '<section class="placement-days"><h2>Schedule Breakdown</h2>' + (planDays.length ? planDays.map((day, index) => '<article><div><strong>Day ' + (index + 1) + '</strong><small>' + day.lessons.length + ' lessons · ' + placementTime(day.seconds) + '</small></div><ul>' + day.lessons.map(lesson => '<li><a href="/courses/' + encodeURIComponent(course.slug) + '/' + lesson.number + '">' + escapeHTML(lesson.title) + '</a></li>').join("") + '</ul></article>').join("") : '<p class="empty-state">Your plan is empty. Turn on at least one lesson to begin.</p>') + '</section>' : '';
  const content = '<main id="main" class="placement-page placement-result-page">' +
    '<header class="placement-topbar">' +
      '<a class="button button-quiet button-small placement-back-btn" href="/courses/' + escapeHTML(course.slug) + '">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>' +
        '<span>Back to course</span>' +
      '</a>' +
      '<div class="placement-topbar-center">' +
        '<span class="placement-topbar-kicker">Diagnostic Assessment</span>' +
        '<span class="placement-topbar-title" title="' + escapeHTML(course.title) + '">' + escapeHTML(course.title) + '</span>' +
      '</div>' +
      '<button type="button" class="button button-quiet button-small placement-retake-btn" data-placement-retake>' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>' +
        '<span>Retake test</span>' +
      '</button>' +
    '</header>' +
    '<div class="placement-result-grid">' +
      '<section class="placement-result-summary">' +
        '<div class="placement-pill">' +
          '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
          '<span>Diagnostic complete · Step 2 of 2</span>' +
        '</div>' +
        '<h1 class="placement-result-headline">You already know <span class="placement-headline-em">' + attempt.knownLessonCount + ' of ' + attempt.course.lessonCount + '</span> lessons.</h1>' +
        '<p class="placement-result-intro">Your answers matched these lessons in the syllabus. We’ve customized your schedule to skip what you know, but you can toggle any lesson back on anytime.</p>' +
        '<div class="placement-stat-grid">' +
          '<article class="placement-stat-tile">' +
            '<div class="placement-stat-header"><span class="placement-stat-label">TIME SAVED</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>' +
            '<strong class="placement-stat-value">' + placementTime(attempt.timeSavedSeconds) + '</strong>' +
            '<span class="placement-stat-note">' + skippedKnownCount + (skippedKnownCount === 1 ? ' lesson' : ' lessons') + ' skipped</span>' +
          '</article>' +
          '<article class="placement-stat-tile">' +
            '<div class="placement-stat-header"><span class="placement-stat-label">DIAGNOSTIC SCORE</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>' +
            '<strong class="placement-stat-value">' + attempt.score + '</strong>' +
            '<span class="placement-stat-note">Direct concept matches</span>' +
          '</article>' +
        '</div>' +
        '<section class="placement-plan-card">' +
          '<div class="placement-plan-controls">' +
            '<div class="placement-view-switch" role="tablist" aria-label="Curriculum view">' +
              '<button type="button" role="tab" aria-selected="' + (state.placementView === "full") + '" data-placement-view="full" class="' + (state.placementView === "full" ? 'is-active' : '') + '">' +
                '<span>Full course</span>' +
                '<span class="placement-view-count">' + attempt.lessons.length + '</span>' +
              '</button>' +
              '<button type="button" role="tab" aria-selected="' + (state.placementView === "my") + '" data-placement-view="my" class="' + (state.placementView === "my" ? 'is-active' : '') + '">' +
                '<span>Personalized</span>' +
                '<span class="placement-view-count">' + includedNumbers.length + '</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="placement-pace-block">' +
            '<div class="placement-pace-header">' +
              '<label for="placement-pace-select" class="placement-pace-label">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
                '<span>Daily study pace</span>' +
              '</label>' +
              '<span class="placement-pace-hint">Applied to your plan</span>' +
            '</div>' +
            '<div class="placement-pace-select-wrap">' +
              '<select id="placement-pace-select" class="placement-pace-select" data-placement-pace aria-label="Daily study pace">' +
                paceSelectOptions(activePace) +
              '</select>' +
              '<svg class="placement-pace-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>' +
            '</div>' +
          '</div>' +
          '<div class="placement-plan-metrics">' +
            '<span class="placement-metrics-label">Estimated completion time</span>' +
            '<strong class="placement-total-time">' + placementTime(viewSeconds) + '</strong>' +
            '<div class="placement-plan-tags">' +
              '<span class="placement-tag-chip"><strong>' + planDays.length + '</strong> ' + (planDays.length === 1 ? 'DAY' : 'DAYS') + '</span>' +
              '<span class="placement-tag-sep">·</span>' +
              '<span class="placement-tag-chip"><strong>' + viewLessons + '</strong> OF ' + attempt.course.lessonCount + ' LESSONS</span>' +
            '</div>' +
          '</div>' +
          '<div class="placement-result-actions">' +
            '<button type="button" class="button button-primary placement-start-btn" data-placement-apply>' +
              '<span>Start learning</span>' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>' +
            '</button>' +
            '<button type="button" class="button button-quiet button-small placement-days-toggle-btn" data-placement-days>' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
              '<span>' + (state.placementShowDays ? 'Hide schedule breakdown' : 'See schedule breakdown') + '</span>' +
            '</button>' +
          '</div>' +
        '</section>' +
        dayMarkup +
      '</section>' +
      '<section class="placement-result-lists">' +
        '<article class="placement-list-card placement-known-card">' +
          '<div class="placement-list-header">' +
            '<div class="placement-list-title-wrap">' +
              '<div class="placement-list-icon placement-icon-skip" aria-hidden="true">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
              '</div>' +
              '<div>' +
                '<h2>You already know this</h2>' +
                '<p class="placement-list-desc">Excluded from your daily plan to save time. Toggle on to include.</p>' +
              '</div>' +
            '</div>' +
            '<span class="placement-count-badge placement-badge-skipped">' + skippedKnownCount + ' skipped</span>' +
          '</div>' +
          (knownLessons.length ? '<div class="placement-lessons-list">' + knownLessons.map(lessonToggle).join("") + '</div>' : '<p class="placement-list-empty">No lessons were skipped. Your full course is ready.</p>') +
        '</article>' +
        '<article class="placement-list-card placement-learn-card">' +
          '<div class="placement-list-header">' +
            '<div class="placement-list-title-wrap">' +
              '<div class="placement-list-icon placement-icon-study" aria-hidden="true">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>' +
              '</div>' +
              '<div>' +
                '<h2>You’ll learn this</h2>' +
                '<p class="placement-list-desc">Targeted curriculum scheduled across your learning days.</p>' +
              '</div>' +
            '</div>' +
            '<span class="placement-count-badge placement-badge-active">' + otherLessons.length + (otherLessons.length === 1 ? ' lesson' : ' lessons') + '</span>' +
          '</div>' +
          (otherLessons.length ? '<div class="placement-lessons-list">' + otherLessons.map(lessonToggle).join("") + '</div>' : '<p class="placement-list-empty">All course lessons were matched to your answers.</p>') +
        '</article>' +
        (error ? '<p class="placement-error" role="alert">' + escapeHTML(error) + '</p>' : '') +
      '</section>' +
    '</div>' +
  '</main>';
  return content;
}

const legalContent = {
  about: {
    title: "About this CourseIt workspace",
    intro: "This is an independent learning workspace based on publicly observable CourseIt product pages. It is not connected to the original service.",
    sections: [
      ["The idea", "Long videos are easy to save and hard to finish. This workspace groups source video into lessons, schedules them around a learner’s day, and saves progress."],
      ["How it works", "The app owner configures YouTube, transcript and AI providers. The server uses those providers to build private courses from public videos."],
      ["Your data", "Courses you build and your notes, quizzes, progress and roadmaps are saved to this app's database. Use Settings to export or delete local account data."],
      ["Contact", "Use the support address shown in the footer when the operator has configured one."]
    ]
  },
  privacy: {
    title: "Privacy policy",
    intro: "This informational overview describes the data this independent learning workspace stores. Production deployments must publish the operator's complete privacy policy.",
    sections: [
      ["Account information", "The app stores identity details returned by the configured sign-in provider and an optional verified email address."],
      ["Learning data", "Generated courses, video references, placement tests, notes, quiz attempts, progress, roadmaps and build activity are stored in the app's SQLite database."],
      ["Connected providers", "The server sends public video URLs or transcripts to the video and AI providers configured by the operator. Tavily is optional for further reading."],
      ["Email", "Resend is optional and is used for email verification and course-ready notifications when configured."],
      ["Payments", "This app does not collect payment details or process payments."],
      ["Account controls", "Signed-in users can export or delete locally stored account data from Settings."]
    ]
  },
  terms: {
    title: "Terms and Conditions",
    intro: "This independent recreation provides its learner features at no charge. Production deployments must publish the operator's complete terms.",
    sections: [
      ["Fair use", "Course builds have configurable rolling 30-day limits to protect the app's provider capacity. The current limits are shown on the Free access page."],
      ["AI-generated material", "Generated course materials can contain errors. Verify important technical, medical, legal or other consequential information."],
      ["Video playback", "Videos play through YouTube's embedded player and remain subject to YouTube's terms."],
      ["Payments", "The app has no paid plans, checkout, subscriptions or payment collection."]
    ]
  },
};

function legalPage(kind) {
  const content = legalContent[kind];
  const configuredUrl = state.config?.legalPolicies?.[kind];
  if (configuredUrl && kind !== "about") {
    const label = kind === "privacy" ? "Privacy policy" : "Terms of service";
    return header() + '<main id="main" class="section"><article class="container legal-copy"><p class="eyebrow">Operator policy</p><h1>' + label + '</h1><p>The policy for this deployment is published at the link below.</p><p><a class="button button-primary" href="' + escapeHTML(configuredUrl) + '" target="_blank" rel="noreferrer">Read the ' + label.toLowerCase() + '</a></p></article></main>' + footer();
  }
  const sections = content.sections.map(section => '<section><h2>' + section[0] + '</h2><p>' + section[1] + '</p></section>').join("");
  return header() + '<main id="main" class="section"><article class="container legal-copy"><p class="eyebrow">Independent recreation</p><h1>' + content.title + '</h1><p class="legal-date">Informational overview · replace with operator policy before production</p><p>' + content.intro + '</p>' + sections + '</article></main>' + footer();
}

function lessonRows(course, day) {
  const lessons = course.lessonsByDay[String(day)];
  if (!lessons || !lessons.length) {
    return '<p class="empty-state">No lessons are scheduled for this day.</p>';
  }
  return '<div class="lesson-list">' + lessons.map(lesson => {
    const completed = lessonIsComplete(course, lesson);
    const canLearn = Boolean(state.session && (course.isOwner || course.isEnrolled));
    const open = canLearn ? '<a class="lesson-row' + (completed ? ' is-completed' : '') + '" href="/courses/' + escapeHTML(course.slug) + '/' + lesson.number + '">' : '<div class="lesson-row lesson-row-locked">';
    const close = canLearn ? '</a>' : '</div>';
    return open +
      '<span class="lesson-number" aria-label="' + (completed ? 'Completed' : 'Lesson ' + lesson.number) + '">' + (completed ? tickIconSvg(14, 2.4, "lesson-number-tick") : lesson.number) + '</span>' +
      '<div class="lesson-text"><strong>' + escapeHTML(lesson.title) + '</strong><small>' + escapeHTML(lesson.summary) + '</small></div>' +
      '<div class="lesson-meta"><span class="lesson-duration">' + escapeHTML(lesson.duration) + '</span><span class="lesson-tag">' + (completed ? 'Completed' : canLearn ? (course.isGenerated ? 'Notes & quiz' : 'Video lesson') : 'Enroll to open') + '</span></div>' +
      '<span class="lesson-play" aria-hidden="true">' + (canLearn ? playIconSvg(12) : lockIconSvg(12)) + '</span>' + close;
  }).join("") + '</div>';
}

function placementBanner(course) {
  if (!course.isOwner && !course.isEnrolled) return '';
  const attempt = state.placementSummary?.courseSlug === course.slug ? state.placementSummary : null;
  if (!attempt && !state.session) return '<section class="placement-banner-card"><div class="placement-banner-text"><strong>Fast-track your learning</strong><p>Already know some of this? Sign in to take the optional placement test and skip lessons you know.</p></div><a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent('/courses/' + course.slug) + '">Sign in</a></section>';
  if (!attempt) return '<section class="placement-banner-card"><div class="placement-banner-text"><strong>Fast-track your learning</strong><p>Already know some of this? A 2-minute test skips the lessons you already know.</p></div><a class="button button-primary" href="/build/' + escapeHTML(course.slug) + '/test">Take the placement test</a></section>';
  if (attempt.status === "in_progress") return '<section class="placement-banner-card is-active"><div class="placement-banner-text"><strong>Placement test in progress</strong><p>Your placement test is in progress. Continue where you left off to optimize your plan.</p></div><a class="button button-primary" href="/build/' + escapeHTML(course.slug) + '/test?attempt=' + encodeURIComponent(attempt.id) + '">Continue placement test →</a></section>';
  const resultHref = '/build/' + encodeURIComponent(course.slug) + '/test?result=' + encodeURIComponent(attempt.id);
  const label = attempt.status === "applied" ? "See or change skipped lessons" : "See your placement result";
  const summary = attempt.status === "applied"
    ? 'Placement test: ' + escapeHTML(attempt.score) + '. Lessons you know are skipped in your plan.'
    : attempt.status === "skipped"
      ? 'Placement test skipped. Your current plan still includes all lessons.'
      : 'Placement test: ' + escapeHTML(attempt.score) + '. Review the lessons matched to your answers.';
  return '<section class="placement-banner-card"><div class="placement-banner-text"><strong>' + (attempt.status === "applied" ? "Personalized fast-track applied" : "Placement result available") + '</strong><p>' + summary + '</p></div><a class="button button-primary" href="' + resultHref + '">' + label + '</a></section>';
}

function roadmapPickerDialog(courseSlug) {
  if (!state.session) return '';
  const roadmaps = state.dashboard?.roadmaps || [];
  const choices = roadmaps.map(roadmap => '<button class="roadmap-picker-option" type="button" data-roadmap-choice="' + escapeHTML(roadmap.id) + '"><span>' + escapeHTML(roadmap.name) + '</span><small>' + roadmap.stages.length + (roadmap.stages.length === 1 ? ' stage' : ' stages') + ' · ' + roadmap.courses.length + (roadmap.courses.length === 1 ? ' course' : ' courses') + '</small></button>').join('');
  return '<dialog id="roadmap-picker-dialog" class="roadmap-picker-dialog"><header><div><p class="eyebrow">ADD COURSE</p><h2>Choose a roadmap</h2></div><button class="icon-button" type="button" data-roadmap-picker-close aria-label="Close">×</button></header><div class="roadmap-picker-options">' + (choices || '<p class="empty-state">Create a roadmap to organize this course into a learning path.</p>') + '</div><form id="roadmap-picker-create-form"><label for="roadmap-picker-name">Or create a roadmap</label><div><input id="roadmap-picker-name" name="name" maxlength="100" placeholder="e.g. Frontend developer path" required><button class="button button-primary" type="submit">Create and add</button></div><input type="hidden" name="courseSlug" value="' + escapeHTML(courseSlug) + '"></form></dialog>';
}

function courseShareDialog(course) {
  if (!course) return '';
  const url = window.location.origin + "/courses/" + encodeURIComponent(course.slug);
  const isPublic = course.visibility === "public";
  const inCommunity = Boolean(course.inCommunity);
  const statusNote = isPublic
    ? inCommunity
      ? '<strong>Public · In community</strong> · Anyone with this link or browsing the community catalog can view and enroll.'
      : '<strong>Public via link</strong> · Anyone with this link can view and enroll. (Not listed in community catalog)'
    : '<strong>Private course</strong> · Only you can view this course right now.';

  const communityBtn = course.isGenerated && course.isOwner
    ? inCommunity
      ? '<button class="button button-quiet button-small" type="button" data-course-community-action="remove" data-course-slug="' + escapeHTML(course.slug) + '">Remove from community catalog</button>'
      : '<button class="button button-primary button-small" type="button" data-course-community-action="add" data-course-slug="' + escapeHTML(course.slug) + '">Share in community catalog</button>'
    : '';

  const makePrivateBtn = course.isGenerated && course.isOwner && isPublic
    ? '<button class="button button-quiet button-small" type="button" data-course-make-private data-course-slug="' + escapeHTML(course.slug) + '">Make private (disable link)</button>'
    : '';

  const tweetText = encodeURIComponent("Check out this course: " + course.title);
  const tweetUrl = "https://twitter.com/intent/tweet?text=" + tweetText + "&url=" + encodeURIComponent(url);
  const linkedinUrl = "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url);
  const whatsappUrl = "https://api.whatsapp.com/send?text=" + encodeURIComponent(course.title + " " + url);

  return '<dialog id="course-share-dialog" class="course-share-dialog">' +
    '<header class="course-share-header">' +
      '<h2>Share course</h2>' +
      '<button class="icon-button" type="button" data-course-share-close aria-label="Close">×</button>' +
    '</header>' +
    '<div class="course-share-body">' +
      '<div class="course-share-link-box">' +
        '<input type="text" id="course-share-url-input" class="course-share-url-input" readonly value="' + escapeHTML(url) + '" aria-label="Course link">' +
        '<button type="button" class="button button-primary" data-copy-share-input>Copy</button>' +
      '</div>' +
      '<div class="course-share-status-card">' +
        '<p class="course-share-status-text">' + statusNote + '</p>' +
        (communityBtn || makePrivateBtn ? '<div class="course-share-actions-row">' + communityBtn + makePrivateBtn + '</div>' : '') +
      '</div>' +
      '<div class="course-share-socials">' +
        '<span class="course-share-socials-label">Quick share</span>' +
        '<div class="course-share-social-buttons">' +
          '<a class="button button-quiet button-small" href="' + tweetUrl + '" target="_blank" rel="noopener noreferrer">𝕏 Post</a>' +
          '<a class="button button-quiet button-small" href="' + linkedinUrl + '" target="_blank" rel="noopener noreferrer">LinkedIn</a>' +
          '<a class="button button-quiet button-small" href="' + whatsappUrl + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' +
          '<button type="button" class="button button-quiet button-small" data-native-share data-title="' + escapeHTML(course.title) + '" data-url="' + escapeHTML(url) + '">More...</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</dialog>';
}

function coursePage(course) {
  const overallProgress = courseCompletion(course);
  const dayButtons = Array.from({length: course.planDays}, (_, index) => {
    const day = index + 1;
    const dayState = dayCompletion(course, day);
    return '<button class="day-tab" role="tab" id="day-tab-' + day + '" aria-selected="' + (day === 1) + '" aria-controls="day-panel" data-day="' + day + '"><span>Day ' + day + '</span>' + (dayState.done ? '<span class="day-tab-icon">' + tickIconSvg(12, 2.4) + '</span>' : day === 1 ? '<span class="day-tab-icon">•</span>' : '') + '</button>';
  }).join("");
  const courseHref = "/courses/" + course.slug;
  const image = course.thumbnailUrl || (course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : "");
  const shareCourseAction = '<button type="button" data-course-share-open data-course-slug="' + escapeHTML(course.slug) + '">Share course</button>';
  const communityMenuAction = course.isGenerated && course.isOwner
    ? course.inCommunity
      ? '<button type="button" data-course-community-action="remove" data-course-slug="' + escapeHTML(course.slug) + '">Remove from community</button>'
      : '<button type="button" data-course-community-action="add" data-course-slug="' + escapeHTML(course.slug) + '">Share in community</button>'
    : '';
  const makePrivateAction = course.isGenerated && course.isOwner && course.visibility === "public"
    ? '<button type="button" data-course-make-private data-course-slug="' + escapeHTML(course.slug) + '">Make private (disable link)</button>'
    : '';
  const enrollAction = !course.isOwner && !course.isEnrolled
    ? state.session
      ? '<button type="button" data-enroll-course="' + escapeHTML(course.slug) + '">Enroll in this course</button>'
      : '<a href="/login?callbackUrl=' + encodeURIComponent(courseHref) + '">Sign in to enroll in this course</a>'
    : '';
  const roadmapAction = state.session
    ? '<button type="button" data-roadmap-add="' + escapeHTML(course.slug) + '">Add to a roadmap</button>'
    : '<a href="/login?callbackUrl=' + encodeURIComponent(courseHref) + '">Sign in to add to a roadmap</a>';
  const deleteCourseAction = course.isOwner
    ? '<button type="button" class="menu-item-danger" data-course-delete data-course-slug="' + escapeHTML(course.slug) + '">Delete course</button>'
    : course.isEnrolled
      ? '<button type="button" class="menu-item-danger" data-course-unenroll data-course-slug="' + escapeHTML(course.slug) + '">Leave course</button>'
      : '';
  const courseMenuItems = shareCourseAction + communityMenuAction + makePrivateAction + roadmapAction + enrollAction + deleteCourseAction;
  const paceOptions = paceSelectOptions(course.minutesPerDay);
  const buildCompletion = course.isOwner && new URLSearchParams(location.search).get("built") === "1"
    ? '<section class="course-ready-banner"><div><p class="eyebrow">Step 1 of 2 · ' + escapeHTML(course.title) + '</p><h2>Your course is ready.</h2><p>Check what you already know, start at lesson 1, or review your complete plan.</p></div><div class="course-ready-actions"><a class="button button-primary" href="/build/' + escapeHTML(course.slug) + '/test">Take the 2-minute placement test</a><a class="button button-quiet" href="/courses/' + escapeHTML(course.slug) + '/1">Start from lesson 1</a><a class="course-ready-plan" href="#plan-section">See the whole plan ↓</a></div></section>' : '';
  const badge = course.isLocalPreview
    ? '<span class="local-badge">Sample course</span>'
    : course.isGenerated
      ? '<span class="local-badge">' + (course.visibility === "public" ? "Public course" : "Private course") + '</span>'
      : '';
  const allLessons = Object.values(course.lessonsByDay || {}).flat().sort((a, b) => a.number - b.number);
  const progressRows = courseProgressRows(course.slug);
  const nextIncomplete = allLessons.find(lesson => !lessonIsComplete(course, lesson));
  let targetLesson = nextIncomplete || allLessons[0];
  if (progressRows.length) {
    const recentRow = [...progressRows]
      .filter(r => r.updatedAt)
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
    if (recentRow) {
      const recentLesson = allLessons.find(l => l.number === recentRow.lessonNumber);
      if (recentLesson && !lessonIsComplete(course, recentLesson)) {
        targetLesson = recentLesson;
      }
    }
  }
  let primaryCta = '';
  if (targetLesson && (course.isOwner || course.isEnrolled)) {
    const hasProgress = overallProgress.completed > 0 || progressRows.length > 0;
    const ctaText = overallProgress.done
      ? 'Review course · Lesson 1'
      : (hasProgress
        ? 'Resume Lesson ' + targetLesson.number
        : 'Start Lesson 1');
    const solidPlaySvg = '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m4.5 2.5 9 5.5-9 5.5z"/></svg>';
    primaryCta = '<div class="course-hero-cta"><a class="button button-primary" href="/courses/' + escapeHTML(course.slug) + '/' + targetLesson.number + '">' + solidPlaySvg + '<span>' + ctaText + '</span></a></div>';
  }
  const backNav = getCourseBackNavigation();
  const isSynthesizing = course.buildStatus && course.buildStatus !== 'completed';
  const synthesisBanner = isSynthesizing
    ? '<div class="course-synthesis-banner" id="course-synthesis-banner"><div class="synthesis-badge"><span class="active-build-dot" aria-hidden="true"></span><span>AI Background Synthesis Active</span></div><p><strong>' + (course.completedLessonsCount || 0) + ' of ' + course.lessonCount + ' lessons</strong> fully synthesized with notes & active recall quizzes. Day 1 is fully unlocked for study while remaining modules synthesize in the background.</p></div>'
    : '';
  const content = '<main id="main">' +
    '<section class="container course-top">' +
      '<a class="course-back-link" href="' + escapeHTML(backNav.href) + '"><span aria-hidden="true">←</span><span>' + escapeHTML(backNav.label) + '</span></a>' +
      '<div class="course-heading">' +
        '<div class="course-cover">' + (image ? '<img src="' + image + '" alt="" referrerpolicy="no-referrer">' : "") + '</div>' +
        '<div><div class="course-meta-bar">' + badge + '<div class="course-byline"><span>' + escapeHTML(course.creator) + '</span><span class="byline-sep">·</span><span>' + escapeHTML(course.duration) + '</span><span class="byline-sep">·</span><span>' + escapeHTML(course.lessonCount) + ' lessons</span></div></div><h1>' + escapeHTML(course.title) + '</h1><p>' + escapeHTML(course.description || '') + '</p>' + primaryCta + '</div>' +
        '<div class="course-menu-wrap"><button class="icon-button" id="course-menu-button" aria-label="Course options" aria-expanded="false" aria-controls="course-menu">⋮</button><div class="menu-popover" id="course-menu" hidden>' + courseMenuItems + '</div></div>' +
      '</div>' +
      buildCompletion + placementBanner(course) + (!course.isOwner && !course.isEnrolled ? '<div class="course-access-banner"><div class="course-access-text"><strong>Course preview</strong><p>Enroll to open lessons, take quizzes, save notes, and track your progress.</p></div>' + (state.session ? '<button class="button button-primary" type="button" data-enroll-course="' + escapeHTML(course.slug) + '">Enroll in this course</button>' : '<a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(courseHref) + '">Sign in to enroll</a>') + '</div>' : !state.session ? '<div class="course-access-banner"><div class="course-access-text"><strong>Course preview</strong><p>Sign in to open lessons, take quizzes, save notes, and track progress.</p></div><a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(courseHref) + '">Sign in to learn</a></div>' : '') + roadmapPickerDialog(course.slug) + courseShareDialog(course) + synthesisBanner +
      '<section class="plan-section" id="plan-section" aria-label="The plan">' +
        '<div class="plan-header">' +
          '<h2>The plan</h2>' +
          '<span class="plan-header-badge">' + course.planDays + (course.planDays === 1 ? ' day' : ' days') + ' at ' + course.minutesPerDay + ' min a day</span>' +
        '</div>' +
        '<div class="course-progress-card">' +
          '<div class="course-progress-header">' +
            '<div class="course-progress-left">' +
              '<span id="course-progress-label">' + overallProgress.completed + ' of ' + overallProgress.total + ' lessons completed</span>' +
            '</div>' +
            '<div class="course-progress-right">' +
              '<strong id="course-complete-label" class="course-complete-pill"' + (overallProgress.done ? '' : ' hidden') + '>' + tickIconSvg(12, 2.4) + '<span>Course completed</span></strong>' +
              '<span class="course-progress-percent" id="course-progress-percent">' + (overallProgress.total ? Math.round(overallProgress.completed / overallProgress.total * 100) : 0) + '%</span>' +
            '</div>' +
          '</div>' +
          '<div class="course-progress-track" aria-hidden="true"><span style="width: ' + (overallProgress.total ? Math.round(overallProgress.completed / overallProgress.total * 100) : 0) + '%"></span></div>' +
        '</div>' +
        '<div class="day-tabs" role="tablist" aria-label="Study plan days">' + dayButtons + '</div>' +
        '<section id="day-panel" role="tabpanel" aria-labelledby="day-tab-1">' +
          '<div class="day-heading">' +
            '<div class="day-heading-left">' +
              '<h3 id="day-title">Day 1</h3>' +
              '<span class="day-summary-badge" id="day-summary">' + course.firstDayCount + ' lessons · ' + escapeHTML(course.firstDayDuration) + '</span>' +
            '</div>' +
            '<span class="today-pill' + (dayCompletion(course, 1).done ? ' is-complete' : '') + '" id="course-day-status">' + (dayCompletion(course, 1).done ? 'Day complete' : 'Today') + '</span>' +
          '</div>' +
          '<div id="lesson-rows">' + lessonRows(course, 1) + '</div>' +
        '</section>' +
        (state.session && (course.isOwner || course.isEnrolled) ?
          '<form class="plan-preference" id="plan-form" data-course="' + escapeHTML(course.slug) + '">' +
            '<div class="plan-preference-info">' +
              '<div class="plan-preference-icon">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
              '</div>' +
              '<div class="plan-preference-text">' +
                '<strong class="plan-preference-title">Daily study pace</strong>' +
                '<span class="plan-preference-desc">Defaults to your universal setting (' + currentDailyMinutes() + ' min/day) unless customized for this course.</span>' +
              '</div>' +
            '</div>' +
            '<div class="plan-preference-controls">' +
              '<select id="plan-minutes" name="minutesPerDay" aria-label="Study pace for this course">' + paceOptions + '</select>' +
              '<div id="plan-custom-input-wrap" class="plan-custom-input-wrap" hidden>' +
                '<input type="number" id="plan-custom-minutes" name="customMinutes" min="5" max="480" placeholder="Min" aria-label="Custom minutes per day">' +
                '<span class="custom-min-suffix">min</span>' +
              '</div>' +
              '<button class="button button-primary button-small" type="submit">Save plan</button>' +
            '</div>' +
          '</form>' : '') +
      '</section>' +
    '</section>' +
  '</main>';
  const breadcrumbs = [
    { label: "Workspace", href: "/dashboard" },
    { label: "My courses", href: "/my-courses" },
    { label: course.title, href: courseHref }
  ];
  if (course.furtherReading?.length) {
    const resources = course.furtherReading.map(item => '<li><a href="' + escapeHTML(item.url) + '" target="_blank" rel="noreferrer">' + escapeHTML(item.title) + '</a><span>' + escapeHTML(item.snippet) + '</span></li>').join("");
    return state.session ? appShell(content.replace('</main>', '<section class="workspace-page workspace-lower-section further-reading"><h2>Further reading</h2><ul>' + resources + '</ul></section></main>'), "/my-courses", breadcrumbs) : header() + content + footer();
  }
  return state.session ? appShell(content, "/my-courses", breadcrumbs) : header() + content + footer();
}

function courseAccessPage(course) {
  const destination = '/courses/' + encodeURIComponent(course.slug);
  const markup = '<main id="main" class="course-access-page"><a class="roadmap-back-link" href="' + destination + '">← Back to course overview</a><section class="course-access-panel"><p class="eyebrow">COURSE ACCESS</p><h1>Join this course to start learning.</h1><p>Enrollment adds this shared course to your learning shelf and unlocks its lessons, notes, quizzes, and progress tracking.</p>' + (state.session ? '<button class="button button-primary" type="button" data-enroll-course="' + escapeHTML(course.slug) + '">Enroll in this course</button>' : '<a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(destination) + '">Sign in to enroll</a>') + '</section></main>';
  return state.session ? appShell(markup, '/my-courses') : header() + markup + footer();
}

function buildCompletionPage(course) {
  if (!course) return notFoundPage();
  const attempt = state.placementSummary?.courseSlug === course.slug ? state.placementSummary : null;
  const testHref = attempt
    ? '/build/' + encodeURIComponent(course.slug) + '/test?' + (attempt.status === "in_progress" ? "attempt=" : "result=") + encodeURIComponent(attempt.id)
    : '/build/' + encodeURIComponent(course.slug) + '/test';
  const testLabel = attempt?.status === "in_progress" ? "Continue placement test"
    : attempt ? "See your placement result" : "Take the 2-minute placement test";
  const mappedLessons = Object.values(course.lessonsByDay || {}).flat().sort((a, b) => a.number - b.number).slice(0, 4);
  const firstLessons = mappedLessons.length ? mappedLessons.map(lesson => {
    const seconds = Math.max(0, Number(lesson.startSeconds) || 0);
    const timestamp = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    return '<li><a href="/courses/' + encodeURIComponent(course.slug) + '/' + lesson.number + '">' + escapeHTML(lesson.title) + '</a><span>▶ ' + timestamp + '</span></li>';
  }).join("") : '<li>Your course lessons are ready.</li>';
  const videos = course.videos?.length || 1;
  return '<main id="main" class="build-ready-page"><header class="build-ready-topbar"><a class="button button-quiet" href="/courses/' + encodeURIComponent(course.slug) + '">← Back to course</a></header><div class="build-ready-grid"><section class="build-ready-main"><div class="build-ready-heading">' + (course.thumbnailUrl ? '<img src="' + escapeHTML(course.thumbnailUrl) + '" alt="" referrerpolicy="no-referrer">' : '') + '<div><span class="placement-pill">Step 1 of 2 · ' + escapeHTML(course.title) + '</span><h1>Your <em>course is ready.</em></h1></div></div><p class="build-ready-progress"><span>Your course is ready</span><strong>100%</strong></p><div class="build-ready-bar"><span></span></div><ol class="build-ready-steps"><li><span>' + tickIconSvg(12, 2.4) + '</span><div><strong>Read the video transcripts</strong><small>' + videos + ' source video' + (videos === 1 ? '' : 's') + ' processed</small></div><b>Done</b></li><li><span>' + tickIconSvg(12, 2.4) + '</span><div><strong>Plan lessons and quizzes with Nemotron</strong><small>' + course.lessonCount + ' course lessons prepared</small></div><b>Done</b></li><li><span>' + tickIconSvg(12, 2.4) + '</span><div><strong>Map the lessons into your course</strong><small>Your study plan is ready</small></div><b>Done</b></li></ol><div class="build-ready-actions"><a class="button button-primary" href="' + testHref + '">' + testLabel + '</a><a class="button button-quiet" href="/courses/' + encodeURIComponent(course.slug) + '/1">Start from lesson 1</a><a class="build-ready-plan-link" href="/courses/' + encodeURIComponent(course.slug) + '#plan-section">See the whole plan</a></div></section><aside class="build-ready-aside"><article class="build-ready-stat"><span>LESSONS</span><strong>' + course.lessonCount + '</strong></article><article class="build-ready-stat"><span>VIDEOS</span><strong>' + videos + '</strong></article><article class="build-ready-first"><h2>First lessons mapped</h2><ul>' + firstLessons + '</ul></article></aside></div></main>';
}

function notFoundPage() {
  return header() + '<main id="main" class="container not-found"><div><p class="eyebrow">CourseIt</p><h1>That page is not in this preview.</h1><a class="button button-primary" href="/">Back to the homepage</a></div></main>' + footer();
}

function applyTheme() {
  try {
    const saved = localStorage.getItem("courseit-local-theme");
    if (saved === "dark" || saved === "light") {
      state.theme = saved;
    } else if (typeof document !== "undefined" && document.documentElement.dataset.theme) {
      state.theme = document.documentElement.dataset.theme;
    }
  } catch { state.theme = "light"; }
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#121417" : "#c2410c");
  }
}

function showToast(message) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => { toast.hidden = true; }, 3200);
}

function updatePageMetaAndFocus() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const pathParts = pathname.split("/").filter(Boolean);
  let title = "CourseIt · Alpine Study Sanctuary";
  let announcement = "Navigated to home page";

  if (pathname === "/") {
    title = "CourseIt · Learn at your pace";
    announcement = "Navigated to home page";
  } else if (pathname === "/login") {
    title = "Sign In · CourseIt";
    announcement = "Navigated to sign in";
  } else if (pathname === "/pricing") {
    title = "Free Access · CourseIt";
    announcement = "Navigated to pricing and access";
  } else if (pathname === "/dashboard") {
    title = "Dashboard · CourseIt";
    announcement = "Navigated to workspace dashboard";
  } else if (pathname === "/my-courses") {
    title = "My Courses · CourseIt";
    announcement = "Navigated to my courses";
  } else if (pathname === "/new") {
    title = "Course Studio · CourseIt";
    announcement = "Navigated to course studio";
  } else if (pathname === "/roadmaps") {
    title = "Roadmaps · CourseIt";
    announcement = "Navigated to learning roadmaps";
  } else if (pathname === "/notes") {
    title = "Study Notes · CourseIt";
    announcement = "Navigated to study notes";
  } else if (pathname === "/inbox") {
    title = "Studio Ledger · CourseIt";
    announcement = "Navigated to studio ledger inbox";
  } else if (pathname === "/settings") {
    title = "Settings · CourseIt";
    announcement = "Navigated to settings";
  } else if (pathname === "/profile") {
    title = "Profile · CourseIt";
    announcement = "Navigated to learner profile";
  } else if (pathname === "/community") {
    title = "The Commons · CourseIt";
    announcement = "Navigated to community courses and roadmaps";
  } else if (pathParts[0] === "courses" && pathParts.length >= 2) {
    const course = bySlug(pathParts[1]);
    if (course) {
      if (pathParts.length >= 3 && state.lesson) {
        title = "Lesson " + state.lesson.number + ": " + state.lesson.title + " · " + course.title + " · CourseIt";
        announcement = "Navigated to lesson " + state.lesson.number + ": " + state.lesson.title;
      } else {
        title = course.title + " · CourseIt";
        announcement = "Navigated to course " + course.title;
      }
    }
  } else if (pathParts[0] === "build" && pathParts.length >= 2) {
    const course = bySlug(pathParts[1]);
    title = "Build Course: " + (course ? course.title : "Ready") + " · CourseIt";
    announcement = "Navigated to course build summary";
  } else if (pathParts[0] === "roadmaps" && pathParts.length === 2 && state.roadmapView) {
    title = state.roadmapView.name + " · Roadmaps · CourseIt";
    announcement = "Navigated to roadmap " + state.roadmapView.name;
  }

  document.title = title;

  let announcer = document.getElementById("a11y-status-announcer");
  if (!announcer) {
    announcer = document.createElement("div");
    announcer.id = "a11y-status-announcer";
    announcer.className = "visually-hidden a11y-live-region";
    announcer.setAttribute("aria-live", "polite");
    announcer.setAttribute("aria-atomic", "true");
    document.body.appendChild(announcer);
  }
  announcer.textContent = announcement;

  const main = document.getElementById("main");
  if (main) {
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
  }
}

function render() {
  applyTheme();
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  if (state.sessionResolved && !state.session && isProtectedRoute(pathname)) {
    const callbackUrl = window.location.pathname + window.location.search + window.location.hash;
    const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callbackUrl);
    if (window.location.pathname !== "/login") {
      history.replaceState(null, "", loginUrl);
    }
    const markup = authPage();
    destroyCustomPlayer();
    if (youtubeProgressTimer) window.clearInterval(youtubeProgressTimer);
    youtubeProgressTimer = null;
    watchedSecondsThisLesson = 0;
    lastReportedWatchedSeconds = 0;
    lastWatchSyncAttemptedSeconds = 0;
    lastWatchedPlayerTime = null;
    videoProgressSaving = false;
    if (inboxPollTimer) {
      clearInterval(inboxPollTimer);
      inboxPollTimer = null;
    }
    try { youtubePlayer?.destroy?.(); } catch {}
    youtubePlayer = null;
    youtubePlayerReady = false;
    app.innerHTML = markup;
    updatePageMetaAndFocus();
    bindInteractions();
    return;
  }
  const pathParts = pathname.split("/").filter(Boolean);
  if (state.session && pathParts[0] === "courses" && pathParts[1]) rememberRecent(pathParts[1]);
  let markup = "";
  if (pathname === "/") markup = homePage();
  else if (pathname === "/pricing") markup = pricingPage();
  else if (pathname === "/login") markup = authPage();
  else if (pathname === "/new") markup = createCoursePage();
  else if (pathname === "/dashboard") markup = dashboardPage();
  else if (pathname === "/my-courses") markup = myCoursesPage();
  else if (pathname === "/roadmaps") markup = roadmapsPage();
  else if (pathParts[0] === "roadmaps" && pathParts.length === 2) markup = roadmapDetailPage(state.roadmapView, state.roadmapError);
  else if (pathname === "/notes") markup = notesPage();
  else if (pathname === "/inbox") markup = inboxPage();
  else if (pathname === "/profile") markup = profilePage();
  else if (pathname === "/settings") markup = settingsPage();
  else if (pathname === "/community") markup = communityPage();
  else if (pathname === "/about") markup = legalPage("about");
  else if (pathname === "/privacy") markup = legalPage("privacy");
  else if (pathname === "/terms") markup = legalPage("terms");
  else if (pathname.startsWith("/build/") && pathname.endsWith("/test")) {
    const course = bySlug(pathname.split("/").filter(Boolean)[1]);
    markup = course ? (course.isOwner || course.isEnrolled ? placementPage(course, state.placement, state.placementError) : courseAccessPage(course)) : notFoundPage();
  } else if (/^\/build\/[^/]+$/.test(pathname)) {
    const course = bySlug(pathParts[1]);
    markup = course ? (course.isOwner || course.isEnrolled ? buildCompletionPage(course) : coursePage(course)) : notFoundPage();
  } else if (pathname.startsWith("/courses/")) {
    const parts = pathname.split("/").filter(Boolean);
    const course = bySlug(parts[1]);
    markup = parts.length > 2 ? (course ? (course.isOwner || course.isEnrolled ? lessonPage(course, parts[2]) : courseAccessPage(course)) : notFoundPage()) : (course ? coursePage(course) : notFoundPage());
  } else markup = notFoundPage();
  destroyCustomPlayer();
  if (youtubeProgressTimer) window.clearInterval(youtubeProgressTimer);
  youtubeProgressTimer = null;
  watchedSecondsThisLesson = 0;
  lastReportedWatchedSeconds = 0;
  lastWatchSyncAttemptedSeconds = 0;
  lastWatchedPlayerTime = null;
  videoProgressSaving = false;
  if (inboxPollTimer && pathname !== "/inbox") {
    clearInterval(inboxPollTimer);
    inboxPollTimer = null;
  }
  try { youtubePlayer?.destroy?.(); } catch {}
  youtubePlayer = null;
  youtubePlayerReady = false;
  app.innerHTML = markup;
  initializeYouTubePlayer();
  updatePageMetaAndFocus();
  bindInteractions();
  if (window.location.hash) requestAnimationFrame(() => document.querySelector(window.location.hash)?.scrollIntoView());
}

function updateCourseInState(updated) {
  const update = course => { if (course?.slug === updated.slug) Object.assign(course, updated); };
  courses.forEach(update);
  state.dashboard?.courses?.forEach(update);
  state.dashboard?.enrolledCourses?.forEach(update);
}

function updateRoadmapInState(roadmap) {
  state.roadmapView = roadmap;
  if (state.dashboard) {
    state.dashboard.roadmaps ||= [];
    const index = state.dashboard.roadmaps.findIndex(item => item.id === roadmap.id);
    if (index >= 0) state.dashboard.roadmaps[index] = roadmap;
    else state.dashboard.roadmaps.unshift(roadmap);
  }
}

async function refreshLearnerCollections() {
  if (!state.session) return;
  const [courseData, dashboardData] = await Promise.all([api("/api/courses"), api("/api/dashboard")]);
  courses = courseData.courses || [];
  state.dashboard = dashboardData;
}

async function saveRoadmapStages(roadmapId, stages) {
  const result = await api("/api/roadmaps/" + encodeURIComponent(roadmapId) + "/courses", {
    method: "PUT", body: jsonBody({ stages })
  });
  updateRoadmapInState(result.roadmap);
  return result.roadmap;
}

async function addCourseToRoadmap(roadmapId, courseSlug) {
  let roadmap = (state.dashboard?.roadmaps || []).find(item => item.id === roadmapId);
  if (!roadmap && state.roadmapView?.id === roadmapId) roadmap = state.roadmapView;
  if (!roadmap) roadmap = (await api("/api/roadmaps/" + encodeURIComponent(roadmapId))).roadmap;
  const stages = roadmapStagePayload(roadmap);
  if (!stages.length) stages.push({ title: "Stage 1", courseSlugs: [] });
  if (stages.some(stage => stage.courseSlugs.includes(courseSlug))) return { roadmap, alreadyAdded: true };
  stages.at(-1).courseSlugs.push(courseSlug);
  roadmap = await saveRoadmapStages(roadmapId, stages);
  await refreshLearnerCollections();
  updateRoadmapInState(roadmap);
  return { roadmap, alreadyAdded: false };
}

async function copyLink(url, label) {
  try {
    await navigator.clipboard.writeText(url);
    showToast(label + " link copied.");
  } catch {
    showToast("Copy this link: " + url);
  }
}

async function loadPlacementRoute() {
  const parts = location.pathname.split("/").filter(Boolean);
  const slug = parts[1];
  if (!slug) return;
  state.placementLoading = true;
  state.placementError = "";
  render();
  try {
    const params = new URLSearchParams(location.search);
    const attemptId = params.get("attempt") || params.get("result");
    const payload = attemptId
      ? await api("/api/placement-tests/" + encodeURIComponent(attemptId))
      : await api("/api/courses/" + encodeURIComponent(slug) + "/placement-tests", { method: "POST", body: "{}" });
    state.placement = payload.attempt;
    state.placementPace = payload.attempt.minutesPerDay || currentDailyMinutes();
    state.placementPaceChanged = false;
    state.placementChoice = null;
    state.placementSkipChoice = false;
    const query = payload.attempt.status === "in_progress" ? "?attempt=" : "?result=";
    if (!attemptId) history.replaceState(null, "", location.pathname + query + encodeURIComponent(payload.attempt.id));
  } catch (error) {
    state.placement = null;
    state.placementError = error.message;
  } finally {
    state.placementLoading = false;
    render();
  }
}

async function refreshPlacementSummary(slug) {
  const result = await api("/api/courses/" + encodeURIComponent(slug) + "/placement-tests/latest");
  state.placementSummary = result.attempt || null;
  return state.placementSummary;
}

async function loadRoadmapRoute() {
  const id = location.pathname.split("/").filter(Boolean)[1];
  state.roadmapLoading = true;
  state.roadmapError = "";
  render();
  try {
    const result = await api("/api/roadmaps/" + encodeURIComponent(id));
    state.roadmapView = result.roadmap;
  } catch (error) {
    state.roadmapView = null;
    state.roadmapError = error.message;
  } finally {
    state.roadmapLoading = false;
    render();
  }
}

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;
  youtubeApiPromise = new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => { youtubeApiPromise = null; reject(new Error("YouTube player API timed out.")); }, 15000);
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") previousReady();
      window.clearTimeout(timer);
      resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => { window.clearTimeout(timer); youtubeApiPromise = null; reject(new Error("YouTube player API could not be loaded.")); };
    document.head.append(script);
  });
  return youtubeApiPromise;
}

async function saveVideoWatchActivity(iframe, complete = false, advance = false) {
  if (!state.session || !iframe) return;
  if (complete && iframe.dataset.activitySaved === "true") {
    if (advance && iframe.dataset.nextHref && (iframe.dataset.quizRequired !== "true" || iframe.dataset.quizCompleted === "true") && document.getElementById("lesson-autoplay")?.checked) navigateTo(iframe.dataset.nextHref);
    return;
  }
  if (videoProgressSaving) {
    if (complete) {
      iframe.dataset.pendingVideoCompletion = "true";
      iframe.dataset.pendingVideoAdvance = String(advance);
    }
    return;
  }
  const totalWatched = Math.min(21600, Math.floor(watchedSecondsThisLesson));
  const watchedDelta = Math.max(0, totalWatched - lastReportedWatchedSeconds);
  if (!complete && watchedDelta < 30) return;
  videoProgressSaving = true;
  lastWatchSyncAttemptedSeconds = totalWatched;
  try {
    const payload = { courseSlug: iframe.dataset.course, lessonNumber: Number(iframe.dataset.lesson), watchedSeconds: watchedDelta };
    if (complete) payload.videoCompleted = true;
    const result = await api("/api/progress", { method: "POST", body: jsonBody(payload) });
    lastReportedWatchedSeconds = totalWatched;
    if (complete) iframe.dataset.activitySaved = "true";
    iframe.dataset.quizRequired = String(Boolean(result.progress.quizRequired));
    iframe.dataset.quizCompleted = String(Boolean(result.progress.quizCompleted));
    setProgressState(result.progress);
    if (complete && result.progress.quizRequired && !result.progress.quizCompleted && result.progress.status !== "completed") {
      showToast("Video watched. Complete the lesson quiz to finish this lesson.");
      const countdownEl = document.getElementById("ended-autoplay-timer");
      if (countdownEl) countdownEl.textContent = "Video complete. Take the quiz below to finish this lesson.";
    } else if (complete) {
      showToast("Lesson completed and saved.");
    }
    if (complete && advance && iframe.dataset.nextHref && (!result.progress.quizRequired || result.progress.quizCompleted) && document.getElementById("lesson-autoplay")?.checked) navigateTo(iframe.dataset.nextHref);
  } catch (error) {
    lastWatchSyncAttemptedSeconds = lastReportedWatchedSeconds;
    if (complete) showToast("Video progress could not be saved: " + error.message);
  } finally {
    videoProgressSaving = false;
    if (iframe.dataset.pendingVideoCompletion === "true") {
      const pendingAdvance = iframe.dataset.pendingVideoAdvance === "true";
      delete iframe.dataset.pendingVideoCompletion;
      delete iframe.dataset.pendingVideoAdvance;
      recordWatchedVideo(iframe, pendingAdvance);
    }
  }
}

function recordWatchedVideo(iframe, advance = false) {
  return saveVideoWatchActivity(iframe, true, advance);
}

function recordWatchedTime(iframe) {
  return saveVideoWatchActivity(iframe, false, false);
}

let customPlayerController = null;

function destroyCustomPlayer() {
  if (customPlayerController) {
    customPlayerController.destroy();
    customPlayerController = null;
  }
}

class CustomPlayerController {
  constructor(iframe) {
    this.iframe = iframe;
    this.container = document.getElementById("custom-player-container");
    this.startSeconds = Math.max(0, Number(iframe.dataset.startSeconds) || 0);
    this.endSeconds = Math.max(0, Number(iframe.dataset.endSeconds) || 0);
    this.moduleDuration = Math.max(1, Number(iframe.dataset.watchSeconds) || (this.endSeconds > this.startSeconds ? this.endSeconds - this.startSeconds : 60));
    this.requiredSeconds = Math.min(this.moduleDuration, Math.max(5, this.moduleDuration * 0.8));

    this.isDragging = false;
    this.wasPlayingBeforeDrag = false;
    this.hasEnded = false;
    this.hasPlayed = false;
    this.lastTrackedTime = null;
    this.idleTimer = null;
    this.watchdogTimer = null;
    this.autoplayCountdownInterval = null;
    this.ambientTimer = null;
    this.outsideClickListener = null;
    this.previousVolume = 100;
    this.currentSpeed = 1;
    this.ccEnabled = (typeof localStorage !== "undefined" && localStorage.getItem("courseit-player-cc") === "true");

    this.ambientEnabled = localStorage.getItem("courseit-player-ambient") !== "false";
    this.stableVolumeEnabled = localStorage.getItem("courseit-player-stable-volume") !== "false";
    this.currentQuality = localStorage.getItem("courseit-player-quality") || "auto";
    this.currentAudioTrack = localStorage.getItem("courseit-player-audio-track") || "default";

    this.initElements();
    this.bindEvents();
    this.startWatchdog();
  }

  initElements() {
    this.btnPlay = document.getElementById("player-btn-play");
    this.btnRewind = document.getElementById("player-btn-rewind");
    this.btnForward = document.getElementById("player-btn-forward");
    this.btnMute = document.getElementById("player-btn-mute");
    this.btnCc = document.getElementById("player-btn-cc");
    this.btnSettings = document.getElementById("player-btn-settings");
    this.btnTheater = document.getElementById("player-btn-theater");
    this.btnFullscreen = document.getElementById("player-btn-fullscreen");
    this.volumeSlider = document.getElementById("player-volume-slider");
    this.scrubber = document.getElementById("player-scrubber");
    this.scrubberPlay = document.getElementById("scrubber-play");
    this.scrubberBuffer = document.getElementById("scrubber-buffer");
    this.scrubberThumb = document.getElementById("scrubber-thumb");
    this.scrubberTooltip = document.getElementById("scrubber-tooltip");
    this.timeCurrent = document.getElementById("player-time-current");
    this.timeDuration = document.getElementById("player-time-duration");
    this.controls = document.getElementById("custom-player-controls");
    this.clickOverlay = document.getElementById("player-click-overlay");
    this.centerAction = document.getElementById("player-center-action");
    this.centerPlayIcon = document.getElementById("center-play-icon");
    this.spinner = document.getElementById("player-buffering-spinner");
    this.endedOverlay = document.getElementById("player-ended-overlay");
    this.settingsMenu = document.getElementById("player-settings-menu");
    this.ambientGlow = document.getElementById("player-ambient-glow");

    if (this.timeDuration) {
      this.timeDuration.textContent = this.formatTime(this.moduleDuration);
    }

    const ambientToggle = document.getElementById("player-toggle-ambient");
    if (ambientToggle) ambientToggle.setAttribute("aria-checked", String(this.ambientEnabled));
    const stableVolToggle = document.getElementById("player-toggle-stable-volume");
    if (stableVolToggle) stableVolToggle.setAttribute("aria-checked", String(this.stableVolumeEnabled));

    if (this.ambientGlow) {
      this.ambientGlow.classList.toggle("is-active", this.ambientEnabled);
      this.ambientGlow.classList.remove("is-hidden");
    }

    const qMap = { hd1080: "1080p", hd720: "720p", large: "480p", medium: "360p", small: "240p", tiny: "144p", auto: "Auto" };
    const qLabel = document.getElementById("current-quality-label");
    if (qLabel) qLabel.textContent = qMap[this.currentQuality] || "Auto";

    document.querySelectorAll("[data-quality]").forEach(b => {
      b.classList.toggle("is-selected", b.dataset.quality === this.currentQuality);
    });

    const aLabel = document.getElementById("current-audio-label");
    if (aLabel) aLabel.textContent = this.currentAudioTrack === "default" ? "Original" : this.currentAudioTrack;

    if (this.btnCc) {
      this.btnCc.setAttribute("aria-pressed", String(this.ccEnabled));
      this.btnCc.classList.toggle("is-active", this.ccEnabled);
      this.btnCc.innerHTML = playerCcSvg(this.ccEnabled);
    }
    const isTheater = Boolean(document.querySelector(".lesson-workspace")?.classList.contains("is-theater"));
    if (this.btnTheater) {
      this.btnTheater.innerHTML = playerTheaterSvg(isTheater);
      const label = isTheater ? "Exit theater mode (T)" : "Theater mode (T)";
      this.btnTheater.setAttribute("aria-label", label);
      this.btnTheater.setAttribute("title", label);
    }
  }

  formatTime(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m + ":" + String(rem).padStart(2, "0");
  }

  startWatchdog() {
    if (this.watchdogTimer) clearInterval(this.watchdogTimer);
    this.watchdogTimer = setInterval(() => this.tick(), 250);
  }

  tick() {
    if (!youtubePlayer || !youtubePlayerReady || !document.body.contains(this.iframe)) return;

    let tGlobal = 0;
    let state = -1;
    try {
      tGlobal = youtubePlayer.getCurrentTime() || 0;
      state = youtubePlayer.getPlayerState();
    } catch { return; }

    if (state === 1 && !this.isDragging) {
      this.hasPlayed = true;
      if (this.ambientEnabled) this.updateAmbientGlow(tGlobal);
      if (this.lastTrackedTime !== null) {
        const delta = tGlobal - this.lastTrackedTime;
        if (delta > 0 && delta <= 2.0) {
          watchedSecondsThisLesson += delta;
        }
      }
      this.lastTrackedTime = tGlobal;
    } else {
      this.lastTrackedTime = null;
    }

    // 1. Boundary Clamping: Behind start (pre-roll ad suppression)
    if (this.hasPlayed && tGlobal < this.startSeconds && state === 1) {
      if (!this.seekThrottled) {
        this.seekThrottled = true;
        youtubePlayer.seekTo(this.startSeconds, true);
        setTimeout(() => { this.seekThrottled = false; }, 1000);
      }
      return;
    }

    // 2. Boundary Clamping: Reached or exceeded end (clamp before native YouTube recommendations render)
    const totalDuration = (youtubePlayer.getDuration && youtubePlayer.getDuration()) || this.moduleDuration;
    const effectiveEnd = this.endSeconds > this.startSeconds ? this.endSeconds : (totalDuration > this.startSeconds ? totalDuration : this.startSeconds + this.moduleDuration);

    if (this.hasPlayed && effectiveEnd > this.startSeconds && tGlobal >= (effectiveEnd - 0.35)) {
      if (!this.hasEnded) {
        try { youtubePlayer.pauseVideo(); } catch {}
        this.onModuleEnded();
      }
      return;
    }

    // 3. UI Scrubber Progress (Skip if user is actively dragging)
    if (!this.isDragging) {
      const tRel = Math.max(0, Math.min(this.moduleDuration, tGlobal - this.startSeconds));
      const pct = (tRel / this.moduleDuration) * 100;
      if (this.scrubberPlay) this.scrubberPlay.style.width = pct + "%";
      if (this.scrubberThumb) this.scrubberThumb.style.left = pct + "%";
      if (this.timeCurrent) this.timeCurrent.textContent = this.formatTime(tRel);
      if (this.scrubber) this.scrubber.setAttribute("aria-valuenow", Math.round(pct));

      // Buffer bar
      try {
        const loadedFraction = youtubePlayer.getVideoLoadedFraction() || 0;
        const totalVideoDuration = youtubePlayer.getDuration() || 1;
        const loadedSec = loadedFraction * totalVideoDuration;
        const bufferRel = Math.max(0, Math.min(this.moduleDuration, loadedSec - this.startSeconds));
        const bufferPct = (bufferRel / this.moduleDuration) * 100;
        if (this.scrubberBuffer) this.scrubberBuffer.style.width = bufferPct + "%";
      } catch {}
    }
  }

  updateAmbientGlow(timeSec) {
    if (!this.ambientEnabled || !this.ambientGlow) return;
    const baseHue = 135;
    const shift = Math.floor((timeSec * 2) % 60);
    const h1 = (baseHue + shift) % 360;
    const h2 = (baseHue - 25 + (shift / 2)) % 360;
    this.ambientGlow.style.background =
      'radial-gradient(circle at 50% 60%, hsla(' + h1 + ', 45%, 35%, 0.75) 0%, hsla(' + h2 + ', 50%, 20%, 0.45) 50%, transparent 80%)';
  }

  applyNormalizedVolume(sliderVal) {
    if (!youtubePlayer) return;
    try {
      if (!this.stableVolumeEnabled) {
        youtubePlayer.setVolume(sliderVal);
        return;
      }
      const normalized = sliderVal <= 60
        ? sliderVal * 1.05
        : Math.round(63 + (sliderVal - 60) * 0.425);
      youtubePlayer.setVolume(Math.min(80, Math.round(normalized)));
    } catch {}
  }

  setCaptionsEnabled(enabled) {
    this.ccEnabled = Boolean(enabled);
    if (this.btnCc) {
      this.btnCc.setAttribute("aria-pressed", String(this.ccEnabled));
      this.btnCc.classList.toggle("is-active", this.ccEnabled);
      this.btnCc.innerHTML = playerCcSvg(this.ccEnabled);
    }
    try { localStorage.setItem("courseit-player-cc", String(this.ccEnabled)); } catch {}
    this.applyCaptionsState();
  }

  applyCaptionsState() {
    if (!youtubePlayer) return;
    try {
      if (this.ccEnabled) {
        const tracks = youtubePlayer.getOption?.("captions", "tracklist") || [];
        if (tracks.length > 0) {
          const targetTrack = tracks.find(t => t.languageCode === "en") || tracks[0];
          youtubePlayer.setOption?.("captions", "track", targetTrack);
        }
      } else {
        youtubePlayer.setOption?.("captions", "track", {});
      }
    } catch (e) {
      console.warn("Captions sync error:", e);
    }
  }

  onApiChange(event) {
    try {
      const tracks = youtubePlayer?.getOption?.("captions", "tracklist") || [];
      if (this.btnCc) {
        if (tracks.length === 0) {
          this.btnCc.disabled = true;
          this.btnCc.setAttribute("aria-disabled", "true");
          this.btnCc.title = "Subtitles unavailable for this video";
        } else {
          this.btnCc.disabled = false;
          this.btnCc.removeAttribute("aria-disabled");
          this.btnCc.title = "Subtitles (C)";
        }
      }
      if (this.ccEnabled) {
        this.applyCaptionsState();
      } else {
        youtubePlayer?.setOption?.("captions", "track", {});
      }
    } catch {}
  }

  onQualityChange(q) {
    const qMap = { hd1080: "1080p", hd720: "720p", large: "480p", medium: "360p", small: "240p", tiny: "144p", auto: "Auto" };
    const qLabel = document.getElementById("current-quality-label");
    if (qLabel && q) {
      qLabel.textContent = qMap[q] || q;
    }
    document.querySelectorAll("[data-quality]").forEach(b => {
      b.classList.toggle("is-selected", b.dataset.quality === q);
    });
  }

  onModuleEnded() {
    this.hasEnded = true;
    if (this.endedOverlay && !this.endedOverlay.classList.contains("is-active")) {
      this.endedOverlay.classList.remove("is-hidden");
      this.endedOverlay.classList.add("is-active");

      // Mark video completed upon reaching module end or video end
      recordWatchedVideo(this.iframe, false);

      const autoplayEnabled = document.getElementById("lesson-autoplay")?.checked;
      const nextHref = this.iframe.dataset.nextHref;
      const countdownEl = document.getElementById("ended-autoplay-timer");
      const quizRequired = this.iframe.dataset.quizRequired === "true";
      const quizCompleted = this.iframe.dataset.quizCompleted === "true";

      const setTimerText = (text, isAutoplay) => {
        if (!countdownEl) return;
        const label = countdownEl.querySelector(".countdown-label");
        if (label) {
          label.textContent = text;
        } else {
          countdownEl.textContent = text;
        }
        const dot = countdownEl.querySelector(".countdown-pulse-dot");
        if (dot) dot.style.display = isAutoplay ? "inline-block" : "none";
      };

      if (autoplayEnabled && nextHref && (!quizRequired || quizCompleted)) {
        let remaining = 3;
        if (this.autoplayCountdownInterval) clearInterval(this.autoplayCountdownInterval);
        this.autoplayCountdownInterval = setInterval(() => {
          remaining -= 1;
          setTimerText("Autoplaying next lesson in " + remaining + "s...", true);
          if (remaining <= 0) {
            clearInterval(this.autoplayCountdownInterval);
            navigateTo(nextHref);
          }
        }, 1000);
      } else {
        setTimerText(quizRequired && !quizCompleted ? "Video complete. Take the quiz below to finish this lesson." : "Lesson complete.", false);
      }
    }
  }

  bindEvents() {
    const togglePlay = () => {
      if (!youtubePlayer) return;
      try {
        const state = youtubePlayer.getPlayerState();
        if (state === 1) {
          youtubePlayer.pauseVideo();
          this.showCenterAction("⏸");
        } else {
          if (this.hasEnded) {
            this.hasEnded = false;
            this.endedOverlay?.classList.add("is-hidden");
            this.endedOverlay?.classList.remove("is-active");
            youtubePlayer.seekTo(this.startSeconds, true);
          }
          youtubePlayer.playVideo();
          this.showCenterAction("▶");
        }
      } catch {}
      this.resetIdleTimer();
    };

    this.btnPlay?.addEventListener("click", togglePlay);
    this.clickOverlay?.addEventListener("click", (e) => {
      if (this.controls?.classList.contains("is-idle")) {
        e.stopPropagation();
        this.resetIdleTimer();
        return;
      }
      togglePlay();
    });
    this.clickOverlay?.addEventListener("dblclick", () => this.toggleFullscreen());

    this.btnRewind?.addEventListener("click", () => this.seekDelta(-10));
    this.btnForward?.addEventListener("click", () => this.seekDelta(10));

    // Pointer-captured scrubber dragging
    if (this.scrubber) {
      const getRatio = e => {
        const rect = this.scrubber.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      };

      this.scrubber.addEventListener("pointerdown", e => {
        e.preventDefault();
        this.isDragging = true;
        try { this.scrubber.setPointerCapture?.(e.pointerId); } catch {}

        try {
          this.wasPlayingBeforeDrag = (youtubePlayer.getPlayerState() === 1);
          if (this.wasPlayingBeforeDrag) youtubePlayer.pauseVideo();
        } catch {}

        const r = getRatio(e);
        this.updateScrubberUI(r);
      });

      this.scrubber.addEventListener("pointermove", e => {
        const r = getRatio(e);
        if (this.scrubberTooltip) {
          this.scrubberTooltip.textContent = this.formatTime(r * this.moduleDuration);
          this.scrubberTooltip.style.left = (r * 100).toFixed(1) + "%";
          this.scrubberTooltip.classList.remove("is-hidden");
        }
        if (!this.isDragging) return;
        this.updateScrubberUI(r);
      });

      this.scrubber.addEventListener("pointerleave", () => {
        if (!this.isDragging && this.scrubberTooltip) {
          this.scrubberTooltip.classList.add("is-hidden");
        }
      });

      const handlePointerUp = e => {
        if (!this.isDragging) return;
        try { this.scrubber.releasePointerCapture?.(e.pointerId); } catch {}
        this.isDragging = false;
        const r = getRatio(e);
        const tSeek = this.startSeconds + (r * this.moduleDuration);

        try {
          if (this.hasEnded) {
            this.hasEnded = false;
            this.endedOverlay?.classList.add("is-hidden");
            this.endedOverlay?.classList.remove("is-active");
          }
          youtubePlayer.seekTo(tSeek, true);
          if (this.wasPlayingBeforeDrag) youtubePlayer.playVideo();
        } catch {}

        if (this.scrubberTooltip) this.scrubberTooltip.classList.add("is-hidden");
        this.resetIdleTimer();
      };

      this.scrubber.addEventListener("pointerup", handlePointerUp);
      this.scrubber.addEventListener("pointercancel", handlePointerUp);
    }

    // Volume & Mute with Stable Volume normalizer
    this.volumeSlider?.addEventListener("input", e => {
      const val = Number(e.target.value);
      this.applyNormalizedVolume(val);
      if (val === 0) {
        try { youtubePlayer?.mute(); } catch {}
      } else {
        try { if (youtubePlayer?.isMuted()) youtubePlayer?.unMute(); } catch {}
      }
      this.updateVolumeIcon(val);
    });

    this.btnMute?.addEventListener("click", () => {
      if (!youtubePlayer) return;
      try {
        if (youtubePlayer.isMuted() || youtubePlayer.getVolume() === 0) {
          youtubePlayer.unMute();
          const targetVol = this.previousVolume || 80;
          this.applyNormalizedVolume(targetVol);
          if (this.volumeSlider) this.volumeSlider.value = targetVol;
          this.updateVolumeIcon(targetVol);
        } else {
          this.previousVolume = youtubePlayer.getVolume() || 80;
          youtubePlayer.mute();
          if (this.volumeSlider) this.volumeSlider.value = 0;
          this.updateVolumeIcon(0);
        }
      } catch {}
    });

    // Subtitles (CC)
    this.btnCc?.addEventListener("click", () => {
      this.setCaptionsEnabled(!this.ccEnabled);
    });

    // Settings Menu
    this.btnSettings?.addEventListener("click", e => {
      e.stopPropagation();
      const isHidden = this.settingsMenu.classList.toggle("is-hidden");
      this.btnSettings.setAttribute("aria-expanded", String(!isHidden));
    });

    this.outsideClickListener = e => {
      if (!e.target.closest(".player-settings-wrapper") && this.settingsMenu && !this.settingsMenu.classList.contains("is-hidden")) {
        this.settingsMenu.classList.add("is-hidden");
        this.btnSettings?.setAttribute("aria-expanded", "false");
        this.resetIdleTimer();
      }
    };
    document.addEventListener("click", this.outsideClickListener);

    // Multi-panel submenus navigation
    this.settingsMenu?.querySelectorAll("[data-open-panel]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const panel = btn.dataset.openPanel;
        document.getElementById("settings-panel-main")?.classList.add("is-hidden");
        document.getElementById("settings-panel-" + panel)?.classList.remove("is-hidden");
      });
    });

    this.settingsMenu?.querySelectorAll("[data-back-panel]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        btn.closest(".settings-panel")?.classList.add("is-hidden");
        document.getElementById("settings-panel-main")?.classList.remove("is-hidden");
      });
    });

    // Speed options
    this.settingsMenu?.querySelectorAll("[data-speed]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const rate = parseFloat(btn.dataset.speed);
        try { youtubePlayer?.setPlaybackRate(rate); } catch {}
        const label = document.getElementById("current-speed-label");
        if (label) label.textContent = rate === 1 ? "1x" : rate + "x";
        this.settingsMenu.querySelectorAll("[data-speed]").forEach(b => b.classList.toggle("is-selected", b === btn));
        document.getElementById("settings-panel-speed")?.classList.add("is-hidden");
        document.getElementById("settings-panel-main")?.classList.remove("is-hidden");
      });
    });

    // Quality options
    this.settingsMenu?.querySelectorAll("[data-quality]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const quality = btn.dataset.quality;
        try {
          youtubePlayer?.setPlaybackQuality?.(quality);
          youtubePlayer?.setPlaybackQualityRange?.(quality, quality);
        } catch {}
        this.currentQuality = quality;
        localStorage.setItem("courseit-player-quality", quality);
        const qMap = { hd1080: "1080p", hd720: "720p", large: "480p", medium: "360p", small: "240p", tiny: "144p", auto: "Auto" };
        const qLabel = document.getElementById("current-quality-label");
        if (qLabel) qLabel.textContent = qMap[quality] || "Auto";
        this.settingsMenu.querySelectorAll("[data-quality]").forEach(b => b.classList.toggle("is-selected", b === btn));
        document.getElementById("settings-panel-quality")?.classList.add("is-hidden");
        document.getElementById("settings-panel-main")?.classList.remove("is-hidden");
      });
    });

    // Audio track options
    this.settingsMenu?.querySelectorAll("[data-audio-track]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const track = btn.dataset.audioTrack;
        try { youtubePlayer?.setAudioTrack?.(track); } catch {}
        this.currentAudioTrack = track;
        localStorage.setItem("courseit-player-audio-track", track);
        const aLabel = document.getElementById("current-audio-label");
        if (aLabel) aLabel.textContent = track === "default" ? "Original" : track;
        this.settingsMenu.querySelectorAll("[data-audio-track]").forEach(b => b.classList.toggle("is-selected", b === btn));
        document.getElementById("settings-panel-audio")?.classList.add("is-hidden");
        document.getElementById("settings-panel-main")?.classList.remove("is-hidden");
      });
    });

    // Ambient mode toggle
    const toggleAmbient = () => {
      this.ambientEnabled = !this.ambientEnabled;
      const el = document.getElementById("player-toggle-ambient");
      if (el) el.setAttribute("aria-checked", String(this.ambientEnabled));
      localStorage.setItem("courseit-player-ambient", String(this.ambientEnabled));
      if (this.ambientGlow) {
        this.ambientGlow.classList.toggle("is-active", this.ambientEnabled);
        if (this.ambientEnabled) this.updateAmbientGlow(youtubePlayer?.getCurrentTime?.() || 0);
      }
    };
    const ambientRow = document.getElementById("player-toggle-ambient");
    ambientRow?.addEventListener("click", e => { e.stopPropagation(); toggleAmbient(); });
    ambientRow?.addEventListener("keydown", e => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); toggleAmbient(); }
    });

    // Stable volume toggle
    const toggleStableVol = () => {
      this.stableVolumeEnabled = !this.stableVolumeEnabled;
      const el = document.getElementById("player-toggle-stable-volume");
      if (el) el.setAttribute("aria-checked", String(this.stableVolumeEnabled));
      localStorage.setItem("courseit-player-stable-volume", String(this.stableVolumeEnabled));
      const cur = Number(this.volumeSlider?.value || 100);
      this.applyNormalizedVolume(cur);
    };
    const stableVolRow = document.getElementById("player-toggle-stable-volume");
    stableVolRow?.addEventListener("click", e => { e.stopPropagation(); toggleStableVol(); });
    stableVolRow?.addEventListener("keydown", e => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); toggleStableVol(); }
    });

    // Theater & Fullscreen
    this.btnTheater?.addEventListener("click", () => {
      document.querySelector("[data-theater-toggle]")?.click();
    });

    this.btnFullscreen?.addEventListener("click", () => this.toggleFullscreen());

    // Auto-Hide Controls
    const resetIdle = () => this.resetIdleTimer();
    this.container?.addEventListener("mousemove", resetIdle, { passive: true });
    this.container?.addEventListener("pointerdown", resetIdle, { passive: true });
    this.container?.addEventListener("touchstart", resetIdle, { passive: true });
    this.controls?.addEventListener("focusin", () => this.resetIdleTimer());
    this.container?.addEventListener("mouseleave", () => {
      try {
        const state = youtubePlayer ? youtubePlayer.getPlayerState() : -1;
        if ((state === 1 || state === 2) && !this.isDragging && (!this.settingsMenu || this.settingsMenu.classList.contains("is-hidden")) && !this.hasEnded) {
          this.controls?.classList.add("is-idle");
          this.container?.classList.add("is-idle-cursor");
        }
      } catch {}
    });

    this.docFsMouseMoveHandler = () => {
      if (document.fullscreenElement === this.container || this.container?.classList.contains("is-pseudo-fullscreen")) {
        this.resetIdleTimer();
      }
    };
    document.addEventListener("mousemove", this.docFsMouseMoveHandler, { passive: true });

    const handleFsChange = () => {
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement || this.container?.classList.contains("is-pseudo-fullscreen"));
      if (this.btnFullscreen) {
        this.btnFullscreen.innerHTML = isFs ? playerFullscreenCompressSvg() : playerFullscreenExpandSvg();
        const label = isFs ? "Exit fullscreen (F)" : "Fullscreen (F)";
        this.btnFullscreen.setAttribute("aria-label", label);
        this.btnFullscreen.setAttribute("title", label);
      }
      document.body.classList.toggle("has-pseudo-fullscreen", Boolean(this.container?.classList.contains("is-pseudo-fullscreen")));
      this.resetIdleTimer();
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    this.fullscreenChangeHandler = handleFsChange;

    // Replay button on ended card
    document.getElementById("btn-replay-module")?.addEventListener("click", () => {
      if (this.autoplayCountdownInterval) clearInterval(this.autoplayCountdownInterval);
      this.hasEnded = false;
      this.endedOverlay?.classList.add("is-hidden");
      this.endedOverlay?.classList.remove("is-active");
      try {
        youtubePlayer?.seekTo(this.startSeconds, true);
        youtubePlayer?.playVideo();
      } catch {}
    });
  }

  updateScrubberUI(ratio) {
    const pct = ratio * 100;
    if (this.scrubberPlay) this.scrubberPlay.style.width = pct + "%";
    if (this.scrubberThumb) this.scrubberThumb.style.left = pct + "%";
    if (this.timeCurrent) this.timeCurrent.textContent = this.formatTime(ratio * this.moduleDuration);
  }

  updateVolumeIcon(val) {
    if (!this.btnMute) return;
    this.btnMute.innerHTML = val === 0 ? playerVolumeMuteSvg() : val < 40 ? playerVolumeLowSvg() : playerVolumeHighSvg();
  }

  showCenterAction(icon) {
    if (!this.centerAction || !this.centerPlayIcon) return;
    this.centerPlayIcon.textContent = icon;
    this.centerAction.classList.remove("is-hidden");
    this.centerAction.classList.remove("animate-ripple");
    void this.centerAction.offsetWidth;
    this.centerAction.classList.add("animate-ripple");
    setTimeout(() => {
      this.centerAction?.classList.add("is-hidden");
    }, 450);
  }

  seekDelta(sec) {
    if (!youtubePlayer) return;
    try {
      const tCurrent = youtubePlayer.getCurrentTime() || this.startSeconds;
      const minSec = this.startSeconds;
      const maxSec = this.endSeconds > this.startSeconds ? this.endSeconds : (youtubePlayer.getDuration() || 99999);
      const target = Math.max(minSec, Math.min(maxSec, tCurrent + sec));
      youtubePlayer.seekTo(target, true);
    } catch {}
    this.resetIdleTimer();
  }

  seekGlobal(sec) {
    if (!youtubePlayer) return;
    const minSec = this.startSeconds;
    const maxSec = this.endSeconds > this.startSeconds ? this.endSeconds : (youtubePlayer.getDuration() || 99999);
    const target = Math.max(minSec, Math.min(maxSec, sec));
    if (this.hasEnded) {
      this.hasEnded = false;
      this.endedOverlay?.classList.add("is-hidden");
      this.endedOverlay?.classList.remove("is-active");
    }
    try {
      youtubePlayer.seekTo(target, true);
      youtubePlayer.playVideo();
    } catch {}
    this.resetIdleTimer();
  }

  seekRelative(sec) {
    this.seekGlobal(this.startSeconds + sec);
  }

  toggleFullscreen() {
    const isFull = document.fullscreenElement || this.container?.classList.contains("is-pseudo-fullscreen");
    if (!isFull) {
      if (this.container?.requestFullscreen) {
        this.container.requestFullscreen().catch(() => {
          this.container?.classList.add("is-pseudo-fullscreen");
          document.body.classList.add("has-pseudo-fullscreen");
        });
      } else if (this.container?.webkitRequestFullscreen) {
        this.container.webkitRequestFullscreen();
      } else {
        this.container?.classList.add("is-pseudo-fullscreen");
        document.body.classList.add("has-pseudo-fullscreen");
      }
      if (this.btnFullscreen) this.btnFullscreen.innerHTML = playerFullscreenCompressSvg();
    } else {
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen && document.webkitFullscreenElement) {
        document.webkitExitFullscreen();
      }
      this.container?.classList.remove("is-pseudo-fullscreen");
      document.body.classList.remove("has-pseudo-fullscreen");
      if (this.btnFullscreen) this.btnFullscreen.innerHTML = playerFullscreenExpandSvg();
    }
  }

  resetIdleTimer() {
    if (this.controls) this.controls.classList.remove("is-idle");
    if (this.container) this.container.classList.remove("is-idle-cursor");
    if (this.idleTimer) clearTimeout(this.idleTimer);
    try {
      const state = youtubePlayer ? youtubePlayer.getPlayerState() : -1;
      // When playing: auto-hide after 2500ms. When paused: auto-hide after 3500ms so learners can read code.
      if (state === 1 || state === 2) {
        const timeoutMs = state === 1 ? 2500 : 3500;
        this.idleTimer = setTimeout(() => {
          const isDragging = this.isDragging;
          const isMenuOpen = this.settingsMenu && !this.settingsMenu.classList.contains("is-hidden");
          const isKeyboardFocus = Boolean(this.container?.querySelector(":focus-visible"));

          if (!isDragging && !isMenuOpen && !isKeyboardFocus && !this.hasEnded) {
            this.controls?.classList.add("is-idle");
            this.container?.classList.add("is-idle-cursor");
          }
        }, timeoutMs);
      }
    } catch {}
  }

  destroy() {
    if (this.watchdogTimer) clearInterval(this.watchdogTimer);
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.autoplayCountdownInterval) clearInterval(this.autoplayCountdownInterval);
    if (this.ambientTimer) clearInterval(this.ambientTimer);
    this.watchdogTimer = null;
    this.idleTimer = null;
    this.autoplayCountdownInterval = null;
    this.ambientTimer = null;
    this.lastTrackedTime = null;
    this.isDragging = false;
    this.controls?.classList.remove("is-idle");
    this.container?.classList.remove("is-idle-cursor");
    if (this.fullscreenChangeHandler) {
      document.removeEventListener("fullscreenchange", this.fullscreenChangeHandler);
      document.removeEventListener("webkitfullscreenchange", this.fullscreenChangeHandler);
      this.fullscreenChangeHandler = null;
    }
    document.body.classList.remove("has-pseudo-fullscreen");
    if (this.outsideClickListener) {
      document.removeEventListener("click", this.outsideClickListener);
      this.outsideClickListener = null;
    }
    if (this.docFsMouseMoveHandler) {
      document.removeEventListener("mousemove", this.docFsMouseMoveHandler);
      this.docFsMouseMoveHandler = null;
    }
  }
}

function initializeYouTubePlayer() {
  const iframe = document.getElementById("lesson-youtube-player");
  if (!iframe) return;
  loadYouTubeApi().then(YT => {
    if (!document.body.contains(iframe)) return;
    youtubePlayer = new YT.Player(iframe, { events: { onReady: () => {
      youtubePlayerReady = true;
      destroyCustomPlayer();
      customPlayerController = new CustomPlayerController(iframe);
      try {
        youtubePlayer.loadModule?.("captions");
      } catch {}
      customPlayerController.applyCaptionsState();
      if (customPlayerController.currentQuality !== "auto") {
        try {
          youtubePlayer.setPlaybackQuality?.(customPlayerController.currentQuality);
          youtubePlayer.setPlaybackQualityRange?.(customPlayerController.currentQuality, customPlayerController.currentQuality);
        } catch {}
      }
      try {
        const tracks = youtubePlayer.getAvailableAudioTracks?.();
        if (Array.isArray(tracks) && tracks.length > 1) {
          const list = document.getElementById("audio-options-list");
          if (list) {
            list.innerHTML = tracks.map(t =>
              '<button type="button" class="submenu-item' + (t.id === customPlayerController.currentAudioTrack ? ' is-selected' : '') + '" data-audio-track="' + escapeHTML(t.id) + '">' + escapeHTML(t.displayName || t.id) + '</button>'
            ).join('');
          }
        }
      } catch {}
      if (pendingSeekSeconds !== null) {
        const seconds = pendingSeekSeconds;
        pendingSeekSeconds = null;
        youtubePlayer.seekTo(seconds, true);
        youtubePlayer.playVideo();
      }
      if (youtubeProgressTimer) window.clearInterval(youtubeProgressTimer);
      watchedSecondsThisLesson = 0;
      lastReportedWatchedSeconds = 0;
      lastWatchSyncAttemptedSeconds = 0;
      lastWatchedPlayerTime = null;
      const startSeconds = Number(iframe.dataset.startSeconds) || 0;
      const endSeconds = Number(iframe.dataset.endSeconds) || 0;
      const watchTarget = endSeconds > startSeconds
        ? endSeconds - startSeconds
        : Math.max(0, youtubePlayer.getDuration() - startSeconds) || Number(iframe.dataset.watchSeconds) || 0;
      const requiredSeconds = watchTarget > 0 ? Math.min(watchTarget, Math.max(5, watchTarget * 0.8)) : 10;
      youtubeProgressTimer = window.setInterval(() => {
        if (!youtubePlayer || !document.body.contains(iframe)) return;
        if (youtubePlayer.getPlayerState() === YT.PlayerState.PLAYING) {
          if (!videoProgressSaving && watchedSecondsThisLesson - Math.max(lastReportedWatchedSeconds, lastWatchSyncAttemptedSeconds) >= 30) {
            recordWatchedTime(iframe);
          }
        }
      }, 5000);
    }, onApiChange: event => {
      customPlayerController?.onApiChange?.(event);
    }, onPlaybackQualityChange: event => {
      customPlayerController?.onQualityChange?.(event.data);
    }, onStateChange: event => {
      const playBtn = document.getElementById("player-btn-play");
      const centerIcon = document.getElementById("center-play-icon");
      const spinner = document.getElementById("player-buffering-spinner");
      if (event.data === YT.PlayerState.PLAYING) {
        if (playBtn) playBtn.innerHTML = playerPauseSvg();
        if (centerIcon) centerIcon.textContent = "⏸";
        if (spinner) spinner.classList.add("is-hidden");
        customPlayerController?.resetIdleTimer();
        if (!customPlayerController?.ccEnabled) {
          try { youtubePlayer.setOption?.("captions", "track", {}); } catch {}
        }
      } else if (event.data === YT.PlayerState.BUFFERING) {
        if (spinner) spinner.classList.remove("is-hidden");
      } else {
        if (playBtn) playBtn.innerHTML = playerPlaySvg();
        if (centerIcon) centerIcon.textContent = "▶";
        if (spinner) spinner.classList.add("is-hidden");
        if (customPlayerController?.controls) customPlayerController.controls.classList.remove("is-idle");
      }
      if (event.data === YT.PlayerState.ENDED) {
        if (customPlayerController) {
          customPlayerController.onModuleEnded();
        } else {
          recordWatchedVideo(iframe, false);
        }
      }
    } } });
  }).catch(() => {});
}

function seekYouTube(seconds) {
  const time = Math.max(0, Math.floor(Number(seconds) || 0));
  if (customPlayerController) {
    customPlayerController.seekGlobal(time);
    return;
  }
  if (youtubePlayerReady && youtubePlayer) {
    youtubePlayer.seekTo(time, true);
    youtubePlayer.playVideo();
    return;
  }
  if (youtubePlayer) { pendingSeekSeconds = time; return; }
  const iframe = document.getElementById("lesson-youtube-player");
  if (!iframe) return;
  const videoId = iframe.dataset.videoId;
  iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?enablejsapi=1&origin=" + encodeURIComponent(location.origin) + "&widget_referrer=" + encodeURIComponent(location.origin) + "&controls=0&disablekb=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&playsinline=1&start=" + time;
}

function bindHomeInteractions() {
  clearHomeTimers();

  // 1. Hero Launcher Mode Pills & Form
  const modePills = document.querySelectorAll("[data-launcher-mode]");
  const launcherInput = document.getElementById("special-launcher-input");
  let activeLauncherMode = "full";

  const modePlaceholders = {
    full: "Paste YouTube video or playlist URL (e.g. https://www.youtube.com/playlist?list=...)",
    placement: "Paste YouTube URL to generate diagnostic test & skip what you know...",
    paced: "Paste YouTube URL to build a personalized daily study habit..."
  };

  modePills.forEach(btn => {
    btn.onclick = () => {
      modePills.forEach(b => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeLauncherMode = btn.getAttribute("data-launcher-mode") || "full";
      if (launcherInput && modePlaceholders[activeLauncherMode]) {
        launcherInput.placeholder = modePlaceholders[activeLauncherMode];
        launcherInput.focus();
      }
    };
  });

  const launcherForm = document.getElementById("special-launcher-form");
  if (launcherForm && launcherInput) {
    launcherForm.onsubmit = (e) => {
      e.preventDefault();
      const val = launcherInput.value.trim();
      if (!val) {
        launcherInput.focus();
        launcherInput.classList.add("is-invalid");
        const t = setTimeout(() => launcherInput.classList.remove("is-invalid"), 1200);
        homeTimers.push(t);
        return;
      }
      const targetPath = "/new?url=" + encodeURIComponent(val) + (activeLauncherMode !== "full" ? "&mode=" + encodeURIComponent(activeLauncherMode) : "");
      if (!state.session) {
        window.history.pushState(null, "", "/login?callbackUrl=" + encodeURIComponent(targetPath));
      } else {
        window.history.pushState(null, "", targetPath);
      }
      render();
    };
  }

  // Clear button support
  const clearBtn = document.getElementById("special-launcher-clear");
  if (clearBtn && launcherInput) {
    const updateClear = () => { clearBtn.hidden = !launcherInput.value; };
    launcherInput.addEventListener("input", updateClear);
    clearBtn.onclick = () => {
      launcherInput.value = "";
      updateClear();
      launcherInput.focus();
    };
    updateClear();
  }

  // Starter Pills & Chips
  const starterPills = document.querySelectorAll(".starter-pill, .starter-chip");
  starterPills.forEach(btn => {
    btn.onclick = () => {
      const url = btn.getAttribute("data-url");
      if (launcherInput && url) {
        launcherInput.value = url;
        if (clearBtn) clearBtn.hidden = false;
        launcherInput.focus();
      }
    };
  });

  // 2. Stageshow Triad Tabs Switcher
  const stageTabs = document.querySelectorAll("[data-stage-tab]");
  const stageViews = {
    placement: document.getElementById("stage-view-placement"),
    player: document.getElementById("stage-view-player"),
    quiz: document.getElementById("stage-view-quiz")
  };
  const chromeUrl = document.getElementById("stage-chrome-url");
  const chromeUrls = {
    placement: "courseit.xyz/courses/react-mastery/placement",
    player: "courseit.xyz/courses/react-mastery/4",
    quiz: "courseit.xyz/courses/react-mastery/4/quiz"
  };

  stageTabs.forEach(btn => {
    btn.onclick = () => {
      stageTabs.forEach(b => {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      const target = btn.getAttribute("data-stage-tab");
      Object.keys(stageViews).forEach(k => {
        if (stageViews[k]) stageViews[k].classList.toggle("is-active", k === target);
      });
      if (chromeUrl && chromeUrls[target]) {
        chromeUrl.textContent = chromeUrls[target];
      }
    };
  });

  // Stageshow Diagnostic Question Option Buttons
  const stageOptBtns = document.querySelectorAll(".stage-opt-btn");
  const stageFastTime = document.getElementById("stage-fast-time");
  stageOptBtns.forEach(btn => {
    btn.onclick = () => {
      const isCorrect = btn.getAttribute("data-correct") === "true";
      stageOptBtns.forEach(b => b.classList.remove("is-selected-wrong"));
      if (isCorrect) {
        btn.classList.add("is-correct");
        if (stageFastTime) stageFastTime.textContent = "2h 40m for you (-45m!)";
        const syl3 = document.getElementById("stage-syl-item-3");
        if (syl3) {
          syl3.classList.remove("is-tolearn");
          syl3.classList.add("is-known");
          syl3.innerHTML = '<span>State with useState</span><span class="status-pill status-known">● Known</span>';
        }
      } else {
        btn.classList.add("is-selected-wrong");
        const t = setTimeout(() => btn.classList.remove("is-selected-wrong"), 1200);
        homeTimers.push(t);
      }
    };
  });

  // Stageshow Video Player Controls
  const stagePlayBtn = document.getElementById("stage-player-play-btn");
  const stagePlayerFill = document.getElementById("stage-player-track-fill");
  const stagePlayerTime = document.getElementById("stage-player-hud-time");
  const stageCaptions = document.getElementById("stage-player-captions");
  let isPlayerPlaying = false;

  if (stagePlayBtn) {
    stagePlayBtn.onclick = () => {
      isPlayerPlaying = !isPlayerPlaying;
      stagePlayBtn.textContent = isPlayerPlaying ? "⏸" : "▶";
      const capContent = stageCaptions?.querySelector(".caption-text-content");
      if (isPlayerPlaying) {
        if (stagePlayerFill) stagePlayerFill.style.width = "65%";
        if (stagePlayerTime) stagePlayerTime.textContent = "08:14 / 12:45";
        const newTxt = '"Notice how the cleanup function runs before the effect re-executes on re-render."';
        if (capContent) capContent.textContent = newTxt;
        else if (stageCaptions) stageCaptions.textContent = newTxt;
      } else {
        if (stagePlayerFill) stagePlayerFill.style.width = "38%";
        if (stagePlayerTime) stagePlayerTime.textContent = "04:18 / 12:45";
        const newTxt = '"React schedules a re-render whenever you invoke the state setter function..."';
        if (capContent) capContent.textContent = newTxt;
        else if (stageCaptions) stageCaptions.textContent = newTxt;
      }
    };
  }

  // Format Toggle
  const btnVid = document.getElementById("format-btn-video");
  const btnNotes = document.getElementById("format-btn-notes");
  if (btnVid && btnNotes) {
    btnVid.onclick = () => {
      btnVid.classList.add("is-active");
      btnNotes.classList.remove("is-active");
      const capContent = stageCaptions?.querySelector(".caption-text-content");
      const newTxt = '"React schedules a re-render whenever you invoke the state setter function..."';
      if (capContent) capContent.textContent = newTxt;
      else if (stageCaptions) stageCaptions.textContent = newTxt;
    };
    btnNotes.onclick = () => {
      btnNotes.classList.add("is-active");
      btnVid.classList.remove("is-active");
      const capContent = stageCaptions?.querySelector(".caption-text-content");
      const newTxt = "📝 AI Notes: State setters enqueue asynchronous re-renders rather than mutating local variables immediately.";
      if (capContent) capContent.textContent = newTxt;
      else if (stageCaptions) stageCaptions.textContent = newTxt;
    };
  }

  // Stageshow Replay Jump Button
  const replayJumpBtn = document.getElementById("stage-replay-jump-btn");
  if (replayJumpBtn) {
    replayJumpBtn.onclick = () => {
      const playerTab = document.querySelector('[data-stage-tab="player"]');
      if (playerTab) playerTab.click();

      if (stagePlayerFill) stagePlayerFill.style.width = "25%";
      if (stagePlayerTime) stagePlayerTime.textContent = "03:12 / 12:45";
      const capContent = stageCaptions?.querySelector(".caption-text-content");
      const newTxt = '"Temperature controls randomness: at 0, the model is greedy deterministic; at 0.7+, it samples probabilistically."';
      if (capContent) capContent.textContent = newTxt;
      else if (stageCaptions) stageCaptions.textContent = newTxt;
      if (stagePlayBtn) stagePlayBtn.textContent = "⏸";
      isPlayerPlaying = true;
    };
  }

  // 3. Daily Pace Selector
  const paceButtons = document.querySelectorAll(".special-pace-section .pace-button");
  const paceSummary = document.getElementById("demo-summary");
  const paceProfiles = {
    "15": { highlight: "4h course · finished in 16 days", streak: "🔥 16-day steady streak" },
    "30": { highlight: "4h course · finished in 8 days", streak: "🔥 8-day consistent streak" },
    "45": { highlight: "4h course · finished in 5 days", streak: "🔥 5-day active study streak" },
    "60": { highlight: "4h course · finished in 4 days", streak: "🔥 4-day accelerated streak" },
    "90": { highlight: "4h course · finished in 3 days", streak: "🔥 3-day deep dive streak" }
  };

  paceButtons.forEach(btn => {
    btn.onclick = () => {
      paceButtons.forEach(b => {
        b.classList.remove("is-selected");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-selected");
      btn.setAttribute("aria-pressed", "true");
      const paceVal = btn.getAttribute("data-pace") || "45";
      const profile = paceProfiles[paceVal];
      if (paceSummary && profile) {
        paceSummary.classList.remove("pace-pop");
        void paceSummary.offsetWidth;
        paceSummary.innerHTML =
          '<span class="summary-highlight" id="pace-preview-calc">' + profile.highlight + '</span>' +
          '<span class="summary-streak" id="pace-preview-streak">' + profile.streak + '</span>';
        paceSummary.classList.add("pace-pop");
      }
    };
  });

  // 4. Starter Catalog Category Filter
  const catFilters = document.querySelectorAll(".special-cat-filter");
  const catalogCards = document.querySelectorAll("#special-course-grid .course-card");

  catFilters.forEach(btn => {
    btn.onclick = () => {
      catFilters.forEach(b => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const targetCat = btn.getAttribute("data-cat-filter") || "all";
      catalogCards.forEach(card => {
        const cardCat = card.getAttribute("data-category") || "all";
        if (targetCat === "all" || cardCat === targetCat) {
          card.style.display = "";
          card.classList.remove("is-hidden-category");
        } else {
          card.style.display = "none";
          card.classList.add("is-hidden-category");
        }
      });
    };
  });
}

function bindInteractions() {
  if (window.location.pathname === "/" || window.location.pathname === "") bindHomeInteractions();
  const rangeSelect = document.getElementById("consistency-range-select");
  if (rangeSelect) {
    rangeSelect.onchange = (e) => {
      const weeks = Number(e.target.value) || 52;
      const container = document.getElementById("consistency-heatmap-container");
      if (container && typeof renderConsistencyHeatmap === "function") {
        container.innerHTML = renderConsistencyHeatmap(state.dashboard?.stats, weeks);
      }
      const labelEl = document.querySelector(".consistency-stat-label-range");
      if (labelEl) {
        labelEl.textContent = weeks === 52 ? "Contributions · 12 mos" : (weeks === 26 ? "Contributions · 6 mos" : "Contributions · 3 mos");
      }
    };
  }
  document.querySelectorAll("[data-consistency-filter]").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("[data-consistency-filter]").forEach(b => b.classList.remove("is-active"));
      btn.classList.add("is-active");
    };
  });

  // Floating tooltip for consistency heatmap cells (Stageshow craft HUD)
  let heatmapTooltip = document.getElementById("heatmap-floating-tooltip");
  if (!heatmapTooltip) {
    heatmapTooltip = document.createElement("div");
    heatmapTooltip.id = "heatmap-floating-tooltip";
    heatmapTooltip.className = "heatmap-tooltip";
    document.body.appendChild(heatmapTooltip);
  }
  const heatmapContainer = document.getElementById("consistency-heatmap-container");
  if (heatmapContainer) {
    let currentCell = null;

    const updateTooltipContent = (cell) => {
      const date = cell.getAttribute("data-date") || "";
      const count = parseInt(cell.getAttribute("data-count") || "0", 10);
      let formattedDate = cell.getAttribute("data-display") || date;
      if (date && date.includes("-")) {
        const parts = date.split("-").map(Number);
        if (parts.length === 3) {
          const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
          if (!isNaN(dObj.getTime())) {
            formattedDate = dObj.toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
              year: "numeric"
            });
          }
        }
      }
      const countLabel = count === 0 ? "0 activities" : count + (count === 1 ? " activity" : " activities");
      heatmapTooltip.innerHTML = 
        '<div class="heatmap-tooltip-header">' +
          '<div class="heatmap-tooltip-brand">' +
            '<span class="heatmap-tooltip-dot"></span>' +
            '<span>CourseIt Studio</span>' +
          '</div>' +
          '<span class="heatmap-tooltip-pill ' + (count === 0 ? 'is-zero' : '') + '">' + escapeHTML(countLabel) + '</span>' +
        '</div>' +
        '<div class="heatmap-tooltip-date">' + escapeHTML(formattedDate) + '</div>';
    };

    const updateTooltipPosition = (cell) => {
      const rect = cell.getBoundingClientRect();
      const centerX = rect.left + (rect.width / 2);
      const placeBelow = rect.top < 85;

      if (placeBelow) {
        heatmapTooltip.classList.add("is-below");
        heatmapTooltip.style.top = (rect.bottom + 10) + "px";
      } else {
        heatmapTooltip.classList.remove("is-below");
        heatmapTooltip.style.top = (rect.top - 10) + "px";
      }

      const tipWidth = heatmapTooltip.offsetWidth || 180;
      const minX = (tipWidth / 2) + 12;
      const maxX = window.innerWidth - (tipWidth / 2) - 12;
      const clampedX = Math.min(Math.max(centerX, minX), maxX);
      heatmapTooltip.style.left = clampedX + "px";

      const beakOffset = Math.max(16, Math.min(tipWidth - 16, centerX - (clampedX - tipWidth / 2)));
      heatmapTooltip.style.setProperty("--beak-left", beakOffset + "px");
    };

    heatmapContainer.onmouseover = (e) => {
      const cell = e.target.closest("[data-heatmap-cell]");
      if (!cell) {
        currentCell = null;
        heatmapTooltip.classList.remove("is-visible");
        return;
      }
      if (cell !== currentCell) {
        currentCell = cell;
        updateTooltipContent(cell);
      }
      heatmapTooltip.classList.add("is-visible");
      updateTooltipPosition(cell);
    };

    heatmapContainer.onmousemove = (e) => {
      const cell = e.target.closest("[data-heatmap-cell]");
      if (!cell) {
        currentCell = null;
        heatmapTooltip.classList.remove("is-visible");
        return;
      }
      if (cell !== currentCell) {
        currentCell = cell;
        updateTooltipContent(cell);
      }
      heatmapTooltip.classList.add("is-visible");
      updateTooltipPosition(cell);
    };

    heatmapContainer.onmouseleave = () => {
      currentCell = null;
      heatmapTooltip.classList.remove("is-visible");
    };

    if (!window._heatmapScrollBound) {
      window._heatmapScrollBound = true;
      window.addEventListener("scroll", () => {
        const tooltip = document.getElementById("heatmap-floating-tooltip");
        if (tooltip) tooltip.classList.remove("is-visible");
      }, { passive: true });
    }
  }

  const placementPace = document.querySelector("[data-placement-pace]");
  if (placementPace && state.placementPace) {
    const hasMatch = [...placementPace.options].some(option =>
      Number(option.value) === Number(state.placementPace) || (option.value === "inherit" && Number(state.placementPace) === currentDailyMinutes())
    );
    if (!hasMatch) {
      placementPace.add(new Option(Number(state.placementPace) + " min a day · your setting", String(state.placementPace), true, true));
    }
  }
  document.querySelectorAll("[data-sidebar-toggle]").forEach(button => {
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const shell = document.getElementById("workspace-shell");
      if (window.innerWidth <= 768 || shell?.classList.contains("mobile-drawer-open")) {
        shell?.classList.remove("mobile-drawer-open");
        return;
      }
      state.sidebarCollapsed = !state.sidebarCollapsed;
      if (shell) {
        shell.classList.toggle("is-collapsed", state.sidebarCollapsed);
        shell.classList.toggle("is-expanded", !state.sidebarCollapsed);
      }
      document.querySelectorAll("[data-sidebar-toggle]").forEach(b => {
        b.setAttribute("aria-expanded", String(!state.sidebarCollapsed));
      });
      try { localStorage.setItem("courseit-local-sidebar-collapsed", String(state.sidebarCollapsed)); } catch {}
      if (typeof announceA11y === "function") {
        announceA11y(state.sidebarCollapsed ? "Sidebar collapsed to icon rail" : "Sidebar expanded");
      }
    };
  });
  document.querySelectorAll("[data-mobile-sidebar-toggle]").forEach(button => {
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      document.getElementById("workspace-shell")?.classList.toggle("mobile-drawer-open");
    };
  });
  document.querySelectorAll("[data-close-drawer]").forEach(el => {
    el.onclick = (event) => {
      event.preventDefault();
      document.getElementById("workspace-shell")?.classList.remove("mobile-drawer-open");
    };
  });
  const sidebarProfileBtn = document.querySelector("[data-profile-toggle]");
  if (sidebarProfileBtn) {
    sidebarProfileBtn.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const menu = document.querySelector(".sidebar-profile-menu");
      if (!menu) return;
      const isHidden = menu.hidden;
      menu.hidden = !isHidden;
      sidebarProfileBtn.setAttribute("aria-expanded", String(isHidden));
    };
  }

  document.querySelectorAll("[data-theater-toggle]").forEach(button => {
    button.addEventListener("click", () => {
      const workspace = document.querySelector(".lesson-workspace");
      if (!workspace) return;
      const isTheater = workspace.classList.toggle("is-theater");
      state.theaterMode = isTheater;
      try { localStorage.setItem("courseit-theater-mode", String(isTheater)); } catch {}

      const shell = document.getElementById("workspace-shell");
      if (isTheater) {
        state.wasExpandedBeforeTheater = !state.sidebarCollapsed;
        if (!state.sidebarCollapsed && shell) {
          state.sidebarCollapsed = true;
          shell.classList.add("is-collapsed");
          shell.classList.remove("is-expanded");
          document.querySelector(".sidebar-collapse")?.setAttribute("aria-expanded", "false");
        }
      } else {
        if (state.wasExpandedBeforeTheater && shell) {
          state.sidebarCollapsed = false;
          shell.classList.remove("is-collapsed");
          shell.classList.add("is-expanded");
          state.wasExpandedBeforeTheater = false;
          document.querySelector(".sidebar-collapse")?.setAttribute("aria-expanded", "true");
        }
      }

      const label = isTheater ? "Exit theater mode (T)" : "Theater mode (T)";
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
      const span = button.querySelector("span:not([aria-hidden])");
      if (span) span.textContent = isTheater ? "Exit theater" : "Theater";
      const playerTheaterBtn = document.getElementById("player-btn-theater");
      if (playerTheaterBtn) {
        playerTheaterBtn.innerHTML = playerTheaterSvg(isTheater);
        playerTheaterBtn.setAttribute("aria-label", label);
        playerTheaterBtn.setAttribute("title", label);
      }
    });
  });
  document.querySelectorAll("[data-copy-code]").forEach(button => {
    button.addEventListener("click", async () => {
      const pre = button.closest(".code-block-container")?.querySelector("pre");
      const code = pre?.innerText || "";
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        const originalText = button.textContent;
        button.textContent = "Copied!";
        button.classList.add("is-copied");
        setTimeout(() => {
          button.textContent = originalText;
          button.classList.remove("is-copied");
        }, 2000);
      } catch (err) {
        showToast("Unable to copy code to clipboard");
      }
    });
  });
  document.querySelector("[data-resume-quiz]")?.addEventListener("click", () => {
    const dialog = document.getElementById("lesson-quiz-dialog");
    const pill = document.getElementById("quiz-docked-pill");
    if (pill) pill.hidden = true;
    dialog?.showModal();
  });
  let activeBuildJobId = null;
  let activeBuildOptions = {};
  try {
    const rawSaved = typeof localStorage !== "undefined" ? localStorage.getItem("courseit-active-build") : null;
    if (rawSaved) {
      const parsed = JSON.parse(rawSaved);
      if (parsed?.jobId && (Date.now() - (parsed.startedAt || 0) < 3600000)) {
        activeBuildJobId = parsed.jobId;
        activeBuildOptions = { takePlacementTest: parsed.takePlacementTest, customPace: parsed.customPace };
      } else {
        localStorage.removeItem("courseit-active-build");
      }
    }
  } catch {}
  if (!activeBuildJobId) {
    const inboxJob = (state.inbox || []).find(j => j.status === "running" || j.status === "queued");
    if (inboxJob) activeBuildJobId = inboxJob.id;
  }
  if (activeBuildJobId && typeof location !== "undefined" && (location.pathname === "/new" || location.pathname === "/dashboard")) {
    trackActiveBuild(activeBuildJobId, activeBuildOptions);
  }
  const communitySearchInput = document.querySelector("[data-community-search]");
  if (communitySearchInput) {
    communitySearchInput.addEventListener("input", event => {
      const raw = event.currentTarget.value.trim().toLowerCase();
      const tokens = raw.split(/\s+/).filter(Boolean);
      let visible = 0;
      document.querySelectorAll("[data-community-card]").forEach(card => {
        const text = card.dataset.searchText || "";
        const match = tokens.length === 0 || tokens.every(token => text.includes(token));
        card.hidden = !match;
        if (match) visible += 1;
      });
      const grid = document.querySelector("[data-community-grid]");
      let empty = grid?.querySelector(".community-no-results");
      if (visible === 0 && raw) {
        if (!empty) {
          empty = document.createElement("div");
          empty.className = "empty-state community-no-results";
          grid?.append(empty);
        }
        empty.innerHTML = '<p>No community results match “<strong>' + escapeHTML(raw) + '</strong>”.</p>' +
          '<button type="button" class="button button-quiet button-small" data-clear-community-search>Clear search</button>';
        empty.querySelector("[data-clear-community-search]")?.addEventListener("click", () => {
          communitySearchInput.value = "";
          document.querySelectorAll("[data-topic-chip]").forEach(chip => {
            chip.classList.toggle("is-active", chip.dataset.topicQuery === "");
          });
          communitySearchInput.dispatchEvent(new Event("input"));
        });
      } else {
        empty?.remove();
      }
    });
  }
  const courseSearchInput = document.querySelector("[data-my-courses-search]");
  if (courseSearchInput) {
    const filterCourses = () => {
      const raw = courseSearchInput.value.trim().toLowerCase();
      const tokens = raw.split(/\s+/).filter(Boolean);
      const activeTab = document.querySelector("[data-my-course-tab].is-active")?.dataset.myCourseTab || "all";
      let visible = 0;
      document.querySelectorAll("[data-my-course-card]").forEach(card => {
        const text = (card.dataset.searchText || "").toLowerCase();
        const matchesTab = activeTab === "all" || card.dataset.status === activeTab;
        const matchesQuery = tokens.length === 0 || tokens.every(token => text.includes(token));
        const match = matchesTab && matchesQuery;
        card.hidden = !match;
        if (match) visible += 1;
      });
      const noResults = document.querySelector(".my-courses-no-results");
      if (noResults) noResults.hidden = visible > 0;
    };
    courseSearchInput.addEventListener("input", filterCourses);
    document.querySelectorAll("[data-my-course-tab]").forEach(tabBtn => {
      tabBtn.addEventListener("click", () => {
        document.querySelectorAll("[data-my-course-tab]").forEach(t => t.classList.remove("is-active"));
        tabBtn.classList.add("is-active");
        filterCourses();
      });
    });
  }

  const notesSearchInput = document.querySelector("[data-notes-search]");
  const notesCourseSelect = document.querySelector("[data-notes-course-filter]");
  if (notesSearchInput || notesCourseSelect) {
    const updateNotesFilter = () => {
      const raw = (notesSearchInput?.value || "").trim().toLowerCase();
      const courseSlug = notesCourseSelect?.value || "";
      let visible = 0;
      document.querySelectorAll("[data-note-card]").forEach(card => {
        const text = (card.dataset.noteBody || "").toLowerCase();
        const cardCourse = card.dataset.courseSlug || "";
        const matchesCourse = !courseSlug || cardCourse === courseSlug;
        const matchesQuery = !raw || text.includes(raw);
        const match = matchesCourse && matchesQuery;
        card.hidden = !match;
        if (match) visible += 1;
      });
      const noResults = document.querySelector(".notes-no-results");
      if (noResults) noResults.hidden = visible > 0;
    };
    if (notesSearchInput) notesSearchInput.addEventListener("input", updateNotesFilter);
    if (notesCourseSelect) notesCourseSelect.addEventListener("change", updateNotesFilter);
  }
  document.querySelectorAll("[data-topic-chip]").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("[data-topic-chip]").forEach(c => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      const query = chip.dataset.topicQuery || "";
      const searchInput = document.querySelector("[data-community-search]");
      if (searchInput) {
        searchInput.value = query;
        searchInput.dispatchEvent(new Event("input"));
      }
    });
  });
  document.querySelectorAll("[data-enroll-course]").forEach(button => button.addEventListener("click", async event => {
    const control = event.currentTarget;
    const slug = control.dataset.enrollCourse;
    control.disabled = true;
    try {
      const result = await api("/api/courses/" + encodeURIComponent(slug) + "/enroll", { method: "POST", body: "{}" });
      await refreshLearnerCollections();
      rememberRecent(slug);
      render();
      showToast(result.alreadyEnrolled ? "You’re already enrolled in this course." : "Course added to your learning shelf.");
    } catch (error) { showToast(error.message); control.disabled = false; }
  }));
  document.querySelectorAll("[data-enroll-roadmap]").forEach(button => button.addEventListener("click", async event => {
    const control = event.currentTarget;
    control.disabled = true;
    try {
      const result = await api("/api/roadmaps/" + encodeURIComponent(control.dataset.enrollRoadmap) + "/enroll", { method: "POST", body: "{}" });
      await refreshLearnerCollections();
      state.roadmapView = result.roadmap;
      const communityData = await api("/api/community/roadmaps");
      state.communityRoadmaps = communityData.roadmaps || [];
      render();
      showToast(result.alreadyEnrolled ? "You’re already following this roadmap." : "Roadmap added. Its courses are now on your learning shelf.");
    } catch (error) { showToast(error.message); control.disabled = false; }
  }));
  document.querySelectorAll(".format-button").forEach(button => button.addEventListener("click", () => {
    state.format = button.dataset.format;
    document.querySelectorAll(".format-button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    const article = state.format === "article";
    const demoTitle = document.getElementById("demo-title");
    if (demoTitle) demoTitle.textContent = article ? "Effects with useEffect" : "Course Introduction & Overview";
    const demoKicker = document.getElementById("demo-kicker");
    if (demoKicker) demoKicker.textContent = article ? "Article lesson · React course" : "Video lesson · Python for AI";
    const demoNotesTitle = document.getElementById("demo-notes-title");
    if (demoNotesTitle) demoNotesTitle.textContent = article ? "Article notes" : "Study notes";
    const demoTime = document.getElementById("demo-time");
    if (demoTime) demoTime.textContent = article ? "08:15" : "02:08";
    const demoNote = document.getElementById("demo-note");
    if (demoNote) demoNote.textContent = article ? "Effects run after render, never ahead of it." : "A short note, pinned to the lesson.";
  }));
  document.querySelectorAll(".pace-button").forEach(button => button.addEventListener("click", () => {
    state.pace = Number(button.dataset.pace);
    document.querySelectorAll(".pace-button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    const days = Math.ceil(240 / state.pace);
    const ds = document.getElementById("demo-summary"); if (ds) { ds.classList.remove("pace-pop"); void ds.offsetWidth; ds.innerHTML = '<span class="summary-highlight" id="pace-preview-calc">4h course · finished in ' + days + ' days</span><span class="summary-streak" id="pace-preview-streak">🔥 ' + days + '-day active study streak</span>'; ds.classList.add("pace-pop"); }
  }));
  document.querySelector(".auth-demo")?.addEventListener("click", async event => {
    event.currentTarget.disabled = true;
    try {
      await api("/api/auth/demo", { method: "POST", body: "{}" });
      const requested = new URLSearchParams(location.search).get("callbackUrl") || "/dashboard";
      const target = new URL(requested, location.origin);
      location.assign(target.origin === location.origin ? target.pathname + target.search + target.hash : "/dashboard");
    } catch (error) {
      showToast(error.message);
      event.currentTarget.disabled = false;
    }
  });
  document.querySelectorAll("[data-logout]").forEach(button => button.addEventListener("click", async () => {
    try { await api("/api/auth/logout", { method: "POST", body: "{}" }); } catch {}
    const oldKey = getRecentsStorageKey();
    if (oldKey) {
      try { localStorage.removeItem(oldKey); } catch {}
    }
    try { localStorage.removeItem("courseit-local-recents"); } catch {}
    try { localStorage.removeItem("courseit-universal-pace"); } catch {}
    try { localStorage.removeItem("courseit-user-avatar"); } catch {}
    state.recentCourses = [];
    state.dashboard = null;
    state.session = null;
    courses = [];
    location.assign("/");
  }));
  document.querySelector("[data-delete-account]")?.addEventListener("click", () => document.getElementById("delete-account-dialog")?.showModal());
  document.querySelector("[data-close-delete]")?.addEventListener("click", () => document.getElementById("delete-account-dialog")?.close());
  document.getElementById("delete-account-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api("/api/account", { method: "DELETE", body: jsonBody({ reasonCode: new FormData(form).get("reasonCode") }) });
      const oldKey = getRecentsStorageKey();
      if (oldKey) {
        try { localStorage.removeItem(oldKey); } catch {}
      }
      try { localStorage.removeItem("courseit-local-recents"); } catch {}
      try { localStorage.removeItem("courseit-universal-pace"); } catch {}
      try { localStorage.removeItem("courseit-user-avatar"); } catch {}
      location.assign("/");
    } catch (error) { showToast(error.message); button.disabled = false; }
  });
  const updateCadenceProjection = minutes => {
    const weeklyHours = ((minutes * 7) / 60).toFixed(1);
    let tierName = "Steady Momentum";
    let tierSub = "~7–10 lessons / week";
    if (minutes < 30) {
      tierName = "Gentle Pace";
      tierSub = "~3–5 lessons / week";
    } else if (minutes <= 45) {
      tierName = "Steady Momentum";
      tierSub = "~7–10 lessons / week";
    } else if (minutes <= 75) {
      tierName = "Accelerated Track";
      tierSub = "~12–15 lessons / week";
    } else {
      tierName = "Intense Sprint";
      tierSub = "~18+ lessons / week";
    }
    const hoursEl = document.getElementById("projection-hours");
    const nameEl = document.getElementById("projection-tier-name");
    const subEl = document.getElementById("projection-tier-sub");
    if (hoursEl) hoursEl.textContent = weeklyHours + " hrs / week";
    if (nameEl) nameEl.textContent = tierName;
    if (subEl) subEl.textContent = tierSub;
  };

  document.getElementById("daily-pace-form")?.addEventListener("change", event => {
    const form = event.currentTarget;
    const selected = form.querySelector('input[name="minutesPerDay"]:checked');
    const custom = selected?.value === "custom";
    const customField = form.querySelector(".custom-pace-field");
    const customInput = form.querySelector('[name="customMinutes"]');
    customField.hidden = !custom;
    customInput.disabled = !custom;
    form.querySelectorAll(".pace-choice").forEach(label => label.classList.toggle("is-selected", Boolean(label.querySelector("input")?.checked)));
    const minutes = custom ? Number(customInput?.value || 30) : Number(selected?.value || 30);
    updateCadenceProjection(minutes);
    const save = document.getElementById("save-daily-pace");
    if (save) save.disabled = false;
  });
  document.querySelector('#daily-pace-form [name="customMinutes"]')?.addEventListener("input", event => {
    const val = Number(event.currentTarget.value);
    if (Number.isInteger(val) && val >= 5 && val <= 480) {
      updateCadenceProjection(val);
    }
    const save = document.getElementById("save-daily-pace");
    if (save) save.disabled = false;
  });
  document.getElementById("daily-pace-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const selected = fields.get("minutesPerDay");
    const minutes = selected === "custom" ? Number(fields.get("customMinutes")) : Number(selected);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) { showToast("Choose a whole number from 5 to 480 minutes."); return; }
    const save = document.getElementById("save-daily-pace");
    save.disabled = true;
    try {
      const result = await api("/api/account/preferences", { method: "PUT", body: jsonBody({ dailyMinutes: minutes, syncCourses: true }) });
      state.session = { ...state.session, ...result.account };
      if (state.dashboard?.account) state.dashboard.account = { ...state.dashboard.account, ...result.account };
      try { localStorage.setItem("courseit-universal-pace", String(minutes)); } catch {}
      state.dashboard = await api("/api/dashboard");
      try {
        const courseData = await api("/api/courses");
        if (courseData && Array.isArray(courseData.courses)) courses = courseData.courses;
      } catch {}
      render();
      showToast("Daily learning time saved. All courses now follow your " + minutes + " min/day pace.");
    } catch (error) { showToast(error.message); save.disabled = false; }
  });

  // Avatar Studio event handlers
  document.querySelectorAll("[data-avatar-cat]").forEach(button => button.addEventListener("click", event => {
    state.avatarCategory = event.currentTarget.dataset.avatarCat || "all";
    render();
  }));

  document.querySelectorAll("[data-avatar-preset]").forEach(button => button.addEventListener("click", async event => {
    const presetId = event.currentTarget.dataset.avatarPreset;
    if (!presetId) return;
    try {
      const res = await api("/api/account/avatar", { method: "POST", body: jsonBody({ presetId }) });
      state.session = { ...state.session, ...res.user };
      if (state.dashboard?.account) state.dashboard.account = { ...state.dashboard.account, ...res.user };
      if (res.user?.avatarUrl) {
        try { localStorage.setItem("courseit-user-avatar", res.user.avatarUrl); } catch {}
      }
      render();
      showToast("Avatar updated to " + (getPresetArchetype(presetId)?.name || presetId) + "!");
    } catch (err) {
      showToast(err.message);
    }
  }));

  document.querySelector("[data-avatar-roll]")?.addEventListener("click", async () => {
    try {
      const res = await api("/api/account/avatar", { method: "POST", body: jsonBody({ roll: true }) });
      state.session = { ...state.session, ...res.user };
      if (state.dashboard?.account) state.dashboard.account = { ...state.dashboard.account, ...res.user };
      if (res.user?.avatarUrl) {
        try { localStorage.setItem("courseit-user-avatar", res.user.avatarUrl); } catch {}
      }
      render();
      showToast("Rolled a fresh procedural avatar!");
    } catch (err) {
      showToast(err.message);
    }
  });

  document.querySelector("[data-avatar-monogram]")?.addEventListener("click", async event => {
    const mono = event.currentTarget.dataset.avatarMonogram || "L";
    try {
      const res = await api("/api/account/avatar", { method: "POST", body: jsonBody({ monogram: mono }) });
      state.session = { ...state.session, ...res.user };
      if (state.dashboard?.account) state.dashboard.account = { ...state.dashboard.account, ...res.user };
      if (res.user?.avatarUrl) {
        try { localStorage.setItem("courseit-user-avatar", res.user.avatarUrl); } catch {}
      }
      render();
      showToast("Restored classic serif monogram!");
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("avatar-custom-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.querySelector('[name="customUrl"]');
    const customUrl = (input?.value || "").trim();
    if (!customUrl) { showToast("Enter a photo link or data URI."); return; }
    try {
      const res = await api("/api/account/avatar", { method: "POST", body: jsonBody({ customUrl }) });
      state.session = { ...state.session, ...res.user };
      if (state.dashboard?.account) state.dashboard.account = { ...state.dashboard.account, ...res.user };
      if (res.user?.avatarUrl) {
        try { localStorage.setItem("courseit-user-avatar", res.user.avatarUrl); } catch {}
      }
      render();
      showToast("Custom photo applied!");
    } catch (err) {
      showToast(err.message);
    }
  });
  document.getElementById("email-announcements")?.addEventListener("change", async event => {
    const control = event.currentTarget;
    const checked = control.checked;
    control.disabled = true;
    try {
      const result = await api("/api/account/preferences", { method: "PUT", body: jsonBody({ emailAnnouncements: checked }) });
      state.session = { ...state.session, ...result.account };
      if (state.dashboard?.account) state.dashboard.account.emailAnnouncements = checked;
      showToast(checked ? "Product announcements enabled." : "Product announcements disabled.");
    } catch (error) {
      control.checked = !checked;
      showToast(error.message);
    } finally { control.disabled = false; }
  });
  document.querySelector("[data-resend-verification]")?.addEventListener("click", async event => {
    const btn = event.currentTarget;
    btn.disabled = true;
    try {
      const email = state.dashboard?.account?.email || state.session?.email;
      if (!email) throw new Error("No email linked to this account.");
      await api("/api/account/email", { method: "POST", body: jsonBody({ email }) });
      showToast("Verification link sent! Check your email inbox.");
    } catch (err) {
      showToast(err.message);
      btn.disabled = false;
    }
  });
  document.querySelectorAll(".day-tab").forEach(button => button.addEventListener("click", () => {
    state.day = Number(button.dataset.day);
    document.querySelectorAll(".day-tab").forEach(item => item.setAttribute("aria-selected", String(item === button)));
    const panel = document.getElementById("day-panel");
    panel.setAttribute("aria-labelledby", button.id);
    const course = bySlug(window.location.pathname.split("/").filter(Boolean)[1]);
    if (!course) return;
    const lessons = course.lessonsByDay?.[String(state.day)] || [];
    const isCapturedDay = lessons.length > 0;
    const dayState = dayCompletion(course, state.day);
    document.getElementById("day-title").textContent = "Day " + state.day;
    document.getElementById("day-summary").textContent = isCapturedDay
      ? (state.day === 1 ? course.firstDayCount + " lessons · " + course.firstDayDuration : lessons.length + " lessons")
      : "lesson preview unavailable";
    document.getElementById("lesson-rows").innerHTML = lessonRows(course, state.day);
    const dayStatus = document.getElementById("course-day-status");
    if (dayStatus) { dayStatus.textContent = dayState.done ? "Day complete" : "Today"; dayStatus.classList.toggle("is-complete", dayState.done); }
    document.querySelectorAll("[data-day]").forEach(tab => {
      const number = Number(tab.dataset.day);
      tab.innerHTML = '<span>Day ' + number + '</span>' + (dayCompletion(course, number).done ? '<span class="day-tab-icon">' + tickIconSvg(12, 2.4) + '</span>' : number === state.day ? '<span class="day-tab-icon">•</span>' : '');
    });
  }));
  document.querySelectorAll(".lesson-day-tab").forEach(button => button.addEventListener("click", () => {
    state.day = Number(button.dataset.lessonDay);
    const course = bySlug(window.location.pathname.split("/").filter(Boolean)[1]);
    document.querySelectorAll(".lesson-day-tab").forEach(item => {
      const active = item === button;
      const num = Number(item.dataset.lessonDay);
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      item.setAttribute("aria-pressed", String(active));
      if (course) {
        item.innerHTML = '<span>Day ' + num + '</span>' + (dayCompletion(course, num).done ? '<span class="day-tab-icon">' + tickIconSvg(12, 2.4) + '</span>' : active ? '<span class="day-tab-icon">•</span>' : '');
      }
    });
    const lesson = state.lesson;
    if (course && lesson) {
      document.getElementById("lesson-outline-rows").innerHTML = lessonOutlineRows(course, state.day, lesson.number);
      const day = dayCompletion(course, state.day);
      const label = document.getElementById("lesson-day-progress");
      if (label) label.textContent = "Day " + state.day + " · " + (day.done ? "Complete" : day.completed + " of " + day.total + " complete");
    }
  }));
  document.querySelectorAll("[data-lesson-tab]").forEach(button => button.addEventListener("click", () => {
    state.lessonTab = button.dataset.lessonTab;
    document.querySelectorAll("[data-lesson-tab]").forEach(item => item.setAttribute("aria-selected", String(item === button)));
    document.getElementById("my-notes-pane")?.toggleAttribute("hidden", state.lessonTab !== "my-notes");
    document.getElementById("study-notes-pane")?.toggleAttribute("hidden", state.lessonTab !== "study-notes");
  }));
  document.querySelector("[data-open-notes]")?.addEventListener("click", () => {
    document.querySelector('[data-lesson-tab="my-notes"]')?.click();
    document.getElementById("my-notes-pane")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  document.querySelector("[data-open-quiz]")?.addEventListener("click", () => {
    const dialog = document.getElementById("lesson-quiz-dialog");
    if (dialog && dialog.parentElement !== document.body) {
      document.body.appendChild(dialog);
    }
    const form = document.getElementById("lesson-quiz-form");
    const pill = document.getElementById("quiz-docked-pill");
    if (pill) pill.hidden = true;
    if (form && form.querySelector('button[type="submit"]')?.textContent !== "Quiz submitted") {
      form.reset();
      form.querySelectorAll("input").forEach(input => { input.disabled = false; });
      form.querySelectorAll(".quiz-question-result").forEach(result => { result.innerHTML = ""; });
      form.querySelectorAll(".quiz-option").forEach(option => option.classList.remove("is-answer"));
      const submit = form.querySelector('button[type="submit"]');
      if (submit) { submit.disabled = false; submit.textContent = "Check answers"; }
      document.getElementById("quiz-score").textContent = "0 / " + form.querySelectorAll(".quiz-question").length + " right";
    }
    dialog?.showModal();
  });
  document.querySelectorAll("[data-close-quiz]").forEach(button => button.addEventListener("click", () => document.getElementById("lesson-quiz-dialog")?.close()));
  document.getElementById("lesson-quiz-dialog")?.addEventListener("click", event => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  document.getElementById("lesson-quiz-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const groups = [...form.querySelectorAll(".quiz-question")];
    const answers = groups.map((group, index) => Number(group.querySelector('input[name="question-' + index + '"]:checked')?.value));
    if (answers.some(answer => !Number.isInteger(answer))) { showToast("Choose an answer for each question."); return; }
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const result = await api("/api/courses/" + encodeURIComponent(form.dataset.course) + "/lessons/" + form.dataset.lesson + "/quiz-attempts", { method: "POST", body: jsonBody({ answers }) });
      setProgressState(result.attempt.progress);
      document.getElementById("quiz-score").textContent = result.attempt.correctCount + " / " + result.attempt.total + " right";
      result.attempt.questions.forEach((answer, index) => {
        const container = form.querySelector('[data-question-result="' + index + '"]');
        const choices = groups[index].querySelectorAll(".quiz-option span");
        const correctChoice = Number.isInteger(answer.correctAnswer) ? choices[answer.correctAnswer]?.textContent || "" : "";
        if (Number.isInteger(answer.correctAnswer)) choices[answer.correctAnswer]?.closest(".quiz-option")?.classList.add("is-answer");
        container.innerHTML = '<p class="quiz-answer-state ' + (answer.correct ? 'is-correct' : 'is-wrong') + '">' + (answer.correct ? 'Correct' : 'Review this moment') + '</p><p><strong>Answer:</strong> ' + escapeHTML(correctChoice) + '</p><p>' + escapeHTML(answer.explanation) + '</p>';
        if (!answer.correct) {
          const replay = document.createElement("button");
          replay.type = "button";
          replay.className = "button button-quiet button-small button-replay";
          replay.innerHTML = '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.418A6 6 0 1 1 8 2v1z"/><path d="M8 0a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-1 0V1.07A7.002 7.002 0 0 0 1 8a7 7 0 1 0 13.917-1.077.5.5 0 1 1 .996.085A8 8 0 1 1 8 0z"/></svg><span>Replay video moment</span>';
          replay.addEventListener("click", () => {
            const dialog = document.getElementById("lesson-quiz-dialog");
            const pill = document.getElementById("quiz-docked-pill");
            if (dialog) dialog.close();
            if (pill) pill.hidden = false;
            seekYouTube(answer.replaySeconds);
          });
          container.append(replay);
        }
      });
      form.querySelectorAll("input").forEach(input => { input.disabled = true; });
      submit.textContent = "Quiz submitted";
      showToast(result.attempt.feedback);
    } catch (error) { form.querySelector("#quiz-results").textContent = error.message; submit.disabled = false; }
  });
  document.getElementById("lesson-autoplay")?.addEventListener("change", event => {
    try { localStorage.setItem("courseit-autoplay-next", String(event.currentTarget.checked)); } catch {}
  });
  document.getElementById("course-menu-button")?.addEventListener("click", event => {
    event.stopPropagation();
    state.menuOpen = !state.menuOpen;
    const menu = document.getElementById("course-menu");
    if (menu) menu.hidden = !state.menuOpen;
    event.currentTarget.setAttribute("aria-expanded", String(state.menuOpen));
  });

  document.querySelectorAll("[data-course-share-open]").forEach(button => {
    button.addEventListener("click", async event => {
      state.menuOpen = false;
      const menu = document.getElementById("course-menu");
      if (menu) menu.hidden = true;
      document.getElementById("course-menu-button")?.setAttribute("aria-expanded", "false");
      const slug = event.currentTarget.dataset.courseSlug || window.location.pathname.split("/").filter(Boolean)[1];
      const course = bySlug(slug);
      if (course && course.isOwner && course.isGenerated && course.visibility === "private") {
        try {
          const result = await api("/api/courses/" + encodeURIComponent(slug) + "/visibility", {
            method: "POST", body: jsonBody({ visibility: "public", inCommunity: false })
          });
          updateCourseInState(result.course);
          state.dashboard = await api("/api/dashboard");
          render();
          showToast("Link sharing enabled. Course is now accessible to anyone with the link.");
          document.getElementById("course-share-dialog")?.showModal();
          return;
        } catch (error) { showToast(error.message); }
      }
      document.getElementById("course-share-dialog")?.showModal();
    });
  });
  document.querySelectorAll("[data-course-share-close]").forEach(button => {
    button.addEventListener("click", () => {
      document.getElementById("course-share-dialog")?.close();
    });
  });
  const courseShareDlg = document.getElementById("course-share-dialog");
  courseShareDlg?.addEventListener("click", event => {
    if (event.target === courseShareDlg) courseShareDlg.close();
  });
  document.querySelectorAll("[data-copy-share-input]").forEach(button => {
    button.addEventListener("click", async () => {
      const input = document.getElementById("course-share-url-input");
      if (!input) return;
      try {
        await navigator.clipboard.writeText(input.value);
        showToast("Course link copied to clipboard.");
      } catch {
        showToast("Copy this link: " + input.value);
      }
    });
  });
  document.querySelectorAll("[data-native-share]").forEach(button => {
    button.addEventListener("click", async event => {
      const title = event.currentTarget.dataset.title || "Course on CourseIt";
      const url = event.currentTarget.dataset.url || window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({ title, url });
        } catch (err) {
          if (err.name !== "AbortError") showToast(err.message);
        }
      } else {
        await copyLink(url, "Course");
      }
    });
  });
  document.querySelectorAll("[data-course-community-action]").forEach(button => {
    button.addEventListener("click", async event => {
      const control = event.currentTarget;
      const slug = control.dataset.courseSlug;
      const action = control.dataset.courseCommunityAction;
      const inCommunity = action === "add";
      if (inCommunity && !window.confirm("Share this course in the community catalog? Anyone browsing the community can find and view it.")) return;
      control.disabled = true;
      try {
        const result = await api("/api/courses/" + encodeURIComponent(slug) + "/community", {
          method: "POST", body: jsonBody({ inCommunity })
        });
        updateCourseInState(result.course);
        state.dashboard = await api("/api/dashboard");
        render();
        showToast(inCommunity ? "Course shared in community catalog." : "Removed from community catalog. Public link remains active.");
      } catch (error) { showToast(error.message); control.disabled = false; }
    });
  });
  document.querySelectorAll("[data-course-make-private]").forEach(button => {
    button.addEventListener("click", async event => {
      const control = event.currentTarget;
      const slug = control.dataset.courseSlug;
      if (!window.confirm("Make this course private? Only you will be able to access it. Link sharing and community access will be disabled.")) return;
      control.disabled = true;
      try {
        const result = await api("/api/courses/" + encodeURIComponent(slug) + "/visibility", {
          method: "POST", body: jsonBody({ visibility: "private", inCommunity: false })
        });
        updateCourseInState(result.course);
        state.dashboard = await api("/api/dashboard");
        render();
        showToast("Course is now private. Only you can view it.");
      } catch (error) { showToast(error.message); control.disabled = false; }
    });
  });
  document.querySelectorAll("[data-course-delete]").forEach(button => {
    button.addEventListener("click", async event => {
      const control = event.currentTarget;
      const slug = control.dataset.courseSlug;
      if (!window.confirm("Are you sure you want to permanently delete this course? This cannot be undone.")) return;
      control.disabled = true;
      try {
        await api("/api/courses/" + encodeURIComponent(slug), { method: "DELETE" });
        courses = courses.filter(c => c.slug !== slug);
        state.dashboard = await api("/api/dashboard");
        showToast("Course permanently deleted.");
        navigateTo("/my-courses");
      } catch (error) { showToast(error.message); control.disabled = false; }
    });
  });
  document.querySelectorAll("[data-course-unenroll]").forEach(button => {
    button.addEventListener("click", async event => {
      const control = event.currentTarget;
      const slug = control.dataset.courseSlug;
      if (!window.confirm("Leave this course? Your progress will remain saved if you re-enroll later.")) return;
      control.disabled = true;
      try {
        await api("/api/courses/" + encodeURIComponent(slug) + "/enroll", { method: "DELETE" });
        state.dashboard = await api("/api/dashboard");
        showToast("Left course.");
        navigateTo("/my-courses");
      } catch (error) { showToast(error.message); control.disabled = false; }
    });
  });
  document.querySelector("[data-use-current-time]")?.addEventListener("click", () => {
    if (!youtubePlayerReady || !youtubePlayer) {
      showToast("The video player is still loading. Enter a time in seconds for now.");
      return;
    }
    const input = document.getElementById("note-timestamp");
    if (input) input.value = String(Math.floor(youtubePlayer.getCurrentTime() || 0));
  });
  document.querySelectorAll("[data-seek-time]").forEach(button => button.addEventListener("click", event => {
    seekYouTube(event.currentTarget.dataset.seekTime);
  }));
  document.querySelector("[data-roadmap-add]")?.addEventListener("click", event => {
    const dialog = document.getElementById("roadmap-picker-dialog");
    document.getElementById("course-menu").hidden = true;
    dialog?.showModal();
  });
  document.querySelector("[data-roadmap-picker-close]")?.addEventListener("click", () => document.getElementById("roadmap-picker-dialog")?.close());
  document.querySelectorAll("[data-roadmap-choice]").forEach(button => button.addEventListener("click", async event => {
    const courseSlug = document.querySelector("[data-roadmap-add]")?.dataset.roadmapAdd;
    try {
      const result = await addCourseToRoadmap(event.currentTarget.dataset.roadmapChoice, courseSlug);
      document.getElementById("roadmap-picker-dialog")?.close();
      render();
      showToast(result.alreadyAdded ? "That course is already in this roadmap." : "Added to " + result.roadmap.name + ".");
    } catch (error) { showToast(error.message); }
  }));
  document.getElementById("roadmap-picker-create-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const courseSlug = String(formData.get("courseSlug") || "");
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const created = await api("/api/roadmaps", { method: "POST", body: jsonBody({ name: formData.get("name") }) });
      const result = await addCourseToRoadmap(created.roadmap.id, courseSlug);
      document.getElementById("roadmap-picker-dialog")?.close();
      render();
      showToast("Created " + result.roadmap.name + " and added the course.");
    } catch (error) { showToast(error.message); button.disabled = false; }
  });
  document.querySelector("[data-roadmap-share]")?.addEventListener("click", async () => {
    const roadmap = state.roadmapView;
    if (!roadmap) return;
    try {
      await copyLink(window.location.origin + "/roadmaps/" + encodeURIComponent(roadmap.id), "Roadmap");
    } catch (error) { showToast(error.message); }
  });
  document.querySelector("[data-roadmap-community-share]")?.addEventListener("click", async event => {
    const control = event.currentTarget;
    const roadmap = state.roadmapView;
    if (!roadmap) return;
    if (!window.confirm("Share this roadmap in the community? Anyone can view its public courses and roadmap structure; sign-in is required to enroll and track progress.")) return;
    control.disabled = true;
    try {
      const result = await api("/api/roadmaps/" + encodeURIComponent(roadmap.id) + "/visibility", {
        method: "POST", body: jsonBody({ visibility: "public" })
      });
      updateRoadmapInState(result.roadmap);
      state.dashboard = await api("/api/dashboard");
      state.communityRoadmaps = (await api("/api/community/roadmaps")).roadmaps || [];
      render();
      showToast("Roadmap shared in the community. You can copy its link now.");
    } catch (error) { showToast(error.message); control.disabled = false; }
  });
  document.querySelector("[data-roadmap-edit]")?.addEventListener("click", () => {
    state.roadmapEditing = !state.roadmapEditing;
    render();
  });
  document.querySelector("[data-roadmap-visibility]")?.addEventListener("click", async event => {
    try {
      const result = await api("/api/roadmaps/" + encodeURIComponent(state.roadmapView.id) + "/visibility", {
        method: "POST", body: jsonBody({ visibility: event.currentTarget.dataset.roadmapVisibility })
      });
      updateRoadmapInState(result.roadmap);
      state.dashboard = await api("/api/dashboard");
      updateRoadmapInState(result.roadmap);
      state.communityRoadmaps = (await api("/api/community/roadmaps")).roadmaps || [];
      render();
      showToast("Roadmap removed from the community.");
    } catch (error) { showToast(error.message); }
  });
  document.querySelector("[data-roadmap-rename-cancel]")?.addEventListener("click", () => {
    state.roadmapEditing = false;
    render();
  });
  document.getElementById("roadmap-name-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const result = await api("/api/roadmaps/" + encodeURIComponent(state.roadmapView.id), {
        method: "PUT", body: jsonBody({ name: new FormData(event.currentTarget).get("name") })
      });
      state.roadmapEditing = false;
      updateRoadmapInState(result.roadmap);
      state.dashboard = await api("/api/dashboard");
      updateRoadmapInState(result.roadmap);
      render();
      showToast("Roadmap name saved.");
    } catch (error) { showToast(error.message); }
  });
  document.querySelector("[data-roadmap-add-stage]")?.addEventListener("click", async () => {
    const stages = roadmapStagePayload(state.roadmapView);
    stages.push({ title: "Stage " + (stages.length + 1), courseSlugs: [] });
    try { await saveRoadmapStages(state.roadmapView.id, stages); render(); }
    catch (error) { showToast(error.message); }
  });
  document.querySelectorAll("[data-roadmap-stage-edit]").forEach(button => button.addEventListener("click", event => {
    const number = Number(event.currentTarget.dataset.roadmapStageEdit);
    const stages = roadmapStagePayload(state.roadmapView);
    const current = stages[number - 1];
    const dialog = document.getElementById("roadmap-stage-dialog");
    const numInput = document.getElementById("stage-number-input");
    const titleInput = document.getElementById("stage-title-input");
    if (dialog && numInput && titleInput) {
      numInput.value = number;
      titleInput.value = current?.title || ("Stage " + number);
      dialog.showModal();
      titleInput.focus();
    }
  }));
  document.querySelectorAll("[data-close-stage-dialog]").forEach(btn => {
    btn.addEventListener("click", () => document.getElementById("roadmap-stage-dialog")?.close());
  });
  document.getElementById("roadmap-stage-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const dialog = document.getElementById("roadmap-stage-dialog");
    const numInput = document.getElementById("stage-number-input");
    const titleInput = document.getElementById("stage-title-input");
    const number = Number(numInput?.value);
    const title = (titleInput?.value || "").trim();
    if (!title) { showToast("Enter a stage name."); return; }
    const stages = roadmapStagePayload(state.roadmapView);
    if (stages[number - 1]) {
      stages[number - 1].title = title;
      try {
        dialog?.close();
        await saveRoadmapStages(state.roadmapView.id, stages);
        render();
        showToast("Stage renamed.");
      } catch (error) { showToast(error.message); }
    }
  });
  document.querySelectorAll("[data-roadmap-stage-delete]").forEach(button => button.addEventListener("click", event => {
    const number = Number(event.currentTarget.dataset.roadmapStageDelete);
    const stages = roadmapStagePayload(state.roadmapView);
    if (stages.length <= 1) { showToast("A roadmap must have at least one stage."); return; }
    const removed = stages[number - 1];
    if (!removed) return;
    const dialog = document.getElementById("roadmap-delete-stage-dialog");
    const numInput = document.getElementById("delete-stage-number-input");
    const prompt = document.getElementById("delete-stage-prompt");
    if (dialog && numInput) {
      numInput.value = number;
      if (prompt) prompt.textContent = 'Delete “' + removed.title + '”? Its courses will move to the nearest remaining stage.';
      dialog.showModal();
    }
  }));
  document.querySelectorAll("[data-close-delete-stage-dialog]").forEach(btn => {
    btn.addEventListener("click", () => document.getElementById("roadmap-delete-stage-dialog")?.close());
  });
  document.getElementById("roadmap-delete-stage-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const dialog = document.getElementById("roadmap-delete-stage-dialog");
    const numInput = document.getElementById("delete-stage-number-input");
    const number = Number(numInput?.value);
    const stages = roadmapStagePayload(state.roadmapView);
    if (stages.length <= 1) { showToast("A roadmap must have at least one stage."); return; }
    const removed = stages[number - 1];
    if (!removed) return;
    stages.splice(number - 1, 1);
    const target = stages[Math.max(0, number - 2)];
    target.courseSlugs = [...removed.courseSlugs, ...target.courseSlugs];
    try {
      dialog?.close();
      await saveRoadmapStages(state.roadmapView.id, stages);
      render();
      showToast("Stage removed.");
    } catch (error) { showToast(error.message); }
  });
  document.querySelectorAll("[data-roadmap-remove-course]").forEach(button => button.addEventListener("click", async event => {
    const slug = event.currentTarget.dataset.roadmapRemoveCourse;
    const stages = roadmapStagePayload(state.roadmapView);
    stages.forEach(stage => { stage.courseSlugs = stage.courseSlugs.filter(item => item !== slug); });
    try { await saveRoadmapStages(state.roadmapView.id, stages); render(); showToast("Course removed from roadmap."); }
    catch (error) { showToast(error.message); }
  }));
  document.querySelectorAll("[data-roadmap-add-form]").forEach(form => form.addEventListener("submit", async event => {
    event.preventDefault();
    const submitBtns = form.querySelectorAll('button[type="submit"]');
    const errorBox = form.querySelector("[data-roadmap-build-error]");
    const formData = new FormData(form);
    const submitType = event.submitter?.dataset?.submitType;
    let shelfSlug = formData.get("shelfSlug");
    let url = (formData.get("url") || "").trim();

    if (submitType === "shelf") {
      url = "";
      if (!shelfSlug) {
        errorBox.textContent = "Please select a course from your library.";
        errorBox.hidden = false;
        return;
      }
    } else if (submitType === "url") {
      shelfSlug = "";
      if (!url) {
        errorBox.textContent = "Please paste a YouTube video or playlist link.";
        errorBox.hidden = false;
        return;
      }
    } else if (!shelfSlug && !url) {
      errorBox.textContent = "Please choose an existing course or enter a YouTube URL.";
      errorBox.hidden = false;
      return;
    }

    submitBtns.forEach(btn => { btn.disabled = true; });
    errorBox.hidden = true;
    try {
      const stages = roadmapStagePayload(state.roadmapView);
      const target = stages[Number(form.dataset.stageNumber) - 1];
      if (!target) throw new Error("The selected stage is no longer available.");
      if (shelfSlug) {
        if (!target.courseSlugs.includes(shelfSlug)) {
          target.courseSlugs.push(shelfSlug);
        }
        const roadmap = await saveRoadmapStages(form.dataset.roadmapId, stages);
        state.dashboard = await api("/api/dashboard");
        updateRoadmapInState(roadmap);
        render();
        showToast("Course added to " + roadmap.name + ".");
        return;
      }
      const { jobId } = await api("/api/courses", { method: "POST", body: jsonBody({
        url, minutesPerDay: currentDailyMinutes(), takePlacementTest: false
      }) });
      let createdCourse = null;
      for (let attempt = 0; attempt < 600; attempt += 1) {
        const { job } = await api("/api/generation-jobs/" + encodeURIComponent(jobId));
        if (job.status === "completed" && job.course) { createdCourse = job.course; break; }
        if (job.status === "failed") throw new Error(job.error || "The course could not be built.");
        await new Promise(resolve => window.setTimeout(resolve, 1000));
      }
      if (!createdCourse) throw new Error("The build is still running. Check Inbox, then add the course from its menu.");
      if (!courses.some(course => course.slug === createdCourse.slug)) courses.unshift(createdCourse);
      target.courseSlugs.push(createdCourse.slug);
      const roadmap = await saveRoadmapStages(form.dataset.roadmapId, stages);
      state.dashboard = await api("/api/dashboard");
      updateRoadmapInState(roadmap);
      render();
      showToast("Course built and added to " + roadmap.name + ".");
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      submitBtns.forEach(btn => { btn.disabled = false; });
    }
  }));
  const planForm = document.getElementById("plan-form");
  if (planForm) {
    const planSelect = planForm.querySelector("#plan-minutes");
    const customWrap = planForm.querySelector("#plan-custom-input-wrap");
    const customField = planForm.querySelector("#plan-custom-minutes");
    planSelect?.addEventListener("change", e => {
      if (e.target.value === "custom") {
        if (customWrap) customWrap.hidden = false;
        customField?.focus();
      } else {
        if (customWrap) customWrap.hidden = true;
      }
    });

    planForm.addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      try {
        const data = new FormData(form);
        let mins = data.get("minutesPerDay");
        if (mins === "custom") {
          mins = Number(data.get("customMinutes"));
        } else if (mins === "inherit") {
          mins = "inherit";
        } else {
          mins = Number(mins);
        }
        if (mins !== "inherit" && (!Number.isInteger(mins) || mins < 5 || mins > 480)) {
          showToast("Please enter a valid pace between 5 and 480 minutes.");
          return;
        }
        await api("/api/courses/" + encodeURIComponent(form.dataset.course) + "/plan", {
          method: "PUT", body: jsonBody({ minutesPerDay: mins })
        });
        const updated = (await api("/api/courses/" + encodeURIComponent(form.dataset.course))).course;
        const updateCourse = list => list?.forEach(item => { if (item.slug === updated.slug) Object.assign(item, updated); });
        updateCourse(courses);
        updateCourse(state.dashboard?.courses);
        updateCourse(state.dashboard?.enrolledCourses);
        state.day = 1;
        render();
        showToast("Your study pace was saved.");
      } catch (error) { showToast(error.message); }
    });
  }
  document.querySelectorAll("[data-complete-lesson]").forEach(button => button.addEventListener("click", async event => {
    const control = event.currentTarget;
    control.disabled = true;
    try {
      const result = await api("/api/progress", { method: "POST", body: jsonBody({ courseSlug: control.dataset.course, lessonNumber: Number(control.dataset.lesson), status: "completed" }) });
      setProgressState(result.progress);
      showToast("Progress saved.");
    } catch (error) { showToast(error.message); control.disabled = false; }
  }));
  document.getElementById("note-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const result = await api("/api/courses/" + encodeURIComponent(form.dataset.course) + "/lessons/" + form.dataset.lesson + "/notes", {
        method: "POST", body: jsonBody({ body: formData.get("body"), videoSecond: Number(formData.get("videoSecond")) || 0 })
      });
      state.notes.push(result.note);
      state.lessonTab = "my-notes";
      render();
      showToast("Note saved to your account.");
    } catch (error) { showToast(error.message); }
  });
  document.querySelectorAll("[data-delete-note]").forEach(button => button.addEventListener("click", async event => {
    try {
      await api("/api/notes/" + encodeURIComponent(event.currentTarget.dataset.deleteNote), { method: "DELETE" });
      state.notes = state.notes.filter(note => note.id !== event.currentTarget.dataset.deleteNote);
      state.allNotes = state.allNotes.filter(note => note.id !== event.currentTarget.dataset.deleteNote);
      render();
    } catch (error) { showToast(error.message); }
  }));
  document.querySelectorAll("[data-placement-answer]").forEach(button => button.addEventListener("click", () => {
    state.placementChoice = Number(button.dataset.placementAnswer);
    state.placementSkipChoice = false;
    document.querySelectorAll("[data-placement-answer]").forEach(option => {
      const selected = option === button;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-checked", String(selected));
      option.setAttribute("aria-pressed", String(selected));
    });
    const skip = document.querySelector("[data-placement-skip-answer]");
    skip?.classList.remove("is-selected");
    skip?.setAttribute("aria-checked", "false");
    skip?.setAttribute("aria-pressed", "false");
    const next = document.querySelector("[data-placement-next]");
    if (next) next.disabled = false;
  }));
  document.querySelector("[data-placement-skip-answer]")?.addEventListener("click", event => {
    state.placementChoice = null;
    state.placementSkipChoice = true;
    document.querySelectorAll("[data-placement-answer]").forEach(option => {
      option.classList.remove("is-selected");
      option.setAttribute("aria-checked", "false");
      option.setAttribute("aria-pressed", "false");
    });
    event.currentTarget.classList.add("is-selected");
    event.currentTarget.setAttribute("aria-checked", "true");
    event.currentTarget.setAttribute("aria-pressed", "true");
    const next = document.querySelector("[data-placement-next]");
    if (next) next.disabled = false;
  });
  document.querySelector("[data-placement-next]")?.addEventListener("click", async event => {
    if (!state.placement || state.placementBusy || (state.placementChoice === null && !state.placementSkipChoice)) return;
    state.placementBusy = true;
    event.currentTarget.disabled = true;
    try {
      const attempt = state.placement;
      const result = await api("/api/placement-tests/" + encodeURIComponent(attempt.id) + "/answer", {
        method: "POST", body: jsonBody({ questionIndex: attempt.currentIndex, answerIndex: state.placementSkipChoice ? null : state.placementChoice })
      });
      state.placement = result.attempt;
      state.placementChoice = null;
      state.placementSkipChoice = false;
      state.placementError = "";
      if (result.attempt.status !== "in_progress") history.replaceState(null, "", location.pathname + "?result=" + encodeURIComponent(result.attempt.id));
      render();
    } catch (error) {
      state.placementError = error.message;
      render();
    } finally { state.placementBusy = false; }
  });
  document.querySelector("[data-placement-skip-test]")?.addEventListener("click", () => {
    if (!state.placement || state.placementBusy) return;
    navigateTo("/courses/" + encodeURIComponent(state.placement.courseSlug));
  });
  document.querySelectorAll("[data-placement-toggle]").forEach(control => control.addEventListener("change", event => {
    const lessonNumber = Number(event.currentTarget.dataset.placementToggle);
    const lesson = state.placement?.lessons.find(item => item.number === lessonNumber);
    if (lesson) lesson.included = event.currentTarget.checked;
    const scrollY = window.scrollY;
    render();
    window.scrollTo(0, scrollY);
  }));
  document.querySelectorAll("[data-placement-view]").forEach(button => button.addEventListener("click", () => {
    state.placementView = button.dataset.placementView;
    render();
  }));
  document.querySelector("[data-placement-pace]")?.addEventListener("change", event => {
    const val = event.currentTarget.value;
    if (val === "inherit") {
      state.placementPace = currentDailyMinutes();
      state.placementPaceChanged = false;
    } else {
      state.placementPace = Number(val) || currentDailyMinutes();
      state.placementPaceChanged = true;
    }
    const scrollY = window.scrollY;
    render();
    window.scrollTo(0, scrollY);
  });
  document.querySelector("[data-placement-days]")?.addEventListener("click", () => {
    state.placementShowDays = !state.placementShowDays;
    const scrollY = window.scrollY;
    render();
    window.scrollTo(0, scrollY);
  });
  document.querySelector("[data-placement-apply]")?.addEventListener("click", async event => {
    if (!state.placement || state.placementBusy) return;
    const attempt = state.placement;
    const includedLessonNumbers = attempt.lessons.filter(lesson => lesson.included).map(lesson => lesson.number);
    state.placementBusy = true;
    event.currentTarget.disabled = true;
    try {
      const result = await api("/api/placement-tests/" + encodeURIComponent(attempt.id) + "/apply", {
        method: "POST", body: jsonBody({ includedLessonNumbers, minutesPerDay: state.placementPaceChanged ? state.placementPace : null })
      });
      state.placement = result.attempt;
      if (state.dashboard) state.dashboard = await api("/api/dashboard");
      const destination = result.firstLessonNumber
        ? "/courses/" + encodeURIComponent(attempt.courseSlug) + "/" + result.firstLessonNumber
        : "/courses/" + encodeURIComponent(attempt.courseSlug);
      navigateTo(destination);
    } catch (error) {
      state.placementError = error.message;
      state.placementBusy = false;
      render();
    }
  });
  document.querySelector("[data-placement-retake]")?.addEventListener("click", async () => {
    if (!state.placement || state.placementBusy) return;
    state.placementBusy = true;
    state.placementRetaking = true;
    state.placementError = "";
    render();
    try {
      const result = await api("/api/placement-tests/" + encodeURIComponent(state.placement.id) + "/retake", { method: "POST", body: "{}" });
      state.placement = result.attempt;
      state.placementRetaking = false;
      state.placementError = "";
      state.placementChoice = null;
      state.placementSkipChoice = false;
      state.placementPace = result.attempt.minutesPerDay || currentDailyMinutes();
      state.placementPaceChanged = false;
      history.replaceState(null, "", location.pathname + "?attempt=" + encodeURIComponent(result.attempt.id));
      render();
    } catch (error) { state.placementRetaking = false; state.placementError = error.message; render(); }
    finally { state.placementBusy = false; }
  });
  document.querySelector("[data-placement-retry]")?.addEventListener("click", loadPlacementRoute);
  const handleRoadmapCreate = async event => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name")?.trim();
    if (!name) return;
    try {
      const result = await api("/api/roadmaps", { method: "POST", body: jsonBody({ name }) });
      state.dashboard = await api("/api/dashboard");
      updateRoadmapInState(result.roadmap);
      navigateTo("/roadmaps/" + encodeURIComponent(result.roadmap.id));
    } catch (error) { showToast(error.message); }
  };
  document.getElementById("roadmap-form")?.addEventListener("submit", handleRoadmapCreate);
  document.getElementById("roadmap-zero-form")?.addEventListener("submit", handleRoadmapCreate);

  document.querySelectorAll("[data-roadmap-preset]").forEach(chip => {
    chip.addEventListener("click", () => {
      const input = document.getElementById("roadmap-zero-name") || document.getElementById("roadmap-name");
      if (input) {
        input.value = chip.dataset.roadmapPreset;
        input.focus();
        const btn = input.form?.querySelector('button[type="submit"]');
        btn?.focus();
      }
    });
  });

  function applyRoadmapFilter() {
    const tab = state.roadmapFilterTab || "all";
    const query = (state.roadmapSearchQuery || "").toLowerCase();
    const cards = document.querySelectorAll("[data-roadmap-card]");
    let visibleCount = 0;
    cards.forEach(card => {
      const matchesTab = tab === "all" || card.dataset.tabType === tab;
      const matchesQuery = !query || card.dataset.searchText.includes(query);
      const visible = matchesTab && matchesQuery;
      card.hidden = !visible;
      if (visible) visibleCount++;
    });
    document.querySelectorAll("[data-roadmap-tab]").forEach(btn => {
      const active = btn.dataset.roadmapTab === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active);
    });
    const noResults = document.querySelector(".roadmaps-no-results");
    if (noResults) noResults.hidden = visibleCount > 0;
  }

  document.querySelectorAll("[data-roadmap-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.roadmapFilterTab = btn.dataset.roadmapTab;
      applyRoadmapFilter();
    });
  });

  document.querySelector("[data-roadmap-search]")?.addEventListener("input", event => {
    state.roadmapSearchQuery = event.target.value.toLowerCase().trim();
    applyRoadmapFilter();
  });

  if (state.roadmapFilterTab && state.roadmapFilterTab !== "all" || state.roadmapSearchQuery) {
    applyRoadmapFilter();
  }

  const deleteRoadmapDialog = document.getElementById("roadmap-delete-index-dialog");
  document.querySelectorAll("[data-delete-roadmap-trigger]").forEach(btn => {
    btn.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const id = btn.dataset.deleteRoadmapTrigger;
      const name = btn.dataset.roadmapName;
      const idInput = document.getElementById("delete-roadmap-id-input");
      const namePrompt = document.getElementById("delete-roadmap-name-prompt");
      if (idInput) idInput.value = id;
      if (namePrompt) namePrompt.textContent = name;
      deleteRoadmapDialog?.showModal();
      deleteRoadmapDialog?.querySelector(".button-quiet")?.focus();
    });
  });

  document.querySelectorAll("[data-close-delete-roadmap-dialog]").forEach(btn => {
    btn.addEventListener("click", () => deleteRoadmapDialog?.close());
  });

  document.getElementById("roadmap-delete-index-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const id = document.getElementById("delete-roadmap-id-input")?.value;
    if (!id) return;
    deleteRoadmapDialog?.close();
    try {
      await api("/api/roadmaps/" + encodeURIComponent(id), { method: "DELETE" });
      state.dashboard = await api("/api/dashboard");
      showToast("Roadmap deleted");
      render();
    } catch (error) { showToast(error.message); }
  });
  const buildForm = document.getElementById("build-course-form");
  buildForm?.querySelector('[name="minutesPerDay"]')?.addEventListener("change", () => {
    buildForm.dataset.paceChanged = "true";
  });
  buildForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(buildForm);
    const button = buildForm.querySelector('button[type="submit"]');
    const status = document.getElementById("build-status");
    const stepList = document.getElementById("build-steps");
    const errorCard = document.getElementById("build-error-card");
    const errorMsg = document.getElementById("build-error-message");
    const errorTech = document.getElementById("build-error-tech");
    const errorTechDetail = document.getElementById("build-error-tech-detail");
    const progressBar = document.getElementById("build-progress-bar");
    const percentBadge = document.getElementById("build-status-percent");
    const stageDesc = document.getElementById("build-status-stage");
    const heading = document.getElementById("build-status-heading");
    const iconWrap = document.getElementById("build-status-icon-wrap");

    const takePlacementTest = data.get("takePlacementTest") === "yes";
    const hasCoursePaceOverride = data.get("minutesPerDay") !== "inherit" && buildForm.dataset.paceChanged === "true";
    const selectedCoursePace = Number(data.get("minutesPerDay")) || currentDailyMinutes();

    button.disabled = true;
    document.querySelectorAll(".inspiration-chip").forEach(chip => chip.disabled = true);
    if (errorCard) errorCard.hidden = true;
    if (status) status.hidden = false;

    if (heading) heading.textContent = "Building your course";
    if (stageDesc) stageDesc.textContent = "Connecting to YouTube and initializing pipeline...";
    if (percentBadge) percentBadge.textContent = "5%";
    if (progressBar) {
      progressBar.style.width = "5%";
      progressBar.parentElement?.setAttribute("aria-valuenow", "5");
    }
    if (iconWrap) {
      iconWrap.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="step-icon-spinning"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>';
    }

    let lastActiveStepIndex = -1;
    let consecutiveNetworkErrors = 0;

    try {
      const { jobId } = await api("/api/courses", { method: "POST", body: jsonBody({
        url: data.get("url"), title: data.get("title"), creator: data.get("creator"),
        minutesPerDay: selectedCoursePace, takePlacementTest
      }) });

      await trackActiveBuild(jobId, {
        takePlacementTest,
        customPace: hasCoursePaceOverride ? selectedCoursePace : null
      });
    } catch (error) {
      handleBuildError(error);
    }
  });
  document.querySelectorAll(".inspiration-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      const urlInput = document.getElementById("build-url");
      const titleInput = document.getElementById("build-title");
      const creatorInput = document.getElementById("build-creator");
      const details = document.querySelector(".build-details");
      if (urlInput && chip.dataset.url) {
        urlInput.value = chip.dataset.url;
        urlInput.dispatchEvent(new Event("input", { bubbles: true }));
        urlInput.dispatchEvent(new Event("change", { bubbles: true }));
        urlInput.classList.remove("input-flash");
        void urlInput.offsetWidth;
        urlInput.classList.add("input-flash");
        urlInput.focus();
      }
      if (chip.dataset.title && titleInput) {
        titleInput.value = chip.dataset.title;
        if (details) details.open = true;
      }
      if (chip.dataset.creator && creatorInput) {
        creatorInput.value = chip.dataset.creator;
        if (details) details.open = true;
      }
    });
  });
  const integrationList = document.getElementById("integration-list");
  if (integrationList) api("/api/integrations").then(data => {
    const items = data.integrations || [];
    const getCat = id => {
      if (id === "nvidia") return "AI Synthesis";
      if (id === "youtube" || id === "supadata") return "Transcripts & Video";
      if (id === "tavily") return "Search & Reading";
      return "Auth & Delivery";
    };
    const cats = ["AI Synthesis", "Transcripts & Video", "Search & Reading", "Auth & Delivery"];
    const cols = cats.map(cat => {
      const catItems = items.filter(it => getCat(it.id) === cat);
      const cards = catItems.map(item => {
        const statusClass = item.configured ? "is-active" : item.required ? "is-missing" : "is-optional";
        const statusText = item.configured ? "Configured" : item.required ? "Required" : "Optional";
        const statusDetail = item.configured ? "Active from server .env" : item.required ? "Required for video synthesis" : "Optional supplementary tool";
        return '<article class="integration-card-item ' + statusClass + '">' +
          '<div class="integration-card-main">' +
            '<strong>' + escapeHTML(item.name) + '</strong>' +
            '<p>' + statusDetail + '</p>' +
          '</div>' +
          '<span class="integration-status-pill ' + statusClass + '"><span class="status-dot ' + statusClass + '"></span>' + statusText + '</span>' +
        '</article>';
      }).join("");
      return '<div class="integration-cat-col">' +
        '<h3 class="integration-cat-title">' + cat + '</h3>' +
        '<div class="integration-cat-list">' + cards + '</div>' +
      '</div>';
    }).join("");
    integrationList.innerHTML = '<div class="integration-cat-grid">' + cols + '</div>';
  }).catch(error => { integrationList.innerHTML = '<p class="empty-state integration-error">' + escapeHTML(error.message) + '</p>'; });
  document.querySelectorAll("[data-toggle-diag]").forEach(button => {
    button.addEventListener("click", () => {
      const jobId = button.dataset.toggleDiag;
      if (!jobId) return;
      state.inboxOpenDetails ||= new Set();
      const drawer = document.getElementById("inbox-diag-" + jobId);
      if (state.inboxOpenDetails.has(jobId)) {
        state.inboxOpenDetails.delete(jobId);
        button.classList.remove("is-open");
        button.setAttribute("aria-expanded", "false");
        const span = button.querySelector("span");
        if (span) span.textContent = "Diagnostics";
        if (drawer) drawer.hidden = true;
      } else {
        state.inboxOpenDetails.add(jobId);
        button.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
        const span = button.querySelector("span");
        if (span) span.textContent = "Hide Trace";
        if (drawer) drawer.hidden = false;
      }
    });
  });
  document.querySelector("[data-clear-failed-jobs]")?.addEventListener("click", async event => {
    const btn = event.currentTarget;
    btn.disabled = true;
    try {
      const res = await api("/api/inbox/clear-failed", { method: "POST" });
      state.inbox = (state.inbox || []).filter(item => item.status !== "failed");
      render();
      showToast("Cleared " + (res.clearedCount || 0) + " failed build" + (res.clearedCount === 1 ? "" : "s") + " from ledger.");
    } catch (err) {
      showToast(err.message || "Failed to clear failed builds.");
      btn.disabled = false;
    }
  });
  document.querySelectorAll("[data-dismiss-job]").forEach(button => {
    button.addEventListener("click", async event => {
      const jobId = event.currentTarget.dataset.dismissJob;
      if (!jobId) return;
      event.currentTarget.disabled = true;
      try {
        await api("/api/generation-jobs/" + encodeURIComponent(jobId), { method: "DELETE" });
        state.inbox = (state.inbox || []).filter(item => item.id !== jobId);
        state.inboxOpenDetails?.delete(jobId);
        render();
        showToast("Build dismissed from ledger.");
      } catch (err) {
        showToast(err.message || "Failed to dismiss build.");
        event.currentTarget.disabled = false;
      }
    });
  });
  document.querySelectorAll("[data-inbox-filter]").forEach(button => {
    button.addEventListener("click", () => {
      const filter = button.dataset.inboxFilter;
      const url = new URL(location.href);
      if (filter === "all") url.searchParams.delete("filter");
      else url.searchParams.set("filter", filter);
      history.replaceState(null, "", url.pathname + url.search);
      render();
    });
  });
  if (location.pathname === "/inbox" && (state.inbox || []).some(j => j.status === "queued" || j.status === "running")) {
    if (!inboxPollTimer) {
      let pollCount = 0;
      const runPoll = async () => {
        if (location.pathname !== "/inbox") {
          clearInterval(inboxPollTimer);
          inboxPollTimer = null;
          return;
        }
        pollCount += 1;
        if (pollCount > 200) {
          clearInterval(inboxPollTimer);
          inboxPollTimer = null;
          return;
        }
        try {
          const res = await api("/api/inbox");
          if (location.pathname !== "/inbox") return;
          state.inbox = res.items || [];
          render();
        } catch (e) {}
      };
      const getDelay = () => document.hidden ? 30000 : 3000;
      inboxPollTimer = setInterval(runPoll, getDelay());
      document.addEventListener("visibilitychange", () => {
        if (inboxPollTimer && location.pathname === "/inbox") {
          clearInterval(inboxPollTimer);
          inboxPollTimer = setInterval(runPoll, getDelay());
          if (!document.hidden) runPoll();
        }
      });
    }
  }
  document.querySelectorAll(".course-card-image img, .course-cover img, .lesson-outline-row img").forEach(image => image.addEventListener("error", () => image.remove()));
}

async function loadCurrentRoute() {
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  if (state.sessionResolved && !state.session && isProtectedRoute(pathname)) {
    const callbackUrl = location.pathname + location.search + location.hash;
    const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callbackUrl);
    if (location.pathname !== "/login") {
      history.replaceState(null, "", loginUrl);
    }
    render();
    return;
  }
  if (pathname === "/" || location.hash === "#courses") state.lastDiscoveryRoute = "/#courses";
  else if (pathname === "/community") state.lastDiscoveryRoute = "/community";

  const parts = location.pathname.split("/").filter(Boolean);
  if (parts[0] === "courses" && parts.length >= 2) {
    try {
      const courseRes = await api("/api/courses/" + encodeURIComponent(parts[1]));
      if (courseRes?.course) {
        const existingIdx = courses.findIndex(c => c.slug === parts[1]);
        if (existingIdx >= 0) courses[existingIdx] = courseRes.course;
        else courses.unshift(courseRes.course);
      }
    } catch {}
  }
  if (state.session) {
    if ((parts[0] === "courses" && parts.length === 2) || (parts[0] === "build" && parts.length === 2)) {
      try {
        const [placementResult, dashboardResult] = await Promise.allSettled([
          refreshPlacementSummary(parts[1]),
          api("/api/dashboard")
        ]);
        if (dashboardResult.status === "fulfilled" && dashboardResult.value) {
          state.dashboard = dashboardResult.value;
        }
      } catch { state.placementSummary = null; }
    }
    if (parts[0] === "courses" && parts.length === 3 && /^\d+$/.test(parts[2])) {
      const [lessonData, noteData] = await Promise.allSettled([
        api("/api/courses/" + encodeURIComponent(parts[1]) + "/lessons/" + parts[2]),
        api("/api/courses/" + encodeURIComponent(parts[1]) + "/lessons/" + parts[2] + "/notes")
      ]);
      state.lesson = lessonData.status === "fulfilled" ? { ...lessonData.value.lesson, progress: lessonData.value.progress } : null;
      state.notes = noteData.status === "fulfilled" ? noteData.value.notes || [] : [];
    }
    if (parts[0] === "profile" || parts[0] === "dashboard" || parts[0] === "settings") {
      try {
        const dashboardData = await api("/api/dashboard");
        if (dashboardData) {
          state.dashboard = dashboardData;
          if (dashboardData.account) {
            state.session = { ...state.session, ...dashboardData.account };
            loadRecentCourses();
            if (dashboardData.account.dailyMinutes) {
              try { localStorage.setItem("courseit-universal-pace", String(dashboardData.account.dailyMinutes)); } catch {}
            }
            if (dashboardData.account.avatarUrl) {
              try { localStorage.setItem("courseit-user-avatar", dashboardData.account.avatarUrl); } catch {}
            }
          }
        }
      } catch (e) {}
    }
    if (parts[0] === "inbox") {
      try {
        const inboxData = await api("/api/inbox");
        state.inbox = inboxData.items || [];
      } catch (error) { state.inbox = state.inbox || []; }
    }
  }
  if (location.pathname === "/community") {
    try {
      const [coursesRes, roadmapsRes] = await Promise.all([
        api("/api/courses"),
        api("/api/community/roadmaps")
      ]);
      if (coursesRes && Array.isArray(coursesRes.courses)) courses = coursesRes.courses;
      state.communityRoadmaps = roadmapsRes.roadmaps || [];
    } catch (error) {
      state.communityRoadmaps = [];
    }
  }
  if (state.session && /^\/build\/[^/]+\/test\/?$/.test(location.pathname) && (bySlug(parts[1])?.isOwner || bySlug(parts[1])?.isEnrolled)) {
    await loadPlacementRoute();
  } else if (/^\/roadmaps\/[^/]+\/?$/.test(location.pathname)) {
    await loadRoadmapRoute();
  } else {
    render();
  }

  // Active course background hydration polling
  if (coursePollTimer) {
    clearInterval(coursePollTimer);
    coursePollTimer = null;
  }
  const currentParts = location.pathname.split("/").filter(Boolean);
  if (currentParts[0] === "courses" && currentParts.length >= 2) {
    const courseSlug = currentParts[1];
    const currentCourse = bySlug(courseSlug);
    if (currentCourse && currentCourse.buildStatus && currentCourse.buildStatus !== "completed") {
      coursePollTimer = setInterval(async () => {
        const partsNow = location.pathname.split("/").filter(Boolean);
        if (partsNow[0] !== "courses" || partsNow[1] !== courseSlug) {
          clearInterval(coursePollTimer);
          coursePollTimer = null;
          return;
        }
        try {
          const status = await api("/api/courses/" + encodeURIComponent(courseSlug) + "/status");
          if (status) {
            if (status.buildStatus === "completed" || status.completedCount !== currentCourse.completedLessonsCount) {
              const res = await api("/api/courses/" + encodeURIComponent(courseSlug));
              if (res?.course) {
                const idx = courses.findIndex(c => c.slug === courseSlug);
                if (idx >= 0) courses[idx] = res.course;
                const banner = document.getElementById("course-synthesis-banner");
                if (banner) {
                  if (status.buildStatus === "completed") {
                    banner.remove();
                  } else {
                    const st = banner.querySelector("p strong");
                    if (st) st.textContent = `${status.completedCount || 0} of ${status.totalCount} lessons`;
                  }
                }
              }
            }
            if (status.buildStatus === "completed") {
              clearInterval(coursePollTimer);
              coursePollTimer = null;
            }
          }
        } catch {}
      }, 3500);
    }
  }
}

async function navigateTo(url, replace = false) {
  if (!url) return;
  const current = location.pathname + location.search + location.hash;
  if (url === current) return;

  try {
    const target = new URL(url, location.origin);
    if (state.sessionResolved && !state.session && isProtectedRoute(target.pathname)) {
      const callbackUrl = target.pathname + target.search + target.hash;
      const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callbackUrl);
      state.previousPath = location.pathname;
      history.replaceState(null, "", loginUrl);
      if (!target.hash) window.scrollTo(0, 0);
      await loadCurrentRoute();
      return;
    }
  } catch {}

  state.previousPath = location.pathname;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  if (!url.includes("#")) window.scrollTo(0, 0);
  await loadCurrentRoute();
}
try {
  window.navigateTo = navigateTo;
  window.updateLiveBuildUI = updateLiveBuildUI;
  window.handleBuildSuccess = handleBuildSuccess;
  window.handleBuildError = handleBuildError;
  window.trackActiveBuild = trackActiveBuild;
  window.stopActiveBuildTracking = stopActiveBuildTracking;
} catch {}

async function startApp() {
  try {
    const saved = localStorage.getItem("courseit-local-sidebar-collapsed");
    state.sidebarCollapsed = saved !== null ? saved === "true" : (typeof window !== "undefined" && window.innerWidth <= 1088);
  } catch {}
  try { localStorage.removeItem("courseit-local-recents"); } catch {}
  state.recentCourses = [];
  try {
    const [courseData, sessionData, configData] = await Promise.all([api("/api/courses"), api("/api/session"), api("/api/config")]);
    courses = courseData.courses || [];
    state.session = sessionData.user;
    state.config = configData;
    state.sessionResolved = true;
    if (state.session) {
      loadRecentCourses();
      if (state.session.dailyMinutes) {
        try { localStorage.setItem("courseit-universal-pace", String(state.session.dailyMinutes)); } catch {}
      }
      if (state.session.avatarUrl) {
        try { localStorage.setItem("courseit-user-avatar", state.session.avatarUrl); } catch {}
      }
      const [dashboardData, notesData, inboxData] = await Promise.allSettled([api("/api/dashboard"), api("/api/notes"), api("/api/inbox")]);
      state.dashboard = dashboardData.status === "fulfilled" ? dashboardData.value : null;
      if (state.dashboard?.account) {
        state.session = { ...state.session, ...state.dashboard.account };
        loadRecentCourses();
        if (state.dashboard.account.dailyMinutes) {
          try { localStorage.setItem("courseit-universal-pace", String(state.dashboard.account.dailyMinutes)); } catch {}
        }
        if (state.dashboard.account.avatarUrl) {
          try { localStorage.setItem("courseit-user-avatar", state.dashboard.account.avatarUrl); } catch {}
        }
      }
      state.allNotes = notesData.status === "fulfilled" ? notesData.value.notes || [] : [];
      state.inbox = inboxData.status === "fulfilled" ? inboxData.value.items || [] : [];
    }
  } catch (error) {
    console.error(error);
    courses = [];
    state.sessionResolved = true;
    state.config ||= { allowDemoAuth: false, oauth: {}, freeAccess: true };
  }
  window.addEventListener("keydown", event => {
    const tag = event.target.tagName;
    const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target.isContentEditable;

    if (event.key === "Escape") {
      const sidebarMenu = document.querySelector(".sidebar-profile-menu");
      if (sidebarMenu && !sidebarMenu.hidden) {
        sidebarMenu.hidden = true;
        document.querySelector("[data-profile-toggle]")?.setAttribute("aria-expanded", "false");
      }
      document.getElementById("workspace-shell")?.classList.remove("mobile-drawer-open");
      if (state.menuOpen) {
        state.menuOpen = false;
        const menu = document.getElementById("course-menu");
        if (menu) menu.hidden = true;
        document.getElementById("course-menu-button")?.setAttribute("aria-expanded", "false");
      }
      document.getElementById("roadmap-stage-dialog")?.close();
      document.getElementById("roadmap-delete-stage-dialog")?.close();
      document.getElementById("delete-account-dialog")?.close();
      document.getElementById("roadmap-picker-dialog")?.close();
      document.getElementById("share-dialog")?.close();
    }

    if (isInput) return;

    if (customPlayerController && youtubePlayerReady) {
      if (event.key === " " || event.key === "k" || event.key === "K") {
        event.preventDefault();
        document.getElementById("player-btn-play")?.click();
        return;
      }
      if (event.key === "j" || event.key === "J" || event.key === "ArrowLeft") {
        event.preventDefault();
        customPlayerController.seekDelta(-10);
        return;
      }
      if (event.key === "l" || event.key === "L" || event.key === "ArrowRight") {
        event.preventDefault();
        customPlayerController.seekDelta(10);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        try {
          const curVol = youtubePlayer.getVolume?.() || 0;
          const newVol = Math.min(100, curVol + 5);
          youtubePlayer.setVolume?.(newVol);
          if (customPlayerController.volumeSlider) customPlayerController.volumeSlider.value = newVol;
          customPlayerController.updateVolumeIcon(newVol);
        } catch {}
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        try {
          const curVol = youtubePlayer.getVolume?.() || 0;
          const newVol = Math.max(0, curVol - 5);
          youtubePlayer.setVolume?.(newVol);
          if (customPlayerController.volumeSlider) customPlayerController.volumeSlider.value = newVol;
          customPlayerController.updateVolumeIcon(newVol);
        } catch {}
        return;
      }
      if (event.key === "m" || event.key === "M") {
        event.preventDefault();
        document.getElementById("player-btn-mute")?.click();
        return;
      }
      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        customPlayerController.toggleFullscreen();
        return;
      }
      if (event.key === "c" || event.key === "C") {
        event.preventDefault();
        document.getElementById("player-btn-cc")?.click();
        return;
      }
    }

    if ((event.ctrlKey || event.metaKey) && (event.key === "b" || event.key === "B")) {
      event.preventDefault();
      state.sidebarCollapsed = !state.sidebarCollapsed;
      const shell = document.getElementById("workspace-shell");
      if (shell) {
        shell.classList.toggle("is-collapsed", state.sidebarCollapsed);
        shell.classList.toggle("is-expanded", !state.sidebarCollapsed);
      }
      document.querySelectorAll("[data-sidebar-toggle]").forEach(b => {
        b.setAttribute("aria-expanded", String(!state.sidebarCollapsed));
      });
      try { localStorage.setItem("courseit-local-sidebar-collapsed", String(state.sidebarCollapsed)); } catch {}
      if (typeof announceA11y === "function") {
        announceA11y(state.sidebarCollapsed ? "Sidebar collapsed to icon rail" : "Sidebar expanded");
      }
    }

    if (event.key === "t" || event.key === "T") {
      const theaterBtn = document.querySelector("[data-theater-toggle]");
      if (theaterBtn) {
        event.preventDefault();
        theaterBtn.click();
      }
    }
  });
  await loadCurrentRoute();
}

startApp();

document.addEventListener("click", event => {
  // 1. Theme toggle (instant switch, no refresh required, never accumulates duplicate listeners)
  const themeToggle = event.target.closest(".theme-toggle");
  if (themeToggle) {
    event.preventDefault();
    const currentTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    state.theme = nextTheme;
    document.documentElement.dataset.theme = nextTheme;
    try { localStorage.setItem("courseit-local-theme", nextTheme); } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", nextTheme === "dark" ? "#121417" : "#c2410c");
    document.querySelectorAll(".theme-toggle").forEach(btn => {
      btn.setAttribute("aria-label", nextTheme === "dark" ? "Switch to light theme" : "Switch to dark theme");
      btn.setAttribute("title", nextTheme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
    if (typeof announceA11y === "function") {
      announceA11y(nextTheme === "dark" ? "Dark theme enabled" : "Light theme enabled");
    }
    return;
  }

  // Mobile Nav Drawer Toggle
  const mobileNavToggle = event.target.closest("#mobile-nav-toggle");
  if (mobileNavToggle) {
    const drawer = document.getElementById("mobile-nav-drawer");
    if (drawer) {
      const willOpen = drawer.hidden;
      drawer.hidden = !willOpen;
      drawer.setAttribute("aria-hidden", willOpen ? "false" : "true");
      mobileNavToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      mobileNavToggle.querySelector(".hamburger-open-icon")?.toggleAttribute("hidden", willOpen);
      mobileNavToggle.querySelector(".hamburger-close-icon")?.toggleAttribute("hidden", !willOpen);
    }
    return;
  }

  // Mobile Nav Drawer Close Actions
  if (event.target.closest("#mobile-nav-close") || event.target.closest("#mobile-nav-backdrop") || event.target.closest(".mobile-nav-link")) {
    const drawer = document.getElementById("mobile-nav-drawer");
    if (drawer && !drawer.hidden) {
      drawer.hidden = true;
      drawer.setAttribute("aria-hidden", "true");
      const toggleBtn = document.getElementById("mobile-nav-toggle");
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.querySelector(".hamburger-open-icon")?.removeAttribute("hidden");
        toggleBtn.querySelector(".hamburger-close-icon")?.setAttribute("hidden", "");
      }
    }
  }

  // Footer Back to Top Button
  if (event.target.closest("#footer-back-to-top")) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  // 2. Sidebar profile menu click-outside
  const sidebarProfileBtn = document.querySelector("[data-profile-toggle]");
  const sidebarProfileMenu = document.querySelector(".sidebar-profile-menu");
  if (sidebarProfileMenu && !sidebarProfileMenu.hidden) {
    if (!event.target.closest(".sidebar-profile-menu") && !event.target.closest("[data-profile-toggle]")) {
      sidebarProfileMenu.hidden = true;
      sidebarProfileBtn?.setAttribute("aria-expanded", "false");
    }
  }

  // 3. Course menu click-outside
  if (state.menuOpen) {
    if (!event.target.closest("#course-menu") && !event.target.closest("#course-menu-button")) {
      state.menuOpen = false;
      const menu = document.getElementById("course-menu");
      if (menu) menu.hidden = true;
      document.getElementById("course-menu-button")?.setAttribute("aria-expanded", "false");
    }
  }

  // 4. Client-side navigation routing
  const link = event.target.closest("a");
  if (!link || link.target === "_blank" || link.hasAttribute("download") || link.getAttribute("rel") === "external") return;
  const href = link.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;

  try {
    const url = new URL(href, location.origin);
    if (url.origin === location.origin && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/auth/")) {
      event.preventDefault();
      navigateTo(url.pathname + url.search + url.hash);
    }
  } catch {}
});

window.addEventListener("popstate", () => {
  loadCurrentRoute();
});

window.addEventListener("pageshow", event => {
  if (!event.persisted || !state.session) return;
  const parts = location.pathname.split("/").filter(Boolean);
  if ((parts[0] === "courses" && parts.length === 2) || (parts[0] === "build" && parts.length === 2)) {
    refreshPlacementSummary(parts[1]).then(render).catch(() => {});
  }
});
