# Design Specification: Application Shell & Dashboard UI Redesign

**Status**: Ready for Implementation  
**Phase**: Phase 4 Application Shell & Dashboard UI  
**Target Files**: `public/app.js`, `public/styles.css`, `public/tokens.css`  
**Related Specs**: `docs/designs/DESIGN_SYSTEM_TOKENS.md`, `docs/designs/MASTER_REDESIGN_SPEC.md`

---

## 1. Executive Summary & Problem Analysis

CourseIt is an organic alpine study sanctuary for transforming YouTube playlists and videos into focused, distraction-free study courses. However, the existing application shell and dashboard suffer from critical usability, hierarchy, and data integration issues:

### 1.1 Existing Deficiencies
1. **Missing Workspace Header & Breadcrumbs**:
   - `appShell(content, active)` directly renders `<div class="workspace-main">${content}</div>` with zero top navigation.
   - Deep nested views (`/courses/:slug/lessons/:num`, `/roadmaps/:id`, `/build/:slug/test`) lack context, navigation orientation, and upward breadcrumbs.
   - No universal place for global utility controls (theme toggle, notification center, quick profile actions).
2. **Hidden / Inaccessible Theme Switcher**:
   - The theme toggle (`.theme-toggle`) currently only exists on marketing/landing pages (`header()`).
   - Authenticated learners inside the workspace have **no way to toggle light/dark theme** without navigating away or visiting settings.
3. **Sidebar Clutter, Quirkiness & Hardcoding**:
   - The sidebar collapse toggle uses an ambiguous raw unicode character (`◧`).
   - The usage card hardcodes `"Hours left 5h / 5h"` and `"renews 4 Dec"` as static text, completely ignoring live backend values from `state.dashboard.buildUsage` and `state.config.freeLimits`.
   - The profile popover at the bottom has no outside-click or `Escape` key dismissal.
   - On screens `<= 48rem`, the sidebar collapses into a broken horizontal bar that clips essential navigation and buttons.
4. **Hardcoded Dashboard Metrics & Subtitles**:
   - In `activeLearningDashboard()`, the hero subtitle literally hardcodes `const title = finished ? "Course completed!" : "13 lessons left in Day 1.";` regardless of the actual course, day, or remaining lesson count.
   - Daily pace metrics (target minutes vs. actual progress today) are absent.
   - Course shelf cards lack clear progress rings, next-up lesson direct actions, and status badges.

---

## 2. Redesign Architecture & Component Boundaries

The redesign restructures the authenticated workspace into two cohesive structural systems:
1. **The Application Shell (`appShell`)**:
   - Persistent, responsive Left Sidebar (`appSidebar`).
   - Sticky, translucent Workspace Top Header (`workspaceTopHeader`) with dynamic breadcrumbs, notification beacon, theme toggle, and profile quick menu.
   - Fluid, distraction-free Content Viewport (`workspace-main`).
2. **The Learning Dashboard (`dashboardPage` & `activeLearningDashboard`)**:
   - Panoramic Alpine Sanctuary Hero Banner with dynamic time-of-day greeting, real syllabus progress calculation, and primary resume action.
   - Tactile Perforated Ticket-Stub Metric Strip (Streak, Weekly Lessons, Quiz Mastery, Watched Time).
   - Daily Study Pace & Cadence Tracker.
   - Quick Studio Course Builder Capsule.
   - Active Course Shelf with high-contrast cards, direct lesson links, and progress meters.

