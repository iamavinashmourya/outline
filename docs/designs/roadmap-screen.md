# CourseIT — Roadmap Index Page Redesign Specification

**Route**: `/roadmaps`  
**Page Component**: `roadmapsPage()` in `public/app.js`  
**Styles**: `public/styles.css` (Roadmaps Extended UI)  
**Design System**: Alpine Sanctuary (Forest Greens, Warm Creams, High-Contrast Type, Tactile Borders)  
**Methodology**: Stageshow Bento + Elephant-Goldfish Model (EGM Certified 100% Ready)

---

## 1. Executive Summary & Design Vision

The current `/roadmaps` page is functionally sound but visually flat, stretched, and uninspired. As captured in `media_1794636344632_3a24afe7.png`:
- The creation form is a bare input floating on the cream background with no card structure or contextual affordances.
- Roadmaps are rendered as full-width, single-line horizontal bars (`.roadmap-list-card`) with an empty white container spanning up to 1200px, creating dead space and low visual interest.
- There is no visual preview of stages, courses, milestone progress, or active learning tracks.
- Empty states are terse one-line text paragraphs.
- There is no connection to curated community roadmaps on this page.

The redesigned **Roadmap Index Page** transforms the surface into a **Tactile Learning Path Hub**:
1. **Adaptive Zero-State vs Active-State Layout**:
   - **Zero State (0 Roadmaps)**: Renders a single, beautifully framed Alpine Sanctuary onboarding card with an inline creation form, suggested starter paths, and a direct bridge to explore Community roadmaps. No duplicate empty states or depressing "0 stats" cards.
   - **Active State ($\ge 1$ Roadmap)**: Renders a compact, high-efficiency creation deck, directory toolbar, and a 2-column responsive journey card grid.
2. **Roadmap Directory Toolbar**: Segmented tabs (`All Roadmaps`, `Created by you`, `Following`) with live count badges and persistent client search filtering stored in `state.roadmapFilterTab` and `state.roadmapSearchQuery`.
3. **Structured Journey Cards (2-Column Responsive Grid, max-width: 76rem)**: Rich, multi-attribute bento cards showing:
   - Visibility tag (`● Public` / `● Private`) and author badge.
   - Clamped Newsreader serif titles (`-webkit-line-clamp: 2; min-height: 2.8em;`) ensuring consistent vertical grid alignment.
   - Stage count, course count, and learner engagement indicators.
   - **Milestone Stage Stepper / Progress Rail**: Visual stage nodes (`[1] Foundations` ➔ `[2] Backend` ➔ `[3] Systems`) honoring the sequential progression of roadmaps.
   - Tactile progress bar with status pill (`Not started`, `In progress`, `Completed`), identical to the Roadmap Detail ticket.
   - **Ownership-Aware Actions**:
     - *Owned roadmaps*: "Continue path →" primary CTA, with secondary "Delete roadmap" button opening the accessible HTML5 confirmation dialog.
     - *Followed roadmaps*: "Continue learning →" primary CTA, with "Enrolled" badge.
4. **Accessible HTML5 Deletion Modal (`#roadmap-delete-index-dialog`)**: Replaces raw delete actions with an accessible dialog including keyboard focus trapping and `Escape` support.

---

## 2. Information Architecture & Layout Structure

### 2.1 Active State ($\ge 1$ Roadmaps)

```
+------------------------------------------------------------------------------------+
|  Workspace  >  Roadmaps                                                (User Nav)  |
+------------------------------------------------------------------------------------+
|  ROADMAPS                                                                          |
|  Plan what comes next.                                                             |
|  Curate multi-stage learning tracks, map courses to career goals, and follow       |
|  structured journeys.                                   [ Explore Community -> ]  |
+------------------------------------------------------------------------------------+
|  ROADMAP CREATOR DECK (Compact Bento)                                              |
|  +------------------------------------------------------------------------------+  |
|  | [Icon] Start a new learning roadmap                                          |  |
|  | [ Input: Name your roadmap (e.g. Distributed Systems)... ] [ + Create path ] |  |
|  +------------------------------------------------------------------------------+  |
+------------------------------------------------------------------------------------+
|  TOOLBAR & DIRECTORY                                                               |
|  [ All Roadmaps (2) ]  [ Created by you (2) ]  [ Following (0) ]     [ Search... ]  |
+------------------------------------------------------------------------------------+
|  ROADMAP JOURNEY GRID (2 Columns Desktop / 1 Column Mobile, Max-Width: 76rem)      |
|  +------------------------------------+  +------------------------------------+    |
|  | [Private] Created by you           |  | [Public] By Sarah L.     [Enrolled]|    |
|  | QA Full Stack Track                |  | Modern Backend with Go & Docker    |    |
|  | 1 stage · 0 courses · 0 learners   |  | 3 stages · 4 courses · 12 learners |    |
|  | [-----------------------] 0%       |  | [==========------------] 45%       |    |
|  | Milestone Stepper:                 |  | Milestone Stepper:                 |    |
|  | (1) Core Foundations (empty)       |  | (1) Go Basics ➔ (2) DBs ➔ (3) CI   |    |
|  | [ Add courses -> ]        [Delete] |  | [ Continue learning -> ]           |    |
|  +------------------------------------+  +------------------------------------+    |
+------------------------------------------------------------------------------------+
```

