# Design Specification: Admin, Instructor, and Studio Experience

**Document**: `docs/designs/ADMIN_AND_STUDIO_SPEC.md`  
**Status**: Ready for Implementation  
**Version**: 1.0.0 (Elephant-Goldfish Model Specification)  
**Author**: Worker 5 (Admin / Instructor Experience)  
**Target Files**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `src/db.mjs`, `server.mjs`  
**Cross-References**: 
- [new-course-screen.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/new-course-screen.md)
- [inbox-screen.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/inbox-screen.md)
- [tokens.css](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/tokens.css)
- [design.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/design.md)

---

## 1. Executive Summary & Purpose

This specification defines the comprehensive redesign and behavioral architecture for CourseIt's four core administrative, instructor, and creation workflows:

1. **Course Generation Studio (`/new`)**: The primary authoring studio where instructors and self-directed learners transform raw YouTube videos or multi-part playlists into structured, distraction-free study sanctuaries.
2. **Studio Activity & Transformation Ledger (`/inbox`)**: The real-time asynchronous pipeline monitor and audit log for background transcript parsing, AI syllabus extraction, note synthesis, and quiz generation.
3. **Roadmap Creator & Stage/Curriculum Editor (`/roadmaps` and `/roadmaps/:id`)**: The curriculum composition suite enabling educators to structure multi-course learning journeys into sequenced pedagogical milestones, manage stages, reorder curricula, and publish pathways to the learner community.
4. **Settings, Preferences, and API Integrations (`/settings`)**: The administrative hub for study cadence configuration, notification preferences, quota/fair-use observability, operator service diagnostics (relocated from `/new`), and data sovereignty (full JSON export and GDPR-grade account deletion).

### Core Architectural Principles
- **Tactile Alpine Sanctuary**: Interfaces evoke physical study craft—warm ivory parchment (`oklch(98% 0.012 85)`), deep obsidian pine nocturne, editorial serif headlines (`Newsreader`/`Fraunces`), and tactile perforated metric cards.
- **Zero Operator Jargon for Learners**: Technical API health checks and backend credentials are removed from the learner authoring path (`/new`) and sequestered into an **Operator Diagnostics** deck on `/settings`.
- **Honest Fair-Use Visibility**: Eliminates all deceptive "Pro / Max" upgrade hooks; truthfully displays the server's configured fair-use quotas (e.g., 5 builds / 30 video hours monthly).
- **Resilient Asynchronous State**: Background builds survive page reloads and tab navigations with zero lost state, preserved UI drawer positions, and Page Visibility API-throttled polling.
- **Data Sovereignty by Default**: Complete local ownership with one-click JSON account export, granular privacy toggles, and atomic account deletion.

---

## 2. Course Generation Studio (`/new`)

### 2.1 Problem Analysis of Legacy Implementation
In earlier iterations:
- Raw developer diagnostic badges (`Missing environment values`) appeared directly on `/new`, causing anxiety and visual clutter.
- The layout was cramped in a `44rem` container, preventing modern split-screen workflows or inspirational starters.
- Learners without immediate playlist URLs suffered high drop-off because no curated starter courses were available.
- Pacing calibration and placement testing options were hidden or poorly integrated.

### 2.2 Redesigned Studio Architecture
The redesigned `/new` experience transforms the creation screen into the **Alpine Course Studio**:

```
+---------------------------------------------------------------------------------------------------+
| [appSidebar] | [workspace-main]                                                                   |
|              |   <main class="workspace-page new-course-page">                                    |
|              |     [🏔️ Scenic Mountain Landscape Banner Canopy (dashboardLandscapeSvg())]          |
|              |                                                                                   |
|              |     +---------------------------------------------------------------------------+ |
|              |     | .studio-hero-card (Frosted Glass Surface, var(--color-white))              | |
|              |     |   <span class="welcome-pill">Alpine Course Studio</span>                   | |
|              |     |   <h1>Turn any playlist into an <em>intentional study sanctuary.</em></h1>  | |
|              |     |   <p class="studio-hero-desc">Paste a public YouTube video, lecture...    | |
|              |     |                                                                           | |
|              |     |   [ Build Course Form ]                                                   | |
|              |     |     • URL Input + [Build my course →]                                     | |
|              |     |     • Quick Starter Series Chips (Python 3, System Design, AI Basics)     | |
|              |     |     • Optional Course Setup (<details class="build-details">)             | |
|              |     |         - Course Title (optional override)                                | |
|              |     |         - Creator Name (optional attribution)                             | |
|              |     |         - Daily Study Pace (Inherit Settings vs Custom 15–120m)           | |
|              |     |         - Placement Diagnostic (Take immediately vs skip)                 | |
|              |     |                                                                           | |
|              |     |   [ Live Pipeline Stepper (#build-status, aria-live="polite") ]           | |
|              |     |     Step 1: Ingesting video metadata & duration                           | |
|              |     |     Step 2: Fetching or generating audio transcripts                      | |
|              |     |     Step 3: AI syllabus synthesis & modular lesson segmentation           | |
|              |     |     Step 4: Generating timestamped study notes                            | |
|              |     |     Step 5: Generating active recall quizzes                              | |
|              |     |     Step 6: Finalizing enrollment & study calendar                        | |
|              |     +---------------------------------------------------------------------------+ |
|              |                                                                                   |
|              |     +---------------------------------------------------------------------------+ |
|              |     | .studio-pillars-grid (3-Column Pedagogical Strip)                         | |
|              |     |   [ 01 · DISTILL ]       |   [ 02 · SCHEDULE ]      |   [ 03 · RETAIN ]   | |
|              |     |   Intelligent Sift       |   Paced Study Passes     |   Active Recall     | |
|              |     |   Strips fluff & intros  |   Converts hours to days |   Timestamp quizzes | |
|              |     +---------------------------------------------------------------------------+ |
|              |                                                                                   |
|              |     +---------------------------------------------------------------------------+ |
|              |     | .studio-trust-strip                                                       | |
|              |     |   ✓ Private by default       ✓ Zero algorithmic distraction & ads         | |
|              |     |   ✓ Timestamp-anchored notes ✓ Full JSON account export ready             | |
|              |     +---------------------------------------------------------------------------+ |
|              |   </main>                                                                         |
+---------------------------------------------------------------------------------------------------+
```