```
+---------------------------------------------------------------------------------------+
| WORKSPACE SHELL (.workspace-shell)                                                   |
+---------------------+-----------------------------------------------------------------+
| APP SIDEBAR         | WORKSPACE TOP HEADER (.workspace-top-header)                    |
| (.app-sidebar)      | [Mobile Toggle]  [Breadcrumbs: Workspace > Today]  [Bell] [🌙] [Avatar]|
|                     +-----------------------------------------------------------------+
| [Logo] CourseIt [X] | WORKSPACE MAIN CONTENT (.workspace-main)                        |
| [+ New Course]      |                                                                 |
|                     | ┌─────────────────────────────────────────────────────────────┐ |
| -- LEARNING --      | │ ACTIVE HERO BANNER (Alpine Scenic SVG + Frosted Glass Card)  │ |
| • Today             | │ "Good morning, Avinash · Day 2 (3 lessons left today)"      │ |
| • My courses (3)    | │ [ ▶ Continue Lesson 5 ]   [ See Plan ]                       │ |
| • Roadmaps (1)      | └─────────────────────────────────────────────────────────────┘ |
|                     |                                                                 |
| -- STUDY TOOLS --   | ┌─────────────┬─────────────┬─────────────┬───────────────────┐ |
| • Notes (12)        | │ ⚡ STREAK    │ 📚 LESSONS  │ 🎯 QUIZ     │ ⏱ WATCHED TIME   │ |
| • Activity / Inbox  | │   3 DAYS    │   14 THIS WK│   92% SCORE │   3h 45m THIS WK  │ |
|                     | └─────────────┴─────────────┴─────────────┴───────────────────┘ |
| -- RECENTS --       |                                                                 |
| [img] Python AI 42% | ┌─────────────────────────────────────────────────────────────┐ |
| [img] Docker AI 15% | │ WHAT TO LEARN NEXT? (Quick Studio Course Builder)           │ |
|                     | └─────────────────────────────────────────────────────────────┘ |
| -- USAGE METER --   |                                                                 |
| Live Quota Meter    | ┌─────────────────────────────────────────────────────────────┐ |
| 1.2h / 30h used     | │ MY COURSES SHELF (Filter: In Progress | Completed)           │ |
|                     | │ [ Course Card 1 ]   [ Course Card 2 ]   [ Course Card 3 ]   │ |
| -- ACCOUNT FOOTER - | └─────────────────────────────────────────────────────────────┘ |
| [Avatar] Name [v]   |                                                                 |
+---------------------+-----------------------------------------------------------------+
```

---

## 3. Component Specification: Application Sidebar (`appSidebar`)

### 3.1 Dimensions, States & Responsive Behaviors
- **Expanded Width**: `16.5rem` (264px), fixed sticky `100vh` on desktop.
- **Collapsed Width**: `4.5rem` (72px) rail mode.
  - Toggled via `data-sidebar-toggle` and persisted in `localStorage["courseit-local-sidebar-collapsed"]`.
  - Keyboard shortcut: `Ctrl+B` / `Cmd+B`.
  - Tooltips appear on hover for collapsed icon buttons (`data-tooltip`).
- **Mobile Mode (`< 768px`)**:
  - Off-canvas drawer sliding in from left (`transform: translateX(-100%)`).
  - Darkened translucent backdrop overlay (`--color-overlay`).
  - Controlled by mobile hamburger button in top header and touch swipe-to-close.

### 3.2 Sidebar Hierarchy & Visual Sections

#### 1. Brand Row & Header
- **Logo & Wordmark**: Alpine graduation cap icon (`iconCap`) + `"CourseIt"` display logotype.
- **Collapse Button**: Clean SVG layout collapse icon replacing unicode `◧`:
  ```html
  <button class="sidebar-collapse" type="button" data-sidebar-toggle aria-label="Toggle sidebar (Ctrl+B)" title="Toggle sidebar (Ctrl+B)">
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
      <rect x="3" y="3" width="14" height="14" rx="2.5"/>
      <path d="M8 3v14"/>
    </svg>
  </button>
  ```

#### 2. Primary Call-to-Action
- **Button**: `+ New course` (`/new`).
- Distinct forest olive container (`--color-accent`), high contrast typography (`--color-accent-ink`).
- In collapsed rail mode: Compresses to a centered circular 44px button with a crisp `+` glyph.

#### 3. Core Navigation Groups
- **Group 1: Daily Learning**
  - **Today** (`/dashboard`): Calendar/Sun icon, active indicator when on `/dashboard`.
  - **My courses** (`/my-courses`): Bookshelf icon + numeric badge representing total enrolled/created courses.
  - **Roadmaps** (`/roadmaps`): Path/Waypoint icon + enrolled roadmaps badge.
