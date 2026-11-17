import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  createNote, createRoadmap,
  applyPlacementAttempt, createPlacementAttempt, getLatestPlacementAttempt, getPlacementAttempt, getPlacementSource,
  savePlacementAnswer,
  consumeEmailVerification, dashboard, db, deleteAccount, deleteCourse, deleteJob, deleteNote, deleteRoadmap, deleteSession, exportAccountData, getBuildUsage,
  clearFailedJobs, enroll, enrollRoadmap, getCourse, getCourseBuildStatus, getJob, getLesson, getProgress, getRoadmap,
  hasActiveBuilds, listAllNotes, listCommunityRoadmaps, listCourses, listEnrolledRoadmaps, listJobs, listNotes, listRoadmaps,
  saveEmailVerification, savePlan, saveProgress, saveLessonActivity,
  saveQuizAttempt, setCourseVisibility, setCourseCommunity, setPendingEmail, setRoadmapStages, setRoadmapVisibility, unenrollCourse, updateAccountPreferences, updateAccountAvatar
} from "./src/db.mjs";
import { PRESET_ARCHETYPES, resolveAvatarSrc } from "./public/avatar.js";
import { clearedSessionCookie, sessionCookie, sessionForRequest, startDemoSession } from "./src/auth.mjs";
import { safeReturnTo, startOAuth, finishOAuth } from "./src/oauth.mjs";
import { beginCourseBuild, parseYouTubeSource, prioritizeVideoInJob, resumeCourseBuilds } from "./src/course-pipeline.mjs";
import { configuredIntegrations, config } from "./src/config.mjs";
import { generatePlacementQuestions, sendEmail } from "./src/providers.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.join(root, "public");
const port = config.port;
const host = config.host;
const maxBodyBytes = config.maxBodyBytes;
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".ico": "image/x-icon"
};

const integrations = configuredIntegrations().map(item => ({ ...item,
  sourceStatus: "provider named in the public disclosure",
  localStatus: item.configured ? "configured" : "missing server environment values" }));

const rateLimits = new Map();
const placementBuilds = new Map();
function allowRequest(key, maximum, windowMs) {
  if (!config.production && (key.startsWith("build:") || key.startsWith("placement:"))) {
    return true;
  }
  const time = Date.now();
  const record = rateLimits.get(key);
  if (!record || time - record.started >= windowMs) { rateLimits.set(key, { started: time, count: 1 }); return true; }
  record.count += 1;
  return record.count <= maximum;
}

const sendJson = (response, status, body, headers = {}) => {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  response.end(JSON.stringify(body));
};

async function readJson(request) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > maxBodyBytes) {
      const error = new Error("Request body is too large.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (!total) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch {
    const error = new Error("Request body must be valid JSON.");
    error.status = 400;
    throw error;
  }
}

const hash = value => createHash("sha256").update(value).digest("hex");
const clientAddress = request => request.headers["x-forwarded-for"]?.split(",")[0]?.trim() || request.socket.remoteAddress || "unknown";

const authRequired = response => sendJson(response, 401, { error: "Sign in to continue." });
const validName = value => typeof value === "string" && value.trim().length > 0;
const intInRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

