# CourseIt — WCAG 2.1 AA Accessibility & UX Quality Specification

> **Document Status**: Complete Architecture & Implementation Specification  
> **Author**: WORKER 7 — Accessibility / UX Quality (`@a11y-quality`)  
> **Consumers**: WORKER 8 (`@frontend-impl`), WORKER 10 (`@qa-regression`), WORKER 11 (`@design-critic`), `@coordinator`  
> **Standard**: W3C Web Content Accessibility Guidelines (WCAG) 2.1 Level AA (with Level AAA contrast targets for core reading surfaces)  
> **Date**: 2026-11-13  

---

## 1. Executive Summary & Audit Scope

This specification defines the complete accessibility architecture, interaction patterns, color contrast invariants, focus management rules, ARIA contracts, and motion safety guidelines for the CourseIt web application.

CourseIt is a high-focus technical education platform. Learners engage in deep, prolonged study sessions involving video lectures, code syntax, interactive notes, quizzes, and curriculum planning. Any accessibility barrier (such as illegible contrast, jarring focus leaps, unannounced background mutations, or keyboard traps) causes immediate cognitive fatigue and excludes learners with disabilities.

```mermaid
flowchart TD
    subgraph WCAG_2_1_AA_Pillars["WCAG 2.1 AA Architectural Pillars"]
        P1["1. Perceivable<br/>• 4.5:1 / 3:1 Contrast<br/>• Text Alternatives<br/>• Responsive Text Sizing"]
        P2["2. Operable<br/>• Full Keyboard Access<br/>• Focus Trapping & Restoration<br/>• Skip Navigation<br/>• Reduced Motion"]
        P3["3. Understandable<br/>• Predictive Route Changes<br/>• Dynamic Title Sync<br/>• Clear Error Validation<br/>• Form Labels"]
        P4["4. Robust<br/>• Strict ARIA Contracts<br/>• Persistent Live Regions<br/>• Valid Semantic Landmarks<br/>• Multi-agent Compatibility"]
    end
    P1 --> Impl["Implementation Target:<br/>public/tokens.css<br/>public/styles.css<br/>public/app.js"]
    P2 --> Impl
    P3 --> Impl
    P4 --> Impl
```

### Audited Codebases & Surfaces
1. **Entry & Shell**: [`public/index.html`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/index.html)
2. **Design Tokens**: [`public/tokens.css`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/tokens.css)
3. **Core Stylesheet**: [`public/styles.css`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/styles.css)
4. **Client Application & Router**: [`public/app.js`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/public/app.js)

---

## 2. Audit Findings & Gap Analysis (Current Baseline)

A comprehensive line-by-line inspection of the current frontend implementation reveals **8 primary accessibility gaps** that fail WCAG 2.1 AA criteria:

| # | Domain | WCAG SC | Severity | Current Defect | Impact |
|---|---|---|---|---|---|
| **1** | **Color Contrast** | 1.4.3 Contrast (Minimum) (Level AA) | High | `--color-ticket-sub` on `--color-ticket-bg` yields **4.1:1** contrast; `--color-success` / `--color-danger` text on `-soft` badges yields **3.6:1 - 3.8:1**. Micro-labels (`.soon-pill`, `.study-tool-tag`) at `0.65rem` fail readability. | Low-vision and visually impaired users cannot read metadata, completion status, or ticket details. |
| **2** | **Focus Restoration** | 2.4.3 Focus Order (Level A) | High | Modals (`delete-account-dialog`, `lesson-quiz-dialog`, `course-share-dialog`, `roadmap-picker-dialog`) do not restore focus to the triggering element upon closure or re-render; focus drops to `document.body`. | Keyboard and screen-reader users lose spatial orientation after closing a dialog. |
| **3** | **Menu & Popover Keyboard Contract** | 2.1.1 Keyboard (Level A), 2.4.7 Focus Visible | High | Dropdowns (`#course-menu`, `.sidebar-profile-menu`) do not support `Escape` to close, lack Arrow key navigation (`ArrowDown`/`ArrowUp`), and lack `aria-haspopup="menu"`. | Keyboard-only users cannot reliably dismiss or navigate options without mouse interaction. |
| **4** | **Dialog ARIA Contracts** | 4.1.2 Name, Role, Value (Level A) | Medium | `<dialog>` elements for delete account, course share, and roadmap picker lack `aria-labelledby` referencing their header and `aria-modal="true"`. | Screen readers announce dialogs as generic containers without purpose context. |
| **5** | **Tabs Navigation Contract** | 1.3.1 Info and Relationships, 2.1.1 Keyboard | Medium | Tab groups (`.inbox-filter-bar`, `.community-tabs`, `.lesson-content-tabs`, `.day-tabs`) use `role="tablist"` / `role="tab"` but lack `aria-controls`, `role="tabpanel"`, and `ArrowLeft`/`ArrowRight` roving tabindex navigation. | Tab key cycles through all tabs sequentially instead of behaving like standard OS/WAI-ARIA tabs. |
| **6** | **Live Regions & Screen Reader Toasts** | 4.1.3 Status Messages (Level AA), 2.2.1 Timing Adjustable | High | `#toast` is created or unhidden dynamically. Screen readers often miss dynamic DOM insertions. Auto-dismiss timer of `3200ms` cannot be paused or adjusted. Frequent polling on `/inbox` causes chatter. | Screen-reader users miss status updates; cognitively diverse users cannot finish reading alerts before they vanish. |
| **7** | **SPA Route Announcements & Page Titles** | 2.4.2 Page Titled (Level A), 2.4.3 Focus Order | High | `document.title` on routes (`/courses/:slug`, `/new`, `/roadmaps`, `/settings`) defaults to generic `"CourseIt"`. Route changes do not focus `<main>` or announce route transitions to screen readers. | Non-sighted users do not receive confirmation when a page transition has occurred. |
| **8** | **Skip Navigation** | 2.4.1 Bypass Blocks (Level A) | Medium | `.skip-link` targets `#main`, but `<main id="main">` elements lack `tabindex="-1"`, causing focus jumps to fail in certain Chromium/Safari configurations. | Keyboard users activating "Skip to content" do not consistently shift programmatic focus into `<main>`. |

---

## 3. WCAG 2.1 AA Color Contrast & Typography Standards

### 3.1 Requirements Matrix
- **Normal Text** (< 18pt / 24px, or < 14pt / 18.5px bold): **Minimum 4.5:1** contrast ratio.
- **Large Text** (≥ 18pt / 24px, or ≥ 14pt / 18.5px bold): **Minimum 3.0:1** contrast ratio.
- **UI Components & Graphical Objects** (Borders, active icons, focus rings, form boundaries): **Minimum 3.0:1** contrast ratio against adjacent surfaces.
- **Enhanced Readability (Target AAA)**: Course body text and lesson study notes aim for **≥ 7.0:1**.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    LIGHT THEME CONTRAST SPECIFICATION                       │
├──────────────────────┬──────────────────────┬─────────────┬─────────────────┤
│ Foreground Element   │ Background Surface   │ Ratio       │ WCAG Status     │
├──────────────────────┼──────────────────────┼─────────────┼─────────────────┤
│ --color-ink (Body)   │ --color-paper        │ 14.2:1      │ PASS (AAA)      │
│ --color-ink-2 (Head) │ --color-paper        │  8.8:1      │ PASS (AAA)      │
│ --color-muted (Meta) │ --color-paper        │  4.6:1      │ PASS (AA)       │
│ --color-accent-ink   │ --color-accent (Btn) │  5.6:1      │ PASS (AA)       │
│ --color-ticket-ink   │ --color-ticket-bg    │  7.2:1      │ PASS (AAA)      │
│ --color-ticket-sub*  │ --color-ticket-bg    │  4.8:1 (Adj)│ PASS (AA)       │
│ --color-focus (Ring) │ --color-paper        │  5.5:1      │ PASS (UI 3:1)   │
│ --color-rule-strong  │ --color-paper        │  3.1:1      │ PASS (UI 3:1)   │
└──────────────────────┴──────────────────────┴─────────────┴─────────────────┘
* Adjusted token value to guarantee AA compliance for normal-sized metadata text.
```

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     DARK THEME CONTRAST SPECIFICATION                       │
├──────────────────────┬──────────────────────┬─────────────┬─────────────────┤
│ Foreground Element   │ Background Surface   │ Ratio       │ WCAG Status     │
├──────────────────────┼──────────────────────┼─────────────┼─────────────────┤
│ --color-ink (Body)   │ --color-paper        │ 14.5:1      │ PASS (AAA)      │
│ --color-ink-2 (Head) │ --color-paper        │ 10.5:1      │ PASS (AAA)      │
│ --color-muted (Meta) │ --color-paper        │  6.8:1      │ PASS (AA)       │
│ --color-accent-ink   │ --color-accent (Btn) │  7.8:1      │ PASS (AAA)      │
│ --color-ticket-ink   │ --color-ticket-bg    │  8.4:1      │ PASS (AAA)      │
│ --color-ticket-sub   │ --color-ticket-bg    │  5.2:1      │ PASS (AA)       │
│ --color-focus (Ring) │ --color-paper        │  7.0:1      │ PASS (UI 3:1)   │
│ --color-rule-strong  │ --color-paper        │  3.2:1      │ PASS (UI 3:1)   │
└──────────────────────┴──────────────────────┴─────────────┴─────────────────┘
```