- **Group 2: Study Tools**
  - **Notes** (`/notes`): Notebook icon + total notes count badge (`state.dashboard.noteCount`).
  - **Inbox & Activity** (`/inbox`): Inbox icon + live pulse indicator when jobs are queued or running (`hasActiveBuilds`).
- **Group 3: Explore**
  - **Community** (`/community`): Global discovery icon with subtle "Public" pill badge.

#### 4. Active Route Indicators
- Active link receives:
  - `class="sidebar-link is-active"`
  - `aria-current="page"`
  - Subtle background tint (`--color-accent-soft`).
  - Solid 3px vertical accent bar on the leading edge (`--color-accent`).
  - Bold ink typography (`--color-ink` / `--color-accent-ink` in dark mode).

#### 5. Dynamic Recents Shelf
- Renders up to 3 non-completed courses ordered by recent activity timestamp.
- Each item displays:
  - 28x28px rounded thumbnail (YouTube preview or stylized title initial).
  - Truncated title (max 1 line).
  - Progress percentage badge (e.g. `45%`).
- Hover state elevates thumbnail and shows a subtle right arrow indicator.
- Empty state: Clean italicized caption: *"Courses you start will appear here."*

#### 6. Dynamic Live Usage & Quota Meter (Fixing Hardcoded String)
- Replaces static `"5h / 5h"` with live data from `state.dashboard.buildUsage` and `state.config.freeLimits`:
  ```html
  <div class="sidebar-usage-card" role="region" aria-label="Account usage">
    <div class="usage-card-header">
      <span class="usage-label">Video hours</span>
      <strong class="usage-value">${usedHours}h / ${limitHours}h</strong>
    </div>
    <div class="usage-progress-bar" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
      <span class="usage-progress-fill" style="width: ${percent}%;"></span>
    </div>
    <div class="usage-card-footer">
      <small>${buildsUsed} of ${buildsLimit} builds used · 30-day window</small>
    </div>
  </div>
  ```
- **Semantic Color Tokens**:
  - `< 70%`: Meadow moss accent (`--color-accent`).
  - `70% - 90%`: Warm sunset peach alert (`--color-peach-border`).
  - `> 90%`: Terracotta danger alert (`--color-danger`).

#### 7. Profile & Account Footer
- Trigger button displaying:
  - User avatar initial (`state.dashboard.account.displayName.slice(0,1)`).
  - Display name (truncated) + Account tier pill (`Free Plan` / `Operator`).
  - Chevron icon (`⌄`).
- **Accessible Profile Menu Popover**:
  - Binds to `data-profile-toggle`.
  - Links: `/settings` (Settings & Preferences), `/inbox` (Activity Ledger), `/export` (Export Data), Sign out (`data-logout`).
  - Dismissible via clicking outside the menu or pressing `Escape`.
  - Managed focus with `aria-expanded` and `aria-haspopup="menu"`.

---

## 4. Component Specification: Workspace Top Header (`workspaceTopHeader`)

### 4.1 Structural Layout & Anatomy
The top header provides orientation, search, theme switching, and notifications across all workspace screens.