async function handleApi(request, response, url, session) {
  const parts = url.pathname.split("/").filter(Boolean).map(part => decodeURIComponent(part));
  const method = request.method || "GET";
  const account = session.user;

  if (method === "GET" && url.pathname === "/api/health") {
    return sendJson(response, 200, { ok: true, storage: "SQLite", auth: "OAuth", mode: config.production ? "production" : "development" });
  }
  if (method === "GET" && url.pathname === "/api/integrations") {
    return sendJson(response, 200, { mode: "env-configured", integrations });
  }
  if (method === "GET" && url.pathname === "/api/config") {
    return sendJson(response, 200, { allowDemoAuth: config.allowDemoAuth && !config.production,
      oauth: Object.fromEntries(Object.entries(config.oauth).map(([provider, credentials]) => [provider, Boolean(credentials.clientId && credentials.clientSecret)])),
      freeAccess: true,
      freeLimits: { builds: config.buildLimits.free.builds, monthlyHours: config.buildLimits.free.monthlyHours, courseHours: config.buildLimits.free.courseHours },
      email: Boolean(config.email.apiKey && config.email.from), supportEmail: config.publicSupportEmail,
      legalPolicies: config.legalPolicies });
  }
  if (method === "GET" && url.pathname === "/api/session") {
    return sendJson(response, 200, { authenticated: Boolean(account), user: account || null });
  }
  if (method === "POST" && url.pathname === "/api/auth/demo") {
    await readJson(request);
    if (config.production || !config.allowDemoAuth) return sendJson(response, 404, { error: "Demo sign-in is disabled." });
    const created = startDemoSession();
    return sendJson(response, 200, { authenticated: true, user: created.user }, {
      "Set-Cookie": sessionCookie(created.token)
    });
  }
  if (method === "POST" && url.pathname === "/api/auth/logout") {
    await readJson(request);
    deleteSession(session.token);
    return sendJson(response, 200, { authenticated: false }, {
      "Set-Cookie": clearedSessionCookie()
    });
  }
  if (method === "GET" && url.pathname === "/api/courses") {
    return sendJson(response, 200, { courses: listCourses(account?.id) });
  }
  if (method === "GET" && url.pathname === "/api/community/roadmaps") {
    return sendJson(response, 200, { roadmaps: listCommunityRoadmaps(account?.id) });
  }
  if (method === "GET" && parts.length === 5 && parts[1] === "courses" && parts[3] === "placement-tests" && parts[4] === "latest") {
    if (!account) return authRequired(response);
    const course = getCourse(parts[2], account.id);
    if (!course || !course.isEnrolled) return sendJson(response, 404, { error: "Enroll in this course before opening its placement test." });
    const attempt = getLatestPlacementAttempt(account.id, parts[2]);
    return sendJson(response, 200, { attempt: attempt ? {
      id: attempt.id, courseSlug: attempt.courseSlug, status: attempt.status,
      score: attempt.score, knownLessonCount: attempt.knownLessonCount
    } : null });
  }
  if (method === "GET" && parts.length === 4 && parts[1] === "courses" && parts[3] === "status") {
    const status = getCourseBuildStatus(parts[2]);
    return status ? sendJson(response, 200, status) : sendJson(response, 404, { error: "Course not found." });
  }
  if (method === "POST" && parts.length === 4 && parts[1] === "courses" && parts[3] === "prioritize-video") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    const videoId = String(body?.videoId || "").trim();
    if (!videoId) return sendJson(response, 400, { error: "videoId is required" });
    const ok = prioritizeVideoInJob(parts[2], videoId);
    return ok ? sendJson(response, 200, { prioritized: true, videoId }) : sendJson(response, 404, { error: "Course not found." });
  }
  if (method === "GET" && parts.length === 3 && parts[1] === "courses") {
    const course = getCourse(parts[2], account?.id);
    return course ? sendJson(response, 200, { course }) : sendJson(response, 404, { error: "Course not found." });
  }
  if (method === "POST" && parts.length === 4 && parts[1] === "courses" && parts[3] === "enroll") {
    if (!account) return authRequired(response);
    await readJson(request);
    const result = enroll(account.id, parts[2]);
    return result ? sendJson(response, result.alreadyEnrolled ? 200 : 201, result) : sendJson(response, 404, { error: "This course is not available to enroll in." });
  }
  if (method === "POST" && parts.length === 4 && parts[1] === "courses" && parts[3] === "placement-tests") {
    if (!account) return authRequired(response);
    await readJson(request);
    const course = getCourse(parts[2], account.id);
    if (!course || !course.isEnrolled) return sendJson(response, 403, { error: "Enroll in this course before taking its placement test." });
    const existing = getLatestPlacementAttempt(account.id, parts[2]);
    if (existing) return sendJson(response, 200, { attempt: existing, reused: true });
    const key = "start:" + account.id + ":" + parts[2];
    let build = placementBuilds.get(key);
    if (!build) {
      if (!allowRequest("placement:" + account.id, 10, 60 * 60 * 1000)) return sendJson(response, 429, { error: "Too many placement tests were started. Try again in an hour." });
      build = (async () => {
        const source = getPlacementSource(account.id, parts[2]);
        if (!source) return null;
        const questions = await generatePlacementQuestions(source);
        return createPlacementAttempt(account.id, parts[2], questions);
      })();
      placementBuilds.set(key, build);
    }
    let attempt;
    try { attempt = await build; }
    finally { if (placementBuilds.get(key) === build) placementBuilds.delete(key); }
    return attempt ? sendJson(response, 201, { attempt }) : sendJson(response, 404, { error: "Course not found." });
  }
  if (parts[1] === "placement-tests" && parts.length === 3 && method === "GET") {
    if (!account) return authRequired(response);
    const attempt = getPlacementAttempt(account.id, parts[2]);
    return attempt ? sendJson(response, 200, { attempt }) : sendJson(response, 404, { error: "Placement test not found." });
  }
  if (parts[1] === "placement-tests" && parts.length === 4 && method === "POST") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (parts[3] === "answer") {
      if (!intInRange(body.questionIndex, 0, 9) ||
          (body.answerIndex !== null && !intInRange(body.answerIndex, 0, 3))) {
        return sendJson(response, 400, { error: "Choose an answer or skip this question." });
      }
      const attempt = savePlacementAnswer(account.id, parts[2], body.questionIndex, body.answerIndex);
      return attempt ? sendJson(response, 200, { attempt }) : sendJson(response, 409, { error: "This question is no longer active. Reload the placement test." });
    }
    if (parts[3] === "retake") {
      const previous = getPlacementAttempt(account.id, parts[2]);
      if (!previous) return sendJson(response, 404, { error: "Placement test not found." });
      if (previous.status === "in_progress") return sendJson(response, 409, { error: "Finish or skip the current placement test before retaking it." });
      const key = "retake:" + account.id + ":" + previous.id;
      let build = placementBuilds.get(key);
      if (!build) {
        if (!allowRequest("placement-retake:" + account.id, 10, 60 * 60 * 1000)) return sendJson(response, 429, { error: "Too many placement retakes were started. Try again in an hour." });
        build = (async () => {
          const source = getPlacementSource(account.id, previous.courseSlug);
          if (!source) return null;
          const questions = await generatePlacementQuestions(source, { avoidQuestions: previous.questions.map(question => question.question) });
          return createPlacementAttempt(account.id, previous.courseSlug, questions);
        })();
        placementBuilds.set(key, build);
      }
      let attempt;
      try { attempt = await build; }
      finally { if (placementBuilds.get(key) === build) placementBuilds.delete(key); }
      return attempt ? sendJson(response, 201, { attempt }) : sendJson(response, 404, { error: "Course not found." });
    }
    if (parts[3] === "apply") {
      if (!Array.isArray(body.includedLessonNumbers) || body.includedLessonNumbers.length > 10000 ||
          body.includedLessonNumbers.some(number => !intInRange(number, 1, 10000))) {
        return sendJson(response, 400, { error: "Choose valid lessons for your plan." });
      }
      if (body.minutesPerDay !== undefined && body.minutesPerDay !== null && !intInRange(body.minutesPerDay, 5, 480)) {
        return sendJson(response, 400, { error: "Minutes per day must be a whole number from 5 to 480." });
      }
      const result = applyPlacementAttempt(account.id, parts[2], body.includedLessonNumbers, body.minutesPerDay ?? null);
      return result ? sendJson(response, 200, result) : sendJson(response, 409, { error: "Finish this placement test before saving your plan." });
    }
  }
  if (method === "POST" && parts.length === 4 && parts[1] === "courses" && parts[3] === "visibility") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (!["public", "private"].includes(body.visibility)) return sendJson(response, 400, { error: "Visibility must be public or private." });
    const inCommunity = body.inCommunity !== undefined ? Boolean(body.inCommunity) : (body.visibility === "private" ? false : null);
    const course = setCourseVisibility(account.id, parts[2], body.visibility, inCommunity);
    return course ? sendJson(response, 200, { course }) : sendJson(response, 404, { error: "Only a course you built can be updated." });
  }
  if (method === "POST" && parts.length === 4 && parts[1] === "courses" && parts[3] === "community") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    const course = setCourseCommunity(account.id, parts[2], Boolean(body.inCommunity));
    return course ? sendJson(response, 200, { course }) : sendJson(response, 404, { error: "Only a course you built can be updated." });
  }
  if (method === "DELETE" && parts.length === 3 && parts[1] === "courses") {
    if (!account) return authRequired(response);
    const success = deleteCourse(account.id, parts[2]);
    return success ? sendJson(response, 200, { ok: true, slug: parts[2] }) : sendJson(response, 404, { error: "Course not found or cannot be deleted." });
  }
  if (method === "DELETE" && parts.length === 4 && parts[1] === "courses" && parts[3] === "enroll") {
    if (!account) return authRequired(response);
    const success = unenrollCourse(account.id, parts[2]);
    return success ? sendJson(response, 200, { ok: true, unenrolled: true }) : sendJson(response, 404, { error: "Enrollment not found." });
  }
  if (method === "POST" && url.pathname === "/api/courses") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (!validName(body.url) || body.url.length > 2048) return sendJson(response, 400, { error: "Enter a YouTube video URL." });
    const parsed = parseYouTubeSource(body.url.trim());
    if (!parsed) return sendJson(response, 400, { error: "Use a YouTube video or playlist URL." });
    if (!config.youtube.apiKey) return sendJson(response, 503, { error: "Set YOUTUBE_API_KEY in .env to build courses." });
    if (!config.nvidia.apiKey) return sendJson(response, 503, { error: "Set NVIDIA_API_KEY in .env to generate course lessons and analyze videos without transcripts." });
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
    const creator = typeof body.creator === "string" ? body.creator.trim().slice(0, 100) : "";
    const minutesPerDay = body.minutesPerDay ?? account.dailyMinutes ?? config.defaultMinutesPerDay;
    if (!intInRange(minutesPerDay, 5, 480)) return sendJson(response, 400, { error: "Daily study time must be a whole number from 5 to 480." });
    if (body.takePlacementTest !== undefined && typeof body.takePlacementTest !== "boolean") return sendJson(response, 400, { error: "Choose whether to take the optional placement test." });
    const hourlyLimit = config.production ? 10 : 1000;
    if (!allowRequest("build:" + account.id, hourlyLimit, 60 * 60 * 1000)) return sendJson(response, 429, { error: "Build limit reached for this hour. Try again later." });
    const jobId = beginCourseBuild({ accountId: account.id, sourceUrl: parsed.canonicalUrl, parsed, title, creator, minutesPerDay });
    return sendJson(response, 202, { jobId, status: "queued", providerMode: "configured-providers" });
  }
  if (method === "GET" && parts.length === 3 && parts[1] === "generation-jobs") {
    if (!account) return authRequired(response);
    const job = getJob(parts[2], account.id);
    return job ? sendJson(response, 200, { job }) : sendJson(response, 404, { error: "Build job not found." });
  }
  if (method === "DELETE" && parts.length === 3 && parts[1] === "generation-jobs") {
    if (!account) return authRequired(response);
    const ok = deleteJob(parts[2], account.id);
    return ok ? sendJson(response, 200, { ok: true, deletedId: parts[2] }) : sendJson(response, 404, { error: "Build job not found." });
  }
  if (method === "GET" && parts.length === 2 && parts[1] === "roadmaps") {
    if (!account) return authRequired(response);
    return sendJson(response, 200, { roadmaps: listRoadmaps(account.id), enrolledRoadmaps: listEnrolledRoadmaps(account.id) });
  }
  if (method === "GET" && parts.length === 3 && parts[1] === "roadmaps") {
    const roadmap = getRoadmap(parts[2], account?.id);
    return roadmap ? sendJson(response, 200, { roadmap }) : sendJson(response, 404, { error: "Roadmap not found." });
  }
  if (method === "POST" && url.pathname === "/api/roadmaps") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (!validName(body.name) || body.name.trim().length > 100) return sendJson(response, 400, { error: "Roadmap name must be 1–100 characters." });
    return sendJson(response, 201, { roadmap: createRoadmap(account.id, body.name.trim()) });
  }
  if (parts[1] === "roadmaps" && parts.length === 4 && parts[3] === "enroll" && method === "POST") {
    if (!account) return authRequired(response);
    await readJson(request);
    const result = enrollRoadmap(account.id, parts[2]);
    return result ? sendJson(response, result.alreadyEnrolled ? 200 : 201, result) : sendJson(response, 404, { error: "This public roadmap is no longer available." });
  }
  if (parts[1] === "roadmaps" && parts.length === 3 && method === "PUT") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (!validName(body.name) || body.name.trim().length > 100) return sendJson(response, 400, { error: "Roadmap name must be 1–100 characters." });
    const current = getRoadmap(parts[2], account.id);
    if (!current) return sendJson(response, 404, { error: "Roadmap not found." });
    const stages = current.stages.map(stage => ({ title: stage.title, courseSlugs: stage.courses.map(course => course.slug) }));
    const roadmap = setRoadmapStages(account.id, parts[2], stages, body.name.trim());
    return roadmap ? sendJson(response, 200, { roadmap }) : sendJson(response, 404, { error: "Roadmap not found." });
  }
  if (parts[1] === "roadmaps" && parts.length === 4 && parts[3] === "visibility" && method === "POST") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (!["public", "private"].includes(body.visibility)) return sendJson(response, 400, { error: "Visibility must be public or private." });
    const roadmap = setRoadmapVisibility(account.id, parts[2], body.visibility);
    return roadmap ? sendJson(response, 200, { roadmap }) : sendJson(response, 404, { error: "Roadmap not found." });
  }
  if (parts[1] === "roadmaps" && parts.length === 4 && parts[3] === "courses" && method === "PUT") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    let stages = body.stages;
    if (!Array.isArray(stages) && Array.isArray(body.courseSlugs)) stages = [{ title: "Stage 1", courseSlugs: body.courseSlugs }];
    if (!Array.isArray(stages) || !stages.length || stages.length > 20 || stages.some(stage =>
      !stage || typeof stage.title !== "string" || stage.title.trim().length > 100 || !Array.isArray(stage.courseSlugs) || stage.courseSlugs.length > 100 || stage.courseSlugs.some(slug => typeof slug !== "string"))) {
      return sendJson(response, 400, { error: "Provide up to 20 stages with an ordered list of courses in each." });
    }
    const allSlugs = stages.flatMap(stage => stage.courseSlugs);
    if (allSlugs.length > 100 || new Set(allSlugs).size !== allSlugs.length) return sendJson(response, 400, { error: "Roadmaps can contain up to 100 unique courses." });
    const roadmap = setRoadmapStages(account.id, parts[2], stages);
    return roadmap ? sendJson(response, 200, { roadmap }) : sendJson(response, 404, { error: "Roadmap not found." });
  }
  if (parts[1] === "roadmaps" && parts.length === 3 && method === "DELETE") {
    if (!account) return authRequired(response);
    await readJson(request);
    return deleteRoadmap(account.id, parts[2])
      ? sendJson(response, 200, { deleted: true })
      : sendJson(response, 404, { error: "Roadmap not found." });
  }
  if (method === "GET" && url.pathname === "/api/dashboard") {
    if (!account) return authRequired(response);
    return sendJson(response, 200, { ...dashboard(account.id), buildUsage: getBuildUsage(account.id, config.buildLimits) });
  }
  if (method === "GET" && url.pathname === "/api/account/export") {
    if (!account) return authRequired(response);
    return sendJson(response, 200, { exportedAt: new Date().toISOString(), ...exportAccountData(account.id) },
      { "Content-Disposition": "attachment; filename=courseit-account-data.json" });
  }
  if (method === "DELETE" && url.pathname === "/api/account") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    const deletionReasons = ["not_using", "found_alternative", "technical_issues", "privacy", "too_many_emails", "other"];
    if (!deletionReasons.includes(body.reasonCode)) return sendJson(response, 400, { error: "Choose a reason before deleting your account." });
    if (hasActiveBuilds(account.id)) return sendJson(response, 409, { error: "Wait for your queued or running course builds to finish before deleting this account." });
    const removed = deleteAccount(account.id, body.reasonCode);
    return sendJson(response, removed ? 200 : 404, { deleted: removed }, { "Set-Cookie": clearedSessionCookie() });
  }
  if (method === "PUT" && url.pathname === "/api/account/preferences") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (body.dailyMinutes !== undefined && !intInRange(body.dailyMinutes, 5, 480)) return sendJson(response, 400, { error: "Daily learning time must be a whole number from 5 to 480." });
    if (body.emailAnnouncements !== undefined && typeof body.emailAnnouncements !== "boolean") return sendJson(response, 400, { error: "Email announcement preference must be true or false." });
    if (body.dailyMinutes === undefined && body.emailAnnouncements === undefined) return sendJson(response, 400, { error: "Choose a setting to update." });
    const updated = updateAccountPreferences(account.id, {
      dailyMinutes: body.dailyMinutes,
      emailAnnouncements: body.emailAnnouncements,
      syncCourses: body.syncCourses !== false
    });
    return updated ? sendJson(response, 200, { account: updated }) : sendJson(response, 404, { error: "Account not found." });
  }
  if (method === "GET" && url.pathname === "/api/avatars/presets") {
    return sendJson(response, 200, {
      presets: PRESET_ARCHETYPES.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        kicker: p.kicker,
        src: resolveAvatarSrc("preset:" + p.id)
      }))
    });
  }
  if (method === "POST" && url.pathname === "/api/account/avatar") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    let avatarVal = null;
    if (typeof body.presetId === "string" && body.presetId.trim()) {
      const pid = body.presetId.trim();
      if (!PRESET_ARCHETYPES.some(p => p.id === pid)) {
        return sendJson(response, 400, { error: "Unknown archetype preset." });
      }
      avatarVal = "preset:" + pid;
    } else if (typeof body.seed === "string" && body.seed.trim()) {
      const s = body.seed.trim().slice(0, 32);
      avatarVal = "seed:" + s;
    } else if (typeof body.monogram === "string" && body.monogram.trim()) {
      const m = body.monogram.trim().slice(0, 2).toUpperCase();
      avatarVal = "monogram:" + m;
    } else if (typeof body.customUrl === "string" && body.customUrl.trim()) {
      const u = body.customUrl.trim();
      if (u.length > 65536) return sendJson(response, 400, { error: "Custom image payload is too large (max 64KB)." });
      const isHttps = u.startsWith("https://") || u.startsWith("http://");
      const isSafeRaster = /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(u);
      if (!isHttps && !isSafeRaster) {
        return sendJson(response, 400, { error: "Custom photo must be an HTTP(S) URL or a PNG/JPEG/WebP image." });
      }
      avatarVal = u;
    } else if (body.roll === true) {
      const rollSeed = randomBytes(4).toString("hex");
      avatarVal = "seed:" + rollSeed;
    } else {
      return sendJson(response, 400, { error: "Choose a preset, roll an avatar, or provide a photo URL." });
    }

    const updated = updateAccountAvatar(account.id, avatarVal);
    return updated ? sendJson(response, 200, { user: updated }) : sendJson(response, 404, { error: "Account not found." });
  }
  if (method === "POST" && url.pathname === "/api/account/email") {
    if (!account) return authRequired(response);
    if (!allowRequest("email-verification:" + account.id, 3, 60 * 60 * 1000)) return sendJson(response, 429, { error: "Too many verification requests. Try again later." });
    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(response, 400, { error: "Enter a valid email address." });
    if (!config.email.apiKey || !config.email.from) return sendJson(response, 503, { error: "Email delivery is not configured. Add RESEND_API_KEY and RESEND_FROM_EMAIL to the server .env file." });
    const pending = setPendingEmail(account.id, email);
    if (!pending) return sendJson(response, 409, { error: "That email address is already linked to another account." });
    const token = randomBytes(32).toString("base64url");
    saveEmailVerification({ accountId: account.id, email: pending, tokenHash: hash(token) });
    try {
      const url = config.appBaseUrl + "/auth/verify-email?token=" + encodeURIComponent(token);
      await sendEmail({ to: email, subject: "Verify your CourseIt email",
        html: "<p>Confirm this email address for CourseIt.</p><p><a href=\"" + url + "\">Verify email address</a></p><p>This link expires in 30 minutes.</p>",
        text: "Verify your CourseIt email: " + url, idempotencyKey: "email-verification/" + account.id + "/" + hash(token).slice(0, 12) });
    } catch (error) { return sendJson(response, 503, { error: "Email verification could not be sent: " + error.message }); }
    return sendJson(response, 202, { verificationSent: true });
  }
  if (method === "GET" && url.pathname === "/api/inbox") {
    if (!account) return authRequired(response);
    return sendJson(response, 200, { items: listJobs(account.id) });
  }
  if (method === "POST" && url.pathname === "/api/inbox/clear-failed") {
    if (!account) return authRequired(response);
    const clearedCount = clearFailedJobs(account.id);
    return sendJson(response, 200, { ok: true, clearedCount });
  }
  if (method === "GET" && url.pathname === "/api/notes") {
    if (!account) return authRequired(response);
    return sendJson(response, 200, { notes: listAllNotes(account.id) });
  }
  if (method === "POST" && url.pathname === "/api/progress") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (body.watchedSeconds !== undefined && !intInRange(body.watchedSeconds, 0, 21600)) return sendJson(response, 400, { error: "Watched time must be a whole number of seconds." });
    const hasActivity = typeof body.videoCompleted === "boolean" || typeof body.quizCompleted === "boolean" || body.watchedSeconds !== undefined;
    const status = body.status || (hasActivity ? null : "completed");
    if (!validName(body.courseSlug) || !intInRange(body.lessonNumber, 1, 10000)) return sendJson(response, 400, { error: "Choose a valid course lesson." });
    if (status !== null && !["completed", "skipped"].includes(status)) return sendJson(response, 400, { error: "Progress must be completed or skipped." });
    if (body.score !== undefined && body.score !== null && (typeof body.score !== "number" || !Number.isFinite(body.score) || body.score < 0 || body.score > 100)) return sendJson(response, 400, { error: "Score must be between 0 and 100." });
    let progress = null;
    if (hasActivity) progress = saveLessonActivity(account.id, body.courseSlug, body.lessonNumber, body);
    if (status === "completed") {
      saveLessonActivity(account.id, body.courseSlug, body.lessonNumber, { videoCompleted: true, quizCompleted: true });
      progress = saveProgress(account.id, body.courseSlug, body.lessonNumber, status, body.score ?? null);
    } else if (status === "skipped") progress = saveProgress(account.id, body.courseSlug, body.lessonNumber, status, body.score ?? null);
    return progress ? sendJson(response, 200, { progress }) : sendJson(response, 404, { error: "Lesson not found." });
  }
  if (method === "POST" && url.pathname === "/api/placement") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (!validName(body.courseSlug) || !Array.isArray(body.knownLessonNumbers) || body.knownLessonNumbers.length > 500 || body.knownLessonNumbers.some(number => !intInRange(number, 1, 10000))) return sendJson(response, 400, { error: "Select valid lesson numbers." });
    const saved = [...new Set(body.knownLessonNumbers)]
      .map(number => saveProgress(account.id, body.courseSlug, number, "skipped", null)).filter(Boolean);
    return sendJson(response, 200, { skipped: saved.length, progress: saved, mode: "local-self-assessment" });
  }
  if (parts[1] === "courses" && parts.length === 4 && parts[3] === "enroll" && method === "POST") {
    if (!account) return authRequired(response);
    await readJson(request);
    const enrollment = enroll(account.id, parts[2]);
    return enrollment ? sendJson(response, 201, { enrollment }) : sendJson(response, 404, { error: "Course not found." });
  }
  if (parts[1] === "courses" && parts.length === 4 && parts[3] === "plan" && method === "PUT") {
    if (!account) return authRequired(response);
    const body = await readJson(request);
    if (body.minutesPerDay === "inherit" || body.minutesPerDay === null) {
      const plan = savePlan(account.id, parts[2], null);
      return plan ? sendJson(response, 200, { plan }) : sendJson(response, 404, { error: "Course not found." });
    }
    if (!intInRange(body.minutesPerDay, 5, 480)) return sendJson(response, 400, { error: "Minutes per day must be a whole number from 5 to 480." });
    const plan = savePlan(account.id, parts[2], body.minutesPerDay);
    return plan ? sendJson(response, 200, { plan }) : sendJson(response, 404, { error: "Course not found." });
  }
  if (parts[1] === "courses" && parts.length >= 5 && parts[3] === "lessons") {
    if (!account) return authRequired(response);
    const slug = parts[2];
    const number = Number(parts[4]);
    if (!Number.isInteger(number) || number < 1) return sendJson(response, 400, { error: "Invalid lesson number." });
    if (parts.length === 5 && method === "GET") {
      const lesson = getLesson(slug, number, account.id);
      return lesson ? sendJson(response, 200, { lesson, progress: getProgress(account.id, slug).find(row => row.lessonNumber === number) || null }) : sendJson(response, 404, { error: "Lesson not found." });
    }
    if (parts.length === 6 && parts[5] === "notes" && method === "GET") {
      const notes = listNotes(account.id, slug, number);
      return notes ? sendJson(response, 200, { notes }) : sendJson(response, 404, { error: "Lesson not found." });
    }
    if (parts.length === 6 && parts[5] === "notes" && method === "POST") {
      const body = await readJson(request);
      if (!validName(body.body) || body.body.trim().length > 2000) return sendJson(response, 400, { error: "Note must be 1–2,000 characters." });
      const videoSecond = Number.isInteger(body.videoSecond) ? Math.max(0, Math.min(body.videoSecond, 86400)) : 0;
      const note = createNote(account.id, slug, number, body.body.trim(), videoSecond);
      return note ? sendJson(response, 201, { note }) : sendJson(response, 404, { error: "Lesson not found." });
    }
    if (parts.length === 6 && parts[5] === "quiz-attempts" && method === "POST") {
      const body = await readJson(request);
      const answers = Array.isArray(body.answers) ? body.answers : typeof body.answer === "string" ? [body.answer] : null;
      if (!answers?.length || answers.length > 10 || answers.some(answer => !(Number.isInteger(answer) || (typeof answer === "string" && /^\d+$/.test(answer))) || Number(answer) < 0 || Number(answer) > 20)) {
        return sendJson(response, 400, { error: "Choose an answer for every quiz question." });
      }
      if (body.questionIndex !== undefined && !intInRange(body.questionIndex, 0, 9)) return sendJson(response, 400, { error: "Choose a valid quiz question." });
      const attempt = saveQuizAttempt(account.id, slug, number, answers, body.questionIndex ?? null);
      return attempt ? sendJson(response, 201, { attempt }) : sendJson(response, 404, { error: "Lesson not found." });
    }
  }
  if (parts[1] === "notes" && parts.length === 3 && method === "DELETE") {
    if (!account) return authRequired(response);
    await readJson(request);
    return deleteNote(account.id, parts[2])
      ? sendJson(response, 200, { deleted: true })
      : sendJson(response, 404, { error: "Note not found." });
  }
  return sendJson(response, 404, { error: "API route not found." });
}