### 2.3 Form Ergonomics & Interaction Contracts
1. **URL Input & Format Detection**:
   - Accepts YouTube playlist (`youtube.com/playlist?list=...`), single video (`youtube.com/watch?v=...`), or short links (`youtu.be/...`).
   - Supports pre-filling via URL query parameter: `/new?url=https%3A%2F%2F...` (used by the 1-click retry in `/inbox`).
   - Instant visual validation on blur/input.
2. **Curated Starter Series Chips**:
   - Clicking a chip (`.inspiration-chip`) instantly fills `#build-url`, fills `#build-title`, fills `#build-creator`, expands `<details class="build-details">`, triggers an `input-flash` micro-animation, and focuses the submission button.
   - Guarded during active submission (`disabled = true`).
3. **Pacing & Placement Setup**:
   - `build-pace`: Defaults to `"inherit"` (`"Use Settings · 30 min/day"`), allowing learners to override pacing specifically for intensive courses without altering global account preferences.
   - `build-placement`: Enables auto-generation of an introductory placement test to let students test out of introductory lessons.
4. **Active Build Polling Recovery**:
   - If a learner navigates away or reloads `/new` while a job is running, `loadCurrentRoute()` inspects `state.inbox`. If an active job (`status === "running" || status === "queued"`) exists, the studio automatically re-mounts the live stepper `#build-status` and resumes polling until completion.

### 2.4 Error Handling & Mitigation Matrix
| Scenario | HTTP Code | UI State & Copy | Next Action |
| :--- | :--- | :--- | :--- |
| **Missing YouTube / AI Keys** | 503 Service Unavailable | Callout: *"Course generation is currently unconfigured on this server. Provider API credentials need setup."* | Directs admin to `/settings` Operator Diagnostics. |
| **Hourly Rate Limit Exceeded** | 429 Too Many Requests | Callout: *"You have reached the hourly build limit (3 builds/hr). Please wait a few minutes before starting another."* | Preserves form input; button re-enabled after cooldown. |
| **Monthly Fair-Use Cap Reached** | 429 Too Many Requests | Callout: *"Monthly fair-use allocation reached (5 builds / 30 hours). Existing courses remain fully accessible."* | Links to `/settings` Plan card. |
| **Private or Deleted Video** | 400 Bad Request | Callout: *"This video or playlist is private, unlisted, or unavailable on YouTube."* | Focuses `#build-url` for correction. |
| **Long-Running Build (>600s)** | Client Timeout Fallback | Callout: *"This build is continuing in the background. You can track progress in your Studio Inbox."* | Action button links to `/inbox`. |

---

## 3. Build Activity Ledger (`/inbox`)

### 3.1 Architecture & Role
The Studio Ledger serves as the real-time operational monitor for all media ingestion and AI synthesis jobs. It reconciles background job states from `generation_jobs` in SQLite with live UI telemetry.