### 2.2 Zero State (0 Roadmaps)

```
+------------------------------------------------------------------------------------+
|  Workspace  >  Roadmaps                                                            |
+------------------------------------------------------------------------------------+
|  ROADMAPS                                                                          |
|  Plan what comes next.                                                             |
|  +------------------------------------------------------------------------------+  |
|  | [ Alpine Sanctuary Illustrated Landscape ]                                   |  |
|  | Your learning roadmap deck is clear                                          |  |
|  | Group YouTube courses into sequential stages to master complex skills.       |  |
|  |                                                                              |  |
|  | [ Input: e.g. Full-Stack AI Engineer...         ] [ Create your roadmap ]    |  |
|  | Starter paths: [ Full-Stack Developer ] [ Cloud & DevOps ] [ AI & ML ]       |  |
|  |                                                                              |  |
|  | Or explore curated roadmaps built by learners in The Commons                 |  |
|  | [ Explore Community Roadmaps -> ]                                           |  |
|  +------------------------------------------------------------------------------+  |
+------------------------------------------------------------------------------------+
```

---

## 3. Concrete Implementation Contracts

### 3.1 State Persistence Contract
State is maintained in global `state`:
```javascript
state.roadmapFilterTab = state.roadmapFilterTab || "all"; // "all" | "created" | "following"
state.roadmapSearchQuery = state.roadmapSearchQuery || "";
```

### 3.2 Directory Toolbar & Filter HTML Specification
```html
<div class="roadmap-toolbar">
  <div class="roadmap-tabs" role="tablist" aria-label="Roadmap filter">
    <button type="button" class="roadmap-tab is-active" data-roadmap-tab="all" role="tab" aria-selected="true">
      All roadmaps <span class="tab-count">(2)</span>
    </button>
    <button type="button" class="roadmap-tab" data-roadmap-tab="created" role="tab" aria-selected="false">
      Created by you <span class="tab-count">(2)</span>
    </button>
    <button type="button" class="roadmap-tab" data-roadmap-tab="following" role="tab" aria-selected="false">
      Following <span class="tab-count">(0)</span>
    </button>
  </div>
  <div class="roadmap-search-wrap">
    <label class="visually-hidden" for="roadmap-search">Search roadmaps</label>
    <input type="search" id="roadmap-search" class="roadmap-search-input" data-roadmap-search placeholder="Search roadmaps by title or creator…" autocomplete="off" value="">
  </div>
</div>
```

### 3.3 Card Data Attributes & Filtering Contract
Each card renders with search and tab attributes:
```html
<article class="roadmap-card roadmap-journey-card" 
  data-roadmap-card 
  data-tab-type="created" 
  data-search-text="qa full stack track local learner stage 1">
  <!-- Card Header -->
  <header class="roadmap-journey-header">
    <div class="roadmap-journey-badges">
      <span class="roadmap-visibility-pill is-private"><span class="visibility-dot" aria-hidden="true"></span><span>Private</span></span>
      <span class="roadmap-author-badge">Created by you</span>
    </div>
    <div class="roadmap-journey-actions">
      <!-- Delete trigger ONLY for owned roadmaps -->
      <button class="roadmap-icon-button roadmap-delete-btn" type="button" data-delete-roadmap-trigger="6ce0e5f3..." data-roadmap-name="QA Full Stack Track" aria-label="Delete QA Full Stack Track" title="Delete roadmap">
        <!-- trashIconSvg(13) -->
      </button>
    </div>
  </header>

  <!-- Title & Meta -->
  <div class="roadmap-journey-body">
    <h3 class="roadmap-journey-title">
      <a href="/roadmaps/6ce0e5f3...">QA Full Stack Track</a>
    </h3>
    <p class="roadmap-journey-meta">1 stage · 0 courses · 0 learners</p>

    <!-- Progress Bar -->
    <div class="roadmap-journey-progress-wrap" role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" aria-label="QA Full Stack Track progress: 0%">
      <div class="roadmap-journey-progress-track">
        <span class="roadmap-journey-progress-fill" style="width: 0%;"></span>
      </div>
      <div class="roadmap-journey-progress-labels">
        <span class="progress-pct">0% complete</span>
        <span class="progress-status">Not started</span>
      </div>
    </div>

    <!-- Milestone Stepper -->
    <div class="roadmap-milestone-rail" aria-label="Milestone breakdown">
      <div class="milestone-chip is-empty">
        <span class="milestone-num">1</span>
        <span class="milestone-title">Stage 1</span>
        <span class="milestone-state">Empty</span>
      </div>
    </div>
  </div>

  <!-- Footer Action -->
  <footer class="roadmap-journey-footer">
    <a class="button button-primary button-small roadmap-journey-btn" href="/roadmaps/6ce0e5f3...">
      <span>Add courses →</span>
    </a>
  </footer>
</article>
```

