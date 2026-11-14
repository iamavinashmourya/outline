const app = document.getElementById("app");
const state = { theme: "light", format: "video", pace: 90, day: 1, lessonTab: "study-notes", menuOpen: false, session: null, dashboard: null, notes: [], allNotes: [], inbox: [], inboxOpenDetails: new Set(), recentCourses: [], communityRoadmaps: [], sidebarCollapsed: false, config: null, lesson: null, placement: null, placementSummary: null, placementLoading: false, placementRetaking: false, placementError: "", placementChoice: null, placementSkipChoice: false, placementBusy: false, placementView: "full", placementShowDays: false, placementPace: 90, placementPaceChanged: false, roadmapView: null, roadmapError: "", roadmapLoading: false, roadmapEditing: false };
let courses = [];
let youtubePlayer = null;
let youtubeApiPromise = null;
let youtubePlayerReady = false;
let pendingSeekSeconds = null;
let youtubeProgressTimer = null;
let inboxPollTimer = null;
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

function calculateProgress(item) {
  const total = item.steps?.length || 0;
  if (!total) return item.status === "completed" ? 100 : item.status === "failed" ? 100 : 20;
  const done = item.steps.filter(s => s.status === "completed" || s.status === "skipped").length;
  if (item.status === "completed") return 100;
  return Math.min(95, Math.max(10, Math.round((done / total) * 100)));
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
async function api(path, options = {}) {
  const response = await fetch(path, { credentials: "same-origin", ...options, headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "The request failed.");
  return payload;
}
const jsonBody = value => JSON.stringify(value);
function currentDailyMinutes() {
  const value = Number(state.dashboard?.account?.dailyMinutes ?? state.session?.dailyMinutes ?? 30);
  return Number.isInteger(value) && value >= 5 && value <= 480 ? value : 30;
}
function paceSelectOptions(selected) {
  const choices = [30, 60, 90, 120];
  const selectedMinutes = Number(selected);
  if (Number.isInteger(selectedMinutes) && selectedMinutes >= 5 && selectedMinutes <= 480 && !choices.includes(selectedMinutes)) choices.push(selectedMinutes);
  return choices.sort((a, b) => a - b).map(minutes => '<option value="' + minutes + '"' + (Number(selected) === minutes ? ' selected' : '') + '>' + minutes + ' min/day' + ([30, 60, 90, 120].includes(minutes) ? '' : ' · your setting') + '</option>').join("");
}
function rememberRecent(slug) {
  const course = bySlug(slug);
  if (!state.session || !slug || (!course?.isOwner && !course?.isEnrolled)) return;
  state.recentCourses = [slug, ...state.recentCourses.filter(value => value !== slug)].slice(0, 5);
  try { localStorage.setItem("courseit-local-recents", JSON.stringify(state.recentCourses)); } catch {}
}
const brand = () => '<a class="brand" href="/" aria-label="CourseIt home"><span class="brand-mark">' + iconCap + '</span><span>CourseIt</span></a>';

function header() {
  return '<header class="site-header floating-pill-header">' +
    brand() +
    '<nav class="main-nav" aria-label="Main navigation">' +
      '<a href="/#features">Features</a><a href="/#courses">Courses</a><a href="/#how-it-works">How it works</a><a href="/pricing">Pricing</a>' +
    '</nav>' +
    '<div class="header-right-actions">' +
      '<button class="theme-toggle" type="button" aria-label="Toggle light and dark theme">' + iconMoon + '</button>' +
      '<a class="button button-primary header-action" href="' + (state.session ? '/dashboard' : '/login') + '">' + (state.session ? 'Dashboard' : 'Start learning') + '</a>' +
    '</div>' +
  '</header>';
}

function footer() {
  return '<footer class="site-footer"><div class="container">' +
    '<div class="footer-main">' +
      '<div><a class="footer-brand" href="/">' + iconCap + '<span>CourseIt</span></a><p class="footer-copy">Turn a public YouTube video or playlist into focused lessons, a daily plan, quizzes and notes pinned to the video.</p><a class="button button-primary button-small" href="/new">Build your first course</a></div>' +
      '<div class="footer-col"><h3>Product</h3><a href="/#features">Features</a><a href="/#courses">Courses</a><a href="/#how-it-works">How it works</a><a href="/community">Community</a><a href="/pricing">Free access</a></div>' +
      '<div class="footer-col"><h3>Company</h3><a href="/about">About</a>' + (state.config?.supportEmail ? '<a href="mailto:' + escapeHTML(state.config.supportEmail) + '">Contact us</a>' : '') + '</div>' +
      '<div class="footer-col"><h3>Legal</h3><a href="' + policyHref("privacy", "/privacy") + '"' + (state.config?.legalPolicies?.privacy ? ' target="_blank" rel="noreferrer"' : '') + '>Privacy</a><a href="' + policyHref("terms", "/terms") + '"' + (state.config?.legalPolicies?.terms ? ' target="_blank" rel="noreferrer"' : '') + '>Terms</a></div>' +
    '</div>' +
    '<div class="footer-bottom"><span>© 2026 CourseIt learning workspace.</span><span>Videos play in YouTube’s own player. Creators keep their views.</span></div>' +
  '</div></footer>';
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

  return '<a class="course-card" href="/courses/' + escapeHTML(course.slug) + '" data-my-course-card data-status="' + statusAttr + '" data-search-text="' + searchTxt + '">' +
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

function homePage() {
  const cards = courses.map(courseCard).join("");
  return header() +
  '<main id="main">' +
    '<section class="hero">' +
      '<div class="hero-content">' +
        '<div class="hero-kicker"><span class="nemotron-badge"><span class="nemotron-dot" aria-hidden="true"></span>Powered by NVIDIA Nemotron</span></div>' +
        '<h1>Turn any YouTube video into<br>a course you <span class="hero-serif-highlight">actually finish.</span></h1>' +
        '<p class="hero-copy">Paste a link. Get lessons, quizzes and a plan that fits your day.</p>' +
        '<div class="hero-actions"><a class="button button-primary" href="' + (state.session ? '/dashboard' : '/login') + '">' + (state.session ? 'Go to your dashboard' : 'Start learning') + '</a><a class="button button-quiet" href="/login">Paste a link</a></div>' +
      '</div>' +
      heroLandscapeSvg() +
    '</section>' +
    '<section class="section tour-showcase-section" id="tour">' +
      '<div class="container">' +
        '<div class="section-head text-center">' +
          '<h2 class="section-title">Everything you need to <span class="highlight-serif">finish that 6-hour playlist.</span></h2>' +
        '</div>' +
        '<div class="tour-showcase-grid">' +
          '<article class="tour-card tour-time-card">' +
            '<div class="tour-time-header">' +
              '<del class="tour-strike-time">6h 02m</del>' +
              '<span class="tour-fast-time">2h 40m</span>' +
            '</div>' +
            '<div class="tour-syllabus-list">' +
              '<div class="syllabus-item"><span>JSX basics</span><span class="status-pill status-known">● Known</span></div>' +
              '<div class="syllabus-item"><span>Components and props</span><span class="status-pill status-known">● Known</span></div>' +
              '<div class="syllabus-item"><span>State with useState</span><span class="status-pill status-tolearn">● To learn</span></div>' +
              '<div class="syllabus-item"><span>Effects with useEffect</span><span class="status-pill status-tolearn">● To learn</span></div>' +
            '</div>' +
            '<div class="tour-card-footer">' +
              '<h3>This 6-hour course is 2h 40m for you.</h3>' +
              '<p>A 2-minute placement test finds what you already know and takes those lessons out of your plan.</p>' +
            '</div>' +
          '</article>' +
          '<div class="tour-right-col">' +
            '<article class="tour-card tour-video-card">' +
              '<div class="tour-media-tabs segmented" role="group" aria-label="Format">' +
                '<button class="segment format-button" data-format="video" aria-pressed="true">Video</button>' +
                '<button class="segment format-button" data-format="article" aria-pressed="false">Article</button>' +
              '</div>' +
              '<div class="mock-video-player">' +
                '<span class="mock-play-button" aria-hidden="true">▶</span>' +
                '<div class="mock-progress-track"><span style="width: 52%"></span></div>' +
              '</div>' +
              '<div class="tour-card-footer">' +
                '<h3>Watch it, then read it.</h3>' +
                '<p>Distraction-free video for each lesson, plus study notes Nemotron writes from what was said.</p>' +
              '</div>' +
            '</article>' +
            '<article class="tour-card tour-quiz-card">' +
              '<div class="tour-quiz-snippet">' +
                '<p class="quiz-question-text">Why does the same prompt give different answers?</p>' +
                '<div class="quiz-wrong-choice"><span>The model forgets the prompt</span></div>' +
                '<button class="button button-primary button-small replay-quiz-button" type="button"><span aria-hidden="true">▶</span> Replay 3:12 that explains it</button>' +
              '</div>' +
              '<div class="tour-card-footer">' +
                '<h3>Miss one, replay the moment.</h3>' +
                '<p>Every lesson ends with a quiz. A wrong answer jumps the video to the moment that explains it.</p>' +
              '</div>' +
            '</article>' +
          '</div>' +
        '</div>' +
        '<div class="tour-controls-bar">' +
          '<div class="pace-control" role="group" aria-label="Minutes per day"><span>Minutes per day</span><button class="pace-button" data-pace="30" aria-pressed="false">30</button><button class="pace-button" data-pace="60" aria-pressed="false">60</button><button class="pace-button" data-pace="90" aria-pressed="true">90</button><button class="pace-button" data-pace="120" aria-pressed="false">120</button></div>' +
          '<p class="demo-summary" id="demo-summary" aria-live="polite">4h course · 3 days</p>' +
        '</div>' +
      '</div></section>' +
    '<section class="section catalog-section" id="courses"><div class="container"><div class="section-head text-center"><p class="eyebrow">Starter catalog</p><h2 class="section-title">Start with a course that is ready to explore.</h2><p>These curated courses are ready to study right now.</p></div><div class="course-grid">' + cards + '</div></div></section>' +
    '<section class="section container how-section" id="how-it-works"><div class="section-head text-center"><p class="eyebrow">How it works</p><h2 class="section-title">From a long video to a plan you finish.</h2></div>' +
      '<div class="steps-list"><article class="step-item"><h3>Paste a video or playlist</h3><p>Connect YouTube and the configured transcript and AI providers to build lessons, study notes and quizzes.</p></article><article class="step-item"><h3>Learn at your pace</h3><p>Take a short placement test to skip lessons you already know. Set 30 to 120 minutes a day and the app schedules the lessons you want to study.</p></article><article class="step-item"><h3>Review and remember</h3><p>Use each lesson quiz to check your understanding, replay its video segment and save notes at the current timestamp.</p></article></div>' +
    '</section>' +
    '<section class="section-tight closing-band"><div class="container closing-layout"><div><h2>Your next course starts today.</h2><p>Paste a video or playlist and start lesson 1 while the rest of the course builds.</p></div><a class="button button-primary" href="/login">Start learning</a></div></section>' +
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
      '<button class="header-icon-button sidebar-expand-toggle" type="button" data-sidebar-toggle aria-label="Expand sidebar (Ctrl+B)" title="Expand sidebar (Ctrl+B)">' +
        '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2.5"/><path d="M8 3v14"/></svg>' +
      '</button>' +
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
      '<div class="header-profile-wrap">' +
        '<button class="header-avatar-btn" type="button" data-top-profile-toggle aria-expanded="false" aria-haspopup="menu" aria-label="User account menu" title="Account menu">' +
          '<span class="avatar-monogram">' + escapeHTML(initial) + '</span>' +
          '<svg class="avatar-chevron" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>' +
        '</button>' +
        '<div class="header-profile-menu" role="menu" hidden>' +
          '<div class="profile-menu-header">' +
            '<strong>' + escapeHTML(name) + '</strong>' +
            '<small>' + escapeHTML(email || "Local Learner") + '</small>' +
          '</div>' +
          '<div class="profile-menu-divider"></div>' +
          '<a class="profile-menu-link" href="/settings" role="menuitem">Settings & Pace</a>' +
          '<a class="profile-menu-link" href="/inbox" role="menuitem">Studio Activity</a>' +
          '<a class="profile-menu-link" href="/roadmaps" role="menuitem">My Roadmaps</a>' +
          '<div class="profile-menu-divider"></div>' +
          '<button class="profile-menu-link is-danger" type="button" data-logout role="menuitem">Sign out</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</header>';
}

function appSidebar(active) {
  const coursesForShelf = dashboardCourses();
  const activityOrder = [...(state.dashboard?.progress || [])].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))).map(row => row.courseSlug);
  const recentSlugs = [...new Set([...(state.recentCourses || []), ...activityOrder, ...coursesForShelf.filter(course => course.isEnrolled).map(course => course.slug), ...coursesForShelf.filter(course => course.isGenerated).map(course => course.slug)])];
  const recent = recentSlugs.map(slug => coursesForShelf.find(course => course.slug === slug) || bySlug(slug))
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

  const name = state.dashboard?.account?.displayName || "Local Learner";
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

  const buildPips = Array.from({ length: limitBuilds }, (_, i) => {
    return '<span class="usage-build-pip' + (i < usedBuilds ? ' is-used' : '') + '"></span>';
  }).join("");

  return '<aside class="app-sidebar">' +
    '<div class="sidebar-header">' +
      '<a class="sidebar-brand" href="/dashboard" aria-label="CourseIt workspace">' +
        '<span class="sidebar-brand-tile">' +
          '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>' +
        '</span>' +
        '<span class="sidebar-wordmark">CourseIt</span>' +
      '</a>' +
      '<button class="sidebar-collapse" type="button" data-sidebar-toggle aria-label="Toggle sidebar (Ctrl+B)" title="Toggle sidebar (Ctrl+B)">' +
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
          '<div class="usage-build-pips" aria-hidden="true">' + buildPips + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sidebar-profile-wrap">' +
        '<button class="sidebar-profile" type="button" data-profile-toggle aria-expanded="false" title="Account settings">' +
          '<span class="profile-avatar">' + escapeHTML(name.slice(0, 1).toUpperCase()) + '</span>' +
          '<span class="profile-text">' +
            '<strong>' + escapeHTML(name) + '</strong>' +
            '<small>' + escapeHTML(planName) + '</small>' +
          '</span>' +
          '<svg class="profile-chevron-svg" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>' +
        '</button>' +
        '<div class="sidebar-profile-menu" hidden>' +
          '<a class="profile-menu-link" href="/settings">Settings & Pace</a>' +
          '<div class="profile-menu-divider"></div>' +
          '<button class="profile-menu-link is-danger" type="button" data-logout>Sign out</button>' +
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

  return '<div class="workspace-shell' + (isCollapsed ? ' is-collapsed' : '') + '" id="workspace-shell">' +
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
  const dailyMinutes = currentDailyMinutes();
  const prefillUrl = typeof location !== "undefined" ? (new URLSearchParams(location.search).get("url") || "") : "";
  return '<form class="dashboard-build-form' + (compact ? ' build-form-compact' : '') + '" id="build-course-form"><div class="build-input-wrap"><label class="visually-hidden" for="build-url">YouTube video or playlist URL</label><input id="build-url" name="url" type="url" placeholder="youtube.com/playlist?list=..." value="' + escapeHTML(prefillUrl) + '" required maxlength="2048"><button class="button button-primary" type="submit">Build my course</button></div><p class="course-build-caption">All courses are private by default. Share with Community whenever you choose.</p><details class="build-details"' + (prefillUrl ? ' open' : '') + '><summary>Optional course setup</summary><div class="build-detail-fields"><input id="build-title" name="title" type="text" maxlength="160" placeholder="Course title"><input id="build-creator" name="creator" type="text" maxlength="100" placeholder="Creator name"><label class="build-select-field" for="build-pace">Daily study time<select id="build-pace" name="minutesPerDay"><option value="inherit" selected>Use Settings · ' + dailyMinutes + ' min/day</option>' + paceSelectOptions(null) + '</select></label><label class="build-select-field" for="build-placement">Placement test<select id="build-placement" name="takePlacementTest"><option value="no" selected>Not now · start the course</option><option value="yes">Take it after the course is ready</option></select></label></div><p class="build-details-hint">New courses follow your Settings pace unless you choose a different pace here.</p></details></form>' +
    '<section class="build-status" id="build-status" aria-live="polite" hidden><div class="build-status-header"><div class="build-status-icon" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg></div><h2>Build steps</h2></div><ol id="build-steps" class="build-steps"></ol><p id="build-error" class="notice" hidden></p></section>';
}