```html
<header class="workspace-top-header" role="banner">
  <div class="header-left">
    <!-- Mobile Hamburger Toggle (hidden on desktop) -->
    <button class="header-icon-button mobile-menu-toggle" type="button" data-mobile-sidebar-toggle aria-label="Open navigation menu">
      <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" stroke-width="2">
        <line x1="3" y1="6" x2="21" y2="6"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
        <line x1="3" y1="18" x2="21" y2="18"/>
      </svg>
    </button>
    
    <!-- Dynamic Hierarchical Breadcrumbs -->
    <nav class="header-breadcrumbs" aria-label="Breadcrumbs">
      <ol class="breadcrumb-list">
        <li class="breadcrumb-item"><a href="/dashboard">Workspace</a></li>
        <li class="breadcrumb-separator" aria-hidden="true">/</li>
        <li class="breadcrumb-item"><span aria-current="page">Today</span></li>
      </ol>
    </nav>
  </div>

  <div class="header-right">
    <!-- Notifications & Active Build Beacon -->
    <a class="header-icon-button header-notification-beacon" href="/inbox" aria-label="Build notifications and ledger">
      <svg viewBox="0 0 20 20" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.8">
        <path d="M4 5h12v11H4zM4 12h3l1.5 2h3l1.5-2h3"/>
      </svg>
      <!-- Visible only when generation jobs are running/queued -->
      <span class="active-job-indicator" aria-label="Active build running" hidden></span>
    </a>

    <!-- Global Workspace Theme Toggle -->
    <button class="header-icon-button theme-toggle" type="button" aria-label="Toggle nocturnal study mode" title="Toggle light and dark theme">
      <svg class="theme-icon-light" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/>
      </svg>
      <svg class="theme-icon-dark" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="10" cy="10" r="4"/>
        <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.22 4.22l1.42 1.42M14.36 14.36l1.42 1.42M4.22 15.78l1.42-1.42M14.36 5.64l1.42-1.42"/>
      </svg>
    </button>

    <!-- Top User Avatar / Quick Profile Trigger -->
    <div class="header-profile-menu-wrap">
      <button class="header-avatar-button" type="button" data-top-profile-toggle aria-expanded="false" aria-label="User account menu">
        <span class="avatar-monogram">${nameInitial}</span>
      </button>
      <div class="header-dropdown-menu" role="menu" hidden>
        <div class="dropdown-user-info">
          <strong>${fullName}</strong>
          <small>${email || 'Local Learner'}</small>
        </div>
        <hr class="dropdown-divider">
        <a class="dropdown-item" href="/settings" role="menuitem">Preferences & Pace</a>
        <a class="dropdown-item" href="/inbox" role="menuitem">Studio Activity</a>
        <a class="dropdown-item" href="/community" role="menuitem">Community Shelf</a>
        <hr class="dropdown-divider">
        <button class="dropdown-item is-danger" type="button" data-logout role="menuitem">Sign out</button>
      </div>
    </div>
  </div>
</header>
```

### 4.2 Dynamic Breadcrumb Generation Logic
The breadcrumb generator inspects the route and returns structured links:
- `/dashboard` → `Workspace` / **Today**
- `/my-courses` → `Workspace` / **My Courses**
- `/courses/:slug` → `Workspace` / [Course Title] / **Overview**
- `/courses/:slug/lessons/:num` → `Workspace` / [Course Title] / **Day ${day} · Lesson ${num}**
- `/roadmaps` → `Workspace` / **Roadmaps**
- `/roadmaps/:id` → `Workspace` / [Roadmap Name] / **Detail**
- `/notes` → `Workspace` / **Study Notes**
- `/inbox` → `Workspace` / **Activity Ledger**
- `/settings` → `Workspace` / **Settings & Preferences**
- `/community` → `Workspace` / **Community Shelf**
- `/new` → `Workspace` / Course Studio / **New Course**
- `/build/:slug/test` → `Workspace` / [Course Title] / **Placement Diagnostic**

---

## 5. Component Specification: Dashboard Redesign (`dashboardPage`)

### 5.1 Dynamic State Resolution
1. **Active Learner State (`activeLearningDashboard(course, shelf)`)**:
   Triggered when user has started courses (`state.dashboard.progress.length > 0` or enrolled courses exist).
2. **Fresh Learner State (`zeroStateDashboard(featuredCourses)`)**:
   Triggered when the user has zero started courses.

---

### 5.2 Active Learner Dashboard Anatomy