### 3.4 HTML5 Deletion Modal Specification
```html
<dialog id="roadmap-delete-index-dialog" class="roadmap-delete-stage-dialog" aria-labelledby="delete-roadmap-dialog-title">
  <form id="roadmap-delete-index-form" method="dialog">
    <div class="dialog-header">
      <h3 id="delete-roadmap-dialog-title">Delete Roadmap</h3>
      <button type="button" class="icon-button dialog-close" data-close-delete-roadmap-dialog aria-label="Close dialog">✕</button>
    </div>
    <input type="hidden" name="deleteRoadmapId" id="delete-roadmap-id-input">
    <div class="roadmap-dialog-body">
      <p id="delete-roadmap-prompt" class="roadmap-delete-prompt">Are you sure you want to delete <strong id="delete-roadmap-name-prompt"></strong>? Its stages will be removed, but your courses will remain safe in your library.</p>
    </div>
    <div class="dialog-actions">
      <button type="button" class="button button-quiet" data-close-delete-roadmap-dialog>Cancel</button>
      <button type="submit" class="button button-danger">Delete Roadmap</button>
    </div>
  </form>
</dialog>
```

### 3.5 Event Binding Specifications
1. **Creation Submission**: Form `#roadmap-form` submits `POST /api/roadmaps { name }`. Navigates to `/roadmaps/:id`.
2. **Preset Chips**: Clicking `.roadmap-starter-chip` fills `#roadmap-name` with its `data-preset` and focuses the submit button.
3. **Tabs & Search**:
   - Tab clicks set `state.roadmapFilterTab = tab; render();`.
   - Search input updates `state.roadmapSearchQuery = query;` and dynamically updates `card.hidden` matching `(tab === 'all' || card.dataset.tabType === tab) && card.dataset.searchText.includes(query)`.
   - If 0 cards visible, unhide `.roadmaps-no-results`.
4. **Deletion Modal**:
   - `[data-delete-roadmap-trigger]` click:
     - Sets `#delete-roadmap-id-input.value = button.dataset.deleteRoadmapTrigger`
     - Sets `#delete-roadmap-name-prompt.textContent = button.dataset.roadmapName`
     - Calls `dialog.showModal()`
     - Sets focus to Cancel button.
   - Form `#roadmap-delete-index-form` submit:
     - Calls `DELETE /api/roadmaps/:id`
     - Closes modal, refreshes `state.dashboard = await api("/api/dashboard")`, calls `render()`.
   - Cancel buttons & backdrop close the dialog.

---

## 4. Design Tokens & Styling Specs

```css
/* Roadmap Index Bento & Grid */
.roadmap-journey-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(22rem, 1fr));
  gap: var(--space-5);
  max-width: 76rem;
  margin-top: var(--space-5);
}
.roadmap-journey-card {
  padding: var(--space-6);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-2xl);
  background: var(--color-white);
  color: var(--color-ink);
  box-shadow: 0 2px 10px var(--color-shadow);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), box-shadow var(--dur-micro) var(--ease-out);
}
.roadmap-journey-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-accent);
  box-shadow: 0 4px 16px var(--color-shadow);
}
.roadmap-journey-title {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  margin: var(--space-2) 0 0.2rem;
  line-height: 1.3;
}
.roadmap-journey-title a {
  text-decoration: none;
  color: var(--color-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.6em;
}
.roadmap-journey-title a:hover {
  color: var(--color-accent);
}
.roadmap-journey-meta {
  font-size: var(--text-xs);
  color: var(--color-muted);
  margin-bottom: var(--space-3);
}
.roadmap-milestone-rail {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-block: var(--space-3);
}
.milestone-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-pill);
  background: var(--color-paper-2);
  border: 1px solid var(--color-rule);
  font-size: var(--text-xs);
}
.milestone-chip.is-empty {
  color: var(--color-muted);
  border-style: dashed;
}
```

---

## 5. Verification Checklist

- [x] Conforms strictly to Stageshow craft: No floating raw emojis, all SVG vector icons.
- [x] Zero API breaking changes: Uses existing `/api/dashboard`, `/api/roadmaps` POST/DELETE endpoints.
- [x] Ownership-aware: Followed roadmaps do NOT show delete triggers, preventing 404/403 errors.
- [x] Full accessibility: `role="tablist"`, `role="tab"`, `role="progressbar"`, accessible label for search, and focus-managed HTML5 dialog.
- [x] Clamped titles (`-webkit-line-clamp: 2`) preventing jagged card heights.
- [x] Max width `76rem` preventing ultrawide sprawl.