### 3.2 Canonical Data Model & Contract
```typescript
interface GenerationJobRecord {
  id: string;
  sourceUrl: string;
  status: "queued" | "running" | "completed" | "failed";
  providerMode: string; // e.g. "configured-providers"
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

### 3.3 Visual & Component Hierarchy
```
+---------------------------------------------------------------------------------------------------+
| <main class="workspace-page inbox-page">                                                          |
|   <div class="inbox-header">                                                                      |
|     <span class="welcome-pill">Studio Ledger</span>                                               |
|     <h1>Build Activity & <em>Transformations.</em></h1>                                           |
|     <p>Track real-time YouTube transcript parsing, AI lesson synthesis, and completed plans.</p>  |
|                                                                                                   |
|     <div class="inbox-metric-strip">                                                              |
|       <div class="metric-pill"><strong>{total}</strong> Total Builds</div>                        |
|       <div class="metric-pill"><strong>{running}</strong> In Progress</div>                       |
|       <div class="metric-pill"><strong>{ready}</strong> Ready to Learn</div>                      |
|       <div class="metric-pill"><strong>{failed}</strong> Failed</div>                             |
|     </div>                                                                                        |
|   </div>                                                                                          |
|                                                                                                   |
|   <nav class="inbox-filter-bar" role="tablist">                                                   |
|     [ All Activity ({total}) ] [ In Progress ({running}) ] [ Completed ({ready}) ] [ Failed ({f}) ]|
|   </nav>                                                                                          |
|                                                                                                   |
|   <div class="inbox-ledger-list" id="inbox-ledger-list">                                          |
|     +-------------------------------------------------------------------------------------------+ |
|     | .inbox-card (Completed Course)                                                            | |
|     |   Top Row: Course Title Link (H2) ······························· [ ✓ READY TO LEARN ]    | |
|     |   Meta: 2h ago · 18 lessons · 4h 15m · configured-providers                               | |
|     |   Pipeline Drawer: <details> View 6 pipeline steps                                        | |
|     |   Actions: [ Study Now → ]                                                                | |
|     +-------------------------------------------------------------------------------------------+ |
|     | .inbox-card (Active Transformation)                                                       | |
|     |   Top Row: Python 3 Complete Guide ···························· [ 🟢 TRANSFORMING (BEACON) ]|
|     |   Progress Bar: [===========================>               ] 65%                         |
|     |   Current Step: Step 4 of 6: Generating timestamped study notes                           | |
|     |   Pipeline Drawer: <details open> Detailed step-by-step audit                              | |
|     +-------------------------------------------------------------------------------------------+ |
|     | .inbox-card (Failed Transformation)                                                       | |
|     |   Top Row: Advanced Distributed Systems ························ [ ⚠ BUILD FAILED ]       | |
|     |   Meta: 1d ago · YouTube Video                                                            | |
|     |   Error Box: "Video duration exceeds maximum allowed course length (12.4h > 10h)."        | |
|     |   Actions: [ Retry in Studio ↺ ]                                                          | |
|     +-------------------------------------------------------------------------------------------+ |
|   </div>                                                                                          |
| </main>                                                                                           |
+---------------------------------------------------------------------------------------------------+
```

### 3.4 Key Behavioral Specifications
1. **Interactive Filter Tabs with History State**:
   - Filter selection (`all`, `running`, `completed`, `failed`) updates `history.replaceState` with `?filter=...`.
   - On browser Back/Forward or direct bookmark, the filter hydrates automatically.
2. **State-Preserving Step Drawer**:
   - `state.inboxOpenDetails = state.inboxOpenDetails || new Set()` tracks expanded drawer IDs.
   - Background re-renders check `.has(item.id)` to prevent DOM replacement from snapping open drawers shut while the user inspects logs.
3. **Page Visibility-Throttled Polling**:
   - When tab is active (`document.hidden === false`), polls `/api/inbox` every **3,000ms**.
   - When tab is backgrounded (`document.hidden === true`), polls every **30,000ms** to preserve network and battery.
   - Cleans up timers immediately on route departure (`pathname !== "/inbox"`).
4. **1-Click Retry in Studio**:
   - Failed cards render a direct CTA: `<a href="/new?url=..." class="button button-quiet button-small">Retry in Studio ↺</a>`.
   - Populates the course studio with the exact problematic URL and opens calibration options.

---

## 4. Roadmap Creator & Stage/Curriculum Editor (`/roadmaps`)

### 4.1 Architecture & Role
Roadmaps empower educators, instructors, and ambitious learners to group multiple standalone courses into structured, multi-stage learning paths (e.g., *"Full-Stack AI Engineer: From Foundations to Production"*).

### 4.2 Problem Analysis of Legacy Implementation
- **Roadmap Creation**: A bare, single-input form lacking pedagogical intent, goal setting, or curriculum framing.
- **Stage Management**: Renaming and deleting stages relied on crude browser `window.prompt()` and `window.confirm()` popups, jarring users out of the serene alpine aesthetic.
- **Course Ingestion in Stages**: Instructors could only paste a YouTube URL to trigger a *new build*; there was no inline ability to pick existing completed courses from their personal library.
- **Stage Navigation**: Stages lacked reordering controls (Move Up / Move Down), making curriculum adjustments tedious.

### 4.3 Redesigned Curriculum Studio (`/roadmaps` & `/roadmaps/:id`)

#### A. Studio Index (`/roadmaps`)
```
+---------------------------------------------------------------------------------------------------+
| <main class="workspace-page roadmap-index-page">                                                  |
|   <div class="workspace-page-heading">                                                           |
|     <span class="welcome-pill">Curriculum Studio</span>                                           |
|     <h1>Curriculum Pathways & <em>Roadmaps.</em></h1>                                             |
|     <p>Group modular courses into sequential stages and master complex disciplines step-by-step.</p>
|   </div>                                                                                          |
|                                                                                                   |
|   <!-- Tactile Fast-Creator Card -->                                                              |
|   <section class="roadmap-creator-card">                                                          |
|     <form class="roadmap-creator-form" id="roadmap-form">                                         |
|       <div class="roadmap-input-row">                                                             |
|         <label class="visually-hidden" for="roadmap-name">Roadmap title</label>                   |
|         <input id="roadmap-name" name="name" maxlength="100" required                             |
|                placeholder="e.g. Modern Full-Stack AI Engineering" class="roadmap-title-input">   |
|         <button class="button button-primary" type="submit">Create Curriculum Track →</button>    |
|       </div>                                                                                      |
|       <p class="roadmap-creator-hint">Creates a private multi-stage path. You can add courses,    |
|       reorder stages, and publish to Community when ready.</p>                                    |
|     </form>                                                                                       |
|   </section>                                                                                      |
|                                                                                                   |
|   <!-- Owned Roadmaps Grid -->                                                                    |
|   <div class="roadmap-section-header">                                                            |
|     <h2>Curated by You</h2>                                                                       |
|     <span class="section-count">{count} tracks</span>                                             |
|   </div>                                                                                          |
|   <div class="roadmap-grid">                                                                      |
|     <!-- .roadmap-card with stage count, course count, privacy badge, and management CTAs -->      |
|   </div>                                                                                          |
|                                                                                                   |
|   <!-- Enrolled Community Roadmaps -->                                                            |
|   <div class="roadmap-section-header">                                                            |
|     <h2>Following</h2>                                                                            |
|   </div>                                                                                          |
|   <div class="roadmap-grid">                                                                      |
|     <!-- Enrolled community cards with personal progress bar -->                                  |
|   </div>                                                                                          |
| </main>                                                                                           |
+---------------------------------------------------------------------------------------------------+
```

#### B. Curriculum & Stage Editor (`/roadmaps/:id`)
```
+---------------------------------------------------------------------------------------------------+
| <main class="workspace-page roadmap-detail-page">                                                 |
|   <div class="roadmap-detail-top-nav">                                                            |
|     <a class="roadmap-back-link" href="/roadmaps">← All Roadmaps</a>                             |
|     <div class="roadmap-top-actions">                                                             |
|       [ ↗ Copy Share Link ]                                                                       |
|       [ Share in Community / Make Private ]                                                       |
|       [ ✎ Edit Mode Toggle ]                                                                      |
|     </div>                                                                                        |
|   </div>                                                                                          |
|                                                                                                   |
|   <header class="roadmap-detail-header">                                                          |
|     <div class="roadmap-detail-meta">                                                             |
|       <span class="roadmap-visibility-badge is-public">● Public Community Track</span>             |
|       <span class="roadmap-author-badge">Curated by You</span>                                    |
|     </div>                                                                                        |
|     <h1 class="roadmap-title-display">{roadmap.name}</h1>                                         |
|     <p class="roadmap-summary-line">{N} Stages · {M} Courses · {P}% Complete · {L} Learners</p>   |
|   </header>                                                                                       |
|                                                                                                   |
|   <div class="roadmap-studio-grid">                                                               |
|     <!-- Left Column: Visual Stage Journey -->                                                    |
|     <section class="roadmap-stages-stream">                                                       |
|       <!-- Stage Card 1 (Numbered Milestone) -->                                                  |
|       <article class="roadmap-stage-card" data-stage="1">                                         |
|         <header class="stage-card-header">                                                        |
|           <div class="stage-milestone-marker">                                                    |
|             <span class="milestone-number">01</span>                                              |
|             <div class="milestone-info">                                                          |
|               <h3>Foundations of Neural Networks</h3>                                             |
|               <small>2 courses · ~8 hours total</small>                                           |
|             </div>                                                                                |
|           </div>                                                                                  |
|           <div class="stage-header-actions">                                                      |
|             <span class="stage-status-pill is-done">✓ Completed</span>                            |
|             <!-- Edit Mode Controls -->                                                           |
|             <div class="stage-reorder-buttons" hidden>                                            |
|               <button title="Move Up" data-stage-move-up="1">▲</button>                           |
|               <button title="Move Down" data-stage-move-down="1">▼</button>                       |
|               <button title="Rename Stage" data-stage-rename="1">✎</button>                       |
|               <button title="Delete Stage" data-stage-delete="1">🗑</button>                       |
|             </div>                                                                                |
|           </div>                                                                                  |
|         </header>                                                                                 |
|                                                                                                   |
|         <!-- Stage Course Rows -->                                                                |
|         <div class="stage-course-list">                                                           |
|           <div class="roadmap-course-row">                                                        |
|             <img class="course-thumb" src="..." alt="">                                           |
|             <div class="course-info">                                                             |
|               <a href="/courses/neural-basics">Neural Networks from Scratch</a>                   |
|               <small>3Blue1Brown · 3h 40m</small>                                                 |
|             </div>                                                                                |
|             <span class="course-prog-pct">100%</span>                                             |
|             <button class="remove-course-btn" data-remove-course="neural-basics">×</button>        |
|           </div>                                                                                  |
|         </div>                                                                                    |
|                                                                                                   |
|         <!-- Course Ingestion Hub (Edit Mode Only) -->                                            |
|         <div class="stage-add-course-panel">                                                      |
|           <div class="add-course-tabs">                                                           |
|             <button class="tab-btn is-active" data-add-mode="existing">Select from Library</button>|
|             <button class="tab-btn" data-add-mode="youtube">Build from YouTube Link</button>      |
|           </div>                                                                                  |
|           <!-- Tab 1: Dropdown of user courses -->                                                |
|           <form class="add-existing-course-form">                                                 |
|             <select name="courseSlug">                                                            |
|               <option value="python-basics">Python 3 Complete Guide</option>                      |
|               <option value="system-design">Distributed System Design</option>                    |
|             </select>                                                                             |
|             <button type="submit" class="button button-quiet button-small">＋ Add to Stage</button>|
|           </form>                                                                                 |
|         </div>                                                                                    |
|       </article>                                                                                  |
|                                                                                                   |
|       <!-- Stage Visual Connector Line -->                                                        |
|       <div class="stage-stream-connector" aria-hidden="true"></div>                               |
|                                                                                                   |
|       <!-- Stage Card 2 ... -->                                                                   |
|                                                                                                   |
|       <!-- Add Stage Action -->                                                                   |
|       <button class="button button-quiet button-dashed add-stage-btn" id="add-roadmap-stage-btn">  |
|         ＋ Add Next Pedagogical Stage                                                             |
|       </button>                                                                                   |
|     </section>                                                                                    |
|                                                                                                   |
|     <!-- Right Column: Curriculum Aside & Social Telemetry -->                                    |
|     <aside class="roadmap-sidebar-aside">                                                         |
|       <article class="roadmap-progress-ticket">                                                   |
|         <span class="ticket-eyebrow">PATHWAY PROGRESS</span>                                      |
|         <strong class="ticket-stat">{percent}%</strong>                                           |
|         <p class="ticket-sub">{completedCourses} of {totalCourses} courses mastered</p>           |
|       </article>                                                                                  |
|                                                                                                   |
|       <article class="aside-card creators-card">                                                  |
|         <h3>Featured Creators</h3>                                                                |
|         <ul class="creator-tags-list">...</ul>                                                    |
|       </article>                                                                                  |
|                                                                                                   |
|       <article class="aside-card learners-card">                                                  |
|         <h3>Learners Following ({count})</h3>                                                     |
|         <ul class="learner-avatar-list">...</ul>                                                  |
|       </article>                                                                                  |
|                                                                                                   |
|       <article class="aside-card privacy-card">                                                   |
|         <h3>Curriculum Visibility</h3>                                                            |
|         <p>Public tracks appear in the Community catalog. Private tracks are visible only to you.</p>
|       </article>                                                                                  |
|     </aside>                                                                                      |
|   </div>                                                                                          |
| </main>                                                                                           |
+---------------------------------------------------------------------------------------------------+
```

### 4.4 Stage Reordering & Course Assignment API Contract
1. **Reorder Stages**:
   - Moving a stage shifts its index in the `stages` array and calls `PUT /api/roadmaps/:id/courses`:
   ```javascript
   async function moveStage(roadmapId, fromIndex, toIndex) {
     const stages = roadmapStagePayload(state.roadmapView);
     const [moved] = stages.splice(fromIndex, 1);
     stages.splice(toIndex, 0, moved);
     await api(`/api/roadmaps/${encodeURIComponent(roadmapId)}/courses`, {
       method: "PUT",
       body: jsonBody({ stages })
     });
   }
   ```
2. **Accessible In-App Stage Renaming (No Native `prompt`)**:
   - Replaces `window.prompt()` with an inline accessible form or modal dialog (`#rename-stage-dialog`) containing an `<input name="stageTitle">` with `autofocus`, Esc to dismiss, and Enter to commit.
