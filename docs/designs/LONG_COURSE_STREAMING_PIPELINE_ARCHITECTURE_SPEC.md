# Long Course Streaming Pipeline & Just-in-Time (JIT) Architecture Specification

**Status:** Approved & Implementation-Ready (Post EGM Goldfish Review)  
**Author:** Antigravity / Elephant Lead Architect  
**Reviewers:** Hostile Design Critic (`egm-design`), Implementation Readiness Auditor (`egm-implementation-readiness`)  
**Resolution Document:** [`docs/designs/LONG_COURSE_STREAMING_PIPELINE_ARCHITECTURE_RESOLUTION.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/LONG_COURSE_STREAMING_PIPELINE_ARCHITECTURE_RESOLUTION.md)  
**Target Codebases:** `src/course-pipeline.mjs`, `src/providers.mjs`, `src/db.mjs`, `server.mjs`, `public/app.js`

---

## 1. Executive Summary & Problem Diagnosis

### 1.1 The Core Problem
When a user submits a long-form playlist or massive course (e.g., *"Java Full Course 2026"*, consisting of 50 videos and 3,333 minutes / ~55.5 hours), the legacy CourseIt pipeline exhibits the **"Cliff-hanger Monolith"** anti-pattern:

1. **Unbounded Wait Times (1.5 to 2.5 hours)**:
   - For 50 videos, each video transcript is split into 14,000-character sub-chunks (often 5 to 8 chunks per video).
   - This triggers **250 to 400 sequential LLM API calls** (`requestNvidiaChat` with 16k token response schemas).
   - At 15–25 seconds per LLM invocation, total generation time reaches **60 to 120+ minutes**.
2. **All-or-Nothing Availability**:
   - The course entity is only written to SQLite in Step 6 (`saveJob`) *after all 50 videos and 400 chunks finish*.
   - Even when Video 1 and Video 2 (Day 1 of study) finish within 60 seconds, the learner is locked out for 2 hours.
   - At Video 9 (as shown in production logs), 119 lessons have already been generated in memory, yet the learner cannot access a single lesson, quiz, or note.
3. **In-Memory Volatility & Catastrophic Loss**:
   - Intermediate lessons are stored in an in-memory array (`const allLessons = [];`).
   - If the server restarts, encounters an unhandled exception, hits an API quota ceiling (429), or network drops on Video 48, **100% of generated lessons are lost**, and the entire job fails.
4. **Head-of-Line Starvation**:
   - A single user submitting a 50-video playlist ties up the pipeline, blocking all incoming users from even initializing a simple 2-video course.

```mermaid
flowchart TD
    subgraph Current_Monolith ["Current Anti-Pattern: Monolithic Sequential Queue"]
        A1[Submit 50-video playlist] --> A2[Wait 3 mins: 50 sequential transcripts]
        A2 --> A3[Wait 90-120 mins: 350 sequential LLM calls in memory]
        A3 --> A4{Crash or Quota Exceeded?}
        A4 -- Yes --> A5[FAIL: 2 hours of generated work lost]
        A4 -- No --> A6[Write Course to SQLite at minute 115]
        A6 --> A7[Learner finally unlocked after 2 hours]
    end

    subgraph Proposed_JIT ["Target Architecture: Dual-Lane Streaming JIT Engine"]
        B1[Submit 50-video playlist] --> B2[Phase 1: Instant Scaffold in Fast Lane in 15s]
        B2 --> B3[Fixed Milestone Slots Written to SQLite Immediately]
        B3 --> B4[Phase 2: Day 1 Deep Synthesis in 30-45s]
        B4 --> B5[Learner Starts Studying Day 1 Immediately!]
        B5 --> B6[Phase 3: Background Worker Pool with In-Place SQLite Checkpointing]
        B6 --> B7[Days 2-21 synthesized while learner studies Day 1]
    end
```

---

## 2. Core Architectural Pillars

### Pillar 1: Instant Course Scaffold (Time-to-First-Click < 20 Seconds)
* Step 1 & 2 extract playlist metadata, video titles, durations, and YouTube description chapters.
* **Deterministic Milestone Anchoring**: Establishes fixed milestone lesson slots per video (derived from chapters or deterministic 15–20 minute segments).
* Course, videos, and initial curriculum outline are **immediately persisted to SQLite** with `build_status = 'scaffold'`.
* The course is instantly available at `/courses/:slug`. The learner sees the full multi-week plan, total duration, and module structure immediately.

### Pillar 2: Priority-Driven Progressive Synthesis (Front-to-Back JIT)
* Synthesis is prioritized according to pedagogical sequence:
  1. **Tier 0 (Immediate)**: Day 1 lessons and quizzes (Video 1 & 2). Ready in under 45 seconds.
  2. **Tier 1 (Proactive)**: Day 2 and Day 3 lessons, generated while the user reviews Day 1.
  3. **Tier 2 (Background Pool)**: Remaining days processed in the background with controlled concurrency.
* **On-Demand Priority Jump**: If a user clicks on Day 5 or a specific lesson, that video's synthesis is immediately promoted to the head of the worker queue and ready within ~25 seconds.

### Pillar 3: Deterministic Milestone Anchoring & In-Place Slot Updates (Zero Deletion / Zero Cascade)
* Scaffold lessons are assigned permanent UUIDs and immutable `(course_id, number, day_number)`.
* When background workers synthesize deep content, they execute in-place `UPDATE lessons SET content_markdown = ?, quiz_json = ?, synthesis_state = 'completed' WHERE id = ?`.
* **Zero deletions, zero re-numbering, zero cascading progress loss**. All URLs, bookmarks, and learner notes remain permanently stable.

### Pillar 4: Dual-Lane Queue Architecture (Fast-Lane vs Deep-Lane)
* Eliminates Head-of-Line starvation:
  * **Lane 1: Fast Interactive Lane (Concurrency: 2)**: Dedicated exclusively to Phase 1 Scaffolding (< 20s), Phase 2 Day 1 synthesis (< 45s), and on-demand user click priority jumps. Guaranteed zero-wait start for incoming courses.
  * **Lane 2: Background Synthesis Lane (Concurrency: 2)**: Dedicated to progressive synthesis of Videos 3..N.
* Powered by a native 12-line vanilla async pool (`asyncPool`). Zero external npm dependencies.

---

## 3. Database Schema Upgrades & Migrations (`src/db.mjs`)

### 3.1 Migration Mechanics (Safe & Idempotent via `ensureColumn`)
Using CourseIt's established `ensureColumn` pattern, the migration executes safely without data loss. Existing seeded courses default to `'completed'` to ensure immediate backward compatibility.

```sql
-- SQLite Schema Updates
ALTER TABLE courses ADD COLUMN build_status TEXT DEFAULT 'completed';
-- Values: 'scaffold' (0-20s), 'day1_ready' (30-45s), 'synthesizing' (background), 'completed' (100%)

ALTER TABLE courses ADD COLUMN completed_lessons_count INTEGER DEFAULT 0;

ALTER TABLE lessons ADD COLUMN synthesis_state TEXT DEFAULT 'completed';
-- Values:
-- 'scaffold': Structural placeholder with outline & estimated timestamps
-- 'synthesizing': Currently being processed by an LLM worker
-- 'completed': Full deep notes, code blocks, and 3-question active recall quizzes
-- 'fallback': Chapter-derived structured lesson if AI generation timed out

ALTER TABLE generation_jobs ADD COLUMN checkpoint_json TEXT DEFAULT '{}';
-- Stores: { completedVideoIds: ["id1", "id2"], currentVideoIndex: 9, totalVideos: 50, chunksCompleted: 119 }

ALTER TABLE generation_jobs ADD COLUMN priority_video_id TEXT DEFAULT NULL;

-- High-Performance Indexes
CREATE INDEX IF NOT EXISTS idx_lessons_course_video ON lessons(course_id, video_id);
CREATE INDEX IF NOT EXISTS idx_generation_jobs_course ON generation_jobs(course_id);
```

### 3.2 SQLite Engine Hardening (`PRAGMA busy_timeout = 5000`)
To prevent `SQLITE_BUSY: database is locked` errors during concurrent worker writes and student progress reads:
```javascript
// src/db.mjs initialization
db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
```

### 3.3 Atomic Synchronous Transaction Helper (`runTransaction`)
`DatabaseSync` does not provide `.transaction()`. All atomic write batches use:
```javascript
export function runTransaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
```
*Note: All asynchronous LLM HTTP calls execute outside database transactions. Only the resulting batch update is committed inside `runTransaction`.*

---

## 4. Execution Pipeline Engine (`src/course-pipeline.mjs`)

### 4.1 Native ES2024 Async Worker Pool (Zero Dependencies)
```javascript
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
```

### 4.2 Three-Phase Streaming Lifecycle

#### Phase 1: Scaffold Creation (Fast Lane < 20s)
1. `fetchYouTubeSource(parsed)` retrieves playlist metadata.
2. Build initial chapter-based curriculum using description timestamps and fallback milestones.
3. Call `createGeneratedCourse(...)` immediately:
   * Sets `build_status = 'scaffold'`.
   * Sets `synthesis_state = 'scaffold'` on placeholder lessons.
   * Day boundaries are assigned based on known video durations and frozen to prevent ripple effects.
4. Return `jobId` and `courseSlug` to frontend. UI displays course overview immediately.

#### Phase 2: Priority Synthesis of Day 1 (Fast Lane < 45s)
1. Select videos comprising Day 1 (typically first 1–2 videos matching user's daily study minutes, e.g. 60m).
2. Fetch transcripts via Supadata / description chapters.
3. Synthesize Day 1 lessons with high-priority token allocation.
4. Execute in-place slot updates inside `runTransaction`:
   ```javascript
   runTransaction(() => {
     updateVideoLessonsInDb(course.id, video.id, synthesizedLessons);
     updateCourseProgress(course.id);
   });
   ```
5. Transition course `build_status = 'day1_ready'`.
6. Frontend short-polling updates UI: *"Day 1 is ready! Start learning now."*

#### Phase 3: Background Worker Pool (Deep Lane)
1. Remaining videos enqueued into `asyncPool(2, remainingVideos, synthesizeVideo)`.
2. Each finished video updates SQLite in-place and records its ID in `generation_jobs.checkpoint_json`.
3. When all videos finish:
   * Asynchronously run Tavily Further Reading search.
   * Transition course `build_status = 'completed'`.
   * Dispatch completion email.

---

## 5. Client Synchronization & Unsynthesized Content Guard (`public/app.js`)

### 5.1 Lightweight Short-Polling Contract
* Zero WebSockets/SSE overhead. When viewing a course where `course.buildStatus !== 'completed'`:
  * Frontend polls `GET /api/courses/:slug/status` every 3.5 seconds.
  * Response: `{ buildStatus, completedLessonsCount, totalLessonsCount, activeVideoId }`.
  * Hot-swaps syllabus status badges and progress counters in place without reloading the page or disrupting the YouTube video player.

### 5.2 Unsynthesized Content Guard (Learner Clicking Ahead)
If a learner clicks "Next Lesson" or jumps into Day 4 before background synthesis completes:
* **Video Player**: Immediately loads and plays the YouTube video embed at the correct chapter timestamp.
* **Notes Tab**: Displays an animated skeleton loader + *"AI Study Guide is synthesizing in the background (Est. ~25s)..."*
* **Quiz Tab**: Displays *"Quiz will unlock once generation completes."*
* **Complete Button**: Temporarily disabled with a tooltip *"Available once synthesis completes"*, preventing empty progress corruption.
* **Priority Jump**: The client sends `POST /api/courses/:slug/prioritize-video` with `{ videoId }`. The scheduler immediately bumps this video to the head of the worker queue.

---

## 6. Token Economics & Fault Tolerance

| Scenario | Architectural Safeguard |
| :--- | :--- |
| **Server Restart / Crash** | `resumeCourseBuilds()` reads `checkpoint_json.completedVideoIds`, filters out completed videos, and resumes only remaining videos in Phase 3. Zero lost work. |
| **HTTP 429 Rate Limit** | Pauses Background Lane for a 60-second cool-down window. Banner in UI: *"Background enrichment briefly paused to comply with provider limits."* Resumes gracefully. |
| **User Tab Abandonment** | If no user activity or polling is recorded for 10 minutes, background workers pause (`status = 'paused_idle'`) to prevent burning 500k tokens. Reopening the course sends resume request. |
| **Macro-Chunking Efficiency** | Prompts grouped by 15–20 min chapters instead of 14k chars. Reduces total LLM calls from ~350 down to 75 (a **75% reduction in API calls**). |

---

## 7. Mathematical & Performance Benchmarks

| Metric | Legacy Monolithic Pipeline | Proposed Streaming JIT Pipeline | Impact |
| :--- | :--- | :--- | :--- |
| **Time to First Click (Syllabus)** | 60–120 minutes | **15–20 seconds** | **99.6% faster** |
| **Time to First Lesson (Playable)** | 60–120 minutes | **35–45 seconds** | **99.3% faster** |
| **Total LLM Invocations (50 videos)**| ~350 sequential calls | **~75 macro calls** | **78.5% call reduction** |
| **Crash Work Loss** | 100% loss (in-memory) | **0% loss** (SQLite checkpoints) | **Complete fault resilience** |
| **Multi-User Blocking** | Severe (20m lockouts) | **None** (Dual-lane separation) | **Zero starvation** |

---

## 8. Rollout & Verification Plan

1. **Step 1: Database Migration (`src/db.mjs`)**:
   - Add columns via `ensureColumn` and create composite indexes.
   - Configure `PRAGMA busy_timeout = 5000;`.
   - Add `runTransaction` helper.
2. **Step 2: Pipeline Refactoring (`src/course-pipeline.mjs`)**:
   - Implement `asyncPool`.
   - Implement Phase 1 Scaffold, Phase 2 Day 1 Synthesis, and Phase 3 Background Worker.
   - Implement checkpoint persistence and resumption in `resumeCourseBuilds()`.
3. **Step 3: Server API Endpoints (`server.mjs`)**:
   - Implement `GET /api/courses/:slug/status`.
   - Implement `POST /api/courses/:slug/prioritize-video`.
4. **Step 4: Frontend Hydration & Unsynthesized Guard (`public/app.js`)**:
   - Implement 3.5s status polling on active courses.
   - Implement skeleton loader and disabled completion guard on unsynthesized lessons.
5. **Step 5: Automated Testing & Verification**:
   - Run full regression suite (`scripts/test_runner.mjs`, `scripts/test_live_server.mjs`).
   - Run Playwright test simulating a multi-video course creation, verifying time-to-first-click < 20s and background hydration.
   - Run `graphify update .`.