#### 1. Alpine Sanctuary Hero Banner (`dashboard-active-hero`)
- **Background**: Vector illustration (`dashboardLandscapeSvg()`) depicting multi-layered alpine peaks, snowy crests, evergreen pines, and serene morning mist.
- **Translucent Glass Sanctuary Card (`dashboard-active-glass`)**:
  - Frosted backdrop filter (`backdrop-filter: blur(18px)`).
  - Date kicker: `WED, NOV 13 · 2026` in uppercase monospace (`--font-mono`).
  - Personalized greeting: `"Good morning, ${firstName}."` in editorial serif (`--font-display`).
  - **Dynamic Syllabus Progress Subtitle (Fixing Hardcoded String)**:
    - Calculates active day number and remaining lessons in current day:
      ```javascript
      function calculateDashboardSubtitle(course, completion) {
        if (completion.done) return "Course fully completed! Review notes or explore next steps.";
        const currentLesson = (completion.completed || 0) + 1;
        const currentDayNumber = course.lessons?.find(l => l.number === currentLesson)?.dayNumber || 1;
        const dayLessons = (course.lessons || []).filter(l => l.dayNumber === currentDayNumber);
        const dayCompleted = dayLessons.filter(l => lessonIsComplete(course, l)).length;
        const remainingInDay = dayLessons.length - dayCompleted;
        return `Day ${currentDayNumber} · ${remainingInDay} lesson${remainingInDay === 1 ? '' : 's'} left to meet today’s pace.`;
      }
      ```
  - Course Title: Prominent, truncated course title with book icon.
  - Primary Action CTA: `▶ Continue Lesson ${nextLessonNumber}` (`--color-accent` button with brisk elevation on hover).
  - Secondary Action CTA: `See the plan` (jump to syllabus plan) and `Course notes` (jump to pinned notes).

#### 2. Perforated Ticket-Stub Metric Strip (`ticket-stat-strip`)
Visual styling: Tactile parchment tickets with side punch-out circular notches using CSS radial gradients or mask clipping.

| Metric Stub | Value | Dynamic Subtitle & Context | Visual Signature |
|:---|:---|:---|:---|
| **⚡ STREAK** | `${stats.streakDays} days` | If `stats.activeToday`: *"Today counts! You're on track."*<br>If not active today: *"Study 1 lesson today to keep your streak!"* | Warm amber/moss badge, lightning beacon |
| **📚 LESSONS THIS WEEK** | `${stats.lessonsThisWeek}` | *"Lessons completed across all courses in the last 7 days."* | Forest olive badge, checklist icon |
| **🎯 QUIZ MASTERY** | `${stats.quizScore ? stats.quizScore + '%' : '—'}` | `${stats.quizAttempts} attempts completed` or *"Take a quiz to test retention"* | Soft terracotta badge, bullseye icon |
| **⏱ WATCHED TIME** | `${formatWatchedTime(stats.watchedSecondsThisWeek)}` | *"Active video study time logged in the last 7 days."* | Calibrated monospace, stopwatch icon |

#### 3. Daily Pace & Cadence Tracker Card
- Learner pace setting: `currentDailyMinutes()` (e.g. `45 min/day`).
- Displays today's logged study time vs. pace goal with an interactive slider/link to change pace in Settings.
- Visual cadence status: *"Pacing steady · On track to finish course in 4 days"*.

#### 4. Quick Studio Course Builder Capsule (`dashboard-next-course`)
- Compact input box for YouTube video or playlist URL.
- 1-click `"Build course"` submit action.
- Expandable drawer for pace and diagnostic placement test toggle.

#### 5. My Courses Learning Shelf (`dashboard-shelf`)
- Section heading with editorial typography: `My courses.` + View all link (`/my-courses`).
- Segmented filter controls: `All`, `In Progress`, `Completed`.
- Rich Course Cards featuring:
  - Video poster image with high-definition fallback.
  - Source pill (`YouTube Playlist` vs `Single Video`).
  - Title, author attribution, and lesson count.
  - Visual Progress Meter:
    - Multi-segment progress bar or continuous meter.
    - Percentage complete and lessons remaining (e.g., `8 of 12 lessons · 67%`).
  - Action footer: Direct `"Continue Lesson X →"` button and overflow action menu (Share, Syllabus, Remove).

---

### 5.3 Fresh Learner / Onboarding Dashboard Anatomy
For users without active courses:
1. **Welcome Sanctuary Hero**:
   - Mountain landscape SVG art backdrop.
   - Welcome card: *"Welcome to CourseIt, ${name}. What would you like to master?"*
   - Prominent URL input with live parsing for YouTube playlists and single lectures.
2. **Starter Catalog Shelf**:
   - 3 pre-seeded, high-quality public courses:
     1. Python Beginner Mastery
     2. Advanced Backend & System Design
     3. Python for AI & Machine Learning
   - Instant "Start learning free" action enrolling the learner in 1-click.
3. **Exploration CTA**:
   - Link to Community Library (`/community`) for roadmaps and community-shared curriculums.

---