3. **Safe Stage Deletion with Course Reallocation**:
   - Deleting stage $N$ prompts via accessible dialog: *"Delete [Stage Title]? Its courses will automatically merge into Stage [N-1]."* Preserves user courses from accidental deletion.
4. **Library Course Assignment**:
   - Allows selecting any enrolled course in `courses` without triggering an expensive YouTube re-build. Updates the target stage's `courseSlugs` array immediately.

---

## 5. Settings, Preferences, and API Integrations (`/settings`)

### 5.1 Architecture & Role
The Settings interface serves as the operational command center for learner customization, platform health, and data sovereignty.

### 5.2 Problem Analysis of Legacy Implementation
- **Monolithic Vertical Dump**: All cards were rendered in one long unsegmented page.
- **Awkward Pacing Radios**: Standard HTML radio buttons felt generic and misaligned with the tactile alpine design system.
- **Operator Diagnostics Placement**: Was originally placed on `/new`; now correctly migrated to `/settings`, but requires clear visual separation between learner settings and operator telemetry.
- **Fair-Use Ambiguity**: Learners lacked immediate visual meters for monthly build quota consumption.

### 5.3 Redesigned Settings Architecture

The screen is organized into five crisp, purposeful operational zones:

```
+---------------------------------------------------------------------------------------------------+
| <main class="workspace-page settings-page">                                                       |
|   <div class="workspace-page-heading">                                                           |
|     <span class="welcome-pill">System & Account</span>                                            |
|     <h1>Learn at <em>your pace.</em></h1>                                                         |
|     <p>Manage your daily study commitment, email preferences, platform health, and data.</p>      |
|   </div>                                                                                          |
|                                                                                                   |
|   <!-- Zone 1: Daily Study Cadence -->                                                            |
|   <section class="settings-card settings-cadence-card">                                           |
|     <div class="card-header">                                                                     |
|       <h2>Daily Learning Cadence</h2>                                                             |
|       <p>Courses without a customized pace follow this baseline. Adjust anytime.</p>              |
|     </div>                                                                                        |
|     <form id="daily-pace-form">                                                                   |
|       <div class="pace-chip-selector" role="radiogroup" aria-label="Daily learning minutes">       |
|         <button type="button" class="pace-chip" data-minutes="15">15 min · Quick sprint</button>  |
|         <button type="button" class="pace-chip is-selected" data-minutes="30">30 min · Balanced</button>
|         <button type="button" class="pace-chip" data-minutes="45">45 min · Focused</button>       |
|         <button type="button" class="pace-chip" data-minutes="60">60 min · Intensive</button>     |
|         <button type="button" class="pace-chip" data-minutes="90">90 min · Deep immersion</button>|
|         <button type="button" class="pace-chip" data-minutes="custom">Custom...</button>          |
|       </div>                                                                                      |
|       <div class="custom-pace-wrap" hidden>                                                       |
|         <label for="custom-daily-minutes">Minutes per day (5–480):</label>                         |
|         <input type="number" id="custom-daily-minutes" min="5" max="480" value="30">              |
|       </div>                                                                                      |
|       <div class="pace-projection-callout">                                                       |
|         <span class="projection-icon">⏱️</span>                                                   |
|         <p>At <strong>30 minutes/day</strong>, an average 6-hour video series completes in        |
|         <strong>12 days</strong> with full active recall retention.</p>                           |
|       </div>                                                                                      |
|       <div class="card-footer">                                                                   |
|         <button class="button button-primary" id="save-daily-pace" type="submit" disabled>        |
|           Save Cadence Changes                                                                    |
|         </button>                                                                                 |
|       </div>                                                                                      |
|     </form>                                                                                       |
|   </section>                                                                                      |
|                                                                                                   |
|   <!-- Zone 2: Email & Communication Preferences -->                                              |
|   <section class="settings-card settings-comms-card">                                             |
|     <div class="card-header">                                                                     |
|       <h2>Communication & Notifications</h2>                                                      |
|       <p>Manage product announcements and transactional verification delivery.</p>                |
|     </div>                                                                                        |
|     <div class="preference-row">                                                                 |
|       <div class="preference-copy">                                                               |
|         <strong>Product Announcements & Learning Tips</strong>                                    |
|         <p>Occasional summaries when major features or study tools are released.</p>              |
|         <small>Security notices and account verification emails are always delivered.</small>     |
|       </div>                                                                                      |
|       <label class="setting-switch">                                                              |
|         <input id="email-announcements" type="checkbox" checked>                                  |
|         <span class="setting-switch-track"></span>                                                |
|       </label>                                                                                    |
|     </div>                                                                                        |
|   </section>                                                                                      |
|                                                                                                   |
|   <!-- Zone 3: Free Plan & Fair-Use Telemetry -->                                                 |
|   <section class="settings-card settings-plan-card">                                              |
|     <div class="card-header">                                                                     |
|       <h2>Plan & Fair-Use Quotas</h2>                                                             |
|       <p>CourseIt is 100% free. Quotas protect upstream AI and video provider capacity.</p>       |
|     </div>                                                                                        |
|     <div class="quota-meter-grid">                                                                |
|       <div class="quota-meter-card">                                                              |
|         <span class="meter-label">Monthly Course Builds</span>                                    |
|         <div class="meter-bar"><div class="meter-fill" style="width: 20%;"></div></div>           |
|         <span class="meter-stat"><strong>1</strong> / 5 builds used</span>                        |
|       </div>                                                                                      |
|       <div class="quota-meter-card">                                                              |
|         <span class="meter-label">Monthly Video Processing</span>                                 |
|         <div class="meter-bar"><div class="meter-fill" style="width: 14%;"></div></div>           |
|         <span class="meter-stat"><strong>4.2</strong> / 30.0 hours parsed</span>                  |
|       </div>                                                                                      |
|       <div class="quota-meter-card">                                                              |
|         <span class="meter-label">Max Course Duration</span>                                      |
|         <span class="meter-stat">Up to <strong>10.0 hours</strong> per series</span>              |
|       </div>                                                                                      |
|     </div>                                                                                        |
|   </section>                                                                                      |
|                                                                                                   |
|   <!-- Zone 4: Operator & Service Diagnostics (Relocated from /new) -->                           |
|   <section class="settings-card settings-diagnostics-card">                                       |
|     <div class="card-header">                                                                     |
|       <h2>Operator Diagnostics & Service Health</h2>                                              |
|       <p>Telemetry for server environment variables and upstream provider APIs.</p>               |
|     </div>                                                                                        |
|     <div class="integration-grid" id="integration-list">                                          |
|       <!-- Populated via /api/integrations -->                                                    |
|       <article class="integration-card is-configured">                                            |
|         <div class="integration-top">                                                             |
|           <strong>YouTube Data API</strong>                                                       |
|           <span class="diag-badge is-ok">● Connected</span>                                       |
|         </div>                                                                                    |
|         <p>Playlist indexing and video metadata extraction.</p>                                   |
|         <small class="diag-meta">Required for course builds · .env YOUTUBE_API_KEY</small>        |
|       </article>                                                                                  |
|       <article class="integration-card is-configured">                                            |
|         <div class="integration-top">                                                             |
|           <strong>NVIDIA Nemotron Super VL</strong>                                               |
|           <span class="diag-badge is-ok">● Connected</span>                                       |
|         </div>                                                                                    |
|         <p>Syllabus distillation, study note synthesis, and quiz generation.</p>                  |
|         <small class="diag-meta">Required for AI courses · .env NVIDIA_API_KEY</small>           |
|       </article>                                                                                  |
|       <article class="integration-card is-optional">                                              |
|         <div class="integration-top">                                                             |
|           <strong>Supadata Transcripts</strong>                                                   |
|           <span class="diag-badge is-missing">○ Unconfigured</span>                               |
|         </div>                                                                                    |
|         <p>High-speed audio transcript retrieval fallback.</p>                                    |
|         <small class="diag-meta">Optional · .env SUPADATA_API_KEY</small>                         |
|       </article>                                                                                  |
|       <!-- Remaining 5 integrations: Tavily, Google, GitHub, X, Resend -->                        |
|     </div>                                                                                        |
|   </section>                                                                                      |
|                                                                                                   |
|   <!-- Zone 5: Account Sovereignty & Danger Zone -->                                              |
|   <section class="settings-card settings-account-card">                                           |
|     <div class="card-header">                                                                     |
|       <h2>Account Identity & Data Sovereignty</h2>                                                |
|       <p>Export your full academic history or permanently purge your account data.</p>            |
|     </div>                                                                                        |
|     <div class="account-profile-row">                                                             |
|       <div class="account-avatar-pill">AL</div>                                                   |
|       <div class="account-info">                                                                  |
|         <strong>{account.displayName}</strong>                                                    |
|         <p>{account.email} · <span class="verified-tag">✓ Verified</span></p>                     |
|         <small>Authenticated via {account.authMode}</small>                                       |
|       </div>                                                                                      |
|     </div>                                                                                        |
|     <div class="account-actions-deck">                                                            |
|       <div class="action-block">                                                                  |
|         <strong>Export Complete Learning Archive</strong>                                         |
|         <p>Download a portable JSON archive containing all built courses, notes, quiz scores,     |
|         and learning timestamps.</p>                                                              |
|         <a class="button button-quiet" href="/api/account/export">Download Data (.JSON)</a>       |
|       </div>                                                                                      |
|       <div class="action-block is-danger">                                                        |
|         <strong>Permanent Account Deletion</strong>                                               |
|         <p>Permanently remove your profile, created courses, study notes, and enrolled progress.   |
|         This action is irreversible.</p>                                                          |
|         <button class="button button-danger-quiet" type="button" data-delete-account>             |
|           Delete Account & Data...                                                                |
|         </button>                                                                                 |
|       </div>                                                                                      |
|     </div>                                                                                        |
|   </section>                                                                                      |
|                                                                                                   |
|   <div class="settings-footer-row">                                                               |
|     <button class="button button-quiet settings-signout" type="button" data-logout>               |
|       Sign out of CourseIt                                                                        |
|     </button>                                                                                     |
|   </div>                                                                                          |
|                                                                                                   |
|   <!-- Native Accessible Deletion Dialog -->                                                      |
|   <dialog id="delete-account-dialog" class="settings-delete-dialog">                              |
|     <form id="delete-account-form">                                                               |
|       <span class="dialog-eyebrow">DANGER ZONE</span>                                             |
|       <h2>Delete your CourseIt account?</h2>                                                      |
|       <p>This permanently purges your profile, all generated courses, active notes, and roadmaps.|
|       Any active course builds will be cancelled.</p>                                             |
|       <label for="delete-reason">Please share why you are leaving:</label>                        |
|       <select id="delete-reason" name="reasonCode" required>                                      |
|         <option value="">Choose a reason...</option>                                              |
|         <option value="not_using">I’m not using CourseIt</option>                                 |
|         <option value="found_alternative">I found another learning tool</option>                  |
|         <option value="technical_issues">I encountered technical bugs</option>                    |
|         <option value="privacy">I have privacy concerns</option>                                  |
|         <option value="too_many_emails">Too many notification emails</option>                     |
|         <option value="other">Other reason</option>                                               |
|       </select>                                                                                   |
|       <label class="confirm-check-label">                                                         |
|         <input type="checkbox" name="confirmDelete" required>                                    |
|         <span>I understand that this action is immediate, permanent, and cannot be undone.</span> |
|       </label>                                                                                    |
|       <div class="dialog-actions">                                                                |
|         <button type="button" class="button button-quiet" data-close-delete>Cancel</button>       |
|         <button type="submit" class="button button-danger">Permanently Delete Account</button>   |
|       </div>                                                                                      |
|     </form>                                                                                       |
|   </dialog>                                                                                       |
| </main>                                                                                           |
+---------------------------------------------------------------------------------------------------+
```

