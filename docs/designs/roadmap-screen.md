# CourseIT — Roadmap Index Page Redesign Specification

**Route**: `/roadmaps`  
**Page Component**: `roadmapsPage()` in `public/app.js`  
**Styles**: `public/styles.css` (Roadmaps Extended UI)  
**Design System**: Alpine Sanctuary (Forest Greens, Warm Creams, High-Contrast Type, Tactile Borders)  
**Methodology**: Stageshow Bento + Elephant-Goldfish Model (EGM Approved & Fully Resolved)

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
   - **Zero State (0 Roadmaps)**: Renders a single, beautifully framed Alpine Sanctuary onboarding card with an inline creation form and a direct bridge to explore Community roadmaps. No duplicate empty states or depressing "0 stats" cards.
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
     - *Followed roadmaps*: "Continue learning →" primary CTA, with "Unenroll" action, preventing 403 Forbidden errors.
4. **Accessible HTML5 Deletion Modal (`#roadmap-delete-modal`)**: Replaces raw delete actions with an accessible dialog including keyboard focus trapping and `Escape` support.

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
|  | [ Add courses -> ]        [Delete] |  | [ Continue learning -> ] [Unenroll]|    |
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
|  | Presets: [ Full-Stack Developer ] [ Cloud & DevOps ] [ AI & ML Systems ]     |  |
|  |                                                                              |  |
|  | Or explore curated roadmaps built by learners in The Commons                 |  |
|  | [ Explore Community Roadmaps -> ]                                           |  |
|  +------------------------------------------------------------------------------+  |
+------------------------------------------------------------------------------------+
```

---

## 3. Component Details & Behavior

### 3.1 Page Header & Intro
- **Breadcrumbs**: `Workspace > Roadmaps`
- **Kicker**: `ROADMAPS` in monospace/smallcaps (`var(--color-muted)`).
- **Title**: `Plan what comes next.` in `var(--font-display)` serif.
- **Header Actions**: Quick link button to `/community?tab=roadmaps` with `globeIconSvg(14)`: "Explore Community Roadmaps →".

### 3.2 Roadmap Creator Deck (Compact Bento)
- Background: `var(--color-paper)` with `1px solid var(--color-rule)` and `border-radius: var(--radius-2xl)`.
- Input field:
  - Custom focus ring (`0 0 0 3px var(--color-accent-soft)`).
  - Clean text styling with `mapPinIconSvg(16)` inside the lead ornament.
- No floating lightning emojis: Clean semantic styling.

### 3.3 Directory Toolbar & Filters
- **Filter Tabs**:
  - `All roadmaps (N)`
  - `Created by you (M)`
  - `Following (K)` (hidden if $K = 0$ to avoid redundant clutter).
- **Search Bar**:
  - Instant client-side search filtering by roadmap title, creator name, or stage names (`data-roadmap-search`).
- **Persistent State**:
  - Maintained in `state.roadmapFilterTab` and `state.roadmapSearchQuery` so DOM re-renders preserve user selection.

### 3.4 Roadmap Journey Card (`.roadmap-journey-card`)
- **Card Styling**:
  - Surface: `var(--color-white)` in light theme, `var(--color-paper-2)` in dark theme.
  - Border: `1px solid var(--color-rule)`, hover state raises to `-2px` with subtle shadow (`0 4px 14px var(--color-shadow)`).
  - Padding: `var(--space-6)`.
- **Header Row**:
  - Visibility pill: `● Private` (neutral) or `● Public` (accent green dot).
  - Author tag: `Created by you` or `By [Creator]`.
  - Status pill: `Not started` / `In progress` / `Completed` matching the detail page ticket tokens.
- **Card Content**:
  - Title: Linked display serif `h3`, clamped to 2 lines (`-webkit-line-clamp: 2; min-height: 2.8em;`), hover transitions to `var(--color-accent)`.
  - Meta Line: `N stages · M courses · L learners`.
  - **Progress Visualizer**:
    - Completion bar (`height: 6px; border-radius: var(--radius-pill); background: var(--color-paper-2); border: 1px solid var(--color-rule);`).
    - Progress fill: `var(--color-accent)` with width matching completion percentage.
    - Percentage label: `0% complete` or `N% complete`.
  - **Milestone Stage Stepper (`.roadmap-milestone-rail`)**:
    - Shows sequential stages: e.g. `(1) Foundations` ➔ `(2) Deep Dive` ➔ `(3) Advanced`.
    - If stage has courses, displays count badge (e.g. `2 courses`).
    - If stage is empty, displays `Empty`.
- **Card Footer**:
  - Primary button:
    - If courses exist: `Continue path →`
    - If empty: `＋ Add courses →`
  - Secondary button:
    - *Owned*: Subtle `trashIconSvg(13)` button opening `#roadmap-delete-modal`.
    - *Followed*: `Unenroll` action.