## 6. HTML & DOM Markup Specification

### 6.1 `appShell(content, active, breadcrumbs = [])`
```javascript
function appShell(content, active, breadcrumbs = []) {
  const isCollapsed = Boolean(state.sidebarCollapsed);
  return `
    <div class="workspace-shell ${isCollapsed ? 'is-collapsed' : ''}" id="workspace-shell">
      ${appSidebar(active)}
      <div class="workspace-main" id="workspace-main">
        ${workspaceTopHeader(breadcrumbs, active)}
        <div class="workspace-content-scroll">
          ${content}
        </div>
      </div>
    </div>
  `;
}
```

### 6.2 `workspaceTopHeader(breadcrumbs, active)`
```javascript
function workspaceTopHeader(breadcrumbs, active) {
  const name = state.dashboard?.account?.displayName || state.session?.displayName || "Learner";
  const email = state.dashboard?.account?.email || state.session?.email || "";
  const initial = (name.trim().charAt(0) || "L").toUpperCase();
  const hasActiveBuilds = Boolean(state.inbox?.some(job => job.status === "queued" || job.status === "running"));

  const breadcrumbItems = (breadcrumbs && breadcrumbs.length > 0)
    ? breadcrumbs
    : defaultBreadcrumbsForRoute(active);

  const breadcrumbMarkup = breadcrumbItems.map((item, index) => {
    const isLast = index === breadcrumbItems.length - 1;
    if (isLast) {
      return `<li class="breadcrumb-item"><span aria-current="page">${escapeHTML(item.label)}</span></li>`;
    }
    return `
      <li class="breadcrumb-item"><a href="${item.href}">${escapeHTML(item.label)}</a></li>
      <li class="breadcrumb-separator" aria-hidden="true">/</li>
    `;
  }).join("");

  return `
    <header class="workspace-top-header" role="banner" aria-label="Workspace top bar">
      <div class="header-left">
        <button class="header-icon-button mobile-menu-toggle" type="button" data-mobile-sidebar-toggle aria-label="Toggle navigation drawer">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <nav class="header-breadcrumbs" aria-label="Breadcrumb navigation">
          <ol class="breadcrumb-list">
            ${breadcrumbMarkup}
          </ol>
        </nav>
      </div>

      <div class="header-right">
        <a class="header-icon-button header-notifications" href="/inbox" aria-label="Activity ledger and build notifications">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M4 5h16v14H4zM4 14h4l2 2h4l2-2h4"/>
            <line x1="8" y1="9" x2="16" y2="9"/>
          </svg>
          ${hasActiveBuilds ? '<span class="active-beacon-dot" title="Build running"></span>' : ''}
        </a>

        <button class="header-icon-button theme-toggle" type="button" aria-label="Toggle nocturnal light and dark theme" title="Toggle theme">
          <svg class="theme-icon-light" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1Z"/>
          </svg>
          <svg class="theme-icon-dark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
          </svg>
        </button>

        <div class="header-profile-wrap">
          <button class="header-avatar-btn" type="button" data-top-profile-toggle aria-expanded="false" aria-haspopup="menu" aria-label="User account menu">
            <span class="avatar-monogram">${escapeHTML(initial)}</span>
            <span class="avatar-chevron" aria-hidden="true">⌄</span>
          </button>
          <div class="header-profile-menu" role="menu" hidden>
            <div class="profile-menu-header">
              <strong>${escapeHTML(name)}</strong>
              <small>${escapeHTML(email || "Free plan")}</small>
            </div>
            <div class="profile-menu-divider"></div>
            <a class="profile-menu-link" href="/settings" role="menuitem">Settings & Pace</a>
            <a class="profile-menu-link" href="/inbox" role="menuitem">Studio Activity</a>
            <a class="profile-menu-link" href="/roadmaps" role="menuitem">My Roadmaps</a>
            <div class="profile-menu-divider"></div>
            <button class="profile-menu-link is-danger" type="button" data-logout role="menuitem">Sign out</button>
          </div>
        </div>
      </div>
    </header>
  `;
}
```

---

## 7. CSS & Styling Specifications (`public/styles.css`)