### 5.4 Diagnostic Provider Inventory Matrix
The `/api/integrations` endpoint provides 8 standard service descriptors. The table below outlines how each card renders on `/settings`:

| Service Identifier | Service Title | Role in System | Required | Configuration Requirement |
| :--- | :--- | :--- | :--- | :--- |
| `youtube` | YouTube Data API | Ingests playlist videos, retrieves runtimes, channels, and metadata | **Yes** | `YOUTUBE_API_KEY` in `.env` |
| `nvidia` | NVIDIA Nemotron AI | Synthesizes modular syllabi, notes, and active recall quizzes | **Yes** | `NVIDIA_API_KEY` in `.env` |
| `supadata` | Supadata Transcripts | Rapid transcript extraction fallback for videos without captions | No | `SUPADATA_API_KEY` in `.env` |
| `tavily` | Tavily Research | Searches and attaches further reading resources to lessons | No | `TAVILY_API_KEY` in `.env` |
| `google-oauth` | Google Sign-In | One-click OAuth authentication | No | `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` |
| `github-oauth` | GitHub Sign-In | Developer social OAuth authentication | No | `GITHUB_CLIENT_ID` & `GITHUB_CLIENT_SECRET` |
| `x-oauth` | X / Twitter Sign-In | Social OAuth authentication | No | `X_CLIENT_ID` & `X_CLIENT_SECRET` |
| `resend` | Resend Email API | Delivers email verification links to learners | No | `RESEND_API_KEY` & `RESEND_FROM_EMAIL` |

