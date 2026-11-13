# EGM Drift Report: `docs/designs/` (2026-11-13)

### Target Documents
1. [`docs/designs/new-course-screen.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/new-course-screen.md)
2. [`docs/designs/inbox-screen.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/inbox-screen.md)
3. [`docs/designs/community-screen.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/community-screen.md)

---

### Verification Summary: `docs/designs/community-screen.md`
- **Target Implementation Files**:
  - [`public/app.js`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/app.js)
  - [`public/styles.css`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/styles.css)
- **Status**: **No drift detected (100% synchronized).**

### Synchronized Features:
1. **Alpine Canopy & Glassmorphic Hero**:
   - Mountain horizon artwork banner (`dashboardLandscapeSvg()`) rendered in `.community-landscape-wrap` with subtle downward gradient mask.
   - Glassmorphic hero card (`background: var(--color-glass); backdrop-filter: blur(18px)`) displaying `"The Commons"` pill, editorial typography, and session-aware CTAs.
2. **Dual-Audience Shell & Action Routing**:
   - Authenticated learners see direct creation actions (`[＋ Share a course]`, `[＋ New roadmap]`).
   - Guest visitors see authentication prompts (`[Sign in to share]`, `[Sign in]`) with explicit return callback URLs (`/login?callbackUrl=...`).
3. **Interactive Topic Navigation & Tokenized Filtering**:
   - Topic chips (`All`, `⚡ Python & AI`, `⚡ Backend & Systems`, `⚡ Web & Frontend`, `⚡ Foundations`) with active state tracking (`.is-active`).
   - Tokenized multi-word search matching in `bindInteractions()` (`tokens.every(...)`) preventing false zero-results when filtering.
   - Topic strip automatically scoped to the Courses tab and hidden on Roadmaps.
4. **Community Course Cards**:
   - 16:9 thumbnail frame with duration overlay badge and lesson count pill.
   - Direct clickable title link and creator attribution.
   - Tactile dashed ticket-stub footer showing curator identity and real-time learner counts.
   - Direct `"Continue learning"` / `"Your course"` / `"Preview course"` action button.
5. **Community Roadmap Cards**:
   - 4-thumbnail collage preview with stage count and course count overlay badges.
   - Live personal progress meter with percentage for enrolled roadmaps.
   - Follower count kicker and direct navigation links.
6. **Alpine Empty State & Clear Search Action**:
   - Dedicated full-width empty state (`grid-column: 1 / -1`) with 1-click `"Clear search"` button that resets input, active topic chip, and card visibility.
7. **Route Pre-fetching & Data Freshness**:
   - `loadCurrentRoute()` pre-fetches both `/api/courses` and `/api/community/roadmaps` concurrently upon `/community` entry.
8. **Responsive Layout & Reduced Motion**:
   - Mobile breakpoint (`@media (max-width: 48rem)`) with horizontal scrollable topic chip strip, stacked hero actions, and single-column grid.
   - Full `@media (prefers-reduced-motion: reduce)` compliance resetting hover transforms.

---

---

### Verification Summary: `docs/designs/inbox-screen.md`
- **Target Implementation Files**:
  - [`public/app.js`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/app.js)
  - [`public/styles.css`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/styles.css)
  - [`src/db.mjs`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/src/db.mjs)
- **Status**: **No drift detected.**

### Synchronized Features:
1. **Database Schema & Data Sourcing (`src/db.mjs`)**: Updated `listJobs` to join and select `c.lesson_count, c.duration`, populating `item.course.lessonCount` and `item.course.duration`.
2. **Activity Ledger Header & Metric Strip**: Rendered metric strip showing `Total Builds`, `In Progress`, `Ready to Learn`, and `Failed`.
3. **Interactive Status Filtering (`public/app.js`)**: Implemented filter tabs (`All`, `In Progress`, `Completed`, `Needs Attention`) synchronized via `history.replaceState` (`?filter=...`).
4. **Card Status States**:
   - `completed`: Meadow moss badge, course title link, relative timestamp (`formatRelativeTime`), lesson count, duration, and `"Study Now →"` button.
   - `queued` / `running`: Live status beacon (`.inbox-beacon`), active step readout, percentage calculation (`calculateProgress`), and progress bar.
   - `failed`: Terracotta callout with `item.error` and 1-click `"Retry in Studio ↺"` linking to `/new?url=...`.
5. **Drawer State Preservation**: `<details class="inbox-step-details">` tracks open job IDs in `state.inboxOpenDetails`, preventing open drawers from collapsing during live background polling.
6. **Throttled Live Polling & Lifecycle Cleanup**:
   - Interval dynamically switches between 3s (visible) and 30s (hidden via Page Visibility API).
   - Polling timer is cleaned up in `render()` when navigating away from `/inbox`.
   - Route hydration on `/inbox` entry in `loadCurrentRoute()`.
7. **One-Click Retry Integration**: `buildCourseForm()` parses `new URLSearchParams(location.search).get("url")` and pre-populates `#build-url`.
8. **Sanctuary Theming & Motion**: Full styling using tokens from `tokens.css` with responsive layout and reduced-motion compliance.