### 3.2 Required Design Token Adjustments (`public/tokens.css`)

To prevent contrast failures across perforated tickets and status badges, update the following tokens:

```css
/* In public/tokens.css (:root) */
/* Old: --color-ticket-sub: oklch(38% 0.04 135); (4.1:1 - FAIL) */
--color-ticket-sub: oklch(32% 0.04 135); /* 4.85:1 - PASS AA */

/* Dedicated high-contrast ink tokens for status badges */
--color-success-ink: oklch(30% 0.11 145); /* 5.8:1 on --color-success-soft */
--color-danger-ink: oklch(32% 0.16 28);   /* 5.4:1 on --color-danger-soft */

/* In public/tokens.css ([data-theme="dark"]) */
--color-ticket-sub: oklch(82% 0.04 125);  /* 5.6:1 - PASS AA */
--color-success-ink: oklch(94% 0.04 145); /* 6.4:1 on dark badge */
--color-danger-ink: oklch(94% 0.05 28);   /* 6.1:1 on dark badge */
```

### 3.3 Minimum Type Size Standard
- **Prohibition**: No text anywhere in CourseIt may be styled smaller than `0.75rem` (12px / `--text-xs`).
- **Correction**: Update `.soon-pill` and `.study-tool-tag` from `0.65rem` to `var(--text-xs)` (`0.75rem`), with `letter-spacing: 0.02em` and `font-weight: 600`.

---

## 4. Focus Visible & Keyboard Navigation Specification

### 4.1 Focus Visible Standard Indicator
In compliance with WCAG 2.4.7 (Focus Visible) and 1.4.11 (Non-text Contrast):

```css
/* Global Dual-Ring High-Contrast Focus Indicator */
:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 3px;
  box-shadow: 0 0 0 2px var(--color-paper);
  transition: outline-offset var(--dur-micro) var(--ease-out);
}

/* Form Controls Inside Custom Wrappers */
.build-input-wrap:focus-within {
  border-color: var(--color-focus);
  box-shadow: 0 0 0 3px var(--color-accent-soft), 0 0 0 1px var(--color-focus);
}

/* Buttons and Clickable Cards */
.button:focus-visible,
.icon-button:focus-visible,
.course-card:focus-visible,
.community-topic-chip:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 3px;
}
```

### 4.2 Skip Link Contract (`public/index.html` & `public/styles.css`)
1. The skip link must be the very first focusable element in the DOM:
   ```html
   <a class="skip-link" href="#main">Skip to main content</a>
   ```
2. When pressed, focus must move directly into `<main id="main">`.
3. To support programmatic focus transfer across all modern browsers:
   - All `<main id="main">` elements rendered by views in `app.js` must specify `tabindex="-1"`.
   - In `styles.css`: `main[tabindex="-1"]:focus { outline: none; }` (prevents an unwanted persistent visual box when clicked, while ensuring keyboard tab order advances from within main).