---

## 6. Visual Design System & Token Mapping

All admin, studio, and ledger components adhere strictly to semantic tokens in [tokens.css](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/tokens.css):

```css
/* Surface Elevation & Backgrounds */
.studio-hero-card,
.inbox-card,
.roadmap-creator-card,
.roadmap-stage-card,
.settings-card {
  background: var(--color-white);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-2xl);
  box-shadow: 0 4px 20px var(--color-shadow);
  transition: border-color var(--dur-micro) var(--ease-out),
              box-shadow var(--dur-micro) var(--ease-out);
}

.studio-hero-card:hover,
.inbox-card:hover,
.roadmap-stage-card:hover {
  border-color: var(--color-rule-strong);
}

/* Typography Standards */
.studio-hero-content h1,
.inbox-header h1,
.roadmap-detail-header h1,
.settings-page h1 {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.5vw, 2.75rem);
  font-weight: 600;
  color: var(--color-ink);
  letter-spacing: -0.02em;
  line-height: 1.2;
}

/* Monospace Badges & Timestamps */
.inbox-badge,
.roadmap-visibility-badge,
.diag-badge,
.inbox-card-meta,
.pillar-step {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Status Semantic Tokens */
.inbox-badge-completed,
.diag-badge.is-ok,
.stage-status-pill.is-done {
  background: var(--color-accent-soft);
  color: var(--color-accent);
  border: 1px solid var(--color-rule);
}

.inbox-badge-running,
.inbox-badge-queued {
  background: var(--color-paper-2);
  color: var(--color-ink);
  border: 1px solid var(--color-rule-strong);
}

.inbox-badge-failed,
.diag-badge.is-missing {
  background: var(--color-danger-soft);
  color: var(--color-danger);
  border: 1px solid var(--color-danger);
}

/* Motion Rules (design.md Compliance) */
/* Strictly no layout properties (width/height/top/left) animated */
.inspiration-chip,
.pace-chip,
.inbox-filter-tab,
.button {
  transition: transform var(--dur-micro) var(--ease-out),
              background-color var(--dur-micro) var(--ease-out),
              border-color var(--dur-micro) var(--ease-out),
              color var(--dur-micro) var(--ease-out);
}

.inspiration-chip:hover:not(:disabled),
.pace-chip:hover:not(:disabled) {
  transform: translateY(-1px);
}

.inspiration-chip:active:not(:disabled),
.pace-chip:active:not(:disabled) {
  transform: translateY(1px);
}
```