function appPageIntro(eyebrow, title, description = "") {
  return '<div class="workspace-page-heading"><h1>' + eyebrow + '</h1><p class="workspace-heading-title">' + title + '</p>' + (description ? '<p>' + description + '</p>' : '') + '</div>';
}

function createCoursePage() {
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
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=UrsmFxEIp5k" data-title="Python Complete Guide" data-creator="Programming with Mosh">⚡ Python 3 Complete</button>' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=_itqpLVS660" data-title="Backend AI & System Design" data-creator="FreeCodeCamp">⚡ Backend & AI Architecture</button>' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=ygXn5nV5qFc" data-title="Python for AI Beginners" data-creator="Edureka">⚡ Python for AI</button>' +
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
  const now = new Date();
  const currentDayIndex = (now.getDay() + 6) % 7; // 0=Mon ... 6=Sun
  const activeToday = Boolean(stats?.activeToday);
  const streak = Number(stats?.streakDays) || 0;

  return '<div class="week-tracker" role="group" aria-label="7-day study activity">' +
    days.map((dayLabel, index) => {
      const isPast = index < currentDayIndex;
      const isToday = index === currentDayIndex;
      let statusClass = "is-upcoming";
      let statusAria = "Upcoming";

      if (isToday) {
        if (activeToday) {
          statusClass = "is-completed is-today";
          statusAria = "Completed today";
        } else {
          statusClass = "is-pending is-today";
          statusAria = "Pending today";
        }
      } else if (isPast) {
        const daysAgo = currentDayIndex - index;
        if (streak > daysAgo) {
          statusClass = "is-completed";
          statusAria = "Completed";
        } else {
          statusClass = "is-missed";
          statusAria = "Missed";
        }
      }

      return '<div class="week-day-col ' + statusClass + '" title="' + dayLabel + ': ' + statusAria + '">' +
        '<span class="week-day-label">' + dayLabel + '</span>' +
        '<span class="week-day-dot" aria-label="' + statusAria + '">' +
          (statusClass.includes("is-completed") ? '<svg width="8" height="8" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8 3.5 3.5 6.5-7"/></svg>' : '') +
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
  const data = state.dashboard;
  const shelf = dashboardCourses();
  const progressOrder = [...(data?.progress || [])]
    .filter(row => row.status !== "skipped")
    .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
    .map(row => row.courseSlug);
  const startedSlugs = [...new Set([...(state.recentCourses || []), ...progressOrder])];
  const startedCourse = startedSlugs.map(slug => shelf.find(course => course.slug === slug) || bySlug(slug)).find(Boolean);
  if (startedCourse) return activeLearningDashboard(startedCourse, shelf);

  const realCommunity = courses.filter(c => c.isGenerated && c.visibility === "public");
  const featured = realCommunity.slice(0, 3);
  const localAndEnrolled = [...(data?.enrolledCourses || []), ...(data?.courses || [])];
  const uniqueCourses = [...new Map(localAndEnrolled.map(course => [course.slug, course])).values()];
  const firstName = state.session?.displayName?.trim().split(/\s+/)[0];
  const greeting = firstName && firstName.toLowerCase() !== "local" ? firstName : "today";
  const dateFormatted = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(new Date()).toUpperCase();

  const content = '<main id="main" class="workspace-page dashboard-page dashboard-fresh-page">' +
    '<header class="dashboard-greeting-header">' +
      '<div class="greeting-left">' +
        '<span class="dashboard-date-kicker">' + dateFormatted + '</span>' +
        '<h1 class="dashboard-heading">What should we learn, <em>' + escapeHTML(greeting) + '?</em></h1>' +
        '<p class="dashboard-subheading">Paste a YouTube lecture or playlist. We’ll build a structured daily syllabus tailored to your pace.</p>' +
      '</div>' +
    '</header>' +

    '<section class="dashboard-next-course dashboard-fresh-builder">' +
      '<div class="builder-card-header">' +
        '<div class="builder-kicker">COURSE STUDIO</div>' +
        '<h2>Create your first course</h2>' +
        '<p class="builder-desc">Enter any public video or playlist URL below to get started in seconds.</p>' +
      '</div>' +
      buildCourseForm(false) +
    '</section>' +

    (featured.length ? '<section class="popular-section">' +
      '<div class="popular-heading">' +
        '<div class="shelf-title-wrap">' +
          '<h2>Explore community courses.</h2>' +
          '<span class="shelf-count-pill">' + featured.length + ' available</span>' +
        '</div>' +
        '<p>Real-time courses generated from public YouTube lectures.</p>' +
      '</div>' +
      '<div class="course-grid">' + featured.map(courseCard).join("") + '</div>' +
      '<div class="catalog-more"><a class="button button-quiet" href="/community">Browse community courses & roadmaps →</a></div>' +
    '</section>' : '') +

    (uniqueCourses.length ? '<section class="workspace-lower-section"><div class="section-head"><p class="eyebrow">Your learning</p><h2>Pick up where you left off.</h2></div><div class="course-grid">' + uniqueCourses.map(courseCard).join("") + '</div></section>' : '') +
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
  const streak = Number(stats.streakDays) || 1;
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
          '<span>Daily pace: <strong>' + dailyMins + ' min/day</strong></span>' +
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
                '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>' +
                '<span>Review course</span>' +
              '</a>'
            : '<a class="button button-primary focus-primary-cta" href="/courses/' + encodeURIComponent(course.slug) + '/' + nextLessonNumber + '">' +
                '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>' +
                '<span>Continue lesson ' + nextLessonNumber + '</span>' +
              '</a>') +
          '<a class="button button-quiet" href="/courses/' + encodeURIComponent(course.slug) + '#plan-section">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>' +
            '<span>See the plan</span>' +
          '</a>' +
          '<a class="button button-quiet" href="/notes">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' +
            '<span>Notes</span>' +
          '</a>' +
        '</div>' +
      '</article>' +

      '<article class="dashboard-cadence-card">' +
        '<div class="cadence-card-top">' +
          '<span class="cadence-kicker">MOMENTUM & STREAK</span>' +
          '<span class="streak-mini-pill">⚡ ' + streak + ' ' + (streak === 1 ? 'day' : 'days') + '</span>' +
        '</div>' +
        '<div class="cadence-value-row">' +
          '<strong class="cadence-big-mins">' + dailyMins + '<span class="cadence-unit">m</span></strong>' +
          '<span class="cadence-unit-label">daily study target</span>' +
        '</div>' +
        '<div class="cadence-week-block">' +
          weekTrackerMarkup(stats) +
        '</div>' +
        '<div class="cadence-status-pill ' + (stats.activeToday ? 'is-complete' : 'is-pending') + '">' +
          (stats.activeToday ? '✓ Today counts! Goal achieved' : '⚡ Study 1 lesson today to keep your streak!') +
        '</div>' +
        '<div class="cadence-card-footer">' +
          '<a class="cadence-settings-link" href="/settings">Adjust daily pace in Settings →</a>' +
        '</div>' +
      '</article>' +
    '</section>' +

    '<section class="dashboard-metric-strip ticket-stat-strip" aria-label="Learning momentum and metrics">' +
      dashboardMetricCard(streakIcon, "⚡ STREAK", streak + ' ' + (streak === 1 ? 'day' : 'days'), escapeHTML(streakCaption)) +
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
      creators.map(creator => '<li><span class="roadmap-creator-avatar">' + escapeHTML(creator.slice(0, 1).toUpperCase()) + '</span><span class="roadmap-creator-name">' + escapeHTML(creator) + '</span></li>').join('') +
    '</ul>'
  ) : (
    '<div class="roadmap-aside-empty"><span class="roadmap-aside-empty-icon">' + usersIconSvg(16) + '</span><p>Course creators will appear here automatically as you add courses.</p></div>'
  );
  const learnersMarkup = roadmap.learners?.length ? (
    '<ul class="roadmap-learners-list">' +
      roadmap.learners.map(learner => '<li><span class="roadmap-learner-avatar">' + (learner.avatarUrl ? '<img src="' + escapeHTML(learner.avatarUrl) + '" alt="">' : escapeHTML((learner.displayName || 'L').slice(0, 1).toUpperCase())) + '</span><span class="roadmap-learner-name">' + escapeHTML(learner.displayName || 'Learner') + '</span></li>').join('') +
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

function inboxCard(item) {
  const isCompleted = item.status === "completed";
  const isRunning = item.status === "running";
  const isQueued = item.status === "queued";
  const isFailed = item.status === "failed";
  const percent = calculateProgress(item);

  let badgeMarkup = "";
  if (isCompleted) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-completed">✓ Ready to Learn</span>';
  } else if (isRunning) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-running"><span class="inbox-beacon" aria-hidden="true"></span> Transforming</span>';
  } else if (isQueued) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-queued"><span class="inbox-beacon" aria-hidden="true"></span> Queued</span>';
  } else if (isFailed) {
    badgeMarkup = '<span class="inbox-badge inbox-badge-failed">⚠ Build Failed</span>';
  }

  const titleText = item.course?.title || (item.sourceUrl ? "Course from YouTube" : "Course build");
  const titleLink = item.course ? '<a href="/courses/' + encodeURIComponent(item.course.slug) + '">' + escapeHTML(titleText) + '</a>' : escapeHTML(titleText);

  const metaParts = [];
  if (item.updatedAt || item.createdAt) metaParts.push(formatRelativeTime(item.updatedAt || item.createdAt));
  if (item.course?.lessonCount) metaParts.push(item.course.lessonCount + ' lessons');
  if (item.course?.duration) metaParts.push(item.course.duration);
  if (item.providerMode) metaParts.push(escapeHTML(item.providerMode));

  let activeStepMarkup = "";
  if (isRunning || isQueued) {
    const activeStep = item.steps?.find(s => s.status === "running") || item.steps?.find(s => s.status === "queued") || item.steps?.[item.steps.length - 1];
    const stepIndex = activeStep ? (item.steps.indexOf(activeStep) + 1) : 1;
    const stepLabel = activeStep ? 'Step ' + stepIndex + ' of ' + item.steps.length + ': ' + escapeHTML(activeStep.label) : (isQueued ? 'Queued in studio…' : 'Processing video transcript…');
    activeStepMarkup = 
      '<div class="inbox-progress-wrap">' +
        '<div class="inbox-progress-bar" role="progressbar" aria-valuenow="' + percent + '" aria-valuemin="0" aria-valuemax="100">' +
          '<div class="inbox-progress-fill" style="width: ' + percent + '%;"></div>' +
        '</div>' +
        '<span class="inbox-progress-pct">' + percent + '%</span>' +
      '</div>' +
      '<p class="inbox-current-step">' + stepLabel + '</p>';
  }

  let errorMarkup = "";
  if (isFailed) {
    errorMarkup = '<div class="inbox-error-callout"><p>' + escapeHTML(item.error || "An unexpected error occurred during course generation.") + '</p></div>';
  }

  let stepsDrawerMarkup = "";
  if (item.steps && item.steps.length > 0) {
    const isOpen = state.inboxOpenDetails?.has(item.id);
    const stepListHtml = item.steps.map(step => {
      const icon = step.status === "completed" ? "✓" : step.status === "running" ? "⏳" : step.status === "failed" ? "✕" : step.status === "skipped" ? "⊘" : "○";
      return '<li class="inbox-step-item inbox-step-' + escapeHTML(step.status) + '"><span class="step-icon" aria-hidden="true">' + icon + '</span><div><strong>' + escapeHTML(step.label) + '</strong>' + (step.detail ? '<small> · ' + escapeHTML(step.detail) + '</small>' : '') + '</div></li>';
    }).join("");
    stepsDrawerMarkup = 
      '<details class="inbox-step-details" data-job-id="' + escapeHTML(item.id) + '"' + (isOpen ? ' open' : '') + '>' +
        '<summary class="inbox-step-summary"><span>View ' + item.steps.length + ' pipeline steps</span></summary>' +
        '<ol class="inbox-step-list">' + stepListHtml + '</ol>' +
      '</details>';
  }

  let actionMarkup = "";
  if (isCompleted && item.course) {
    actionMarkup = '<div class="inbox-card-actions"><a class="button button-primary button-small" href="/courses/' + encodeURIComponent(item.course.slug) + '">Study Now →</a></div>';
  } else if (isFailed) {
    actionMarkup = '<div class="inbox-card-actions"><a class="button button-quiet button-small" href="/new?url=' + encodeURIComponent(item.sourceUrl || "") + '">Retry in Studio ↺</a></div>';
  }

  return '<article class="inbox-card" data-job-status="' + escapeHTML(item.status) + '">' +
    '<div class="inbox-card-top">' +
      '<div class="inbox-card-title-group">' +
        '<h2>' + titleLink + '</h2>' +
        '<div class="inbox-card-meta">' + metaParts.map(p => '<span>' + p + '</span>').join(' <span class="meta-dot">·</span> ') + '</div>' +
      '</div>' +
      badgeMarkup +
    '</div>' +
    activeStepMarkup +
    errorMarkup +
    stepsDrawerMarkup +
    actionMarkup +
  '</article>';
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

  const content = 
    '<main id="main" class="workspace-page inbox-page">' +
      '<div class="inbox-header">' +
        '<span class="welcome-pill">Studio Ledger</span>' +
        '<h1>Build Activity & <em>Transformations.</em></h1>' +
        '<p>Track real-time YouTube transcript parsing, AI lesson synthesis, and completed study plans.</p>' +
        '<div class="inbox-metric-strip">' +
          '<div class="metric-pill"><strong>' + totalCount + '</strong> Total Builds</div>' +
          '<div class="metric-pill"><strong>' + runningCount + '</strong> In Progress</div>' +
          '<div class="metric-pill"><strong>' + completedCount + '</strong> Ready to Learn</div>' +
          '<div class="metric-pill"><strong>' + failedCount + '</strong> Failed</div>' +
        '</div>' +
      '</div>' +
      '<nav class="inbox-filter-bar" role="tablist" aria-label="Build status filters">' +
        filterTab("all", "All Activity", totalCount) +
        filterTab("running", "In Progress", runningCount) +
        filterTab("completed", "Completed", completedCount) +
        filterTab("failed", "Needs Attention", failedCount) +
      '</nav>' +
      '<div class="inbox-ledger-list" id="inbox-ledger-list" aria-live="polite">' +
        (filteredItems.length ? filteredItems.map(inboxCard).join("") : inboxEmptyState(activeFilter)) +
      '</div>' +
    '</main>';
  return appShell(content, "/inbox", [{ label: "Workspace", href: "/dashboard" }, { label: "Inbox", href: "/inbox" }]);
}

