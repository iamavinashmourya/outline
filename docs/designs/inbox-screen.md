# Design Specification: Redesign of the Studio Inbox & Activity Ledger (`/inbox`)

**Status**: Resolved & Review-Ready  
**Version**: 2.0.0 (Post-Goldfish EGM Audit)  
**Target Files**: `public/app.js`, `public/styles.css`, `src/db.mjs`, `design.md`

---

## 1. Executive Summary & Purpose

This specification details the comprehensive redesign of the **Studio Inbox & Activity Ledger Screen** (`/inbox`) for **CourseIt**, transforming it from a raw, unstyled build log into an intentional, tactile **Activity Ledger & Studio Monitor**.

### Core Improvements:
1. **Activity Ledger Header & Live Metric Strip**: Visual summary showing Total Builds, In-Progress transformations, Completed courses, and Failed builds.
2. **Interactive Status Filtering with URL Sync**: Filter tabs (*All Activity*, *In Progress*, *Completed*, *Failed*) synced via `history.replaceState`.
3. **Rich Build Activity Cards**:
   - **Completed Builds**: Display course title, lesson count, duration, relative timestamp (*"2 hours ago"*), meadow moss status badge, and a primary *"Study Now →"* action.
   - **Queued & Running Builds**: Live status beacon, active step label with dynamic step count (e.g., *"Step 3 of 6: Generating modular lessons"*), visual progress bar, and non-destructive live polling.
   - **Failed Builds**: Terracotta danger badge, human-readable error callout, and a 1-click *"Retry in Studio ↺"* action that navigates to `/new?url=...` with the URL pre-populated.
4. **State-Preserving Step Timeline Drawer**: Expandable `<details>` displaying all pipeline steps (`queued`, `running`, `completed`, `skipped`, `failed`) with drawer open state preserved across background polling ticks.
5. **Robust Polling Lifecycle**: Page Visibility API throttling (30s when tab is hidden, 3s when visible), automatic unmount timer teardown, and stale-route protection.
6. **Alpine Sanctuary Empty State**: Warm vector mountain backdrop art (`dashboardLandscapeSvg()`) with a welcoming call to build a course.

---

## 2. Data & Contract Architecture

### 2.1 Backend Contract Enhancement (`src/db.mjs`)
Update `listJobs(accountId, limit = 20)` in `src/db.mjs` to select `c.lesson_count` and `c.duration`:
```sql
SELECT j.id, j.source_url, j.status, j.provider_mode,
       j.steps_json, j.error, j.created_at, j.updated_at,
       c.slug, c.title, c.lesson_count, c.duration
FROM generation_jobs j LEFT JOIN courses c ON c.id=j.course_id
WHERE j.account_id=? ORDER BY j.created_at DESC LIMIT ?
```

### 2.2 Canonical Type Contract
```typescript
interface GenerationJobItem {
  id: string;
  sourceUrl: string;
  status: "queued" | "running" | "completed" | "failed";
  providerMode: string;
  steps: Array<{
    label: string;
    status: "queued" | "running" | "completed" | "skipped" | "failed";
    detail?: string;
  }>;
  error?: string | null;
  course: {
    slug: string;
    title: string;
    lessonCount?: number;
    duration?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}
```

---

## 3. Visual & Aesthetic Architecture

Strictly utilizing semantic design tokens from [`tokens.css`](../../public/tokens.css) and [`design.md`](../../design.md):

- **Surfaces & Cards**: Warm ivory parchment (`var(--color-white)` surface over `var(--color-paper)` canvas, border `1px solid var(--color-rule)`, box-shadow `0 2px 10px var(--color-shadow)`).
- **Status Badges**:
  - `completed`: `background: var(--color-accent-soft); color: var(--color-accent); border: 1px solid var(--color-rule);`
  - `queued` / `running`: `background: var(--color-paper-2); color: var(--color-ink); border: 1px solid var(--color-rule-strong);`
  - `failed`: `background: var(--color-danger-soft); color: var(--color-danger); border: 1px solid var(--color-danger);`
  - `skipped` step: `background: var(--color-paper-2); color: var(--color-muted);`
- **Typography Hierarchy**:
  - Titles & Headings: `var(--font-display)` (`Fraunces` / `Newsreader`).
  - Numbers, Badges & Timestamps: `var(--font-mono)` (`IBM Plex Mono`).
  - Body & Step Details: `var(--font-body)` (`Plus Jakarta Sans`).

---

## 4. Complete Component Structure & DOM Template

