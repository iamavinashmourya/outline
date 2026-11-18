# EGM Architecture Resolution: Long Course Streaming & Just-in-Time (JIT) Pipeline

**Document Under Resolution:** [`docs/designs/LONG_COURSE_STREAMING_PIPELINE_ARCHITECTURE_SPEC.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/LONG_COURSE_STREAMING_PIPELINE_ARCHITECTURE_SPEC.md)  
**Reviewing Personas:** 
- `egm-design` (Hostile Design Critic)
- `egm-implementation-readiness` (Implementation Readiness Auditor)  
**Resolving Architect:** Elephant Lead Architect  
**Status:** **APPROVED & FULLY RESOLVED**

---

## 1. Synthesis of Goldfish Findings

Both Goldfish review agents independently identified critical vulnerabilities in the initial streaming proposal. The primary risks centered around:
1. **Relational Scaffold Disconnect & Foreign Key Cascades:** Pre-allocating placeholder rows and replacing them with newly generated LLM outputs would trigger `UNIQUE(course_id, number)` constraint collisions or wipe student progress/notes via `ON DELETE CASCADE`.
2. **Database Engine Incompatibility:** `db.transaction()` does not exist in `node:sqlite` (`DatabaseSync`), and missing `busy_timeout` would cause concurrent transaction crashes (`SQLITE_BUSY`).
3. **Multi-User Head-of-Line Starvation:** Two 50-video playlists would monopolize all workers, blocking incoming users from even getting Phase 1 scaffolding for 20+ minutes.
4. **Phantom Transport & Client Sync:** Hand-waving SSE/WebSocket in a zero-dependency `node:http` stack; lack of polling contract on `/courses/:slug`.
5. **Learner Jumping into Unsynthesized Content:** Unhandled empty states when a user clicks ahead into Day 2 before synthesis completes.
6. **Token Burn on User Abandonment:** Burning 500k tokens on abandoned courses where the user closed the tab after 30 seconds.

---

## 2. Comprehensive Resolution Matrix

| Issue ID | Reviewer | Core Vulnerability | Agreed Resolution & Architectural Decision |
| :--- | :--- | :--- | :--- |
| **RES-1** | Design & Readiness | **Relational Integrity & Number Collisions**<br>Pre-allocated lessons replaced by non-deterministic LLM counts violate `UNIQUE(course_id, number)` and trigger FK cascades on student notes/progress. | **Adopt Deterministic Milestone Anchoring & In-Place Slot Updates**:<br>• In Phase 1, YouTube description chapters or deterministic 15–20 min intervals establish fixed milestone slots.<br>• Lessons are assigned permanent UUIDs and immutable `(course_id, number, day_number)`.<br>• Synthesis prompts are constrained to populate notes and quizzes for each specific slot.<br>• Background workers execute in-place `UPDATE lessons SET content_markdown = ?, quiz_json = ?, synthesis_state = 'completed' WHERE id = ?`.<br>• **Zero deletions, zero number shifting, zero FK cascades.** |
| **RES-2** | Design & Readiness | **SQLite Transaction & Concurrency Crash**<br>`db.transaction()` is non-existent in `node:sqlite`. Missing `busy_timeout` causes `SQLITE_BUSY`. | **Native SQLite Transaction Helper & Busy Timeout**:<br>• Execute `db.exec("PRAGMA busy_timeout = 5000;");` on startup.<br>• All LLM HTTP calls execute outside database transactions.<br>• Batch commits run synchronously inside atomic `BEGIN IMMEDIATE` / `COMMIT` blocks via helper `runTransaction(db, fn)`. |
| **RES-3** | Design | **Head-of-Line Starvation**<br>Two 50-video builds block all incoming users from instant scaffolding for 20 minutes. | **Dual-Lane Queue Architecture**:<br>• **Fast Interactive Lane (Concurrency: 2)**: Strictly dedicated to Phase 1 Scaffolding (< 20s), Phase 2 Day 1 synthesis (< 45s), and user on-demand priority clicks.<br>• **Background Synthesis Lane (Concurrency: 2)**: Dedicated to progressive synthesis of remaining videos (Days 2..N).<br>• Guaranteed 0-second queuing for all incoming courses. |
| **RES-4** | Readiness | **Zero External Dependencies**<br>The spec referenced `p-limit: 2`, violating CourseIt's zero-dependency policy. | **Vanilla ES2024 Async Worker Pool**:<br>• Implement a self-contained 12-line `asyncPool(concurrencyLimit, items, iteratorFn)` helper in `src/course-pipeline.mjs`. Zero npm dependencies. |
| **RES-5** | Design & Readiness | **Transport & Client Sync Contract**<br>Undefined SSE/WebSocket transport in vanilla `node:http`. | **Lightweight Short-Polling Contract**:<br>• Reject WebSockets/SSE. Implement `GET /api/courses/:slug/status` returning `{ buildStatus, completedCount, totalCount, activeVideoId }`.<br>• While `buildStatus !== 'completed'`, `public/app.js` polls every 3.5 seconds to hot-swap ready lessons into the UI without disturbing YouTube iframe playback. |
| **RES-6** | Design & Readiness | **Learner Crossing into Unsynthesized Content**<br>User clicking Day 2 sees blank content and empty quizzes, or marks complete prematurely. | **Unsynthesized Content UX Guard**:<br>• Video player streams immediately from YouTube embed at correct chapter.<br>• Notes tab renders skeleton loader + *"AI Study Guide is synthesizing in the background (Est. ~25s)..."*<br>• Quiz tab renders *"Quiz will unlock once generation completes"*, and "Complete Lesson" button is disabled until ready.<br>• Navigation automatically triggers priority promotion for that video to the head of the worker queue. |
| **RES-7** | Readiness | **Backward Compatibility & Migrations**<br>Existing seeded courses default to `'ready'`, breaking status queries. | **Safe Schema Migrations via `ensureColumn`**:<br>• `build_status TEXT DEFAULT 'completed'` on `courses`<br>• `synthesis_state TEXT DEFAULT 'completed'` on `lessons`<br>• All existing seeded courses immediately evaluate as 100% completed. `ensureColumn` handles migration idempotency. |
| **RES-8** | Design | **Token Burn on User Abandonment**<br>Half a million tokens burned if a user tests a 50-video course and leaves. | **Idle Job Suspension**:<br>• Background workers verify active user session/poll heartbeat.<br>• If no learner activity or polling is recorded for 10 minutes, job transitions to `paused_idle`.<br>• Reopening the course page sends `POST /api/jobs/:id/resume` and awakens synthesis. |
| **RES-9** | Readiness | **Placement Tests & Web Search Timing**<br>Placement tests and Tavily Further Reading fail if run before all lessons exist. | **Staged Execution Pipeline**:<br>• Phase 1 strictly does metadata + scaffold persistence (< 15s).<br>• Tavily search runs in Phase 3 after video lessons complete.<br>• Placement test button displays *"Diagnostic test unlocks once full syllabus is synthesized"* until `build_status = 'completed'`. |
| **RES-10** | Readiness | **Crash Recovery & Resume**<br>`resumeCourseBuilds()` currently re-enqueues from video 0. | **Granular Checkpoint Resume**:<br>• On server restart, `resumeCourseBuilds()` reads `checkpoint_json.completedVideoIds`, filters out completed videos, and pushes only remaining videos to Background Lane. |

---

## 3. Updated Specification Reference

All 10 architectural decisions have been directly incorporated into the master specification:
- [`docs/designs/LONG_COURSE_STREAMING_PIPELINE_ARCHITECTURE_SPEC.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/LONG_COURSE_STREAMING_PIPELINE_ARCHITECTURE_SPEC.md)

This resolution is complete and ready for final review.