function settingsPage() {
  const data = state.dashboard;
  const account = data?.account || state.session || {};
  const emailStatus = new URLSearchParams(location.search).get("email");
  const dailyMinutes = Number(account.dailyMinutes) || 30;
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

  // Tier 2 - Card D: Account Profile & Security
  const monogram = (account.displayName || account.email || "Learner").trim().charAt(0).toUpperCase();
  const accountMarkup = '<section class="settings-card settings-account-card settings-span-6" id="section-account">' +
    '<div class="settings-card-head">' +
      '<span class="settings-card-kicker">SECURITY</span>' +
      '<h2>Account Profile</h2>' +
      '<p>Manage identity, data sovereignty, and session security.</p>' +
    '</div>' +
    '<div class="settings-profile-row">' +
      '<div class="settings-avatar">' + escapeHTML(monogram) + '</div>' +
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
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="python">⚡ Python & AI</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="backend">⚡ Backend & Systems</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="web">⚡ Web & Frontend</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="foundation">⚡ Foundations</button>' +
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
  return courseProgressRows(course.slug).some(row => row.lessonNumber === lesson.number && row.status === "completed") ||
    (state.lesson?.courseSlug === course.slug && state.lesson?.number === lesson.number && state.lesson?.progress?.status === "completed");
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
    const complete = progress.status === "completed";
    completeButton.innerHTML = complete ? tickIconSvg(14, 2.2) + "<span>Completed</span>" : tickIconSvg(14, 2.2) + "<span>Mark as completed</span>";
    completeButton.disabled = complete;
  }
  const doneCount = courseProgressRows(course.slug).filter(row => row.status === "completed").length;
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