```
+-----------------------------------------------------------------------------------------+
| [appSidebar] | [workspace-main]                                                         |
|              |   <main class="workspace-page inbox-page">                              |
|              |     <div class="inbox-header">                                           |
|              |       <span class="welcome-pill">Studio Ledger</span>                     |
|              |       <h1>Build Activity & <em>Transformations.</em></h1>                 |
|              |       <p>Track real-time YouTube transcript parsing, AI lesson           |
|              |          synthesis, and completed study plans.</p>                       |
|              |                                                                         |
|              |       <div class="inbox-metric-strip">                                   |
|              |         <div class="metric-pill"><strong>{total}</strong> Total</div>    |
|              |         <div class="metric-pill"><strong>{running}</strong> In Progress</div>
|              |         <div class="metric-pill"><strong>{ready}</strong> Ready</div>    |
|              |         <div class="metric-pill"><strong>{failed}</strong> Failed</div>  |
|              |       </div>                                                             |
|              |     </div>                                                               |
|              |                                                                         |
|              |     <nav class="inbox-filter-bar" role="tablist">                        |
|              |       <button class="inbox-filter-tab is-active" data-filter="all">      |
|              |         All ({total})                                                    |
|              |       </button>                                                          |
|              |       <button class="inbox-filter-tab" data-filter="running">            |
|              |         In Progress ({running})                                          |
|              |       </button>                                                          |
|              |       <button class="inbox-filter-tab" data-filter="completed">          |
|              |         Completed ({ready})                                              |
|              |       </button>                                                          |
|              |       <button class="inbox-filter-tab" data-filter="failed">             |
|              |         Failed ({failed})                                                |
|              |       </button>                                                          |
|              |     </nav>                                                               |
|              |                                                                         |
|              |     <div class="inbox-ledger-list" id="inbox-ledger-list">               |
|              |       <!-- Repeated .inbox-card components -->                           |
|              |     </div>                                                               |
|              |   </main>                                                               |
+-----------------------------------------------------------------------------------------+
```

### 4.1 Card Render Helpers
```javascript
function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return Math.floor(diffSec / 60) + "m ago";
  if (diffSec < 86400) return Math.floor(diffSec / 3600) + "h ago";
  if (diffSec < 604800) return Math.floor(diffSec / 86400) + "d ago";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function calculateProgress(item) {
  const total = item.steps?.length || 0;
  if (!total) return item.status === "completed" ? 100 : 15;
  const done = item.steps.filter(s => s.status === "completed" || s.status === "skipped").length;
  return Math.min(100, Math.round((done / total) * 100));
}
```

---

## 5. Interaction & Behavioral Contracts

### 5.1 Route Entry Hydration & Polling Teardown
1. **Initial Hydration**: In `loadCurrentRoute()`, whenever navigating to `/inbox`:
   ```javascript
   if (parts[0] === "inbox" && state.session) {
     try {
       const res = await api("/api/inbox");
       state.inbox = res.items || [];
     } catch {}
   }
   ```
2. **Teardown on Navigation**: In `render()`, clear `inboxPollTimer`:
   ```javascript
   if (inboxPollTimer && pathname !== "/inbox") {
     clearInterval(inboxPollTimer);
     inboxPollTimer = null;
   }
   ```
3. **Live Polling Logic**:
   - Starts only when on `/inbox` and `state.inbox.some(j => j.status === "queued" || j.status === "running")`.
   - Interval: `3000ms` when `document.hidden === false`; throttled to `30000ms` when `document.hidden === true`.
   - Before applying updates or re-rendering, guards with `if (location.pathname !== "/inbox") return;`.

### 5.2 State-Preserving Drawer Toggle
To prevent live polling from collapsing open `<details>` drawers:
- Global set: `state.inboxOpenDetails = state.inboxOpenDetails || new Set();`
- When `<details class="inbox-step-details">` fires `toggle`:
  ```javascript
  if (details.open) state.inboxOpenDetails.add(jobId);
  else state.inboxOpenDetails.delete(jobId);
  ```
- During re-render, output: `<details class="inbox-step-details" data-job-id="${item.id}" ${state.inboxOpenDetails.has(item.id) ? 'open' : ''}>`.

### 5.3 One-Click "Retry in Studio"
- Failed card action: `<a class="button button-quiet button-small" href="/new?url=${encodeURIComponent(item.sourceUrl)}">Retry in Studio ↺</a>`.
- In `public/app.js`, `buildCourseForm()` checks `new URLSearchParams(location.search).get("url")` and injects it into `<input id="build-url">`.

---

## 6. CSS Declarations (`public/styles.css`)

