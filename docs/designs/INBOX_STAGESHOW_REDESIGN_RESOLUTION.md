# EGM Design & Implementation Resolution: CourseIt Studio Ledger (Inbox) Redesign & Stageshow Showcase (V1.0.0)
## Consolidated Resolution of Hostile Design Critic & Implementation Readiness Auditor Findings

**Feature**: CourseIt Studio Ledger & Build Inbox Complete Redesign with Stageshow  
**Status**: APPROVED & RESOLVED FOR IMPLEMENTATION  
**Reviewers**:  
- `egm-design`: Hostile Design Critic (Senior Systems & Interface Architect Goldfish)
- `egm-implementation-readiness`: Implementation Readiness Auditor (Technical Lead Goldfish)
**Date**: 2026-11-16  

---

## 1. Resolution Matrix

| # | Finding & Reviewer | Severity | Resolution Agreement | Implementation Action |
|---|---|---|---|---|
| **R1** | Missing Backend Deletion Routes & DB Methods (`egm-design`, `egm-readiness`) | **Blocker** | Add full vertical slice for job deletion and bulk clearing of failed builds. | Add `deleteJob()` and `clearFailedJobs()` to `src/db.mjs`. Add `DELETE /api/generation-jobs/:id` and `POST /api/inbox/clear-failed` in `server.mjs`. |
| **R2** | Canonical 6-Step Pipeline Mismatch (`egm-design`, `egm-readiness`) | **Blocker** | Align micro-stepper to the 6 real server steps (`validate`, `metadata`, `captions`, `lessons`, `reading`, `save`). | Implement `renderMicroStepper(item)` mapping 6 step states directly from `item.steps`. |
| **R3** | Missing Thumbnail in `listJobs()` API (`egm-design`, `egm-readiness`) | **Major** | Select `thumbnail_url` and `video_id` in SQL query; provide robust fallback. | Update `listJobs()` in `src/db.mjs`. Add `resolveJobThumbnail(item)` with YouTube ID extractor and fallback SVG placeholder. |
| **R4** | Null Course Dereference for Failed Builds (`egm-design`, `egm-readiness`) | **Blocker** | Guard all course property accesses against `null`. | Default to `item.sourceMeta?.title || item.sourceUrl || "Untitled Build"`, suppress invalid lesson/duration stats, avoid broken `/courses/undefined` links. |
| **R5** | 3s Polling Collapsing Open Diagnostic Drawers (`egm-design`, `egm-readiness`) | **Major** | Preserve user drawer state across background polling cycles. | Retain open IDs in `state.inboxOpenDetails = new Set()`. Markup checks `.has(item.id)` to preserve `aria-expanded="true"` and open state. |
| **R6** | Mobile (< 48rem / 390px) Layout Blowout (`egm-design`) | **Major** | Stack card components vertically on viewports under 48rem. | Media query stacks thumbnail banner/avatar, full-width 6-dot stepper, and touch-sized action buttons. |
| **R7** | Stageshow Craft Rules Compliance (`egm-design`, `egm-readiness`) | **Major** | Replace semantic headings with `<div>`, enforce 3–7 string budget, use `.cin-` namespace. | Implement `courseit-inbox/index.tsx` using `<div className="cin-title">`, `Bar` filler for non-focal items, and `--gate` rehearsal test. |
| **R8** | Stageshow Stage Height & Loop Seam (`egm-design`, `egm-readiness`) | **Major** | Ensure bottom bleed layout and smooth 2s payoff hold before loop reset. | Configure bottom bleed stage framing and natural loop delay in `courseit-inbox`. |
| **R9** | 20-Job Server Limit Ceiling (`egm-design`) | **Major** | Increase default `listJobs()` limit to 50 for comprehensive history. | Update `listJobs(accountId, limit = 50)` in `src/db.mjs`. |
| **R10** | Comprehensive Test Automation (`egm-readiness`) | **Major** | Provide automated verification script. | Create `scripts/verify_inbox_redesign.mjs` verifying desktop, mobile, filter tabs, drawer toggle, and clear-failed action. |

---

## 2. Technical Contracts & Implementation Specifications

### A. Backend & Database Endpoints (`src/db.mjs` & `server.mjs`)

#### `src/db.mjs`:
```javascript
export function clearFailedJobs(accountId) {
  const result = db.prepare("DELETE FROM generation_jobs WHERE account_id=? AND status='failed'").run(accountId);
  return Number(result.changes);
}

export function deleteJob(jobId, accountId) {
  const result = db.prepare("DELETE FROM generation_jobs WHERE id=? AND account_id=?").run(jobId, accountId);
  return Number(result.changes) > 0;
}

// In listJobs(accountId, limit = 50):
// SELECT j.id, j.source_url, j.status, j.provider_mode, j.steps_json, j.source_meta_json, j.error, j.created_at, j.updated_at,
//        c.slug, c.title, c.lesson_count, c.duration, c.thumbnail_url, c.video_id
// FROM generation_jobs j LEFT JOIN courses c ON c.id=j.course_id WHERE j.account_id=? ORDER BY j.created_at DESC LIMIT ?
```