---

## 7. Responsive & Viewport Adaptations

### 7.1 Breakpoints
- **Desktop (`>= 1024px`)**:
  - `/new`: Full scenic mountain canopy; 3-column pedagogical pillars grid.
  - `/inbox`: Multi-column header with inline metric strip; wide activity cards.
  - `/roadmaps/:id`: Two-column layout (70% Stage stream timeline, 30% sticky aside ticket & telemetry).
  - `/settings`: Two-column setting rows; 2-column operator diagnostic grid.
- **Tablet (`768px – 1023px`)**:
  - `/new`: Canopy scaled to 8rem height; pillars wrap to 2 columns.
  - `/roadmaps/:id`: Stage stream and aside stack sequentially; milestone numbers preserved.
  - `/settings`: Diagnostics grid collapses to 1 column.
- **Mobile (`<= 767px`)**:
  - All touch targets strictly guaranteed `>= 44px × 44px`.
  - Filters on `/inbox` convert into a horizontally scrollable pill strip with scroll snap.
  - Pace selector chips on `/settings` wrap into a 2-column or 1-column grid.
  - Mountain canopy on `/new` scales down to 5.5rem with subtle fade.
  - Stage actions and reordering controls stack vertically to prevent horizontal overflow.

---

## 8. Accessibility & Quality Contracts (WCAG 2.1 AA)