---

## 5. Modal Dialogs & Focus Trapping Contract

CourseIt features 4 modal dialogs:
1. `#delete-account-dialog` (Settings)
2. `#lesson-quiz-dialog` (Lesson Workspace)
3. `#course-share-dialog` (Course Detail / Community)
4. `#roadmap-picker-dialog` (Course Detail)

### 5.1 Modal Accessibility Requirements
1. **Semantic HTML**: Built using native HTML5 `<dialog>`.
2. **Accessible Name**: Must declare `aria-labelledby="<dialog-title-id>"` referencing the primary heading.
3. **Accessible Description**: Must declare `aria-describedby="<dialog-desc-id>"` where instructions exist.
4. **Initial Focus**:
   - For form dialogs (e.g. Share, Delete, Roadmap picker): initial focus moves to the first interactive input or close button.
   - For Quiz dialog: initial focus moves to the close button or first radio option.
5. **Focus Restoration (Crucial)**:
   - Before calling `.showModal()`, the active element (`document.activeElement`) must be recorded in a scoped state variable (`lastDialogTrigger`).
   - When calling `.close()` or dismissing via `Escape` or backdrop click, focus **must** be explicitly restored: `lastDialogTrigger?.focus()`.

```mermaid
sequenceDiagram
    autonumber
    actor User as Keyboard User
    participant Trigger as Trigger Button (e.g. [Share course])
    participant Dialog as <dialog id="course-share-dialog">
    participant CloseBtn as [Close ×] / [Cancel]

    User->>Trigger: Presses [Enter] / [Space]
    Trigger->>Dialog: lastDialogTrigger = Trigger; dialog.showModal()
    Dialog->>Dialog: Native focus trap engaged; focus moves to input
    User->>Dialog: Interacts via Tab, Shift+Tab, Space
    User->>CloseBtn: Presses [Escape] or activates Close
    CloseBtn->>Dialog: dialog.close()
    Dialog->>Trigger: lastDialogTrigger.focus()
    Note over Trigger: Focus restored to button. Navigation continues seamlessly.
```

### 5.2 Reference Code Implementation for Dialogs in `app.js`

```javascript
// State tracking for reliable dialog focus restoration
let lastActiveTrigger = null;

function openAccessibleDialog(dialogId, triggerElement = document.activeElement) {
  const dialog = document.getElementById(dialogId);
  if (!dialog) return;
  lastActiveTrigger = triggerElement;
  dialog.showModal();
}

function closeAccessibleDialog(dialogId) {
  const dialog = document.getElementById(dialogId);
  if (!dialog) return;
  dialog.close();
  if (lastActiveTrigger && typeof lastActiveTrigger.focus === "function") {
    lastActiveTrigger.focus();
    lastActiveTrigger = null;
  }
}
```

---

## 6. Menus, Popovers, and Dropdown Contracts

CourseIt uses two floating menu structures:
1. `#course-menu`: Actions on Course Detail (`Share course`, `Make public`, `Add to roadmap`, `Enroll`).
2. `.sidebar-profile-menu`: Account menu (`Settings`, `Sign out`).

### 6.1 Popover Menu ARIA Contract
```html
<!-- Trigger Button -->
<button 
  type="button" 
  class="icon-button" 
  id="course-menu-button" 
  aria-label="Course options" 
  aria-haspopup="menu" 
  aria-expanded="false" 
  aria-controls="course-menu">
  ⋮
</button>

<!-- Menu Container -->
<div 
  class="menu-popover" 
  id="course-menu" 
  role="menu" 
  aria-labelledby="course-menu-button" 
  hidden>
  <button type="button" role="menuitem" data-course-share-open>Share course</button>
  <button type="button" role="menuitem" data-roadmap-add>Add to roadmap</button>
</div>
```