#### `server.mjs`:
```javascript
if (method === "POST" && url.pathname === "/api/inbox/clear-failed") {
  if (!account) return authRequired(response);
  const clearedCount = clearFailedJobs(account.id);
  return sendJson(response, 200, { ok: true, clearedCount });
}

if (method === "DELETE" && parts.length === 3 && parts[1] === "generation-jobs") {
  if (!account) return authRequired(response);
  const ok = deleteJob(parts[2], account.id);
  return ok ? sendJson(response, 200, { ok: true, deletedId: parts[2] }) : sendJson(response, 404, { error: "Job not found." });
}
```

---

### B. Canonical 6-Step Pipeline Stepper (`public/app.js`)

```javascript
const CANONICAL_STEPS = [
  { id: "validate", label: "Source" },
  { id: "metadata", label: "Metadata" },
  { id: "captions", label: "Transcripts" },
  { id: "lessons", label: "Lessons" },
  { id: "reading", label: "Reading" },
  { id: "save", label: "Save" }
];

function renderMicroStepper(item) {
  const stepsMap = new Map((item.steps || []).map(s => [s.id, s]));
  const isFailed = item.status === "failed";
  const isCompleted = item.status === "completed";

  let activeStepLabel = isCompleted ? "All 6 pipeline steps completed" : (item.status === "queued" ? "Queued in studio…" : "Processing…");
  
  const dotsHtml = CANONICAL_STEPS.map((stepDef, idx) => {
    const s = stepsMap.get(stepDef.id);
    let dotState = "is-queued";
    if (isCompleted || s?.status === "completed") dotState = "is-done";
    else if (s?.status === "running") { dotState = "is-active"; activeStepLabel = s.label; }
    else if (s?.status === "failed" || (isFailed && !s?.status)) { dotState = "is-failed"; activeStepLabel = "Failed: " + (s?.label || stepDef.label); }

    const lineHtml = idx < CANONICAL_STEPS.length - 1 ? `<span class="stepper-line ${dotState === 'is-done' ? 'is-done' : ''}"></span>` : "";
    return `<span class="stepper-dot ${dotState}" title="${escapeHTML(stepDef.label)}"></span>${lineHtml}`;
  }).join("");

  return `
    <div class="inbox-micro-stepper" aria-label="Pipeline progress">
      <div class="stepper-dots">${dotsHtml}</div>
      <span class="stepper-label">${escapeHTML(activeStepLabel)}</span>
    </div>
  `;
}
```

---

### C. Defensive Thumbnail & Null Course Handling

```javascript
function resolveJobThumbnail(item) {
  if (item.course?.thumbnailUrl) return item.course.thumbnailUrl;
  const videoId = item.course?.videoId || extractYouTubeId(item.sourceUrl);
  if (videoId) return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`;
  return null;
}

function extractYouTubeId(url) {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/|embed\/|playlist\?list=)([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}
```
If `thumbUrl` is null, render an authentic fallback SVG icon in `.inbox-card-thumb.is-fallback`.

---

### D. Stageshow Showcase Contract (`courseit-inbox/index.tsx`)

```typescript
export interface InboxShowcaseState {
  activeFilter: 'all' | 'running' | 'completed' | 'failed'
  diagnosticOpen: boolean
  retrying: boolean
  retryQueued: boolean
  stepProgress: number
}

export const initial: InboxShowcaseState = {
  activeFilter: 'all',
  diagnosticOpen: false,
  retrying: false,
  retryQueued: false,
  stepProgress: 68
}

export const poster: InboxShowcaseState = {
  activeFilter: 'failed',
  diagnosticOpen: true,
  retrying: false,
  retryQueued: true,
  stepProgress: 0
}
```
- Namespace: All CSS classes use `.cin-` (e.g., `.cin-window`, `.cin-card`, `.cin-stepper`).
- Headings: Use `<div className="cin-title">` to comply with Stageshow Craft Rule 48.
- Restraint: Real strings only on the active card and failed card; filler `Bar` for secondary metadata.
- Filming: Rehearse with `--gate` flag.

---

## 3. Approval & Readiness Sign-Off
All 10 reviewer findings have been resolved with complete, unambiguous engineering specifications. The design is ready for code implementation.