### 3.5 Accessible Dialogs & Modals
- Replaces raw `confirm()` calls with native HTML5 `<dialog id="roadmap-delete-modal">`:
  ```html
  <dialog id="roadmap-delete-modal" class="roadmap-stage-dialog" aria-labelledby="delete-roadmap-title">
    <form id="roadmap-delete-form" method="dialog">
      <div class="dialog-header">
        <h3 id="delete-roadmap-title">Delete Roadmap</h3>
        <button type="button" class="icon-button dialog-close" data-close-delete-roadmap aria-label="Close dialog">✕</button>
      </div>
      <input type="hidden" name="roadmapId" id="delete-roadmap-id">
      <div class="roadmap-dialog-body">
        <p class="roadmap-delete-prompt">Are you sure you want to delete <strong id="delete-roadmap-name"></strong>? This learning track will be permanently removed.</p>
      </div>
      <div class="dialog-actions">
        <button type="button" class="button button-quiet" data-close-delete-roadmap>Cancel</button>
        <button type="submit" class="button button-danger">Delete Roadmap</button>
      </div>
    </form>
  </dialog>
  ```
- Focus automatically moves to "Cancel" button on open. Keyboard support (`Escape` to close).

---

## 4. Design Tokens & Visual Specs

| Element | Semantic Token |
| :--- | :--- |
| **Card Background** | `var(--color-white)` / `var(--color-paper-2)` |
| **Card Border** | `1px solid var(--color-rule)` |
| **Card Border-Radius** | `var(--radius-2xl)` (`1rem`) |
| **Hover Transform** | `translateY(-2px)` with `box-shadow: 0 4px 16px var(--color-shadow)` |
| **Progress Fill** | `var(--color-accent)` |
| **Progress Track** | `var(--color-paper-2)` with `border: 1px solid var(--color-rule)` |
| **Presets Chips** | `background: var(--color-white); border: 1px solid var(--color-rule); border-radius: var(--radius-pill)` |
| **Card Grid** | `grid-template-columns: repeat(auto-fill, minmax(22rem, 1fr)); gap: var(--space-5); max-width: 76rem;` |
| **Mobile Breakpoint** | `< 768px`: 1 column, stacked hero, scrollable tabs |

---

## 5. Review Checklist & EGM Protocol

- [x] Conforms to Stageshow craft (no floating emojis, crisp SVG icons, structured bento framing).
- [x] Responsive layout defined for Desktop (>1024px), Tablet (768px-1023px), and Mobile (<768px).
- [x] Zero API breaking changes: Uses existing `/api/dashboard`, `/api/roadmaps` POST/DELETE endpoints.
- [x] Ownership-aware card actions (no 403 Forbidden on followed roadmaps).
- [x] No double-empty-state collision (adaptive zero-state canvas).
- [x] Accessible HTML5 dialog for deletion confirmation with focus management.
- [x] Milestone stage stepper honors sequential roadmap learning hierarchy.
- [x] Clamped Newsreader serif titles prevent vertical grid misalignment.
- [x] Reduced motion and focus-visible keyboard navigation respected.