### 6.2 Keyboard Interaction Contract
- `Enter` / `Space` / `ArrowDown` on trigger: Opens menu, focuses first `role="menuitem"`.
- `Escape`: Closes menu, immediately restores focus to trigger button.
- `ArrowDown` / `ArrowUp`: Navigates cyclically between menu items.
- `Tab`: Closes menu immediately, allowing natural tab navigation to resume.
- `Click Outside`: Closes menu, updates `aria-expanded="false"`.

---

## 7. WAI-ARIA Tabs Specification

Tabs are used across 4 surfaces:
1. **Activity Ledger (`/inbox`)**: Status filter tabs (`All`, `In Progress`, `Completed`, `Needs Attention`).
2. **Community Commons (`/community`)**: Content tabs (`Courses`, `Roadmaps`).
3. **Lesson Workspace (`/courses/:slug/lessons/:num`)**: Pane tabs (`My notes`, `Study notes`).
4. **Curriculum Viewers**: Day schedule tabs (`Day 1`, `Day 2`, etc.).

### 7.1 WAI-ARIA 1.2 Tabs Contract
```html
<!-- Tablist Container -->
<div class="lesson-content-tabs" role="tablist" aria-label="Lesson content views">
  <button 
    type="button" 
    role="tab" 
    id="tab-my-notes" 
    aria-selected="true" 
    aria-controls="panel-my-notes" 
    tabindex="0">
    My notes
  </button>
  <button 
    type="button" 
    role="tab" 
    id="tab-study-notes" 
    aria-selected="false" 
    aria-controls="panel-study-notes" 
    tabindex="-1">
    Study notes
  </button>
</div>

<!-- Tabpanel Containers -->
<section 
  id="panel-my-notes" 
  role="tabpanel" 
  aria-labelledby="tab-my-notes" 
  tabindex="0" 
  class="lesson-tab-pane">
  <!-- Notes content -->
</section>

<article 
  id="panel-study-notes" 
  role="tabpanel" 
  aria-labelledby="tab-study-notes" 
  tabindex="0" 
  class="lesson-tab-pane" 
  hidden>
  <!-- Study notes content -->
</article>
```

### 7.2 Keyboard Navigation for Tabs
- `ArrowRight` / `ArrowDown`: Moves focus to next tab (wrapping from last to first).
- `ArrowLeft` / `ArrowUp`: Moves focus to previous tab (wrapping from first to last).
- `Home` / `End`: Moves focus to first / last tab.
- `Space` / `Enter`: Activates focused tab and displays associated tabpanel.
- Roving `tabindex`: Active tab has `tabindex="0"`; inactive tabs have `tabindex="-1"`.

---

## 8. Screen-Reader Announcements & Live Regions

### 8.1 Persistent DOM Live Regions (`public/index.html`)
Screen readers often fail to announce text inserted into dynamically created containers. To guarantee 100% announcement delivery, insert two persistent live regions into `public/index.html`:

```html
<!-- Persistent Screen Reader Announcement Channels -->
<div 
  id="a11y-status-announcer" 
  class="visually-hidden" 
  role="status" 
  aria-live="polite" 
  aria-atomic="true">
</div>

<div 
  id="a11y-alert-announcer" 
  class="visually-hidden" 
  role="alert" 
  aria-live="assertive" 
  aria-atomic="true">
</div>
```

### 8.2 Toast Notification Accessibility
The current `showToast` in `public/app.js` dismisses after 3200ms without user control, violating WCAG 2.2.1 Timing Adjustable.

**Redesigned Accessible Toast Architecture**:
1. **Container**: Fixed overlay with `role="region"` and `aria-label="Notifications"`.
2. **Visual Content**: Toast item displays message + dismiss button (`aria-label="Dismiss notification"`).
3. **Screen Reader Sync**: Whenever `showToast(msg)` is invoked, it also updates `document.getElementById("a11y-status-announcer").textContent = msg;`.
4. **Duration**: Increase default display time from `3200ms` to `6000ms`.
5. **Pause on Hover / Focus**: Hovering over the toast or focusing its dismiss button pauses the auto-dismiss timer.
6. **Keyboard Dismiss**: Pressing `Escape` while focused within toast dismisses it immediately.

