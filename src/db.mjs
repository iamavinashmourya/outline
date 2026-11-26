import fs from "node:fs";
import path from "node:path";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { config } from "./config.mjs";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configuredDbPath = path.isAbsolute(config.dbPath) ? config.dbPath : path.resolve(appRoot, config.dbPath);
fs.mkdirSync(path.dirname(configuredDbPath), { recursive: true });

export const db = new DatabaseSync(configuredDbPath);
db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000; PRAGMA cache_size = -64000; PRAGMA temp_store = MEMORY;");
db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    auth_mode TEXT NOT NULL DEFAULT 'local-demo',
    contact_email TEXT,
    email_verified INTEGER NOT NULL DEFAULT 0,
    avatar_url TEXT,
    daily_minutes INTEGER NOT NULL DEFAULT ${config.defaultMinutesPerDay},
    email_announcements INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS account_deletion_feedback (
    id TEXT PRIMARY KEY,
    reason_code TEXT NOT NULL CHECK(reason_code IN ('not_using', 'found_alternative', 'technical_issues', 'privacy', 'too_many_emails', 'other')),
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    owner_id TEXT REFERENCES accounts(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    creator TEXT NOT NULL,
    duration TEXT NOT NULL,
    lesson_count INTEGER NOT NULL,
    plan_days INTEGER NOT NULL,
    minutes_per_day INTEGER NOT NULL,
    first_day_count INTEGER NOT NULL,
    first_day_duration TEXT NOT NULL,
    learners INTEGER NOT NULL DEFAULT 0,
    video_id TEXT,
    source_kind TEXT NOT NULL DEFAULT 'video',
    source_url TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL DEFAULT '',
    thumbnail_url TEXT,
    placement_json TEXT NOT NULL DEFAULT '[]',
    further_reading_json TEXT NOT NULL DEFAULT '[]',
    visibility TEXT NOT NULL DEFAULT 'private',
    origin TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    number INTEGER NOT NULL,
    day_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    duration TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    video_id TEXT,
    start_second INTEGER NOT NULL DEFAULT 0,
    end_second INTEGER NOT NULL DEFAULT 0,
    content_markdown TEXT NOT NULL DEFAULT '',
    quiz_json TEXT NOT NULL DEFAULT '{}',
    generated_placeholder INTEGER NOT NULL DEFAULT 0,
    UNIQUE(course_id, number)
  );
  CREATE TABLE IF NOT EXISTS course_videos (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    video_id TEXT NOT NULL,
    title TEXT NOT NULL,
    creator TEXT NOT NULL DEFAULT '',
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    source_url TEXT NOT NULL,
    thumbnail_url TEXT,
    UNIQUE(course_id, video_id),
    UNIQUE(course_id, position)
  );
  CREATE TABLE IF NOT EXISTS study_plans (
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    minutes_per_day INTEGER NOT NULL,
    plan_days INTEGER NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY(account_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS enrollments (
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at TEXT NOT NULL,
    PRIMARY KEY(account_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS progress (
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK(status IN ('completed', 'skipped')),
    score REAL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY(account_id, lesson_id)
  );
  CREATE TABLE IF NOT EXISTS lesson_activity (
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    video_completed INTEGER NOT NULL DEFAULT 0,
    quiz_completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY(account_id, lesson_id)
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    video_second INTEGER NOT NULL DEFAULT 0,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    answer TEXT NOT NULL,
    is_correct INTEGER NOT NULL,
    score REAL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS learning_events (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK(kind IN ('watch', 'quiz', 'lesson_complete', 'note')),
    seconds INTEGER NOT NULL DEFAULT 0,
    score REAL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS learning_events_account_time
    ON learning_events(account_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS placement_attempts (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    questions_json TEXT NOT NULL,
    answers_json TEXT NOT NULL DEFAULT '[]',
    current_index INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK(status IN ('in_progress', 'completed', 'skipped', 'applied')),
    included_lessons_json TEXT NOT NULL DEFAULT 'null',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS placement_attempts_account_course
    ON placement_attempts(account_id, course_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS generation_jobs (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
    source_url TEXT NOT NULL,
    status TEXT NOT NULL,
    provider_mode TEXT NOT NULL,
    steps_json TEXT NOT NULL,
    error TEXT,
    source_seconds INTEGER NOT NULL DEFAULT 0,
    minutes_per_day INTEGER NOT NULL DEFAULT ${config.defaultMinutesPerDay},
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS roadmaps (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    visibility TEXT NOT NULL DEFAULT 'private',
    stages_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS roadmap_courses (
    roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    stage_number INTEGER NOT NULL DEFAULT 1,
    position INTEGER NOT NULL,
    PRIMARY KEY(roadmap_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS roadmap_enrollments (
    roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    enrolled_at TEXT NOT NULL,
    PRIMARY KEY(roadmap_id, account_id)
  );
  CREATE INDEX IF NOT EXISTS roadmap_enrollments_account ON roadmap_enrollments(account_id, enrolled_at DESC);
  CREATE TABLE IF NOT EXISTS oauth_identities (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    provider_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(provider, provider_user_id)
  );
  CREATE TABLE IF NOT EXISTS oauth_transactions (
    state_hash TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    code_verifier TEXT NOT NULL,
    return_to TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS email_verifications (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS support_messages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    category TEXT NOT NULL,
    message TEXT NOT NULL,
    user_id TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    count INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);
  CREATE INDEX IF NOT EXISTS progress_account_course ON progress(account_id, course_id);
  CREATE INDEX IF NOT EXISTS progress_course ON progress(course_id);
  CREATE INDEX IF NOT EXISTS notes_course ON notes(course_id);
  CREATE INDEX IF NOT EXISTS courses_owner_visibility ON courses(owner_id, visibility);
`);

function ensureColumn(table, name, definition) {
  if (!/^[a-zA-Z0-9_]+$/.test(table) || !/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid table or column identifier: ${table}.${name}`);
  }
  if (!/^[a-zA-Z0-9_ ()'",\-[\]{}]+$/.test(definition)) {
    throw new Error(`Invalid column definition: ${definition}`);
  }
  const columns = db.prepare("PRAGMA table_info(" + table + ")").all().map(column => column.name);
  if (!columns.includes(name)) db.exec("ALTER TABLE " + table + " ADD COLUMN " + name + " " + definition);
}

ensureColumn("courses", "source_kind", "TEXT NOT NULL DEFAULT 'video'");
ensureColumn("courses", "description", "TEXT NOT NULL DEFAULT ''");
ensureColumn("courses", "duration_seconds", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("courses", "thumbnail_url", "TEXT");
ensureColumn("courses", "placement_json", "TEXT NOT NULL DEFAULT '[]'");
ensureColumn("courses", "further_reading_json", "TEXT NOT NULL DEFAULT '[]'");
ensureColumn("generation_jobs", "source_meta_json", "TEXT");
ensureColumn("lessons", "video_id", "TEXT");
ensureColumn("lessons", "start_second", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("lessons", "end_second", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("lessons", "content_markdown", "TEXT NOT NULL DEFAULT ''");
ensureColumn("lessons", "quiz_json", "TEXT NOT NULL DEFAULT '{}'");
ensureColumn("accounts", "contact_email", "TEXT");
ensureColumn("accounts", "email_verified", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("accounts", "avatar_url", "TEXT");
ensureColumn("accounts", "daily_minutes", "INTEGER NOT NULL DEFAULT " + Math.round(config.defaultMinutesPerDay));
ensureColumn("accounts", "email_announcements", "INTEGER NOT NULL DEFAULT 1");
ensureColumn("generation_jobs", "source_seconds", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("generation_jobs", "minutes_per_day", "INTEGER NOT NULL DEFAULT " + Math.round(config.defaultMinutesPerDay));
ensureColumn("quiz_attempts", "score", "REAL");
ensureColumn("roadmaps", "visibility", "TEXT NOT NULL DEFAULT 'private'");
ensureColumn("roadmaps", "stages_json", "TEXT NOT NULL DEFAULT '[]'");
ensureColumn("roadmap_courses", "stage_number", "INTEGER NOT NULL DEFAULT 1");
ensureColumn("courses", "in_community", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("courses", "build_status", "TEXT NOT NULL DEFAULT 'completed'");
ensureColumn("courses", "completed_lessons_count", "INTEGER NOT NULL DEFAULT 0");
ensureColumn("lessons", "synthesis_state", "TEXT NOT NULL DEFAULT 'completed'");
ensureColumn("generation_jobs", "checkpoint_json", "TEXT NOT NULL DEFAULT '{}'");
ensureColumn("generation_jobs", "priority_video_id", "TEXT");
ensureColumn("generation_jobs", "course_id", "TEXT");

db.exec("CREATE INDEX IF NOT EXISTS idx_lessons_course_video ON lessons(course_id, video_id);");
db.exec("CREATE INDEX IF NOT EXISTS idx_generation_jobs_course ON generation_jobs(course_id);");
db.exec("UPDATE courses SET in_community=1 WHERE origin='captured-public'");
// Self-heal any mismatched lesson boundaries from legacy scaffolds so player seek and duration match
try {
  const mismatched = db.prepare(`
    SELECT l.id, l.start_second, l.end_second, l.duration_seconds
    FROM lessons l
    WHERE l.duration_seconds != (l.end_second - l.start_second)
  `).all();
  if (mismatched.length > 0) {
    const repairStmt = db.prepare("UPDATE lessons SET end_second = ?, duration_seconds = ?, duration = ? WHERE id = ?");
    for (const row of mismatched) {
      const start = Math.max(0, row.start_second || 0);
      let end = Math.max(start, row.end_second || 0);
      let dur = Math.max(30, row.duration_seconds || (end - start) || 300);
      if (end <= start || end < start + dur) {
        end = start + dur;
      } else if (end - start > dur) {
        dur = end - start;
      }
      const totalMinutes = Math.max(1, Math.round(dur / 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      const formattedDur = hours ? hours + "h " + minutes + "m" : minutes + "m";
      repairStmt.run(end, dur, formattedDur, row.id);
    }
  }
} catch (e) {
  console.warn("Lesson duration migration notice:", e.message);
}
// Preserve learning access for accounts that started public courses before enrollment was explicit.
db.exec(`INSERT OR IGNORE INTO enrollments(account_id, course_id, enrolled_at)
  SELECT account_id, course_id, MIN(occurred_at) FROM (
    SELECT account_id, course_id, updated_at AS occurred_at FROM progress
    UNION ALL SELECT account_id, course_id, updated_at FROM lesson_activity
    UNION ALL SELECT account_id, course_id, created_at FROM learning_events
    UNION ALL SELECT account_id, course_id, created_at FROM notes
    UNION ALL SELECT account_id, course_id, created_at FROM quiz_attempts
    UNION ALL SELECT account_id, course_id, created_at FROM placement_attempts
  ) GROUP BY account_id, course_id`);
for (const roadmap of db.prepare("SELECT id, stages_json FROM roadmaps").all()) {
  let stages = [];
  try { stages = JSON.parse(roadmap.stages_json || "[]"); } catch {}
  if (!Array.isArray(stages) || !stages.length) {
    db.prepare("UPDATE roadmaps SET stages_json='[{\"number\":1,\"title\":\"Stage 1\"}]' WHERE id=?").run(roadmap.id);
  }
}

const now = () => new Date().toISOString();
function recordLearningEvent(accountId, courseId, lessonId, kind, seconds = 0, score = null, createdAt = now()) {
  db.prepare(`INSERT INTO learning_events(id, account_id, course_id, lesson_id, kind, seconds, score, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(randomUUID(), accountId, courseId, lessonId, kind, Math.max(0, Math.floor(Number(seconds) || 0)), score, createdAt);
}
const hashToken = token => createHmac("sha256", config.sessionSecret).update(token).digest("hex");
const seededCourses = JSON.parse(fs.readFileSync(path.join(appRoot, "public", "courses.json"), "utf8"));

function durationSeconds(value) {
  const hours = Number(value.match(/(\d+)h/)?.[1] || 0);
  const minutes = Number(value.match(/(\d+)m/)?.[1] || 0);
  return hours * 3600 + minutes * 60;
}

function seedCapturedCourses() {
  const addCourse = db.prepare(`
    INSERT INTO courses(id, slug, title, creator, duration, lesson_count, plan_days,
      minutes_per_day, first_day_count, first_day_duration, learners, video_id,
      source_url, visibility, origin, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 'captured-public', ?)
    ON CONFLICT(slug) DO UPDATE SET
      title=excluded.title, creator=excluded.creator, duration=excluded.duration,
      lesson_count=excluded.lesson_count, plan_days=excluded.plan_days,
      minutes_per_day=excluded.minutes_per_day, first_day_count=excluded.first_day_count,
      first_day_duration=excluded.first_day_duration, learners=excluded.learners,
      video_id=excluded.video_id, source_url=excluded.source_url
    WHERE courses.origin='captured-public'
  `);
  const addLesson = db.prepare(`
    INSERT OR IGNORE INTO lessons(id, course_id, number, day_number, title, summary, duration, duration_seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN");
  try {
    for (const course of seededCourses) {
      addCourse.run(
        course.slug, course.slug, course.title, course.creator, course.duration,
        course.lessonCount, course.planDays, course.minutesPerDay, course.firstDayCount,
        course.firstDayDuration, course.learners, course.videoId,
        "https://www.youtube.com/watch?v=" + course.videoId, now()
      );
      for (const [dayNumber, lessons] of Object.entries(course.lessonsByDay || {})) {
        for (const lesson of lessons) {
          addLesson.run(
            course.slug + ":" + lesson.number, course.slug, lesson.number,
            Number(dayNumber), lesson.title, lesson.summary, lesson.duration,
            durationSeconds(lesson.duration)
          );
        }
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

if (process.env.SEED_DEMO_COURSES === "true") {
  seedCapturedCourses();
}

export { seedCapturedCourses };

export function createDemoSession() {
  const createdAt = now();
  const hex = randomBytes(8).toString("hex");
  const accountId = "demo-" + hex;
  const email = `demo-learner-${hex}@example.local`;
  db.prepare(`INSERT INTO accounts(id, display_name, email, auth_mode, created_at)
      VALUES (?, 'Demo Learner', ?, 'local-demo', ?)`).run(accountId, email, createdAt);
  return createSession(accountId);
}

function getAccount(id) {
  const row = db.prepare("SELECT id, display_name, email, contact_email, email_verified, avatar_url, auth_mode, daily_minutes, email_announcements, created_at FROM accounts WHERE id=?").get(id);
  const email = row?.contact_email || (row?.email.endsWith(".invalid") ? "" : row?.email);
  const fallbackAvatar = row?.avatar_url || (row?.id ? ("seed:" + row.id.slice(0, 8)) : null);
  return row ? { id: row.id, displayName: row.display_name, email, emailVerified: Boolean(row.email_verified), avatarUrl: fallbackAvatar, authMode: row.auth_mode, dailyMinutes: row.daily_minutes, emailAnnouncements: Boolean(row.email_announcements), createdAt: row.created_at } : null;
}

export function createSession(accountId) {
  const createdAt = now();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionDays * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO sessions(token_hash, account_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .run(hashToken(token), accountId, expiresAt, createdAt);
  return { token, user: getAccount(accountId) };
}

export function findOrCreateOAuthAccount({ provider, providerUserId, displayName, email = "", emailVerified = false, avatarUrl = null }) {
  const time = now();
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  db.exec("BEGIN");
  try {
    let identity = db.prepare("SELECT account_id FROM oauth_identities WHERE provider=? AND provider_user_id=?")
      .get(provider, String(providerUserId));
    let accountId = identity?.account_id;
    if (!accountId) {
      let account = null;
      if (normalizedEmail && emailVerified) {
        account = db.prepare("SELECT id FROM accounts WHERE LOWER(email)=? OR LOWER(contact_email)=? LIMIT 1")
          .get(normalizedEmail, normalizedEmail);
      }
      if (account) accountId = account.id;
      else {
        accountId = randomUUID();
        const emailForUnique = normalizedEmail && emailVerified
          ? normalizedEmail
          : provider + "+" + String(providerUserId).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 100) + "@users.invalid";
        db.prepare(`INSERT INTO accounts(id, display_name, email, auth_mode, contact_email, email_verified, avatar_url, created_at)
            VALUES (?, ?, ?, 'oauth', ?, ?, ?, ?)`)
          .run(accountId, String(displayName || "Learner").slice(0, 100), emailForUnique,
            normalizedEmail && emailVerified ? normalizedEmail : null, Number(Boolean(normalizedEmail && emailVerified)), avatarUrl, time);
      }
      db.prepare("INSERT INTO oauth_identities(id, account_id, provider, provider_user_id, created_at) VALUES (?, ?, ?, ?, ?)")
        .run(randomUUID(), accountId, provider, String(providerUserId), time);
    }
    db.prepare("UPDATE accounts SET display_name=?, avatar_url=COALESCE(?, avatar_url) WHERE id=?")
      .run(String(displayName || "Learner").slice(0, 100), avatarUrl, accountId);
    db.exec("COMMIT");
    return createSession(accountId);
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function saveOAuthTransaction({ stateHash, provider, codeVerifier, returnTo }) {
  const createdAt = now();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO oauth_transactions(state_hash, provider, code_verifier, return_to, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(stateHash, provider, codeVerifier, returnTo, expiresAt, createdAt);
}

export function consumeOAuthTransaction(stateHash, provider) {
  const transaction = db.prepare("SELECT * FROM oauth_transactions WHERE state_hash=? AND provider=? AND expires_at>?")
    .get(stateHash, provider, now());
  db.prepare("DELETE FROM oauth_transactions WHERE state_hash=?").run(stateHash);
  return transaction ? { provider: transaction.provider, codeVerifier: transaction.code_verifier, returnTo: transaction.return_to } : null;
}

export function setPendingEmail(accountId, email) {
  const normalized = String(email || "").trim().toLowerCase();
  const conflict = db.prepare("SELECT id FROM accounts WHERE (LOWER(email)=? OR LOWER(contact_email)=?) AND id<>? LIMIT 1")
    .get(normalized, normalized, accountId);
  if (conflict) return null;
  db.prepare("DELETE FROM email_verifications WHERE account_id=?").run(accountId);
  return normalized;
}

export function saveEmailVerification({ accountId, email, tokenHash }) {
  db.prepare("INSERT INTO email_verifications(token_hash, account_id, email, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(tokenHash, accountId, email, new Date(Date.now() + 30 * 60 * 1000).toISOString(), now());
}

export function consumeEmailVerification(tokenHash) {
  const entry = db.prepare("SELECT account_id, email FROM email_verifications WHERE token_hash=? AND expires_at>?").get(tokenHash, now());
  db.prepare("DELETE FROM email_verifications WHERE token_hash=?").run(tokenHash);
  if (!entry) return null;
  const conflict = db.prepare("SELECT id FROM accounts WHERE (LOWER(email)=? OR LOWER(contact_email)=?) AND id<>? LIMIT 1")
    .get(entry.email, entry.email, entry.account_id);
  if (conflict) return null;
  db.prepare("UPDATE accounts SET contact_email=?, email_verified=1 WHERE id=?").run(entry.email, entry.account_id);
  return getAccount(entry.account_id);
}

export function accountById(accountId) {
  return getAccount(accountId);
}

export function updateAccountPreferences(accountId, { dailyMinutes, emailAnnouncements, syncCourses = true } = {}) {
  const account = getAccount(accountId);
  if (!account) return null;
  const nextDailyMinutes = dailyMinutes === undefined ? account.dailyMinutes : dailyMinutes;
  const nextEmailAnnouncements = emailAnnouncements === undefined ? account.emailAnnouncements : emailAnnouncements;
  db.prepare("UPDATE accounts SET daily_minutes=?, email_announcements=? WHERE id=?")
    .run(nextDailyMinutes, nextEmailAnnouncements ? 1 : 0, accountId);
  if (dailyMinutes !== undefined && syncCourses) {
    db.prepare("DELETE FROM study_plans WHERE account_id=?").run(accountId);
  }
  return getAccount(accountId);
}

export function updateAccountAvatar(accountId, avatarUrl) {
  const account = getAccount(accountId);
  if (!account) return null;
  db.prepare("UPDATE accounts SET avatar_url=? WHERE id=?").run(avatarUrl, accountId);
  return getAccount(accountId);
}

export function deleteAccount(accountId, reasonCode) {
  db.exec("BEGIN");
  try {
    const exists = db.prepare("SELECT 1 FROM accounts WHERE id=?").get(accountId);
    if (!exists) { db.exec("ROLLBACK"); return false; }
    db.prepare("INSERT INTO account_deletion_feedback(id, reason_code, created_at) VALUES (?, ?, ?)")
      .run(randomUUID(), reasonCode, now());
    const removed = Number(db.prepare("DELETE FROM accounts WHERE id=?").run(accountId).changes) > 0;
    db.exec("COMMIT");
    return removed;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function hasActiveBuilds(accountId) {
  return Boolean(db.prepare("SELECT 1 FROM generation_jobs WHERE account_id=? AND status IN ('queued','running') LIMIT 1").get(accountId));
}

export function accountFromToken(token) {
  if (!token) return null;
  const row = db.prepare(`SELECT a.id FROM sessions s JOIN accounts a ON a.id=s.account_id
      WHERE s.token_hash=? AND s.expires_at>?`).get(hashToken(token), now());
  return row ? getAccount(row.id) : null;
}

export function deleteSession(token) {
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(hashToken(token));
}

export function checkRateLimit(key, maximum, windowMs) {
  const nowMs = Date.now();
  const row = db.prepare("SELECT window_start, count FROM rate_limits WHERE key = ?").get(key);
  if (!row || (nowMs - row.window_start) >= windowMs) {
    db.prepare("INSERT OR REPLACE INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)").run(key, nowMs);
    return { allowed: true, remaining: maximum - 1, resetMs: windowMs };
  }
  if (row.count >= maximum) {
    const resetMs = Math.max(0, windowMs - (nowMs - row.window_start));
    return { allowed: false, remaining: 0, resetMs };
  }
  db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
  return { allowed: true, remaining: maximum - (row.count + 1), resetMs: windowMs - (nowMs - row.window_start) };
}

export function purgeExpiredTokens() {
  const currentIso = now();
  try {
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(currentIso);
    db.prepare("DELETE FROM oauth_transactions WHERE expires_at < ?").run(currentIso);
    db.prepare("DELETE FROM email_verifications WHERE expires_at < ?").run(currentIso);
    db.prepare("DELETE FROM rate_limits WHERE window_start < ?").run(Date.now() - 24 * 60 * 60 * 1000);
  } catch {}
}

purgeExpiredTokens();
const tokenSweepInterval = setInterval(purgeExpiredTokens, 60 * 60 * 1000);
if (tokenSweepInterval.unref) tokenSweepInterval.unref();

function lessonRows(courseId) {
  return db.prepare(`SELECT id, number, day_number, title, summary, duration,
      duration_seconds, video_id, start_second, end_second, generated_placeholder, synthesis_state
      FROM lessons WHERE course_id=? ORDER BY day_number, number`).all(courseId);
}

function lessonDurationSeconds(lesson) {
  const start = Math.max(0, Number(lesson.start_second ?? lesson.startSeconds) || 0);
  const end = Math.max(0, Number(lesson.end_second ?? lesson.endSeconds) || 0);
  const rawDur = Math.max(0, Number(lesson.duration_seconds ?? lesson.durationSeconds) || durationSeconds(lesson.duration || "") || 0);
  if (end > start) return Math.max(end - start, rawDur || (end - start));
  return Math.max(30, rawDur || 300);
}

function toCourse(row, includeLessons = true, accountId = null) {
  if (!row) return null;
  const isOwner = Boolean(accountId && row.owner_id === accountId);
  const isEnrolled = isOwner || Boolean(accountId && db.prepare("SELECT 1 FROM enrollments WHERE account_id=? AND course_id=?").get(accountId, row.id));
  const sharedBy = row.owner_id ? db.prepare("SELECT display_name FROM accounts WHERE id=?").get(row.owner_id)?.display_name || null : null;
  const enrollmentCount = Number(db.prepare("SELECT COUNT(*) AS total FROM enrollments WHERE course_id=?").get(row.id).total) || 0;
  const savedPlan = accountId ? db.prepare("SELECT minutes_per_day, plan_days FROM study_plans WHERE account_id=? AND course_id=?").get(accountId, row.id) : null;
  const lessonsByDay = {};
  const allLessons = lessonRows(row.id);
  const skippedIds = accountId
    ? new Set(db.prepare("SELECT lesson_id FROM progress WHERE account_id=? AND course_id=? AND status='skipped'").all(accountId, row.id).map(item => item.lesson_id))
    : new Set();
  const activeLessons = allLessons.filter(lesson => !skippedIds.has(lesson.id));
  const accountDailyMinutes = accountId ? db.prepare("SELECT daily_minutes FROM accounts WHERE id=?").get(accountId)?.daily_minutes : null;
  const minutesPerDay = savedPlan?.minutes_per_day ?? accountDailyMinutes ?? row.minutes_per_day;
  let activeDay = 1;
  let activeDaySeconds = 0;
  let firstDayCount = 0;
  let firstDaySeconds = 0;
  if (includeLessons) {
    for (const lesson of (accountId ? activeLessons : allLessons)) {
      let dayNumber = lesson.day_number;
      if (accountId) {
        const seconds = lessonDurationSeconds(lesson);
        if (activeDaySeconds && activeDaySeconds + seconds > minutesPerDay * 60) {
          activeDay += 1;
          activeDaySeconds = 0;
        }
        dayNumber = activeDay;
        activeDaySeconds += seconds;
        if (dayNumber === 1) { firstDayCount += 1; firstDaySeconds += seconds; }
      }
      const startSec = Math.max(0, Number(lesson.start_second) || 0);
      const rawEnd = Math.max(0, Number(lesson.end_second) || 0);
      const rawDur = Math.max(0, Number(lesson.duration_seconds) || durationSeconds(lesson.duration) || 0);
      const effectiveEnd = rawEnd > startSec ? Math.max(rawEnd, startSec + rawDur) : (rawDur > 0 ? startSec + rawDur : rawEnd);
      const effectiveDur = Math.max(30, effectiveEnd > startSec ? effectiveEnd - startSec : (rawDur || 300));
      (lessonsByDay[String(dayNumber)] ||= []).push({
        id: lesson.id, number: lesson.number, title: lesson.title,
        summary: lesson.summary, duration: lesson.duration,
        durationSeconds: effectiveDur,
        dayNumber,
        videoId: lesson.video_id || row.video_id,
        startSeconds: startSec,
        endSeconds: effectiveEnd,
        generatedPlaceholder: Boolean(lesson.generated_placeholder),
        synthesisState: lesson.synthesis_state || "completed"
      });
    }
  }
  return {
    id: row.id,
    slug: row.slug, title: row.title, creator: row.creator, duration: row.duration,
    buildStatus: row.build_status || "completed",
    completedLessonsCount: Number(row.completed_lessons_count || 0) || allLessons.filter(l => (l.synthesis_state || "completed") === "completed").length,
    lessonCount: allLessons.length || row.lesson_count,
    activeLessonCount: activeLessons.length,
    activeDurationSeconds: activeLessons.reduce((total, lesson) => total + lessonDurationSeconds(lesson), 0),
    planDays: accountId ? Math.max(1, activeDay) : (savedPlan?.plan_days ?? row.plan_days),
    minutesPerDay, firstDayCount: accountId ? firstDayCount : row.first_day_count,
    firstDayDuration: accountId ? formatDurationLocal(firstDaySeconds) : row.first_day_duration,
    learners: (Number(row.learners) || 0) + enrollmentCount, learnerCount: (Number(row.learners) || 0) + enrollmentCount,
    sharedBy, isEnrolled,
    videoId: row.video_id, sourceKind: row.source_kind || "video", sourceUrl: row.source_url,
    description: row.description || "", thumbnailUrl: row.thumbnail_url || null,
    furtherReading: JSON.parse(row.further_reading_json || "[]"),
    videos: db.prepare("SELECT video_id AS id, title, creator, duration_seconds AS durationSeconds, source_url AS sourceUrl, thumbnail_url AS thumbnailUrl, position FROM course_videos WHERE course_id=? ORDER BY position").all(row.id),
    isLocalPreview: row.origin === "local-placeholder",
    isGenerated: row.origin === "local-generated",
    isOwner,
    visibility: row.visibility,
    inCommunity: Boolean(row.in_community ?? (row.visibility === "public" && row.origin !== "local-generated")),
    lessonsByDay
  };
}

export function listCourses(accountId = null) {
  const rows = db.prepare(`SELECT * FROM courses WHERE visibility='public' OR owner_id=? ORDER BY created_at DESC`)
    .all(accountId || "");
  return rows.map(row => toCourse(row, true, accountId));
}

export function getCourse(slug, accountId = null) {
  const row = db.prepare(`SELECT * FROM courses WHERE slug=? AND (visibility='public' OR owner_id=?)`)
    .get(slug, accountId || "");
  return toCourse(row, true, accountId);
}

export function getLesson(slug, number, accountId) {
  const row = db.prepare(`SELECT l.*, c.id AS parent_id, c.slug, c.title AS course_title,
      c.video_id AS course_video_id, c.owner_id, c.visibility, c.origin
      FROM lessons l JOIN courses c ON c.id=l.course_id
      WHERE c.slug=? AND l.number=? AND (c.owner_id=? OR (c.visibility='public' AND EXISTS (
        SELECT 1 FROM enrollments e WHERE e.course_id=c.id AND e.account_id=?
      )))`)
    .get(slug, Number(number), accountId || "", accountId || "");
  if (!row) return null;
  let quiz = {};
  try { quiz = JSON.parse(row.quiz_json || "{}"); } catch { quiz = {}; }
  if (Array.isArray(quiz.questions)) quiz.questions = quiz.questions.map(question => {
    const visibleQuestion = { ...question };
    delete visibleQuestion.answerIndex;
    return visibleQuestion;
  });
  else delete quiz.answerIndex;
  const startSec = Math.max(0, Number(row.start_second) || 0);
  const rawEnd = Math.max(0, Number(row.end_second) || 0);
  const rawDur = Math.max(0, Number(row.duration_seconds) || durationSeconds(row.duration) || 0);
  const effectiveEnd = rawEnd > startSec ? Math.max(rawEnd, startSec + rawDur) : (rawDur > 0 ? startSec + rawDur : rawEnd);
  const effectiveDur = Math.max(30, effectiveEnd > startSec ? effectiveEnd - startSec : (rawDur || 300));
  return {
    id: row.id, number: row.number, dayNumber: row.day_number,
    title: row.title, summary: row.summary, duration: row.duration,
    durationSeconds: effectiveDur, videoId: row.video_id || row.course_video_id,
    startSeconds: startSec, endSeconds: effectiveEnd,
    contentMarkdown: row.content_markdown || "", quiz,
    courseSlug: row.slug, courseTitle: row.course_title,
    generatedPlaceholder: Boolean(row.generated_placeholder),
    synthesisState: row.synthesis_state || "completed"
  };
}

function shortDuration(seconds) {
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? hours + "h " + minutes + "m" : minutes + "m";
}

export function createGeneratedCourse({ accountId, sourceKind, sourceId, sourceUrl, title, creator, description = "", videos, lessons, furtherReading = [], minutesPerDay = config.defaultMinutesPerDay, buildStatus = "completed" }) {
  if (!Array.isArray(videos) || !videos.length || !Array.isArray(lessons) || !lessons.length) throw new Error("Generated course must contain videos and lessons.");
  const id = randomUUID();
  const safeSourceId = String(sourceId || videos[0].id || "source").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 72);
  const slug = "course-" + safeSourceId + "-" + id.slice(0, 8);
  const videoById = new Map(videos.map(video => [video.id, video]));
  const totalSeconds = videos.reduce((sum, video) => sum + Math.max(0, Number(video.durationSeconds) || 0), 0);
  const requestedPace = Number(minutesPerDay);
  const paceMinutes = Number.isInteger(requestedPace) && requestedPace >= 5 && requestedPace <= 480 ? requestedPace : config.defaultMinutesPerDay;
  const paceSeconds = paceMinutes * 60;
  const formattedLessons = lessons.map((lesson, index) => {
    const video = videoById.get(lesson.videoId) || videos[0];
    const videoDuration = Math.max(0, Number(video.durationSeconds) || 0);
    const start = Math.max(0, videoDuration ? Math.min(videoDuration, Math.floor(Number(lesson.startSeconds) || 0)) : Math.floor(Number(lesson.startSeconds) || 0));
    const requestedEnd = Math.max(start + 30, Math.floor(Number(lesson.endSeconds) || (start + 300)));
    const requestedDur = Math.max(30, Number(lesson.durationSeconds) || (requestedEnd - start));
    const desiredEnd = Math.max(requestedEnd, start + requestedDur);
    const end = (videoDuration > start) ? Math.min(videoDuration, desiredEnd) : desiredEnd;
    const durationSeconds = Math.max(30, end - start);
    return { ...lesson, number: index + 1, videoId: video.id, startSeconds: start, endSeconds: end, durationSeconds };
  });
  let elapsed = 0;
  let day = 1;
  let firstDayDurationSeconds = 0;
  for (const lesson of formattedLessons) {
    if (elapsed && elapsed + lesson.durationSeconds > paceSeconds) { day += 1; elapsed = 0; }
    lesson.dayNumber = day;
    elapsed += lesson.durationSeconds;
    if (day === 1) firstDayDurationSeconds += lesson.durationSeconds;
  }
  const firstDayLessons = formattedLessons.filter(lesson => lesson.dayNumber === 1).length;
  const planDays = Math.max(1, formattedLessons.at(-1)?.dayNumber || 1);
  const courseTitle = String(title || videos[0].title || "Your video course").trim().slice(0, 180);
  const courseCreator = String(creator || videos[0].creator || "YouTube creator").trim().slice(0, 180);
  const time = now();
  const initialCompleted = formattedLessons.filter(l => (l.synthesisState || (buildStatus === "completed" ? "completed" : "scaffold")) === "completed").length;
  db.exec("BEGIN");
  try {
    db.prepare(`INSERT INTO courses(id, slug, owner_id, title, creator, duration, lesson_count, plan_days,
        minutes_per_day, first_day_count, first_day_duration, learners, video_id, source_kind, source_url,
        duration_seconds, description, thumbnail_url, placement_json, further_reading_json, visibility, origin, created_at,
        build_status, completed_lessons_count)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, '[]', ?, 'private', 'local-generated', ?, ?, ?)`)
      .run(id, slug, accountId, courseTitle, courseCreator, shortDuration(totalSeconds), formattedLessons.length,
        planDays, paceMinutes, firstDayLessons, shortDuration(firstDayDurationSeconds),
        videos[0].id, sourceKind, sourceUrl, totalSeconds, String(description || "").slice(0, 5000), videos[0].thumbnailUrl || null,
        JSON.stringify(furtherReading), time, buildStatus, initialCompleted);
    const addVideo = db.prepare(`INSERT INTO course_videos(id, course_id, position, video_id, title, creator,
        duration_seconds, source_url, thumbnail_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    videos.forEach((video, position) => addVideo.run(randomUUID(), id, position, video.id,
      String(video.title || "Untitled video").slice(0, 240), String(video.creator || "").slice(0, 180),
      Math.max(0, Number(video.durationSeconds) || 0), video.sourceUrl, video.thumbnailUrl || null));
    const addLesson = db.prepare(`INSERT INTO lessons(id, course_id, number, day_number, title, summary,
        duration, duration_seconds, video_id, start_second, end_second, content_markdown, quiz_json, generated_placeholder, synthesis_state)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`);
    formattedLessons.forEach(lesson => {
      const state = lesson.synthesisState || (buildStatus === "completed" ? "completed" : "scaffold");
      addLesson.run(randomUUID(), id, lesson.number, lesson.dayNumber,
        String(lesson.title || "Lesson " + lesson.number).slice(0, 180), String(lesson.summary || "").slice(0, 1200),
        shortDuration(lesson.durationSeconds), lesson.durationSeconds, lesson.videoId, lesson.startSeconds,
        lesson.endSeconds, String(lesson.contentMarkdown || "").slice(0, 16000), JSON.stringify(lesson.quiz || {}),
        state);
    });
    db.prepare("INSERT OR IGNORE INTO enrollments(account_id, course_id, enrolled_at) VALUES (?, ?, ?)")
      .run(accountId, id, time);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getCourse(slug, accountId);
}

export function runTransaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try { db.exec("ROLLBACK"); } catch {}
    throw err;
  }
}

export function updateVideoLessonsInDb(courseId, videoId, synthesizedLessons) {
  const existingLessons = db.prepare(
    "SELECT id, number, day_number, start_second, end_second FROM lessons WHERE course_id=? AND video_id=? ORDER BY number"
  ).all(courseId, videoId);

  if (!existingLessons.length) return 0;

  const updateStmt = db.prepare(`
    UPDATE lessons
    SET title = ?, summary = ?, content_markdown = ?, quiz_json = ?, duration = ?, duration_seconds = ?,
        start_second = ?, end_second = ?, synthesis_state = 'completed'
    WHERE id = ?
  `);

  let updatedCount = 0;
  for (let i = 0; i < existingLessons.length; i++) {
    const existing = existingLessons[i];
    const syn = synthesizedLessons[i] || synthesizedLessons[synthesizedLessons.length - 1];
    if (syn) {
      const startSec = Number.isFinite(syn.startSeconds) ? Math.max(0, Math.floor(syn.startSeconds)) : existing.start_second;
      let endSec = Number.isFinite(syn.endSeconds) ? Math.max(startSec + 30, Math.floor(syn.endSeconds)) : existing.end_second;
      const durSec = Math.max(30, Number(syn.durationSeconds) || (endSec - startSec) || 300);
      if (endSec <= startSec || endSec < startSec + durSec) {
        endSec = startSec + durSec;
      }
      updateStmt.run(
        String(syn.title || "Lesson " + existing.number).slice(0, 180),
        String(syn.summary || "").slice(0, 1200),
        String(syn.contentMarkdown || "").slice(0, 16000),
        JSON.stringify(syn.quiz || {}),
        shortDuration(durSec),
        durSec,
        startSec,
        endSec,
        existing.id
      );
      updatedCount++;
    }
  }

  const totalCompleted = db.prepare(
    "SELECT COUNT(*) AS total FROM lessons WHERE course_id=? AND synthesis_state='completed'"
  ).get(courseId).total;

  db.prepare("UPDATE courses SET completed_lessons_count=? WHERE id=?").run(totalCompleted, courseId);
  return updatedCount;
}

export function updateCourseBuildStatus(courseId, buildStatus) {
  db.prepare("UPDATE courses SET build_status=? WHERE id=?").run(buildStatus, courseId);
}

export function updateCourseFurtherReading(courseId, furtherReading) {
  db.prepare("UPDATE courses SET further_reading_json=? WHERE id=?").run(JSON.stringify(furtherReading || []), courseId);
}

export function getCourseBuildStatus(slug, accountId = null) {
  return db.prepare(`
    SELECT c.id, c.slug, c.build_status AS buildStatus, c.lesson_count AS totalCount,
           c.completed_lessons_count AS completedCount, j.priority_video_id AS priorityVideoId,
           j.id AS jobId
    FROM courses c
    LEFT JOIN generation_jobs j ON j.course_id = c.id
    WHERE c.slug = ? AND (c.visibility = 'public' OR c.owner_id = ?)
  `).get(slug, accountId || "");
}

export function setJobPriorityVideo(courseSlug, videoId, accountId = null) {
  const course = accountId
    ? db.prepare("SELECT id FROM courses WHERE slug=? AND owner_id=?").get(courseSlug, accountId)
    : db.prepare("SELECT id FROM courses WHERE slug=?").get(courseSlug);
  if (!course) return false;
  const result = db.prepare("UPDATE generation_jobs SET priority_video_id=? WHERE course_id=? AND status IN ('running', 'queued')").run(videoId, course.id);
  return result.changes > 0;
}

export function createLocalCourse({ accountId, videoId = null, sourceKind = "video", sourceId, sourceUrl, title, creator }) {
  const id = randomUUID();
  const safeSourceId = String(sourceId || videoId || "source").toLowerCase();
  const slug = "local-" + sourceKind + "-" + safeSourceId + "-" + id.slice(0, 6);
  const courseTitle = title.trim() || "Local preview for YouTube " + sourceKind + " " + safeSourceId;
  const courseCreator = creator.trim() || "Creator metadata not fetched";
  const placeholderSummary = "Sample-only lesson. It was not generated from this video because transcript and AI providers are not connected.";
  db.prepare(`INSERT INTO courses(id, slug, owner_id, title, creator, duration, lesson_count,
      plan_days, minutes_per_day, first_day_count, first_day_duration, learners,
      video_id, source_kind, source_url, visibility, origin, created_at)
      VALUES (?, ?, ?, ?, ?, '15m (sample)', 3, 1, 30, 3, '15m (sample)', 0, ?, ?, ?, 'private', 'local-placeholder', ?)`)
    .run(id, slug, accountId, courseTitle, courseCreator, videoId, sourceKind, sourceUrl, now());
  const insertLesson = db.prepare(`INSERT INTO lessons(id, course_id, number, day_number,
      title, summary, duration, duration_seconds, generated_placeholder)
      VALUES (?, ?, ?, 1, ?, ?, '5m (sample)', 300, 1)`);
  ["Video overview (sample)", "Key idea (sample)", "Review (sample)"].forEach((lessonTitle, index) => {
    insertLesson.run(id + ":" + (index + 1), id, index + 1, lessonTitle, placeholderSummary);
  });
  return getCourse(slug, accountId);
}

export function saveJob(job, buildLimits, minutesPerDay = config.defaultMinutesPerDay) {
  const time = now();
  const limit = buildLimits?.free;
  if (limit && config.production) {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const used = db.prepare(`SELECT COUNT(*) AS builds FROM generation_jobs
        WHERE account_id=? AND created_at>=? AND status IN ('queued','running','completed')`)
      .get(job.accountId, cutoff);
    if (used.builds >= limit.builds) {
      const error = new Error("You have used your rolling 30-day free build allowance. Try again when a build leaves the window.");
      error.status = 429;
      throw error;
    }
  }
  db.prepare(`INSERT INTO generation_jobs(id, account_id, source_url, status, provider_mode,
      steps_json, source_seconds, minutes_per_day, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`)
    .run(job.id, job.accountId, job.sourceUrl, job.status, job.providerMode, JSON.stringify(job.steps), minutesPerDay, time, time);
}

export function reserveBuildSourceSeconds(jobId, accountId, sourceSeconds, buildLimits) {
  const seconds = Math.max(0, Math.floor(Number(sourceSeconds) || 0));
  const job = db.prepare("SELECT source_seconds FROM generation_jobs WHERE id=? AND account_id=?").get(jobId, accountId);
  if (!job) throw new Error("Course build job was not found.");
  const limit = buildLimits?.free;
  if (!limit) return { seconds };
  if (config.production && seconds > limit.courseHours * 3600) {
    const error = new Error("This source exceeds the " + limit.courseHours + " hour per-course fair-use limit.");
    error.status = 422;
    throw error;
  }
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const used = db.prepare(`SELECT COALESCE(SUM(source_seconds), 0) AS seconds FROM generation_jobs
      WHERE account_id=? AND created_at>=? AND status IN ('queued','running','completed') AND id<>?`)
    .get(accountId, cutoff, jobId).seconds;
  if (config.production && Number(used) + seconds > limit.monthlyHours * 3600) {
    const error = new Error("This source exceeds your remaining video-hour fair-use allowance for the last 30 days.");
    error.status = 429;
    throw error;
  }
  db.prepare("UPDATE generation_jobs SET source_seconds=? WHERE id=? AND account_id=?").run(seconds, jobId, accountId);
  return { seconds, usedSeconds: Number(used), monthlyLimitSeconds: limit.monthlyHours * 3600 };
}

export function getBuildUsage(accountId, buildLimits) {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const used = db.prepare(`SELECT COUNT(*) AS builds, COALESCE(SUM(source_seconds),0) AS seconds FROM generation_jobs
      WHERE account_id=? AND created_at>=? AND status IN ('queued','running','completed')`).get(accountId, cutoff);
  
  // Cross-reference any courses created/owned by this account to guarantee real-time synchronization
  const ownedCourses = db.prepare(`SELECT COUNT(*) AS courseCount, COALESCE(SUM(duration_seconds),0) AS courseSeconds FROM courses
      WHERE owner_id=? AND created_at>=?`).get(accountId, cutoff);

  const buildsCount = Math.max(Number(used.builds || 0), Number(ownedCourses?.courseCount || 0));
  const secondsTotal = Math.max(Number(used.seconds || 0), Number(ownedCourses?.courseSeconds || 0));
  const videoHoursUsed = Math.round((secondsTotal / 3600) * 10) / 10;
  const buildsLimit = buildLimits?.free?.builds ?? (config.production ? 5 : 500);
  const videoHoursLimit = buildLimits?.free?.monthlyHours ?? (config.production ? 30 : 1000);

  return {
    buildsUsed: buildsCount,
    buildCount: buildsCount, // backward compatibility
    buildsLimit,
    videoSecondsUsed: secondsTotal,
    videoSecondsTotal: secondsTotal, // backward compatibility
    videoHoursUsed,
    videoHoursLimit,
    perCourseHoursLimit: buildLimits?.free?.courseHours ?? (config.production ? 10 : 100),
    period: "rolling-30-days"
  };
}

export function exportAccountData(accountId) {
  const courses = db.prepare("SELECT * FROM courses WHERE owner_id=? AND origin='local-generated' ORDER BY created_at").all(accountId).map(course => ({
    slug: course.slug, title: course.title, creator: course.creator, sourceKind: course.source_kind,
    sourceUrl: course.source_url, durationSeconds: course.duration_seconds, description: course.description,
    visibility: course.visibility,
    createdAt: course.created_at,
    videos: db.prepare(`SELECT video_id AS id, title, creator, duration_seconds AS durationSeconds, source_url AS sourceUrl
        FROM course_videos WHERE course_id=? ORDER BY position`).all(course.id),
    lessons: db.prepare(`SELECT number, day_number AS dayNumber, title, summary, duration_seconds AS durationSeconds,
        video_id AS videoId, start_second AS startSeconds, end_second AS endSeconds,
        content_markdown AS contentMarkdown, quiz_json FROM lessons WHERE course_id=? ORDER BY number`).all(course.id).map(lesson => {
          let quiz = {};
          try { quiz = JSON.parse(lesson.quiz_json || "{}"); } catch {}
          return { ...lesson, quiz };
        }),
    furtherReading: JSON.parse(course.further_reading_json || "[]")
  }));
  return {
    account: getAccount(accountId),
    connectedIdentities: db.prepare("SELECT provider, provider_user_id AS providerUserId, created_at AS createdAt FROM oauth_identities WHERE account_id=? ORDER BY created_at").all(accountId),
    courses,
    enrollments: db.prepare(`SELECT c.slug, c.title, e.enrolled_at AS enrolledAt FROM enrollments e
        JOIN courses c ON c.id=e.course_id WHERE e.account_id=? ORDER BY e.enrolled_at`).all(accountId),
    progress: getProgress(accountId),
    placementTests: db.prepare(`SELECT a.id, c.slug AS courseSlug, c.title AS courseTitle, a.questions_json,
        a.answers_json, a.current_index AS currentIndex, a.status, a.included_lessons_json AS includedLessonNumbers,
        a.created_at AS createdAt, a.updated_at AS updatedAt
        FROM placement_attempts a JOIN courses c ON c.id=a.course_id
        WHERE a.account_id=? ORDER BY a.created_at`).all(accountId).map(attempt => ({
          ...attempt,
          questions: JSON.parse(attempt.questions_json || "[]"),
          answers: JSON.parse(attempt.answers_json || "[]"),
          includedLessonNumbers: JSON.parse(attempt.includedLessonNumbers || "null")
        })),
    notes: listAllNotes(accountId),
    learningEvents: db.prepare(`SELECT e.kind, e.seconds, e.score, e.created_at AS createdAt,
        c.slug AS courseSlug, l.number AS lessonNumber
        FROM learning_events e JOIN courses c ON c.id=e.course_id JOIN lessons l ON l.id=e.lesson_id
        WHERE e.account_id=? ORDER BY e.created_at`).all(accountId),
    roadmaps: listRoadmaps(accountId),
    buildJobs: listJobs(accountId, 10000)
  };
}

export function updateJob(job) {
  const courseId = job.courseId || (job.courseSlug ? db.prepare("SELECT id FROM courses WHERE slug=?").get(job.courseSlug)?.id : null);
  const sourceMetaJson = job.sourceMeta ? JSON.stringify(job.sourceMeta) : null;
  const checkpointJson = job.checkpoint ? JSON.stringify(job.checkpoint) : null;
  db.prepare(`UPDATE generation_jobs SET course_id=COALESCE(?, course_id), status=?, steps_json=?, error=?,
      source_meta_json=COALESCE(?, source_meta_json), checkpoint_json=COALESCE(?, checkpoint_json),
      priority_video_id=COALESCE(?, priority_video_id), updated_at=? WHERE id=?`)
    .run(courseId || null, job.status, JSON.stringify(job.steps), job.error || null, sourceMetaJson, checkpointJson, job.priorityVideoId || null, now(), job.id);
}

export function getJob(jobId, accountId) {
  const row = db.prepare("SELECT * FROM generation_jobs WHERE id=? AND account_id=?").get(jobId, accountId);
  if (!row) return null;
  let sourceMeta = null;
  try { if (row.source_meta_json) sourceMeta = JSON.parse(row.source_meta_json); } catch {}
  let checkpoint = {};
  try { if (row.checkpoint_json) checkpoint = JSON.parse(row.checkpoint_json); } catch {}
  return {
    id: row.id, status: row.status, sourceUrl: row.source_url,
    providerMode: row.provider_mode, steps: JSON.parse(row.steps_json),
    error: row.error, course: row.course_id ? getCourseById(row.course_id, accountId) : null,
    sourceMeta, checkpoint, priorityVideoId: row.priority_video_id,
    createdAt: row.created_at, updatedAt: row.updated_at
  };
}

export function listPendingJobs() {
  return db.prepare("SELECT id, account_id, source_url, status, provider_mode, steps_json, error, source_seconds, minutes_per_day, source_meta_json, checkpoint_json, course_id FROM generation_jobs WHERE status IN ('queued', 'running') ORDER BY created_at")
    .all().map(row => {
      let sourceMeta = null;
      try { if (row.source_meta_json) sourceMeta = JSON.parse(row.source_meta_json); } catch {}
      let checkpoint = {};
      try { if (row.checkpoint_json) checkpoint = JSON.parse(row.checkpoint_json); } catch {}
      return { id: row.id, accountId: row.account_id, sourceUrl: row.source_url,
        status: row.status, providerMode: row.provider_mode, steps: JSON.parse(row.steps_json), error: row.error,
        sourceSeconds: row.source_seconds, minutesPerDay: row.minutes_per_day, sourceMeta, checkpoint, courseId: row.course_id };
    });
}

export function markJobFailed(jobId, message) {
  db.prepare("UPDATE generation_jobs SET status='failed', error=?, updated_at=? WHERE id=?")
    .run(String(message).slice(0, 1000), now(), jobId);
}

export function deleteJob(jobId, accountId) {
  const res = db.prepare("DELETE FROM generation_jobs WHERE id=? AND account_id=?").run(jobId, accountId);
  return Number(res.changes) > 0;
}

export function clearFailedJobs(accountId) {
  const res = db.prepare("DELETE FROM generation_jobs WHERE account_id=? AND status='failed'").run(accountId);
  return Number(res.changes);
}

export function listJobs(accountId, limit = 50) {
  const rows = db.prepare(`SELECT j.id, j.source_url, j.status, j.provider_mode,
      j.steps_json, j.source_meta_json, j.error, j.created_at, j.updated_at, c.slug, c.title, c.lesson_count, c.duration, c.thumbnail_url, c.video_id
      FROM generation_jobs j LEFT JOIN courses c ON c.id=j.course_id
      WHERE j.account_id=? ORDER BY j.created_at DESC LIMIT ?`).all(accountId, limit);
  return rows.map(row => {
    let sourceMeta = null;
    try { if (row.source_meta_json) sourceMeta = JSON.parse(row.source_meta_json); } catch {}
    return { id: row.id, sourceUrl: row.source_url, status: row.status,
      providerMode: row.provider_mode, steps: JSON.parse(row.steps_json), error: row.error,
      sourceMeta,
      course: row.slug ? {
        slug: row.slug,
        title: row.title,
        lessonCount: row.lesson_count,
        duration: row.duration,
        thumbnailUrl: row.thumbnail_url,
        videoId: row.video_id
      } : null,
      createdAt: row.created_at, updatedAt: row.updated_at };
  });
}

function getCourseById(id, accountId = null) {
  return toCourse(db.prepare("SELECT * FROM courses WHERE id=? AND (visibility='public' OR owner_id=?)").get(id, accountId || ""), true, accountId);
}

export function savePlan(accountId, slug, minutesPerDay) {
  const row = db.prepare(`SELECT c.* FROM courses c WHERE c.slug=? AND (c.owner_id=? OR (c.visibility='public' AND EXISTS (
      SELECT 1 FROM enrollments e WHERE e.course_id=c.id AND e.account_id=?
    )))`).get(slug, accountId, accountId);
  if (!row) return null;
  const lessons = db.prepare(`SELECT l.duration_seconds, l.duration FROM lessons l
      WHERE l.course_id=? AND NOT EXISTS (
        SELECT 1 FROM progress p WHERE p.account_id=? AND p.lesson_id=l.id AND p.status='skipped'
      ) ORDER BY l.number`).all(row.id, accountId);
  const accountDailyMinutes = db.prepare("SELECT daily_minutes FROM accounts WHERE id=?").get(accountId)?.daily_minutes || config.defaultMinutesPerDay;
  const isInherit = minutesPerDay === null || minutesPerDay === "inherit";
  const targetMinutes = isInherit ? accountDailyMinutes : Number(minutesPerDay);
  let days = 1;
  let secondsToday = 0;
  for (const lesson of lessons) {
    const lessonSeconds = lessonDurationSeconds(lesson);
    if (secondsToday && secondsToday + lessonSeconds > targetMinutes * 60) {
      days += 1;
      secondsToday = 0;
    }
    secondsToday += lessonSeconds;
  }
  if (isInherit) {
    db.prepare("DELETE FROM study_plans WHERE account_id=? AND course_id=?").run(accountId, row.id);
  } else {
    db.prepare(`INSERT INTO study_plans(account_id, course_id, minutes_per_day, plan_days, updated_at)
        VALUES (?, ?, ?, ?, ?) ON CONFLICT(account_id, course_id) DO UPDATE SET
        minutes_per_day=excluded.minutes_per_day, plan_days=excluded.plan_days, updated_at=excluded.updated_at`)
      .run(accountId, row.id, targetMinutes, days, now());
  }
  return { courseSlug: slug, minutesPerDay: targetMinutes, planDays: days, isDefault: isInherit };
}

function formatDurationLocal(seconds) {
  const totalMinutes = Math.max(0, Math.round((Number(seconds) || 0) / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? hours + "h " + minutes + "m" : minutes + "m";
}

function placementCourse(accountId, slug) {
  const course = db.prepare(`SELECT c.* FROM courses c WHERE c.slug=? AND (c.owner_id=? OR (c.visibility='public' AND EXISTS (
      SELECT 1 FROM enrollments e WHERE e.course_id=c.id AND e.account_id=?
    )))`).get(slug, accountId || "", accountId || "");
  if (!course) return null;
  const lessons = db.prepare(`SELECT id, number, day_number, title, summary, duration, duration_seconds,
      video_id, start_second, end_second, content_markdown, quiz_json
      FROM lessons WHERE course_id=? ORDER BY number`).all(course.id).map(lesson => {
    let quiz = {};
    try { quiz = JSON.parse(lesson.quiz_json || "{}"); } catch {}
    return { id: lesson.id, number: lesson.number, dayNumber: lesson.day_number,
      title: lesson.title, summary: lesson.summary, duration: lesson.duration,
      durationSeconds: lessonDurationSeconds(lesson), videoId: lesson.video_id,
      startSeconds: lesson.start_second, endSeconds: lesson.end_second,
      contentMarkdown: lesson.content_markdown || "", quiz };
  });
  return { id: course.id, slug: course.slug, title: course.title, duration: course.duration,
    durationSeconds: course.duration_seconds || lessons.reduce((total, lesson) => total + lesson.durationSeconds, 0),
    minutesPerDay: db.prepare("SELECT minutes_per_day FROM study_plans WHERE account_id=? AND course_id=?").get(accountId, course.id)?.minutes_per_day ?? getAccount(accountId)?.dailyMinutes ?? course.minutes_per_day,
    lessons };
}

export function getPlacementSource(accountId, slug) {
  return placementCourse(accountId, slug);
}

export function createPlacementAttempt(accountId, slug, questions) {
  const course = placementCourse(accountId, slug);
  if (!course) return null;
  if (!Array.isArray(questions) || questions.length !== 10) throw new Error("A placement test must contain exactly 10 questions.");
  const lessonNumbers = new Set(course.lessons.map(lesson => lesson.number));
  const normalized = questions.map(question => {
    const options = Array.isArray(question.options) ? question.options.map(option => String(option).slice(0, 300)).slice(0, 4) : [];
    if (!lessonNumbers.has(question.lessonNumber) || !String(question.question || "").trim() || options.length < 3 ||
      !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex >= options.length) {
      throw new Error("The placement test could not be validated. Please try again.");
    }
    return { lessonNumber: question.lessonNumber, question: String(question.question).trim().slice(0, 800), options,
      answerIndex: question.answerIndex, explanation: String(question.explanation || "").slice(0, 1200),
      replaySeconds: Math.max(0, Number(question.replaySeconds) || 0) };
  });
  const id = randomUUID();
  const timestamp = now();
  db.prepare(`INSERT INTO placement_attempts(id, account_id, course_id, questions_json, answers_json,
      current_index, status, included_lessons_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 0, 'in_progress', 'null', ?, ?)`)
    .run(id, accountId, course.id, JSON.stringify(normalized), JSON.stringify(Array(10).fill(null)), timestamp, timestamp);
  return getPlacementAttempt(accountId, id);
}

export function getPlacementAttempt(accountId, attemptId) {
  const attempt = db.prepare(`SELECT a.*, c.slug, c.title AS course_title, c.duration AS course_duration,
      c.duration_seconds AS course_duration_seconds, c.lesson_count
      FROM placement_attempts a JOIN courses c ON c.id=a.course_id
      WHERE a.id=? AND a.account_id=? AND (c.visibility='public' OR c.owner_id=?)`).get(attemptId, accountId, accountId || "");
  if (!attempt) return null;
  const course = placementCourse(accountId, attempt.slug);
  const questions = JSON.parse(attempt.questions_json || "[]");
  const answers = JSON.parse(attempt.answers_json || "[]");
  const lessonByNumber = new Map(course.lessons.map(lesson => [lesson.number, lesson]));
  const isResult = attempt.status !== "in_progress";
  const questionViews = questions.map((question, index) => {
    const lesson = lessonByNumber.get(question.lessonNumber);
    const answerIndex = answers[index] === null || answers[index] === undefined ? null : Number(answers[index]);
    const view = { index, lessonNumber: question.lessonNumber, lessonTitle: lesson?.title || "Lesson " + question.lessonNumber,
      question: question.question, options: question.options, answerIndex };
    if (isResult) Object.assign(view, { correct: answerIndex === question.answerIndex,
      correctAnswer: question.answerIndex, explanation: question.explanation, replaySeconds: question.replaySeconds });
    return view;
  });
  const lessonsWithQuestions = new Set(questions.map(question => question.lessonNumber));
  const questionStates = new Map();
  questionViews.forEach(question => {
    const current = questionStates.get(question.lessonNumber) || { count: 0, correct: true };
    current.count += 1;
    if (question.answerIndex === null || !question.correct) current.correct = false;
    questionStates.set(question.lessonNumber, current);
  });
  const knownLessonNumbers = isResult ? [...lessonsWithQuestions].filter(number => questionStates.get(number)?.correct) : [];
  let includedLessonNumbers;
  try { includedLessonNumbers = JSON.parse(attempt.included_lessons_json || "null"); } catch { includedLessonNumbers = null; }
  const allNumbers = course.lessons.map(lesson => lesson.number);
  if (!Array.isArray(includedLessonNumbers)) includedLessonNumbers = allNumbers.filter(number => !knownLessonNumbers.includes(number));
  const knownSet = new Set(knownLessonNumbers);
  const includedSet = new Set(includedLessonNumbers);
  const lessons = course.lessons.map(lesson => ({ ...lesson,
    known: knownSet.has(lesson.number), included: includedSet.has(lesson.number) }));
  const knownDurationSeconds = lessons.filter(lesson => knownSet.has(lesson.number)).reduce((total, lesson) => total + lesson.durationSeconds, 0);
  const includedDurationSeconds = lessons.filter(lesson => includedSet.has(lesson.number)).reduce((total, lesson) => total + lesson.durationSeconds, 0);
  const allDurationSeconds = lessons.reduce((total, lesson) => total + lesson.durationSeconds, 0);
  const correctCount = questionViews.filter(question => question.answerIndex !== null && question.correct).length;
  return {
    id: attempt.id, courseSlug: attempt.slug, status: attempt.status, currentIndex: attempt.current_index,
    questions: questionViews, correctCount, totalQuestions: questionViews.length,
    score: correctCount + " / " + questionViews.length,
    knownLessonNumbers, includedLessonNumbers, lessons,
    knownLessonCount: knownLessonNumbers.length,
    timeSavedSeconds: knownDurationSeconds, includedDurationSeconds, totalDurationSeconds: allDurationSeconds,
    minutesPerDay: course.minutesPerDay,
    planDays: Math.max(1, Math.ceil(includedDurationSeconds / Math.max(1, course.minutesPerDay) / 60)),
    course: { slug: attempt.slug, title: attempt.course_title, duration: attempt.course_duration,
      durationSeconds: attempt.course_duration_seconds || allDurationSeconds, lessonCount: attempt.lesson_count },
    createdAt: attempt.created_at, updatedAt: attempt.updated_at
  };
}

export function getLatestPlacementAttempt(accountId, slug) {
  const row = db.prepare(`SELECT a.id FROM placement_attempts a JOIN courses c ON c.id=a.course_id
      WHERE a.account_id=? AND c.slug=? AND (c.visibility='public' OR c.owner_id=?)
      ORDER BY a.created_at DESC LIMIT 1`).get(accountId, slug, accountId || "");
  return row ? getPlacementAttempt(accountId, row.id) : null;
}

export function savePlacementAnswer(accountId, attemptId, questionIndex, answerIndex) {
  const row = db.prepare("SELECT * FROM placement_attempts WHERE id=? AND account_id=?").get(attemptId, accountId);
  if (!row || row.status !== "in_progress" || row.current_index !== questionIndex) return null;
  const questions = JSON.parse(row.questions_json || "[]");
  if (questionIndex < 0 || questionIndex >= questions.length ||
      (answerIndex !== null && (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= questions[questionIndex].options.length))) return null;
  const answers = JSON.parse(row.answers_json || "[]");
  answers[questionIndex] = answerIndex;
  const currentIndex = questionIndex + 1;
  const status = currentIndex === questions.length ? "completed" : "in_progress";
  db.prepare("UPDATE placement_attempts SET answers_json=?, current_index=?, status=?, updated_at=? WHERE id=? AND account_id=?")
    .run(JSON.stringify(answers), currentIndex, status, now(), attemptId, accountId);
  return getPlacementAttempt(accountId, attemptId);
}

export function applyPlacementAttempt(accountId, attemptId, includedNumbers, minutesPerDay = null) {
  const row = db.prepare(`SELECT a.*, c.slug, c.id AS course_id FROM placement_attempts a JOIN courses c ON c.id=a.course_id
      WHERE a.id=? AND a.account_id=? AND (c.owner_id=? OR (c.visibility='public' AND EXISTS (
        SELECT 1 FROM enrollments e WHERE e.course_id=c.id AND e.account_id=?
      )))`).get(attemptId, accountId, accountId || "", accountId || "");
  if (!row || !["completed", "skipped", "applied"].includes(row.status)) return null;
  const validNumbers = new Set(db.prepare("SELECT number FROM lessons WHERE course_id=?").all(row.course_id).map(lesson => lesson.number));
  if (!Array.isArray(includedNumbers) || includedNumbers.length > validNumbers.size ||
      includedNumbers.some(number => !Number.isInteger(number) || !validNumbers.has(number))) return null;
  const included = new Set(includedNumbers);
  const lessons = db.prepare("SELECT id, number FROM lessons WHERE course_id=? ORDER BY number").all(row.course_id);
  const timestamp = now();
  db.exec("BEGIN");
  try {
    const clearSkipped = db.prepare("DELETE FROM progress WHERE account_id=? AND lesson_id=? AND status='skipped'");
    const markSkipped = db.prepare(`INSERT INTO progress(account_id, course_id, lesson_id, status, score, updated_at)
        VALUES (?, ?, ?, 'skipped', NULL, ?) ON CONFLICT(account_id, lesson_id) DO UPDATE SET
        status='skipped', score=NULL, updated_at=excluded.updated_at WHERE progress.status!='completed'`);
    for (const lesson of lessons) {
      if (included.has(lesson.number)) clearSkipped.run(accountId, lesson.id);
      else markSkipped.run(accountId, row.course_id, lesson.id, timestamp);
    }
    const accountPace = db.prepare("SELECT daily_minutes FROM accounts WHERE id=?").get(accountId)?.daily_minutes;
    const isCustomPace = minutesPerDay !== null && minutesPerDay !== "inherit" && Number(minutesPerDay) !== Number(accountPace);
    if (isCustomPace) {
      db.prepare(`INSERT INTO study_plans(account_id, course_id, minutes_per_day, plan_days, updated_at)
          VALUES (?, ?, ?, 1, ?) ON CONFLICT(account_id, course_id) DO UPDATE SET
          minutes_per_day=excluded.minutes_per_day, updated_at=excluded.updated_at`)
        .run(accountId, row.course_id, Number(minutesPerDay), timestamp);
    } else {
      db.prepare("DELETE FROM study_plans WHERE account_id=? AND course_id=?").run(accountId, row.course_id);
    }
    db.prepare("UPDATE placement_attempts SET included_lessons_json=?, status='applied', updated_at=? WHERE id=? AND account_id=?")
      .run(JSON.stringify([...included].sort((a, b) => a - b)), timestamp, attemptId, accountId);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  const accountPaceAfter = db.prepare("SELECT daily_minutes FROM accounts WHERE id=?").get(accountId)?.daily_minutes;
  const isCustomPaceAfter = minutesPerDay !== null && minutesPerDay !== "inherit" && Number(minutesPerDay) !== Number(accountPaceAfter);
  if (isCustomPaceAfter) savePlan(accountId, row.slug, minutesPerDay);
  else savePlan(accountId, row.slug, null);
  const firstLessonNumber = lessons.find(lesson => included.has(lesson.number))?.number || null;
  return { attempt: getPlacementAttempt(accountId, attemptId), firstLessonNumber };
}

export function saveProgress(accountId, slug, number, status = "completed", score = null) {
  if (!['completed', 'skipped'].includes(status)) throw new Error("Invalid progress status");
  const lesson = getLesson(slug, number, accountId);
  if (!lesson) return null;
  const course = db.prepare("SELECT id FROM courses WHERE slug=?").get(slug);
  const previous = db.prepare("SELECT status FROM progress WHERE account_id=? AND lesson_id=?").get(accountId, lesson.id);
  const timestamp = now();
  db.prepare(`INSERT INTO progress(account_id, course_id, lesson_id, status, score, updated_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(account_id, lesson_id) DO UPDATE SET
      status=excluded.status, score=excluded.score, updated_at=excluded.updated_at`)
    .run(accountId, course.id, lesson.id, status, score, timestamp);
  if (status === "completed" && previous?.status !== "completed") {
    recordLearningEvent(accountId, course.id, lesson.id, "lesson_complete", 0, score, timestamp);
  }
  return { courseSlug: slug, lessonNumber: Number(number), status, score };
}

export function saveLessonActivity(accountId, slug, number, { videoCompleted, quizCompleted, watchedSeconds = 0 } = {}) {
  const lesson = getLesson(slug, number, accountId);
  if (!lesson) return null;
  const course = db.prepare("SELECT id FROM courses WHERE slug=?").get(slug);
  const stored = db.prepare("SELECT quiz_json FROM lessons WHERE id=?").get(lesson.id);
  let quiz = {};
  try { quiz = JSON.parse(stored?.quiz_json || "{}"); } catch {}
  const quizQuestions = Array.isArray(quiz.questions) ? quiz.questions : quiz.question ? [quiz] : [];
  const requiresQuiz = quizQuestions.length > 0;
  const current = db.prepare("SELECT video_completed, quiz_completed FROM lesson_activity WHERE account_id=? AND lesson_id=?")
    .get(accountId, lesson.id);
  const nextVideo = Boolean(current?.video_completed || videoCompleted);
  const nextQuiz = Boolean(current?.quiz_completed || quizCompleted);
  const timestamp = now();
  db.prepare(`INSERT INTO lesson_activity(account_id, course_id, lesson_id, video_completed, quiz_completed, updated_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(account_id, lesson_id) DO UPDATE SET
      video_completed=excluded.video_completed, quiz_completed=excluded.quiz_completed, updated_at=excluded.updated_at`)
    .run(accountId, course.id, lesson.id, Number(nextVideo), Number(nextQuiz), timestamp);
  const watchSeconds = Math.min(21600, Math.max(0, Math.floor(Number(watchedSeconds) || 0)));
  if (watchSeconds > 0 || (videoCompleted && !current?.video_completed)) {
    recordLearningEvent(accountId, course.id, lesson.id, "watch", watchSeconds, null, timestamp);
  }
  if (quizCompleted && !current?.quiz_completed) recordLearningEvent(accountId, course.id, lesson.id, "quiz", 0, null, timestamp);
  if (nextVideo || nextQuiz) saveProgress(accountId, slug, number, "completed");
  return getProgress(accountId, slug).find(row => row.lessonNumber === Number(number)) || null;
}

export function getProgress(accountId, slug = null) {
  const rows = slug
    ? db.prepare(`SELECT p.status, p.score, p.updated_at AS progress_updated_at,
          a.video_completed, a.quiz_completed, a.updated_at AS activity_updated_at,
          l.number, l.title, l.quiz_json, c.slug
        FROM lessons l JOIN courses c ON c.id=l.course_id
        LEFT JOIN progress p ON p.lesson_id=l.id AND p.account_id=?
        LEFT JOIN lesson_activity a ON a.lesson_id=l.id AND a.account_id=?
        WHERE c.slug=? AND (p.lesson_id IS NOT NULL OR a.lesson_id IS NOT NULL)
        ORDER BY l.number`).all(accountId, accountId, slug)
    : db.prepare(`SELECT p.status, p.score, p.updated_at AS progress_updated_at,
          a.video_completed, a.quiz_completed, a.updated_at AS activity_updated_at,
          l.number, l.title, l.quiz_json, c.slug
        FROM lessons l JOIN courses c ON c.id=l.course_id
        LEFT JOIN progress p ON p.lesson_id=l.id AND p.account_id=?
        LEFT JOIN lesson_activity a ON a.lesson_id=l.id AND a.account_id=?
        WHERE p.lesson_id IS NOT NULL OR a.lesson_id IS NOT NULL
        ORDER BY COALESCE(p.updated_at, a.updated_at) DESC`).all(accountId, accountId);
  return rows.map(row => ({ courseSlug: row.slug, lessonNumber: row.number, title: row.title,
    status: row.status || "in_progress", score: row.score,
    videoCompleted: Boolean(row.video_completed || row.status === "completed"),
    quizCompleted: Boolean(row.quiz_completed || row.status === "completed"),
    quizRequired: (() => { try { const quiz = JSON.parse(row.quiz_json || "{}"); return (Array.isArray(quiz.questions) ? quiz.questions.length : quiz.question ? 1 : 0) > 0; } catch { return false; } })(),
    updatedAt: row.progress_updated_at || row.activity_updated_at }));
}

export function createNote(accountId, slug, number, body, videoSecond = 0) {
  const lesson = getLesson(slug, number, accountId);
  if (!lesson) return null;
  const course = db.prepare("SELECT id FROM courses WHERE slug=?").get(slug);
  const id = randomUUID();
  const time = now();
  db.prepare(`INSERT INTO notes(id, account_id, course_id, lesson_id, video_second, body, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, accountId, course.id, lesson.id, videoSecond, body, time, time);
  recordLearningEvent(accountId, course.id, lesson.id, "note", 0, null, time);
  return { id, courseSlug: slug, lessonNumber: Number(number), videoSecond, body, createdAt: time, updatedAt: time };
}

export function listNotes(accountId, slug, number) {
  const lesson = getLesson(slug, number, accountId);
  if (!lesson) return null;
  return db.prepare(`SELECT id, video_second, body, created_at, updated_at FROM notes
      WHERE account_id=? AND lesson_id=? ORDER BY video_second, created_at`)
    .all(accountId, lesson.id)
    .map(row => ({ id: row.id, videoSecond: row.video_second, body: row.body,
      createdAt: row.created_at, updatedAt: row.updated_at }));
}

export function listAllNotes(accountId) {
  return db.prepare(`SELECT n.id, n.video_second, n.body, n.created_at, c.slug,
      c.title AS course_title, l.number AS lesson_number, l.title AS lesson_title
      FROM notes n JOIN courses c ON c.id=n.course_id JOIN lessons l ON l.id=n.lesson_id
      WHERE n.account_id=? ORDER BY n.updated_at DESC`).all(accountId)
    .map(row => ({ id: row.id, videoSecond: row.video_second, body: row.body,
      courseSlug: row.slug, courseTitle: row.course_title, lessonNumber: row.lesson_number,
      lessonTitle: row.lesson_title, createdAt: row.created_at }));
}

export function deleteNote(accountId, noteId) {
  const result = db.prepare("DELETE FROM notes WHERE id=? AND account_id=?").run(noteId, accountId);
  return Number(result.changes) > 0;
}

export function enroll(accountId, slug) {
  const course = db.prepare("SELECT id FROM courses WHERE slug=? AND (visibility='public' OR owner_id=?)")
    .get(slug, accountId);
  if (!course) return null;
  const enrolledAt = now();
  const result = db.prepare(`INSERT INTO enrollments(account_id, course_id, enrolled_at) VALUES (?, ?, ?)
      ON CONFLICT(account_id, course_id) DO NOTHING`).run(accountId, course.id, enrolledAt);
  return { courseSlug: slug, enrolledAt, alreadyEnrolled: Number(result.changes) === 0, course: getCourse(slug, accountId) };
}

export function setCourseVisibility(accountId, slug, visibility, inCommunity = null) {
  if (!["public", "private"].includes(visibility)) return null;
  if (inCommunity !== null) {
    const commVal = inCommunity ? 1 : 0;
    const result = db.prepare("UPDATE courses SET visibility=?, in_community=? WHERE slug=? AND owner_id=? AND origin='local-generated'")
      .run(visibility, commVal, slug, accountId);
    return Number(result.changes) ? getCourse(slug, accountId) : null;
  }
  const result = db.prepare("UPDATE courses SET visibility=? WHERE slug=? AND owner_id=? AND origin='local-generated'")
    .run(visibility, slug, accountId);
  return Number(result.changes) ? getCourse(slug, accountId) : null;
}

export function setCourseCommunity(accountId, slug, inCommunity) {
  const commVal = inCommunity ? 1 : 0;
  const sql = commVal
    ? "UPDATE courses SET in_community=1, visibility='public' WHERE slug=? AND owner_id=? AND origin='local-generated'"
    : "UPDATE courses SET in_community=0 WHERE slug=? AND owner_id=? AND origin='local-generated'";
  const result = db.prepare(sql).run(slug, accountId);
  return Number(result.changes) ? getCourse(slug, accountId) : null;
}

export function deleteCourse(accountId, slug) {
  const course = db.prepare("SELECT id, owner_id, origin FROM courses WHERE slug=?").get(slug);
  if (!course) return false;
  const canDelete = Boolean(course.owner_id && course.owner_id === accountId);
  if (!canDelete) return false;

  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM progress WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM notes WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM enrollments WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM study_plans WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM roadmap_courses WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM course_videos WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM placement_attempts WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM learning_events WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM lessons WHERE course_id=?").run(course.id);
    db.prepare("DELETE FROM courses WHERE id=?").run(course.id);
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function unenrollCourse(accountId, slug) {
  const course = db.prepare("SELECT id FROM courses WHERE slug=?").get(slug);
  if (!course) return false;
  const res = db.prepare("DELETE FROM enrollments WHERE account_id=? AND course_id=?").run(accountId, course.id);
  return Number(res.changes) > 0;
}

function roadmapStages(row) {
  let parsed = [];
  try { parsed = JSON.parse(row.stages_json || "[]"); } catch {}
  if (!Array.isArray(parsed) || !parsed.length) parsed = [{ number: 1, title: "Stage 1" }];
  return parsed.slice(0, 20).map((stage, index) => ({
    number: index + 1,
    title: String(stage?.title || "Stage " + (index + 1)).trim().slice(0, 100) || "Stage " + (index + 1)
  }));
}

export function getRoadmap(roadmapId, accountId = null) {
  const row = db.prepare(`SELECT r.*, a.display_name AS owner_name FROM roadmaps r
      JOIN accounts a ON a.id=r.account_id WHERE r.id=? AND (r.visibility='public' OR r.account_id=?)`)
    .get(roadmapId, accountId || "");
  if (!row) return null;
  const isOwner = Boolean(accountId && row.account_id === accountId);
  const isEnrolled = Boolean(accountId && (isOwner || db.prepare("SELECT 1 FROM roadmap_enrollments WHERE roadmap_id=? AND account_id=?").get(roadmapId, accountId)));
  const learnerCount = Number(db.prepare("SELECT COUNT(*) AS total FROM roadmap_enrollments WHERE roadmap_id=?").get(roadmapId).total) || 0;
  const stages = roadmapStages(row);
  const stageNumbers = new Set(stages.map(stage => stage.number));
  const courseRows = db.prepare(`SELECT c.slug, c.title, c.creator, c.duration, c.lesson_count AS lessonCount,
      c.video_id AS videoId, c.thumbnail_url AS thumbnailUrl, c.visibility, c.owner_id,
      rc.stage_number AS stageNumber, rc.position,
      (SELECT COUNT(*) FROM progress p WHERE p.account_id=? AND p.course_id=c.id AND p.status IN ('completed','skipped')) AS completedLessons
      FROM roadmap_courses rc JOIN courses c ON c.id=rc.course_id
      WHERE rc.roadmap_id=? AND (c.visibility='public' OR c.owner_id=?) ORDER BY rc.stage_number, rc.position`).all(accountId || "", roadmapId, accountId || "");
  const courses = courseRows.map(course => ({
    slug: course.slug, title: course.title, creator: course.creator, duration: course.duration,
    lessonCount: course.lessonCount, videoId: course.videoId, thumbnailUrl: course.thumbnailUrl,
    visibility: course.visibility, stageNumber: stageNumbers.has(course.stageNumber) ? course.stageNumber : 1,
    completedLessons: Number(course.completedLessons) || 0,
    progressPercent: course.lessonCount ? Math.min(100, Math.round((Number(course.completedLessons) || 0) / course.lessonCount * 100)) : 0,
    isOwner: Boolean(accountId && course.owner_id === accountId),
    canView: course.visibility === "public" || Boolean(accountId && course.owner_id === accountId)
  }));
  return {
    id: row.id, name: row.name, visibility: row.visibility, isOwner, isEnrolled,
    ownerName: row.owner_name, learnerCount,
    learners: (isOwner || isEnrolled) ? db.prepare(`SELECT a.id, a.display_name AS displayName, a.avatar_url AS avatarUrl, re.enrolled_at AS enrolledAt
      FROM roadmap_enrollments re JOIN accounts a ON a.id=re.account_id
      WHERE re.roadmap_id=? ORDER BY re.enrolled_at DESC LIMIT 50`).all(roadmapId) : [],
    createdAt: row.created_at, updatedAt: row.updated_at, stages: stages.map(stage => ({
      ...stage, courses: courses.filter(course => course.stageNumber === stage.number)
    })), courses
  };
}

export function listRoadmaps(accountId) {
  return db.prepare("SELECT id FROM roadmaps WHERE account_id=? ORDER BY created_at DESC").all(accountId)
    .map(row => getRoadmap(row.id, accountId)).filter(Boolean);
}

export function listCommunityRoadmaps(accountId = null) {
  return db.prepare("SELECT id FROM roadmaps WHERE visibility='public' ORDER BY updated_at DESC")
    .all().map(row => getRoadmap(row.id, accountId)).filter(Boolean);
}

export function listEnrolledRoadmaps(accountId) {
  return db.prepare(`SELECT r.id FROM roadmap_enrollments re JOIN roadmaps r ON r.id=re.roadmap_id
      WHERE re.account_id=? AND r.account_id<>? ORDER BY re.enrolled_at DESC`)
    .all(accountId, accountId).map(row => getRoadmap(row.id, accountId)).filter(Boolean);
}

export function enrollRoadmap(accountId, roadmapId) {
  const roadmap = db.prepare("SELECT id, account_id FROM roadmaps WHERE id=? AND visibility='public'").get(roadmapId);
  if (!roadmap) return null;
  if (roadmap.account_id === accountId) return { roadmap: getRoadmap(roadmapId, accountId), alreadyEnrolled: true };
  const timestamp = now();
  db.exec("BEGIN");
  try {
    const membership = db.prepare(`INSERT INTO roadmap_enrollments(roadmap_id, account_id, enrolled_at)
      VALUES (?, ?, ?) ON CONFLICT(roadmap_id, account_id) DO NOTHING`).run(roadmapId, accountId, timestamp);
    const courses = db.prepare(`SELECT c.id FROM roadmap_courses rc JOIN courses c ON c.id=rc.course_id
      WHERE rc.roadmap_id=? AND c.visibility='public'`).all(roadmapId);
    const addCourse = db.prepare(`INSERT INTO enrollments(account_id, course_id, enrolled_at)
      VALUES (?, ?, ?) ON CONFLICT(account_id, course_id) DO NOTHING`);
    for (const course of courses) addCourse.run(accountId, course.id, timestamp);
    db.exec("COMMIT");
    return { roadmap: getRoadmap(roadmapId, accountId), alreadyEnrolled: Number(membership.changes) === 0 };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function createRoadmap(accountId, name) {
  const id = randomUUID();
  const time = now();
  const stages = [{ number: 1, title: "Stage 1" }];
  db.prepare("INSERT INTO roadmaps(id, account_id, name, visibility, stages_json, created_at, updated_at) VALUES (?, ?, ?, 'private', ?, ?, ?)")
    .run(id, accountId, name, JSON.stringify(stages), time, time);
  return getRoadmap(id, accountId);
}

export function setRoadmapStages(accountId, roadmapId, inputStages, name = null) {
  const roadmap = db.prepare("SELECT id, name FROM roadmaps WHERE id=? AND account_id=?").get(roadmapId, accountId);
  if (!roadmap) return null;
  const stages = Array.isArray(inputStages) && inputStages.length
    ? inputStages.slice(0, 20).map((stage, index) => ({
        number: index + 1,
        title: String(stage?.title || "Stage " + (index + 1)).trim().slice(0, 100) || "Stage " + (index + 1),
        courseSlugs: Array.isArray(stage?.courseSlugs) ? stage.courseSlugs.slice(0, 100) : []
      }))
    : [{ number: 1, title: "Stage 1", courseSlugs: [] }];
  const allSlugs = stages.flatMap(stage => stage.courseSlugs);
  if (allSlugs.length > 100 || allSlugs.some(slug => typeof slug !== "string") || new Set(allSlugs).size !== allSlugs.length) {
    const error = new Error("Roadmaps can contain up to 100 unique courses.");
    error.status = 400;
    throw error;
  }
  const getCourse = db.prepare("SELECT id FROM courses WHERE slug=? AND (visibility='public' OR owner_id=?)");
  const resolved = stages.map(stage => stage.courseSlugs.map(slug => ({ slug, course: getCourse.get(slug, accountId) })));
  if (resolved.some(stage => stage.some(item => !item.course))) {
    const error = new Error("One of those courses is private or no longer available.");
    error.status = 404;
    throw error;
  }
  const timestamp = now();
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM roadmap_courses WHERE roadmap_id=?").run(roadmapId);
    const add = db.prepare("INSERT INTO roadmap_courses(roadmap_id, course_id, stage_number, position) VALUES (?, ?, ?, ?)");
    stages.forEach((stage, stageIndex) => stage.courseSlugs.forEach((slug, position) => {
      const course = resolved[stageIndex].find(item => item.slug === slug)?.course;
      add.run(roadmapId, course.id, stage.number, position);
      db.prepare(`INSERT INTO enrollments(account_id, course_id, enrolled_at) VALUES (?, ?, ?)
        ON CONFLICT(account_id, course_id) DO NOTHING`).run(accountId, course.id, timestamp);
      db.prepare(`INSERT INTO enrollments(account_id, course_id, enrolled_at)
        SELECT re.account_id, c.id, ? FROM roadmap_enrollments re JOIN courses c ON c.id=?
        WHERE re.roadmap_id=? AND c.visibility='public'
        ON CONFLICT(account_id, course_id) DO NOTHING`).run(timestamp, course.id, roadmapId);
    }));
    db.prepare("UPDATE roadmaps SET name=?, stages_json=?, updated_at=? WHERE id=? AND account_id=?")
      .run(name === null ? roadmap.name : name, JSON.stringify(stages.map(({ number, title }) => ({ number, title }))), timestamp, roadmapId, accountId);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getRoadmap(roadmapId, accountId);
}

export function setRoadmapVisibility(accountId, roadmapId, visibility) {
  if (!["public", "private"].includes(visibility)) return null;
  const result = db.prepare("UPDATE roadmaps SET visibility=?, updated_at=? WHERE id=? AND account_id=?")
    .run(visibility, now(), roadmapId, accountId);
  return Number(result.changes) ? getRoadmap(roadmapId, accountId) : null;
}

export function deleteRoadmap(accountId, roadmapId) {
  return Number(db.prepare("DELETE FROM roadmaps WHERE id=? AND account_id=?").run(roadmapId, accountId).changes) > 0;
}

export function saveQuizAttempt(accountId, slug, number, answers, questionIndex = null) {
  const lesson = getLesson(slug, number, accountId);
  if (!lesson) return null;
  const stored = db.prepare("SELECT quiz_json FROM lessons WHERE id=?").get(lesson.id);
  let quiz = {};
  try { quiz = JSON.parse(stored?.quiz_json || "{}"); } catch { quiz = {}; }
  const allQuestions = Array.isArray(quiz.questions) && quiz.questions.length
    ? quiz.questions.slice(0, 10)
    : quiz.question ? [quiz] : [];
  const questions = Number.isInteger(questionIndex) ? [allQuestions[questionIndex]].filter(Boolean) : allQuestions;
  const answerList = Array.isArray(answers) ? answers : [answers];
  if (!questions.length) return null;
  const results = questions.map((question, index) => {
    const numericAnswer = Number(answerList[index]);
    const correct = Number.isInteger(numericAnswer) && Number.isInteger(question.answerIndex)
      ? numericAnswer === question.answerIndex
      : answerList[index] === String(lesson.number);
    return { correct, correctAnswer: Number.isInteger(question.answerIndex) ? question.answerIndex : null,
      explanation: question.explanation || "Review this lesson and try again.",
      replaySeconds: Math.max(0, Number(question.replaySeconds) || lesson.startSeconds || 0) };
  });
  const correctCount = results.filter(result => result.correct).length;
  const correct = correctCount === questions.length;
  const score = Math.round(correctCount / questions.length * 100);
  const course = db.prepare("SELECT id FROM courses WHERE slug=?").get(slug);
  const id = randomUUID();
  const createdAt = now();
  db.prepare(`INSERT INTO quiz_attempts(id, account_id, course_id, lesson_id, answer, is_correct, score, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, accountId, course.id, lesson.id, JSON.stringify(answerList), Number(correct), score, createdAt);
  const progress = saveLessonActivity(accountId, slug, number, { quizCompleted: true });
  return { id, correct, score, correctCount, total: questions.length,
    feedback: correct ? "Perfect score." : correctCount + " of " + questions.length + " correct.",
    questions: results, progress, createdAt };
}

function dashboardLearningStats(accountId) {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const lessonRows = db.prepare(`SELECT lesson_id FROM learning_events
      WHERE account_id=? AND kind='lesson_complete' AND created_at>=?
      UNION SELECT lesson_id FROM progress WHERE account_id=? AND status='completed' AND updated_at>=?`)
    .all(accountId, since, accountId, since);
  const watchedSeconds = db.prepare(`SELECT COALESCE(SUM(seconds), 0) AS seconds FROM learning_events
      WHERE account_id=? AND kind='watch' AND created_at>=?`).get(accountId, since).seconds;
  const quizSummary = db.prepare(`SELECT COALESCE(AVG(COALESCE(score, is_correct * 100.0)), 0) AS score, COUNT(*) AS attempts
      FROM quiz_attempts WHERE account_id=?`).get(accountId);
  const activityDays = db.prepare(`SELECT day FROM (
      SELECT substr(created_at, 1, 10) AS day FROM learning_events WHERE account_id=?
      UNION SELECT substr(updated_at, 1, 10) AS day FROM progress WHERE account_id=? AND status='completed'
      UNION SELECT substr(updated_at, 1, 10) AS day FROM lesson_activity WHERE account_id=? AND (video_completed=1 OR quiz_completed=1)
      UNION SELECT substr(created_at, 1, 10) AS day FROM quiz_attempts WHERE account_id=?
    ) WHERE day<>'' ORDER BY day DESC LIMIT 400`).all(accountId, accountId, accountId, accountId).map(row => row.day);
  const daySet = new Set(activityDays);
  const today = new Date().toISOString().slice(0, 10);
  const previous = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let activeDay = daySet.has(today) ? today : daySet.has(previous) ? previous : null;
  let streakDays = 0;
  while (activeDay && daySet.has(activeDay)) {
    streakDays += 1;
    const prior = new Date(activeDay + "T00:00:00.000Z");
    prior.setUTCDate(prior.getUTCDate() - 1);
    activeDay = prior.toISOString().slice(0, 10);
  }

  const activityCounts = db.prepare(`SELECT day, COUNT(*) AS count FROM (
      SELECT substr(created_at, 1, 10) AS day FROM learning_events WHERE account_id=?
      UNION ALL SELECT substr(updated_at, 1, 10) AS day FROM progress WHERE account_id=? AND status='completed'
      UNION ALL SELECT substr(updated_at, 1, 10) AS day FROM lesson_activity WHERE account_id=? AND (video_completed=1 OR quiz_completed=1)
      UNION ALL SELECT substr(created_at, 1, 10) AS day FROM quiz_attempts WHERE account_id=?
    ) WHERE day<>'' GROUP BY day`).all(accountId, accountId, accountId, accountId);
  const heatmap = {};
  let totalContributions = 0;
  for (const r of activityCounts) {
    heatmap[r.day] = Number(r.count);
    totalContributions += Number(r.count);
  }

  const sortedDays = Array.from(daySet).sort();
  let bestStreakDays = 0;
  let run = 0;
  let prevDay = null;
  for (const d of sortedDays) {
    if (!prevDay) {
      run = 1;
    } else {
      const prevDate = new Date(prevDay + "T00:00:00.000Z");
      prevDate.setUTCDate(prevDate.getUTCDate() + 1);
      if (prevDate.toISOString().slice(0, 10) === d) {
        run += 1;
      } else {
        run = 1;
      }
    }
    if (run > bestStreakDays) bestStreakDays = run;
    prevDay = d;
  }
  bestStreakDays = Math.max(bestStreakDays, streakDays);

  return { streakDays, bestStreakDays, activeDaysCount: daySet.size, totalContributions, activityHeatmap: heatmap,
    activeToday: daySet.has(today), lessonsThisWeek: lessonRows.length,
    quizScore: Number(quizSummary.attempts) ? Math.round(Number(quizSummary.score)) : null,
    quizAttempts: Number(quizSummary.attempts), watchedSecondsThisWeek: Number(watchedSeconds) || 0 };
}

export function dashboard(accountId) {
  const courses = listCourses(accountId).filter(course => (course.isGenerated && course.isOwner));
  const enrolledIds = db.prepare(`SELECT c.slug FROM enrollments e JOIN courses c ON c.id=e.course_id
      WHERE e.account_id=? ORDER BY e.enrolled_at DESC`).all(accountId).map(row => row.slug);
  const enrolledCourses = enrolledIds.map(slug => getCourse(slug, accountId)).filter(Boolean);
  const completed = db.prepare("SELECT COUNT(*) AS total FROM progress WHERE account_id=? AND status='completed'").get(accountId).total;
  const noteCount = db.prepare("SELECT COUNT(*) AS total FROM notes WHERE account_id=?").get(accountId).total;
  const account = getAccount(accountId);
  return { account, courses, enrolledCourses, roadmaps: listRoadmaps(accountId), enrolledRoadmaps: listEnrolledRoadmaps(accountId), progress: getProgress(accountId),
    stats: dashboardLearningStats(accountId), completedLessons: completed, noteCount };
}

export function recordSupportMessage({ name, email, category, message, userId = null }) {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO support_messages (id, name, email, category, message, user_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, email, category, message, userId, createdAt);
  return { id, createdAt };
}