function lessonPage(course, lessonNumber) {
  const lesson = state.lesson || Object.values(course.lessonsByDay || {}).flat().find(row => row.number === Number(lessonNumber));
  if (!lesson) return notFoundPage();
  const videoId = lesson.videoId || course.videoId;
  const start = Math.max(0, Number(lesson.startSeconds) || 0);
  const allLessons = Object.values(course.lessonsByDay || {}).flat().sort((a, b) => a.number - b.number);
  const currentIndex = allLessons.findIndex(row => row.number === lesson.number);
  const previous = allLessons[currentIndex - 1];
  const next = allLessons[currentIndex + 1];
  const doneCount = (state.dashboard?.progress || []).filter(row => row.courseSlug === course.slug && row.status === "completed").length;
  const completed = lesson.progress?.status === "completed";
  const completionButton = completed
    ? '<button class="button button-primary" type="button" data-complete-lesson disabled>' + tickIconSvg(14, 2.2) + '<span>Completed</span></button>'
    : '<button class="button button-primary" type="button" data-complete-lesson data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '">' + tickIconSvg(14, 2.2) + '<span>Mark as completed</span></button>';
  const media = videoId ? '<div class="lesson-player"><iframe id="lesson-youtube-player" data-video-id="' + escapeHTML(videoId) + '" data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '" data-start-seconds="' + start + '" data-end-seconds="' + (Number(lesson.endSeconds) || 0) + '" data-watch-seconds="' + (Number(lesson.durationSeconds) || 0) + '" data-next-href="' + (next ? '/courses/' + encodeURIComponent(course.slug) + '/' + next.number : '') + '" src="https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?enablejsapi=1&amp;origin=' + encodeURIComponent(location.origin) + '&amp;start=' + start + '" title="' + escapeHTML(lesson.title) + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>' : '<p class="preview-note">No video player is available for this lesson.</p>';
  const notes = state.notes.map(note => '<article class="saved-note"><div><button class="note-time" type="button" data-seek-time="' + Math.max(0, Number(note.videoSecond) || 0) + '" aria-label="Jump to saved note at ' + Math.floor(note.videoSecond / 60) + ' minutes ' + (note.videoSecond % 60) + ' seconds">' + Math.floor(note.videoSecond / 60) + ':' + String(note.videoSecond % 60).padStart(2, "0") + '</button><p>' + escapeHTML(note.body) + '</p></div><button class="icon-button" type="button" aria-label="Delete note" data-delete-note="' + escapeHTML(note.id) + '">×</button></article>').join("");
  const quiz = lesson.quiz || {};
  const quizQuestions = Array.isArray(quiz.questions) ? quiz.questions : quiz.question ? [quiz] : [];
  const videoWatched = Boolean(lesson.progress?.videoCompleted || completed);
  const quizCompleted = quizQuestions.length === 0 || Boolean(lesson.progress?.quizCompleted || completed);
  const activityStatus = '<div class="lesson-activity-status"><span data-video-activity class="' + (videoWatched ? 'is-complete' : '') + '">' + (videoWatched ? tickIconSvg(12, 2.2) + '<span>Video watched</span>' : '<span>Video not completed</span>') + '</span>' + (quizQuestions.length ? '<span data-quiz-activity class="' + (quizCompleted ? 'is-complete' : '') + '">' + (quizCompleted ? tickIconSvg(12, 2.2) + '<span>Quiz complete</span>' : '<span>Quiz remaining</span>') + '</span>' : '') + '</div>';
  const quizMarkup = quizQuestions.map((question, index) => '<div class="quiz-question" role="group" aria-labelledby="quiz-q-' + index + '-title"><p class="quiz-question-title" id="quiz-q-' + index + '-title"><span class="quiz-q-num">' + (index + 1) + '.</span> ' + escapeHTML(question.question) + '</p><div class="quiz-options-group">' + (question.options || []).map((option, optionIndex) => '<label class="quiz-option"><input type="radio" name="question-' + index + '" value="' + optionIndex + '" required><span class="quiz-option-label">' + escapeHTML(option) + '</span></label>').join("") + '</div><div class="quiz-question-result" data-question-result="' + index + '" aria-live="polite"></div></div>').join("");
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
  const lessonText = lesson.contentMarkdown ? renderMarkdown(lesson.contentMarkdown) : '<p>Study notes are not available for this lesson yet.</p>';
  const notePaneActive = state.lessonTab === 'my-notes';
  const noteForm = '<form id="note-form" class="note-form" data-course="' + escapeHTML(course.slug) + '" data-lesson="' + lesson.number + '"><label for="note-timestamp">Video time (seconds)</label><div class="note-time-input"><input id="note-timestamp" name="videoSecond" type="number" min="0" value="' + start + '"><button class="button button-quiet button-small" type="button" data-use-current-time>Use current time</button></div><label for="note-body">Note</label><textarea id="note-body" name="body" maxlength="2000" required></textarea><button class="button button-quiet" type="submit">Save note</button></form>';
  let autoplayEnabled = true;
  try { const savedAutoplay = localStorage.getItem('courseit-autoplay-next'); if (savedAutoplay !== null) autoplayEnabled = savedAutoplay === 'true'; } catch {}
  let theaterMode = Boolean(state.theaterMode);
  try { if (state.theaterMode === undefined) theaterMode = localStorage.getItem('courseit-theater-mode') === 'true'; } catch {}

  const watchedSeconds = Math.max(0, Number(lesson.progress?.watchedSeconds) || 0);
  const totalDuration = Math.max(1, Number(lesson.durationSeconds) || 60);
  const watchedPct = Math.min(100, Math.round((watchedSeconds / totalDuration) * 100));
  const telemetry = '<div class="lesson-telemetry-bar" aria-label="Playback progress">' +
    '<span>Watched <strong>' + Math.floor(watchedSeconds / 60) + ':' + String(watchedSeconds % 60).padStart(2, "0") + ' / ' + Math.floor(totalDuration / 60) + ':' + String(totalDuration % 60).padStart(2, "0") + '</strong></span>' +
    '<div class="lesson-telemetry-track" role="progressbar" aria-valuenow="' + watchedPct + '" aria-valuemin="0" aria-valuemax="100">' +
      '<span class="lesson-telemetry-fill" style="width: ' + watchedPct + '%;"></span>' +
    '</div>' +
    '<span>' + watchedPct + '%</span>' +
  '</div>';

  const theaterButton = '<button class="header-icon-button" type="button" data-theater-toggle aria-label="Toggle theater mode (T)" title="Toggle theater mode (T)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></button>';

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
        telemetry +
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
              '<small data-quiz-tool-status data-question-count="' + quizQuestions.length + '">' + (quizQuestions.length ? quizCompleted ? 'Completed' : quizQuestions.length + ' question' + (quizQuestions.length === 1 ? '' : 's') : 'No quiz') + '</small>' +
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
    const options = question.options.map((option, optionIndex) => '<button type="button" class="placement-answer' + (state.placementChoice === optionIndex ? ' is-selected' : '') + '" data-placement-answer="' + optionIndex + '" aria-pressed="' + (state.placementChoice === optionIndex) + '"><span class="placement-answer-letter">' + String.fromCharCode(65 + optionIndex) + '</span><span class="placement-answer-text">' + escapeHTML(option) + '</span></button>').join("");
    const skipped = '<button type="button" class="placement-answer placement-skip-answer' + (state.placementSkipChoice ? ' is-selected' : '') + '" data-placement-skip-answer aria-pressed="' + state.placementSkipChoice + '"><span class="placement-answer-letter">?</span><span class="placement-answer-text">Skip this question</span></button>';
    const content = '<main id="main" class="placement-page">' +
      '<header class="placement-topbar">' +
        '<a class="button button-quiet button-small" href="/courses/' + escapeHTML(course.slug) + '">← Back to course</a>' +
        '<div class="placement-topbar-center">' +
          '<span class="placement-topbar-kicker">Placement Test</span>' +
          '<span class="placement-topbar-title" title="' + escapeHTML(course.title) + '">' + escapeHTML(course.title) + '</span>' +
        '</div>' +
        '<button type="button" class="placement-skip-test-btn" data-placement-skip-test>Skip test →</button>' +
      '</header>' +
      '<section class="placement-question-wrap">' +
        '<div class="placement-question-meta">' +
          '<span class="placement-pill">Step 2 of 2 · Question ' + (index + 1) + ' of ' + attempt.totalQuestions + '</span>' +
          '<span class="placement-covers-badge">Lesson ' + question.lessonNumber + ' · ' + escapeHTML(lesson?.title || question.lessonTitle) + '</span>' +
        '</div>' +
        '<div class="placement-progress" role="progressbar" aria-valuenow="' + (index + 1) + '" aria-valuemin="1" aria-valuemax="' + attempt.totalQuestions + '" aria-label="Question ' + (index + 1) + ' of ' + attempt.totalQuestions + '">' + progress + '</div>' +
        '<h1 class="placement-question-title">' + escapeHTML(question.question) + '</h1>' +
        '<div class="placement-answers">' + options + skipped + '</div>' +
        '<footer class="placement-card-footer">' +
          '<p class="placement-hint">No score to beat. Skipping keeps this lesson in your plan.</p>' +
          '<button type="button" class="button button-primary placement-next-btn" data-placement-next' + (state.placementChoice === null && !state.placementSkipChoice ? ' disabled' : '') + '>' +
            '<span>' + (index === attempt.totalQuestions - 1 ? 'See my results' : 'Next question') + '</span>' +
            '<span aria-hidden="true">→</span>' +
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
  const viewLessons = state.placementView === "full" ? attempt.lessons.length : includedNumbers.length;
  const viewSeconds = state.placementView === "full" ? attempt.totalDurationSeconds : attempt.lessons.filter(lesson => includedSet.has(lesson.number)).reduce((total, lesson) => total + (lesson.durationSeconds || 300), 0);
  const planNumbers = state.placementView === "full" ? attempt.lessons.map(lesson => lesson.number) : includedNumbers;
  const planDays = placementDayPlan(attempt.lessons, planNumbers, state.placementPace || attempt.minutesPerDay || 90);
  const lessonToggle = lesson => '<label class="placement-result-lesson' + (lesson.included ? '' : ' is-excluded') + '">' +
    '<span class="placement-result-number">' + String(lesson.number).padStart(2, "0") + '</span>' +
    '<span class="placement-result-title"><strong>' + escapeHTML(lesson.title) + '</strong><span class="placement-lesson-duration">' + escapeHTML(lesson.duration || placementTime(lesson.durationSeconds)) + '</span></span>' +
    '<input type="checkbox" class="placement-toggle-input visually-hidden" data-placement-toggle="' + lesson.number + '"' + (lesson.included ? ' checked' : '') + ' aria-label="' + (lesson.included ? 'Keep ' : 'Add ') + escapeHTML(lesson.title) + '">' +
    '<span class="placement-toggle-switch" aria-hidden="true"></span>' +
  '</label>';
  const dayMarkup = state.placementShowDays ? '<section class="placement-days"><h2>Your day plan</h2>' + (planDays.length ? planDays.map((day, index) => '<article><div><strong>Day ' + (index + 1) + '</strong><small>' + day.lessons.length + ' lessons · ' + placementTime(day.seconds) + '</small></div><ul>' + day.lessons.map(lesson => '<li><a href="/courses/' + encodeURIComponent(course.slug) + '/' + lesson.number + '">' + escapeHTML(lesson.title) + '</a></li>').join("") + '</ul></article>').join("") : '<p class="empty-state">Your plan is empty. Turn on at least one lesson to begin.</p>') + '</section>' : '';
  const content = '<main id="main" class="placement-page placement-result-page">' +
    '<header class="placement-topbar">' +
      '<a class="button button-quiet" href="/courses/' + escapeHTML(course.slug) + '">← Back to course</a>' +
      '<button type="button" class="placement-text-button" data-placement-retake>Retake the test</button>' +
    '</header>' +
    '<div class="placement-result-grid">' +
      '<section class="placement-result-summary">' +
        '<span class="placement-pill">Step 2 of 2 · Your placement result</span>' +
        '<h1>You already know <em>' + attempt.knownLessonCount + ' of ' + attempt.course.lessonCount + ' lessons.</em></h1>' +
        '<p>Your answers matched these lessons in the course. Flip any lesson to watch it anyway.</p>' +
        '<div class="placement-stat-grid">' +
          '<article><span>TIME SAVED</span><strong>' + placementTime(attempt.timeSavedSeconds) + '</strong></article>' +
          '<article><span>SCORE</span><strong>' + attempt.score + '</strong></article>' +
        '</div>' +
        '<section class="placement-plan-card">' +
          '<div class="placement-plan-controls">' +
            '<div class="placement-view-switch">' +
              '<button type="button" data-placement-view="full" class="' + (state.placementView === "full" ? 'is-active' : '') + '">Full course</button>' +
              '<button type="button" data-placement-view="my" class="' + (state.placementView === "my" ? 'is-active' : '') + '">My course</button>' +
            '</div>' +
          '</div>' +
          '<label class="placement-pace"><span>Daily pace</span> <select data-placement-pace>' +
            '<option value="30"' + (state.placementPace === 30 ? ' selected' : '') + '>30 min a day</option>' +
            '<option value="60"' + (state.placementPace === 60 ? ' selected' : '') + '>60 min a day</option>' +
            '<option value="90"' + (state.placementPace === 90 ? ' selected' : '') + '>90 min a day</option>' +
            '<option value="120"' + (state.placementPace === 120 ? ' selected' : '') + '>120 min a day</option>' +
          '</select></label>' +
          '<strong class="placement-total-time">' + placementTime(viewSeconds) + '</strong>' +
          '<div class="placement-plan-tags"><span>' + planDays.length + ' ' + (planDays.length === 1 ? 'DAY' : 'DAYS') + '</span><span>·</span><span>' + viewLessons + ' OF ' + attempt.course.lessonCount + ' LESSONS</span></div>' +
          '<div class="placement-result-actions">' +
            '<button type="button" class="button button-primary" data-placement-apply>Start learning</button>' +
            '<button type="button" class="button button-quiet" data-placement-days>' + (state.placementShowDays ? 'Hide the day plan' : 'See the day plan') + '</button>' +
          '</div>' +
        '</section>' +
        dayMarkup +
      '</section>' +
      '<section class="placement-result-lists">' +
        '<article class="placement-list-card">' +
          '<h2><span>You know this</span><span class="placement-count-badge">' + skippedKnownCount + ' skipped</span></h2>' +
          (knownLessons.length ? '<div class="placement-lessons-list">' + knownLessons.map(lessonToggle).join("") + '</div>' : '<p class="placement-list-empty">No lessons were skipped. Your full course is ready.</p>') +
        '</article>' +
        '<article class="placement-list-card">' +
          '<h2><span>You’ll learn this</span><span class="placement-count-badge">' + otherLessons.length + (otherLessons.length === 1 ? ' lesson' : ' lessons') + '</span></h2>' +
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
  const nextIncomplete = allLessons.find(lesson => lesson.progress?.status !== "completed");
  const targetLesson = nextIncomplete || allLessons[0];
  let primaryCta = '';
  if (targetLesson && (course.isOwner || course.isEnrolled)) {
    const ctaText = overallProgress.done
      ? 'Review course · Lesson 1'
      : (nextIncomplete && nextIncomplete.number > 1
        ? 'Resume: Lesson ' + nextIncomplete.number + ' — ' + escapeHTML(nextIncomplete.title)
        : 'Start Lesson 1');
    primaryCta = '<div class="course-hero-cta"><a class="button button-primary" href="/courses/' + escapeHTML(course.slug) + '/' + targetLesson.number + '">' + playIconSvg(13) + '<span>' + ctaText + '</span></a></div>';
  }
  const content = '<main id="main">' +
    '<section class="container course-top">' +
      '<a class="course-back-link" href="/my-courses"><span aria-hidden="true">←</span><span>Back to courses</span></a>' +
      '<div class="course-heading">' +
        '<div class="course-cover">' + (image ? '<img src="' + image + '" alt="" referrerpolicy="no-referrer">' : "") + '</div>' +
        '<div><div class="course-meta-bar">' + badge + '<div class="course-byline"><span>' + escapeHTML(course.creator) + '</span><span class="byline-sep">·</span><span>' + escapeHTML(course.duration) + '</span><span class="byline-sep">·</span><span>' + escapeHTML(course.lessonCount) + ' lessons</span></div></div><h1>' + escapeHTML(course.title) + '</h1><p>' + escapeHTML(course.description || '') + '</p>' + primaryCta + '</div>' +
        '<div class="course-menu-wrap"><button class="icon-button" id="course-menu-button" aria-label="Course options" aria-expanded="false" aria-controls="course-menu">⋮</button><div class="menu-popover" id="course-menu" hidden>' + courseMenuItems + '</div></div>' +
      '</div>' +
      buildCompletion + placementBanner(course) + (!course.isOwner && !course.isEnrolled ? '<div class="course-access-banner"><div class="course-access-text"><strong>Course preview</strong><p>Enroll to open lessons, take quizzes, save notes, and track your progress.</p></div>' + (state.session ? '<button class="button button-primary" type="button" data-enroll-course="' + escapeHTML(course.slug) + '">Enroll in this course</button>' : '<a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(courseHref) + '">Sign in to enroll</a>') + '</div>' : !state.session ? '<div class="course-access-banner"><div class="course-access-text"><strong>Course preview</strong><p>Sign in to open lessons, take quizzes, save notes, and track progress.</p></div><a class="button button-primary" href="/login?callbackUrl=' + encodeURIComponent(courseHref) + '">Sign in to learn</a></div>' : '') + roadmapPickerDialog(course.slug) + courseShareDialog(course) +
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
        (state.session && (course.isOwner || course.isEnrolled) ? '<form class="plan-preference" id="plan-form" data-course="' + escapeHTML(course.slug) + '"><div class="plan-preference-left"><label for="plan-minutes">Your daily pace</label><select id="plan-minutes" name="minutesPerDay">' + paceOptions + '</select></div><button class="button button-quiet button-small" type="submit">Save my plan</button></form>' : '') +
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
    state.theme = saved === "dark" ? "dark" : "light";
  } catch { state.theme = "light"; }
  document.documentElement.dataset.theme = state.theme;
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
    } else if (complete) {
      showToast("Lesson completed and saved.");
    }
    if (complete && advance && iframe.dataset.nextHref && (!result.progress.quizRequired || result.progress.quizCompleted) && document.getElementById("lesson-autoplay")?.checked) navigateTo(iframe.dataset.nextHref);
  } catch (error) {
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

function initializeYouTubePlayer() {
  const iframe = document.getElementById("lesson-youtube-player");
  if (!iframe) return;
  loadYouTubeApi().then(YT => {
    if (!document.body.contains(iframe)) return;
    youtubePlayer = new YT.Player(iframe, { events: { onReady: () => {
      youtubePlayerReady = true;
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
        const currentTime = Number(youtubePlayer.getCurrentTime()) || 0;
        if (youtubePlayer.getPlayerState() === YT.PlayerState.PLAYING) {
          if (lastWatchedPlayerTime !== null) {
            const delta = currentTime - lastWatchedPlayerTime;
            if (delta > 0 && delta <= 8) watchedSecondsThisLesson += delta;
          }
          if (!videoProgressSaving && watchedSecondsThisLesson - Math.max(lastReportedWatchedSeconds, lastWatchSyncAttemptedSeconds) >= 30) recordWatchedTime(iframe);
          const atSegmentEnd = endSeconds > startSeconds && currentTime >= endSeconds - 2;
          if (atSegmentEnd && watchedSecondsThisLesson >= requiredSeconds) recordWatchedVideo(iframe, true);
        }
        lastWatchedPlayerTime = currentTime;
      }, 5000);
    }, onStateChange: event => {
      if (event.data !== YT.PlayerState.ENDED) return;
      const startSeconds = Number(iframe.dataset.startSeconds) || 0;
      const endSeconds = Number(iframe.dataset.endSeconds) || 0;
      const target = endSeconds > startSeconds ? endSeconds - startSeconds : Math.max(0, youtubePlayer.getDuration() - startSeconds) || Number(iframe.dataset.watchSeconds) || 0;
      if (watchedSecondsThisLesson >= (target > 0 ? Math.min(target, Math.max(5, target * 0.8)) : 10)) recordWatchedVideo(iframe, true);
    } } });
  }).catch(() => {});
}