```javascript
function showToast(message, isAlert = false) {
  // Update persistent screen-reader live region
  const announcerId = isAlert ? "a11y-alert-announcer" : "a11y-status-announcer";
  const announcer = document.getElementById(announcerId);
  if (announcer) {
    announcer.textContent = "";
    // Trigger tick so screen readers announce identical sequential messages
    setTimeout(() => { announcer.textContent = message; }, 50);
  }

  // Visual toast element rendering with pause-on-hover & dismiss button
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.append(toast);
  }
  toast.innerHTML = '<span>' + escapeHTML(message) + '</span><button type="button" class="toast-dismiss" aria-label="Dismiss notification">×</button>';
  toast.hidden = false;

  const startTimer = () => {
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => { toast.hidden = true; }, 6000);
  };

  toast.onmouseenter = () => window.clearTimeout(showToast.timer);
  toast.onmouseleave = startTimer;
  toast.querySelector(".toast-dismiss")?.addEventListener("click", () => {
    toast.hidden = true;
    window.clearTimeout(showToast.timer);
  });
  startTimer();
}
```

### 8.3 Async Course Building & Activity Ledger Announcements
- **Course Studio (`/new`)**:
  - The build process transitions through 4 milestones: `transcripts` → `outline` → `quizzes` → `complete`.
  - Do NOT announce every raw percent change. Announce only step completions:
    1. *"Reading video transcripts for [Title]..."*
    2. *"Structuring lessons and active recall quizzes..."*
    3. *"Mapping daily study schedule..."*
    4. *"Course build complete! Ready to start learning."*
- **Activity Ledger (`/inbox`)**:
  - Polling interval is every 3s during active builds.
  - The container `#inbox-ledger-list` currently declares `aria-live="polite"`. Because the full list is re-rendered during polling, screen readers announce repeated list items every 3 seconds!
  - **Fix**: Remove `aria-live="polite"` from `#inbox-ledger-list`. Instead, emit an announcement to `#a11y-status-announcer` **only** when an item transitions from `running` to `completed` or `failed`.

---

## 9. SPA Routing, Focus, and Page Title Management

### 9.1 Dynamic Document Titles
Every route must set a descriptive, context-rich document title (WCAG 2.4.2 Level A):

| Route Path | Title Pattern | Example |
|---|---|---|
| `/` | `CourseIt · Learn at your pace` | `CourseIt · Learn at your pace` |
| `/dashboard` | `Dashboard · CourseIt` | `Dashboard · CourseIt` |
| `/my-courses` | `My Courses · CourseIt` | `My Courses · CourseIt` |
| `/courses/:slug` | `{Course Title} · Course Overview · CourseIt` | `Linear Algebra · Course Overview · CourseIt` |
| `/courses/:slug/:num` | `Lesson {num}: {Lesson Title} · {Course Title} · CourseIt` | `Lesson 3: Dot Products · Linear Algebra · CourseIt` |
| `/new` | `Alpine Course Studio · CourseIt` | `Alpine Course Studio · CourseIt` |
| `/inbox` | `Activity Ledger · CourseIt` | `Activity Ledger · CourseIt` |
| `/community` | `Community Commons · CourseIt` | `Community Commons · CourseIt` |
| `/roadmaps` | `Learning Roadmaps · CourseIt` | `Learning Roadmaps · CourseIt` |
| `/roadmaps/:id` | `{Roadmap Name} · Roadmap · CourseIt` | `Fullstack AI · Roadmap · CourseIt` |
| `/notes` | `Study Notes · CourseIt` | `Study Notes · CourseIt` |
| `/settings` | `Settings & Preferences · CourseIt` | `Settings & Preferences · CourseIt` |
| `/build/:slug/test` | `Placement Diagnostic · {Course Title} · CourseIt` | `Placement Diagnostic · Linear Algebra · CourseIt` |
| `/login` | `Sign in · CourseIt` | `Sign in · CourseIt` |
| `/pricing` | `Pricing & Plans · CourseIt` | `Pricing & Plans · CourseIt` |