### 7.1 Workspace Shell & Layout Grid
```css
/* Shell container */
.workspace-shell {
  display: grid;
  grid-template-columns: 16.5rem minmax(0, 1fr);
  min-height: 100vh;
  background: var(--color-paper);
  transition: grid-template-columns var(--dur-short) var(--ease-out);
}

.workspace-shell.is-collapsed {
  grid-template-columns: 4.5rem minmax(0, 1fr);
}

.workspace-main {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-width: 0;
  overflow-x: hidden;
}

.workspace-content-scroll {
  flex: 1 1 auto;
  padding: 0 var(--space-6) var(--space-12);
  max-width: var(--container);
  width: 100%;
  margin: 0 auto;
}
```

### 7.2 Sticky Top Header Styling
```css
.workspace-top-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 3.75rem;
  padding: 0 var(--space-6);
  background: var(--color-glass);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--color-rule);
  transition: background var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out);
}

.header-left, .header-right {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.mobile-menu-toggle {
  display: none; /* revealed at <= 768px */
}

/* Breadcrumbs */
.breadcrumb-list {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: var(--text-sm);
  color: var(--color-muted);
}

.breadcrumb-item a {
  color: var(--color-muted);
  text-decoration: none;
  transition: color var(--dur-micro) var(--ease-out);
}

.breadcrumb-item a:hover {
  color: var(--color-ink);
}

.breadcrumb-item span[aria-current="page"] {
  color: var(--color-ink);
  font-weight: 600;
}

.breadcrumb-separator {
  color: var(--color-rule-strong);
  user-select: none;
}

/* Header utility buttons */
.header-icon-button {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-rule);
  background: var(--color-paper-2);
  color: var(--color-ink-2);
  cursor: pointer;
  transition: all var(--dur-micro) var(--ease-out);
}

.header-icon-button:hover {
  background: var(--color-paper-3);
  color: var(--color-ink);
  border-color: var(--color-rule-strong);
}

/* Notification pulse dot */
.active-beacon-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 0 2px var(--color-paper);
  animation: pulseBeacon 2s infinite var(--ease-in-out);
}

@keyframes pulseBeacon {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 oklch(74% 0.15 130 / 0.7); }
  70% { transform: scale(1.1); box-shadow: 0 0 0 6px oklch(74% 0.15 130 / 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 oklch(74% 0.15 130 / 0); }
}
```

### 7.3 Sidebar Collapse States & Transitions
```css
/* Sidebar rail transition */
.app-sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-3);
  border-right: 1px solid var(--color-rule);
  background: var(--color-paper);
  overflow-y: auto;
  overflow-x: hidden;
  transition: width var(--dur-short) var(--ease-out), padding var(--dur-short) var(--ease-out);
}

/* Collapsed rail adjustments */
.workspace-shell.is-collapsed .sidebar-wordmark,
.workspace-shell.is-collapsed .sidebar-link-label,
.workspace-shell.is-collapsed .sidebar-link-badge,
.workspace-shell.is-collapsed .sidebar-section-label,
.workspace-shell.is-collapsed .sidebar-recents,
.workspace-shell.is-collapsed .sidebar-usage-card,
.workspace-shell.is-collapsed .sidebar-explore-label,
.workspace-shell.is-collapsed .profile-text,
.workspace-shell.is-collapsed .profile-chevron {
  opacity: 0;
  pointer-events: none;
  display: none;
}

.workspace-shell.is-collapsed .sidebar-brand-row {
  justify-content: center;
  padding: var(--space-2) 0;
}

.workspace-shell.is-collapsed .new-course-button {
  width: 2.75rem;
  height: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border-radius: 50%;
  margin: var(--space-2) auto;
  justify-content: center;
}

.workspace-shell.is-collapsed .sidebar-link {
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  justify-content: center;
  margin: 0 auto;
  border-radius: var(--radius-lg);
}
```