function seekYouTube(seconds) {
  const time = Math.max(0, Math.floor(Number(seconds) || 0));
  if (youtubePlayerReady && youtubePlayer) {
    youtubePlayer.seekTo(time, true);
    youtubePlayer.playVideo();
    return;
  }
  if (youtubePlayer) { pendingSeekSeconds = time; return; }
  const iframe = document.getElementById("lesson-youtube-player");
  if (!iframe) return;
  const videoId = iframe.dataset.videoId;
  iframe.src = "https://www.youtube.com/embed/" + encodeURIComponent(videoId) + "?enablejsapi=1&origin=" + encodeURIComponent(location.origin) + "&start=" + time;
}

function bindInteractions() {
  const placementPace = document.querySelector("[data-placement-pace]");
  if (placementPace && ![...placementPace.options].some(option => Number(option.value) === Number(state.placementPace))) {
    placementPace.add(new Option(Number(state.placementPace) + " min a day · your setting", String(state.placementPace), true, true));
  }
  document.querySelectorAll("[data-sidebar-toggle]").forEach(button => {
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      state.sidebarCollapsed = !state.sidebarCollapsed;
      const shell = document.getElementById("workspace-shell");
      if (shell) {
        shell.classList.toggle("is-collapsed", state.sidebarCollapsed);
      }
      try { localStorage.setItem("courseit-local-sidebar-collapsed", String(state.sidebarCollapsed)); } catch {}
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
  const topProfileBtn = document.querySelector("[data-top-profile-toggle]");
  if (topProfileBtn) {
    topProfileBtn.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const menu = document.querySelector(".header-profile-menu");
      if (!menu) return;
      const isHidden = menu.hidden;
      menu.hidden = !isHidden;
      topProfileBtn.setAttribute("aria-expanded", String(isHidden));
    };
  }
  document.addEventListener("click", event => {
    const topProfileBtn = document.querySelector("[data-top-profile-toggle]");
    const topProfileMenu = document.querySelector(".header-profile-menu");
    if (topProfileMenu && !topProfileMenu.hidden) {
      if (!event.target.closest(".header-profile-menu") && !event.target.closest("[data-top-profile-toggle]")) {
        topProfileMenu.hidden = true;
        topProfileBtn?.setAttribute("aria-expanded", "false");
      }
    }
    const sidebarProfileBtn = document.querySelector("[data-profile-toggle]");
    const sidebarProfileMenu = document.querySelector(".sidebar-profile-menu");
    if (sidebarProfileMenu && !sidebarProfileMenu.hidden) {
      if (!event.target.closest(".sidebar-profile-menu") && !event.target.closest("[data-profile-toggle]")) {
        sidebarProfileMenu.hidden = true;
        sidebarProfileBtn?.setAttribute("aria-expanded", "false");
      }
    }
  });
  document.querySelector(".theme-toggle")?.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme;
    try { localStorage.setItem("courseit-local-theme", state.theme); } catch {}
  });
  document.querySelectorAll("[data-theater-toggle]").forEach(button => {
    button.addEventListener("click", () => {
      const workspace = document.querySelector(".lesson-workspace");
      if (!workspace) return;
      const isTheater = workspace.classList.toggle("is-theater");
      state.theaterMode = isTheater;
      try { localStorage.setItem("courseit-theater-mode", String(isTheater)); } catch {}
      const label = isTheater ? "Exit theater mode (T)" : "Theater mode (T)";
      button.setAttribute("title", label);
      button.setAttribute("aria-label", label);
      const span = button.querySelector("span:not([aria-hidden])");
      if (span) span.textContent = isTheater ? "Exit theater" : "Theater";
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
  const activeJob = (state.inbox || []).find(j => j.status === "running" || j.status === "queued");
  if (activeJob && (location.pathname === "/new" || location.pathname === "/dashboard")) {
    const status = document.getElementById("build-status");
    const stepList = document.getElementById("build-steps");
    if (status && stepList && status.hidden) {
      status.hidden = false;
      const percent = calculateProgress(activeJob);
      const heading = status.querySelector("h2");
      if (heading) heading.innerHTML = 'Active build: ' + escapeHTML(activeJob.course?.title || activeJob.sourceUrl || "In progress") + ' <span class="badge badge-accent">' + percent + '%</span>';
      if (activeJob.steps?.length) {
        stepList.innerHTML = activeJob.steps.map(step => '<li class="job-step ' + escapeHTML(step.status) + '"><strong>' + escapeHTML(step.label) + '</strong><small>' + escapeHTML(step.detail || step.status) + '</small></li>').join("");
      }
    }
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
    document.getElementById("demo-summary").textContent = "4h course · " + days + " days";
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
      try { localStorage.removeItem("courseit-local-recents"); } catch {}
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
      const result = await api("/api/account/preferences", { method: "PUT", body: jsonBody({ dailyMinutes: minutes }) });
      state.session = { ...state.session, ...result.account };
      state.dashboard = await api("/api/dashboard");
      render();
      showToast("Daily learning time saved. Courses without a personal pace now use this setting.");
    } catch (error) { showToast(error.message); save.disabled = false; }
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
  document.addEventListener("click", event => {
    if (!state.menuOpen) return;
    if (!event.target.closest("#course-menu") && !event.target.closest("#course-menu-button")) {
      state.menuOpen = false;
      const menu = document.getElementById("course-menu");
      if (menu) menu.hidden = true;
      document.getElementById("course-menu-button")?.setAttribute("aria-expanded", "false");
    }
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
  document.getElementById("plan-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await api("/api/courses/" + encodeURIComponent(form.dataset.course) + "/plan", {
        method: "PUT", body: jsonBody({ minutesPerDay: Number(new FormData(form).get("minutesPerDay")) })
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
      option.setAttribute("aria-pressed", String(selected));
    });
    const skip = document.querySelector("[data-placement-skip-answer]");
    skip?.classList.remove("is-selected");
    skip?.setAttribute("aria-pressed", "false");
    const next = document.querySelector("[data-placement-next]");
    if (next) next.disabled = false;
  }));
  document.querySelector("[data-placement-skip-answer]")?.addEventListener("click", event => {
    state.placementChoice = null;
    state.placementSkipChoice = true;
    document.querySelectorAll("[data-placement-answer]").forEach(option => {
      option.classList.remove("is-selected");
      option.setAttribute("aria-pressed", "false");
    });
    event.currentTarget.classList.add("is-selected");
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
    state.placementPace = Number(event.currentTarget.value) || 90;
    state.placementPaceChanged = true;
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
    const errorBox = document.getElementById("build-error");
    const takePlacementTest = data.get("takePlacementTest") === "yes";
    const hasCoursePaceOverride = data.get("minutesPerDay") !== "inherit" && buildForm.dataset.paceChanged === "true";
    const selectedCoursePace = Number(data.get("minutesPerDay")) || currentDailyMinutes();
    button.disabled = true;
    document.querySelectorAll(".inspiration-chip").forEach(chip => chip.disabled = true);
    errorBox.hidden = true;
    status.hidden = false;
    try {
      const { jobId } = await api("/api/courses", { method: "POST", body: jsonBody({
        url: data.get("url"), title: data.get("title"), creator: data.get("creator"),
        minutesPerDay: selectedCoursePace, takePlacementTest
      }) });
      for (let attempt = 0; attempt < 600; attempt += 1) {
        const { job } = await api("/api/generation-jobs/" + encodeURIComponent(jobId));
        stepList.innerHTML = job.steps.map(step => '<li class="job-step ' + escapeHTML(step.status) + '"><strong>' + escapeHTML(step.label) + '</strong><small>' + escapeHTML(step.detail || step.status) + '</small></li>').join("");
        if (job.status === "completed" && job.course) {
          courses.unshift(job.course);
          if (hasCoursePaceOverride) {
            await api("/api/courses/" + encodeURIComponent(job.course.slug) + "/plan", {
              method: "PUT", body: jsonBody({ minutesPerDay: selectedCoursePace })
            });
          }
          navigateTo(takePlacementTest
            ? "/build/" + encodeURIComponent(job.course.slug) + "/test"
            : "/courses/" + encodeURIComponent(job.course.slug) + "?built=1");
          return;
        }
        if (job.status === "failed") throw new Error(job.error || "Build failed.");
        await new Promise(resolve => window.setTimeout(resolve, 1000));
      }
      throw new Error("This build is taking longer than expected. It is still running; check Inbox for progress.");
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      button.disabled = false;
      document.querySelectorAll(".inspiration-chip").forEach(chip => chip.disabled = false);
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
  document.querySelectorAll(".inbox-step-details").forEach(details => {
    details.addEventListener("toggle", () => {
      const jobId = details.dataset.jobId;
      if (!jobId) return;
      if (details.open) state.inboxOpenDetails.add(jobId);
      else state.inboxOpenDetails.delete(jobId);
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
  const parts = location.pathname.split("/").filter(Boolean);
  if (state.session) {
    if ((parts[0] === "courses" && parts.length === 2) || (parts[0] === "build" && parts.length === 2)) {
      try { await refreshPlacementSummary(parts[1]); } catch { state.placementSummary = null; }
    }
    if (parts[0] === "courses" && parts.length === 3 && /^\d+$/.test(parts[2])) {
      const [lessonData, noteData] = await Promise.allSettled([
        api("/api/courses/" + encodeURIComponent(parts[1]) + "/lessons/" + parts[2]),
        api("/api/courses/" + encodeURIComponent(parts[1]) + "/lessons/" + parts[2] + "/notes")
      ]);
      state.lesson = lessonData.status === "fulfilled" ? { ...lessonData.value.lesson, progress: lessonData.value.progress } : null;
      state.notes = noteData.status === "fulfilled" ? noteData.value.notes || [] : [];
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
}

async function navigateTo(url, replace = false) {
  if (!url) return;
  const current = location.pathname + location.search + location.hash;
  if (url === current) return;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  window.scrollTo(0, 0);
  await loadCurrentRoute();
}

async function startApp() {
  try { state.sidebarCollapsed = localStorage.getItem("courseit-local-sidebar-collapsed") === "true"; } catch {}
  try { state.recentCourses = JSON.parse(localStorage.getItem("courseit-local-recents") || "[]"); } catch { state.recentCourses = []; }
  try {
    const [courseData, sessionData, configData] = await Promise.all([api("/api/courses"), api("/api/session"), api("/api/config")]);
    courses = courseData.courses || [];
    state.session = sessionData.user;
    state.config = configData;
    if (state.session) {
      const [dashboardData, notesData, inboxData] = await Promise.allSettled([api("/api/dashboard"), api("/api/notes"), api("/api/inbox")]);
      state.dashboard = dashboardData.status === "fulfilled" ? dashboardData.value : null;
      state.allNotes = notesData.status === "fulfilled" ? notesData.value.notes || [] : [];
      state.inbox = inboxData.status === "fulfilled" ? inboxData.value.items || [] : [];
    }
  } catch (error) {
    console.error(error);
    courses = [];
    state.config ||= { allowDemoAuth: false, oauth: {}, freeAccess: true };
  }
  window.addEventListener("keydown", event => {
    const tag = event.target.tagName;
    const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target.isContentEditable;

    if (event.key === "Escape") {
      const profileMenu = document.querySelector(".header-profile-menu");
      if (profileMenu && !profileMenu.hidden) {
        profileMenu.hidden = true;
        document.querySelector("[data-top-profile-toggle]")?.setAttribute("aria-expanded", "false");
      }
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

    if ((event.ctrlKey || event.metaKey) && (event.key === "b" || event.key === "B")) {
      event.preventDefault();
      state.sidebarCollapsed = !state.sidebarCollapsed;
      document.getElementById("workspace-shell")?.classList.toggle("is-collapsed", state.sidebarCollapsed);
      try { localStorage.setItem("courseit-local-sidebar-collapsed", String(state.sidebarCollapsed)); } catch {}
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