function isProtectedRoute(pathname) {
  const normalized = (pathname || "").replace(/\/+$/, "") || "/";
  return ["/new", "/dashboard", "/my-courses", "/roadmaps", "/notes", "/inbox", "/settings", "/profile"].includes(normalized) ||
    /^\/build\/[^/]+\/?$/.test(normalized) ||
    /^\/build\/[^/]+\/test\/?$/.test(normalized) ||
    /^\/courses\/[^/]+\/\d+\/?$/.test(normalized);
}

function routeExists(pathname) {
  const normalized = (pathname || "").replace(/\/+$/, "") || "/";
  return normalized === "/" ||
    ["/login", "/pricing", "/about", "/privacy", "/terms", "/new", "/dashboard", "/my-courses", "/roadmaps", "/notes", "/inbox", "/settings", "/profile", "/community"].includes(normalized) ||
    /^\/roadmaps\/[^/]+\/?$/.test(normalized) ||
    /^\/courses\/[^/]+\/?$/.test(normalized) ||
    /^\/build\/[^/]+\/?$/.test(normalized) ||
    /^\/build\/[^/]+\/test\/?$/.test(normalized) ||
    /^\/courses\/[^/]+\/\d+\/?$/.test(normalized);
}

const server = http.createServer(async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.setHeader("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data:; connect-src 'self' https:; frame-src https://www.youtube-nocookie.com https://www.youtube.com; form-action 'self' https://accounts.google.com https://github.com https://x.com");
  let url;
  try {
    url = new URL(request.url || "/", "http://" + (request.headers.host || (host + ":" + port)));
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  const session = sessionForRequest(request);
  const oauthStart = url.pathname.match(/^\/auth\/(google|github|x)$/);
  if (request.method === "GET" && oauthStart) {
    const provider = oauthStart[1];
    if (!allowRequest("oauth:" + clientAddress(request), 12, 15 * 60 * 1000)) {
      response.writeHead(429, { "Content-Type": "text/plain; charset=utf-8" }); response.end("Too many sign-in attempts. Try again shortly."); return;
    }
    try {
      response.writeHead(302, { Location: startOAuth(provider, url.searchParams.get("returnTo")), "Cache-Control": "no-store" });
      response.end();
    } catch (error) {
      const destination = "/login?authError=" + encodeURIComponent(error.status === 503 ? "provider-not-configured" : "provider-error");
      response.writeHead(302, { Location: destination, "Cache-Control": "no-store" }); response.end();
    }
    return;
  }
  const oauthCallback = url.pathname.match(/^\/auth\/(google|github|x)\/callback$/);
  if (request.method === "GET" && oauthCallback) {
    const provider = oauthCallback[1];
    try {
      const login = await finishOAuth(provider, { code: url.searchParams.get("code"), state: url.searchParams.get("state"), providerError: url.searchParams.get("error") });
      response.writeHead(302, { Location: safeReturnTo(login.returnTo), "Set-Cookie": sessionCookie(login.token), "Cache-Control": "no-store" });
      response.end();
    } catch (error) {
      console.error("OAuth callback failed:", provider, error.message);
      response.writeHead(302, { Location: "/login?authError=" + encodeURIComponent(error.status === 401 ? "cancelled" : "callback-failed"), "Cache-Control": "no-store" });
      response.end();
    }
    return;
  }
  if (request.method === "GET" && url.pathname === "/auth/verify-email") {
    const token = url.searchParams.get("token") || "";
    const verified = token ? consumeEmailVerification(hash(token)) : null;
    response.writeHead(302, { Location: verified ? "/settings?email=verified" : "/settings?email=expired", "Cache-Control": "no-store" });
    response.end();
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    const unsafeMethod = !["GET", "HEAD", "OPTIONS"].includes(request.method || "GET");
    const origin = request.headers.origin;
    if (unsafeMethod && origin) {
      let expectedOrigin = "";
      try { expectedOrigin = new URL(config.appBaseUrl).origin; } catch {}
      if (origin !== expectedOrigin) return sendJson(response, 403, { error: "Cross-origin request denied." });
    }
    try {
      await handleApi(request, response, url, session);
    } catch (error) {
      sendJson(response, error.status || 500, { error: error.status ? error.message : "Local API request failed." });
    }
    return;
  }

  if (isProtectedRoute(url.pathname) && !session.user) {
    const callback = url.pathname + url.search;
    response.writeHead(302, { Location: "/login?callbackUrl=" + encodeURIComponent(callback), "Cache-Control": "no-store" });
    response.end();
    return;
  }

  if (routeExists(url.pathname)) {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    fs.createReadStream(path.join(publicRoot, "index.html")).pipe(response);
    return;
  }

  let decoded;
  try { decoded = decodeURIComponent(url.pathname); }
  catch {
    response.writeHead(400);
    response.end("Bad path");
    return;
  }
  const filePath = path.resolve(publicRoot, "." + decoded);
  if (!filePath.startsWith(publicRoot + path.sep)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile()) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": mime[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    fs.createReadStream(filePath).pipe(response);
  });
});

server.on("error", error => {
  if (error.code === "EADDRINUSE") {
    console.error("Port " + port + " is already in use. Keep the existing app open, stop its process, or set PORT to a free port.");
  } else {
    console.error("CourseIt server failed to start:", error.message);
  }
  try { db.close(); } catch {}
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log("CourseIt app listening at " + config.appBaseUrl);
  console.log("SQLite database: " + (path.isAbsolute(config.dbPath) ? config.dbPath : path.resolve(root, config.dbPath)));
  console.log("Configured integrations: " + integrations.filter(item => item.configured).map(item => item.name).join(", ") + (integrations.some(item => item.configured) ? "" : "none"));
  resumeCourseBuilds();
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => {
    try { db.close(); } catch {}
    process.exit(0);
  }));
}