### 7.4 Tactile Perforated Ticket Metric Cards
```css
.ticket-stat-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.ticket-card {
  position: relative;
  min-height: 9.5rem;
  padding: var(--space-5) var(--space-6);
  border-radius: var(--radius-xl);
  background: var(--color-ticket-bg);
  color: var(--color-ticket-ink);
  border: 1px solid oklch(20% 0.025 140 / 0.08);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 4px 12px var(--color-shadow);
  overflow: hidden;
  transition: transform var(--dur-micro) var(--ease-out), box-shadow var(--dur-micro) var(--ease-out);
}

.ticket-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px var(--color-shadow-raised);
}

/* Punch-out notch perforations on side edges */
.ticket-card::before,
.ticket-card::after {
  content: "";
  position: absolute;
  top: 50%;
  width: 14px;
  height: 28px;
  background: var(--color-paper);
  transform: translateY(-50%);
  z-index: 2;
}

.ticket-card::before {
  left: -1px;
  border-radius: 0 14px 14px 0;
  border: 1px solid var(--color-rule);
  border-left: 0;
}

.ticket-card::after {
  right: -1px;
  border-radius: 14px 0 0 14px;
  border: 1px solid var(--color-rule);
  border-right: 0;
}
```

---

## 8. Interactive Events & State Bindings (`bindInteractions()`)

1. **Sidebar Collapse Toggle & Persistence**:
   - `[data-sidebar-toggle]` click event flips `state.sidebarCollapsed`.
   - Adds/removes `.is-collapsed` on `#workspace-shell`.
   - Stores value in `localStorage.setItem("courseit-local-sidebar-collapsed", String(state.sidebarCollapsed))`.
   - Listens for `keydown` with `(event.metaKey || event.ctrlKey) && event.key === "b"` to toggle shortcut.
2. **Top Header & Mobile Drawer Toggles**:
   - `[data-mobile-sidebar-toggle]` toggles `.mobile-sidebar-open` on the body.
   - Closing on backdrop click or when navigating to a new route.
3. **Outside-Click & Escape Dismissal for Menus**:
   - Document-level click listener closing both `.sidebar-profile-menu` and `.header-profile-menu`.
   - Keydown listener for `Escape` closing any active popover and returning focus to the trigger button.
4. **Theme Toggle Binding**:
   - Click listener on `.theme-toggle` (both in top header and marketing header).
   - Toggles `state.theme` between `"light"` and `"dark"`.
   - Sets `document.documentElement.dataset.theme = state.theme`.
   - Saves to `localStorage.setItem("courseit-local-theme", state.theme)`.
5. **Real-Time Active Job Beacon**:
   - Checks `state.inbox` or `state.hasActiveBuilds`.
   - Toggles `.active-job-indicator` in the header without forcing a disruptive page re-render.

---

## 9. Backward Compatibility & Data Safety Guardrails

1. **Zero Route Breakages**:
   - Preserves all 13 existing route handlers (`/dashboard`, `/my-courses`, `/courses/:slug`, `/new`, `/inbox`, etc.).
2. **Signature Preservation**:
   - Maintains `appShell(content, active)` with an optional 3rd parameter `breadcrumbs = []` so any existing caller functions work with zero disruption.
3. **Data Fallbacks**:
   - Null-checks on `state.dashboard`, `state.dashboard.stats`, `state.dashboard.buildUsage`, `state.config.freeLimits`.
   - Graceful fallback numbers (`0h / 30h`, `0 of 5 builds`) if config or usage payload is temporarily unavailable.
4. **Performance & Motion**:
   - All layout transitions use CSS `transform` and `opacity` exclusively.
   - Complies fully with `@media (prefers-reduced-motion: reduce)` by removing travel transforms.

---

## 10. Implementation Plan & Worker Handoff

- **Target Implementer**: `@frontend-impl` (Worker 8).
- **Files to Edit**:
  1. `public/tokens.css` (Confirm semantic color tokens for tickets, beacons, and navigation).
  2. `public/styles.css` (Workspace shell, top header, breadcrumbs, ticket stubs, and responsive layout).
  3. `public/app.js` (`appShell`, `workspaceTopHeader`, `appSidebar`, `dashboardPage`, `activeLearningDashboard`, and `bindInteractions`).
- **Post-Implementation Verification**:
  1. Verify with `node -c public/app.js`.
  2. Verify routes `/dashboard`, `/my-courses`, `/new`, `/inbox`, `/roadmaps`, `/settings`.
  3. Run `graphify update .`.