1. **ARIA Landmarks & Live Regions**:
   - `#build-status` and `#inbox-ledger-list` use `aria-live="polite"` to announce pipeline progressions without interrupting screen readers.
   - Progress bars render explicit `role="progressbar"`, `aria-valuenow`, `aria-valuemin="0"`, and `aria-valuemax="100"`.
   - Filter bars use `role="tablist"` with child `role="tab"` and accurate `aria-selected` toggles.
2. **Keyboard Navigation & Focus Trapping**:
   - Native `<dialog id="delete-account-dialog">` utilizes browser-native focus trapping with Escape key dismissal.
   - Custom pace chips on `/settings` support Arrow key navigation (`role="radiogroup"`).
3. **Contrast & Reduced Motion**:
   - All text tokens maintain minimum 4.5:1 contrast against their respective canvas (`var(--color-ink)` on `var(--color-paper)` = 12.8:1; `var(--color-accent)` on `var(--color-accent-soft)` = 5.2:1).
   - Under `@media (prefers-reduced-motion: reduce)`, pulse beacon animations and chip translation transforms are completely disabled; immediate color and opacity changes are used instead.

---

## 9. Implementation Checklist for `@frontend-impl`

- [x] **Course Studio (`/new`)**:
  - Mountain canopy backdrop positioned cleanly above frosted glass card.
  - 1-click starter chips populated with clean URLs and auto-expansion logic.
  - Connected services diagnostic deck removed from `/new`.
  - Background build auto-resume enabled if active job exists in `state.inbox`.
- [x] **Activity Ledger (`/inbox`)**:
  - Metric strip displays dynamic counts (`total`, `running`, `completed`, `failed`).
  - URL query synchronization (`?filter=all|running|completed|failed`).
  - Drawer open states persisted across polling re-renders via `state.inboxOpenDetails`.
  - Page visibility throttling configured (3s visible / 30s hidden).
  - 1-click retry button links directly to `/new?url=...`.
- [x] **Roadmap Studio (`/roadmaps` & `/roadmaps/:id`)**:
  - Tactile roadmap creator card added to `/roadmaps`.
  - Stages rendered as a connected visual milestone timeline.
  - Browser native `prompt` and `confirm` eliminated in favor of accessible in-app controls.
  - Existing library course picker added to stage editor.
  - Stage reordering controls implemented via `PUT /api/roadmaps/:id/courses`.
- [x] **Settings & Diagnostics (`/settings`)**:
  - Pace selector upgraded to tactile alpine chips with completion time projections.
  - Operator diagnostics deck mounted with full 8-provider status grid.
  - Live fair-use progress bars integrated with `buildUsage` telemetry.
  - JSON data export link and atomic account deletion modal fully styled and accessible.
- [x] **Syntax & Graphify Verification**:
  - Run `node -c public/app.js`.
  - Run `graphify update .`.

---

## 10. Conclusion & Handoff

This specification delivers an uncompromising, cohesive, and deeply refined redesign for CourseIt's admin, studio, and instructor surfaces. By eliminating operator leakage from `/new`, transforming `/inbox` into a resilient activity ledger, modernizing `/roadmaps` into a pedagogical curriculum studio, and organizing `/settings` into a clear hub for learning cadence and operator observability, CourseIt achieves a gold-standard SaaS standard true to its **Alpine Study Sanctuary** vision.