```css
/* ==========================================================================
   INBOX & STUDIO LEDGER (/inbox)
   ========================================================================== */
.inbox-page {
  max-width: var(--content);
  margin-inline: auto;
  padding-top: var(--space-4);
}

.inbox-header {
  margin-bottom: var(--space-6);
}
.inbox-header h1 {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.5vw, 2.75rem);
  font-weight: 600;
  margin-block: var(--space-2) var(--space-2);
}
.inbox-header p {
  color: var(--color-muted);
  font-size: var(--text-md);
  max-width: 42rem;
  line-height: 1.5;
}

/* Metric Strip */
.inbox-metric-strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-4);
}
.metric-pill {
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-pill);
  background: var(--color-white);
  color: var(--color-ink-2);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
}
.metric-pill strong {
  color: var(--color-ink);
  margin-right: 0.25rem;
}

/* Filter Tabs */
.inbox-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-5);
  border-bottom: 1px solid var(--color-rule);
  padding-bottom: var(--space-3);
}
.inbox-filter-tab {
  padding: 0.4rem 0.9rem;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  transition: all var(--dur-micro) var(--ease-out);
}
.inbox-filter-tab:hover {
  color: var(--color-ink);
  background: var(--color-paper-2);
}
.inbox-filter-tab.is-active {
  background: var(--color-accent-soft);
  color: var(--color-accent);
  border-color: var(--color-rule);
}

/* Ledger List & Cards */
.inbox-ledger-list {
  display: grid;
  gap: var(--space-4);
}
.inbox-card {
  padding: var(--space-5);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-xl);
  background: var(--color-white);
  box-shadow: 0 2px 10px var(--color-shadow);
  display: grid;
  gap: var(--space-3);
  transition: border-color var(--dur-micro) var(--ease-out);
}
.inbox-card:hover {
  border-color: var(--color-rule-strong);
}

/* Card Top Row */
.inbox-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-3);
}
.inbox-card-title-group h2 {
  font-size: var(--text-lg);
  font-weight: 600;
  margin-bottom: var(--space-1);
}
.inbox-card-title-group a {
  color: var(--color-ink);
  text-decoration: none;
}
.inbox-card-title-group a:hover {
  color: var(--color-accent);
}
.inbox-card-meta {
  font-size: var(--text-xs);
  color: var(--color-muted);
  font-family: var(--font-mono);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
}

/* Status Badges */
.inbox-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 600;
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.inbox-badge-completed {
  background: var(--color-accent-soft);
  color: var(--color-accent);
  border: 1px solid var(--color-rule);
}
.inbox-badge-running, .inbox-badge-queued {
  background: var(--color-paper-2);
  color: var(--color-ink);
  border: 1px solid var(--color-rule-strong);
}
.inbox-badge-failed {
  background: var(--color-danger-soft);
  color: var(--color-danger);
  border: 1px solid var(--color-danger);
}

/* Beacon Dot */
.inbox-beacon {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--color-accent);
  animation: beaconPulse 1.8s infinite ease-in-out;
}
@keyframes beaconPulse {
  0% { transform: scale(0.9); opacity: 0.6; }
  50% { transform: scale(1.2); opacity: 1; }
  100% { transform: scale(0.9); opacity: 0.6; }
}
@media (prefers-reduced-motion: reduce) {
  .inbox-beacon {
    animation: none;
  }
}

/* Progress Bar */
.inbox-progress-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
}
.inbox-progress-bar {
  flex: 1 1 auto;
  height: 0.45rem;
  border-radius: var(--radius-pill);
  background: var(--color-paper-2);
  overflow: hidden;
}
.inbox-progress-fill {
  height: 100%;
  background: var(--color-accent);
  border-radius: var(--radius-pill);
  transition: width var(--dur-medium) var(--ease-out);
}
.inbox-progress-pct {
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  color: var(--color-muted);
}

/* Step Details Drawer */
.inbox-step-details {
  border-top: 1px dashed var(--color-rule);
  padding-top: var(--space-3);
  margin-top: var(--space-2);
}
.inbox-step-summary {
  cursor: pointer;
  font-size: var(--text-xs);
  color: var(--color-muted);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.inbox-step-summary:hover {
  color: var(--color-ink);
}
.inbox-step-list {
  list-style: none;
  padding: 0;
  margin: var(--space-3) 0 0;
  display: grid;
  gap: var(--space-2);
}
.inbox-step-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
}
.step-icon {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 0.65rem;
  font-weight: 700;
}
.inbox-step-completed .step-icon { background: var(--color-accent-soft); color: var(--color-accent); }
.inbox-step-running .step-icon { background: var(--color-paper-2); color: var(--color-ink); }
.inbox-step-queued .step-icon { background: var(--color-paper-2); color: var(--color-muted); }
.inbox-step-skipped .step-icon { background: var(--color-paper-2); color: var(--color-muted); }
.inbox-step-failed .step-icon { background: var(--color-danger-soft); color: var(--color-danger); }

/* Card Actions */
.inbox-card-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

/* Empty State */
.inbox-empty-card {
  padding: var(--space-8);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-2xl);
  background: var(--color-white);
  text-align: center;
  margin-top: var(--space-4);
}
.inbox-empty-card h2 {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  margin-block: var(--space-3) var(--space-2);
}
.inbox-empty-card p {
  color: var(--color-muted);
  font-size: var(--text-sm);
  max-width: 28rem;
  margin: 0 auto var(--space-6);
  line-height: 1.5;
}
```

---

## 7. Verification & Approval Checklist

- [x] Status taxonomy reconciled to `"queued" | "running" | "completed" | "failed"`.
- [x] Step taxonomy includes `"skipped"`.
- [x] SQLite query updated in `src/db.mjs` to fetch `lesson_count` and `duration`.
- [x] `buildCourseForm()` updated to read `?url=` for 1-click retry.
- [x] Drawer open state tracked via `state.inboxOpenDetails` across polling ticks.
- [x] Route hydration on `/inbox` entry and cleanup in `render()`.
- [x] Strict semantic CSS variables from `tokens.css` (no hardcoded OKLCH).
- [x] Throttled polling with Page Visibility API.