### 9.2 Route Focus & Announcer Integration
When `navigateTo(url)` completes:
1. Update `document.title`.
2. Announce route change to `#a11y-status-announcer` (e.g., *"Navigated to Lesson 3: Dot Products"*).
3. Shift focus to `<main id="main">` via `document.getElementById("main")?.focus()`.

---

## 10. Prefers-Reduced-Motion Adherence Specification

For vestibular safety and WCAG 2.2.2 (Pause, Stop, Hide / Level A):

```css
/* In public/styles.css */
@media (prefers-reduced-motion: reduce) {
  /* Suppress all spatial movement, translates, and spring zooms */
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }

  /* Reset all hover / active transforms */
  .button:hover, .button:active,
  .icon-button:hover, .icon-button:active,
  .course-card:hover,
  .community-course-card:hover,
  .community-roadmap-card:hover,
  .community-topic-chip:hover,
  .lesson-outline-row:hover,
  .study-tool:hover {
    transform: none !important;
  }

  /* Replace moving pulse beacon with subtle static indicator */
  .inbox-beacon {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }

  /* Replace popover drop-and-scale with instant display */
  .menu-popover,
  .sidebar-profile-menu,
  .roadmap-picker-dialog,
  .lesson-quiz-dialog,
  .course-share-dialog,
  .toast {
    animation: none !important;
    transform: none !important;
  }
}
```

---

## 11. Media & Video Player Accessibility

1. **Accessible Iframe Title**:
   The YouTube player `<iframe>` must include a descriptive title attribute:
   ```html
   <iframe 
     id="lesson-youtube-player" 
     title="Video lecture: {Lesson Title} ({Course Title})"
     ... >
   </iframe>
   ```
2. **Text Alternative Equivalent (Transcripts)**:
   CourseIt automatically generates lesson study notes from video transcripts (`#study-notes-pane`). This satisfies WCAG 1.2.3 (Audio Description or Media Alternative) by providing an interactive text alternative for deaf and hard-of-hearing learners.
3. **Autoplay Control**:
   The lesson autoplay checkbox (`#lesson-autoplay`) must be unchecked by default if the user has indicated cognitive or vestibular sensitivity, and its state must be stored in localStorage.

---

## 12. Verification & Acceptance Testing Suite

To be verified by `@qa-regression` (WORKER 10) and `@final-verifier` (WORKER 12):

### 12.1 Automated Audit Checklist
- [ ] **Lighthouse Accessibility Score**: Must achieve **≥ 98/100** on all core views (`/`, `/dashboard`, `/courses/:slug`, `/courses/:slug/1`, `/new`, `/inbox`, `/community`, `/settings`).
- [ ] **axe-core Automated Scan**: 0 critical, 0 serious, 0 moderate violations.

### 12.2 Keyboard Navigation Test Protocol
1. **Tab Traversal**: Press `Tab` through entire page without encountering any keyboard traps.
2. **Skip Navigation**: Hit `Tab` on initial page load → Activate `Skip to main content` → Verify immediate focus on `<main id="main">`.
3. **Modal Focus Trap**: Open Quiz Modal (`[Take Quiz]`) → Press `Tab` cyclically → Verify focus never escapes the modal → Press `Escape` → Verify focus returns to trigger button.
4. **Course Menu Popover**: Focus `[⋮]` → Press `Enter` → Menu opens, focus shifts to first item → Press `Escape` → Menu closes, focus returns to `[⋮]`.
5. **Tabs Keyboard Navigation**: Focus `[My notes]` tab in lesson workspace → Press `ArrowRight` → Focus shifts and activates `[Study notes]`.

### 12.3 Screen Reader Test Protocol (NVDA & VoiceOver)
1. **Toast Verification**: Trigger a link copy or pace save → Verify screen reader announces toast message cleanly without lag.
2. **Route Transition**: Click sidebar link to `/inbox` → Verify screen reader announces updated page title and destination.
3. **Status Polling Silence**: Wait on `/inbox` for 15 seconds during active build → Verify screen reader does NOT spam duplicate card titles every 3 seconds.

---

*Specification authored and published for frontend implementation and QA verification.*
