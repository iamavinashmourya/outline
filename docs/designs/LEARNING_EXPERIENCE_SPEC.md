# Design Specification: Learning & Course Experience Redesign

**Feature**: Phase 6 Learning and Course Experience Redesign  
**Status**: Draft for Swarm & Architecture Alignment  
**Version**: 1.0.0 (Elephant Context & Specification)  
**Target Files**: `public/app.js`, `public/styles.css`, `public/tokens.css`  
**Related Specs**: `docs/designs/MASTER_REDESIGN_SPEC.md`, `docs/designs/DESIGN_SYSTEM_TOKENS.md`, `design.md`

---

## 1. Executive Summary & Purpose

The **Learning & Course Experience** is the core functional engine of CourseIt. It encompasses everything that happens once a learner discovers, enrolls in, and studies a course:
1. **Course Overview & Syllabus** (`/courses/:slug`): The high-level orientation, syllabus exploration, multi-day scheduling, and progress tracking.
2. **Lesson Player Workspace** (`/courses/:slug/:lessonNumber`): The immersive, distraction-free study environment combining synchronized video playback, AI study notes, personal timecoded annotations, and curriculum navigation.
3. **Knowledge Checks & Quizzes** (`#lesson-quiz-dialog`): Formative active-recall checkpoints with video moment replay and mastery feedback.
4. **Placement Test & Diagnostic Engine** (`/build/:slug/test`): Personalized fast-tracking that tests learner knowledge, skips redundant lessons, and saves hours of study time.
5. **Roadmap & Curriculum Path Continuity**: Integrating individual courses into structured multi-stage career and technology roadmaps.

### Core Objectives:
- **Serene Alpine Sanctuary Focus**: Transform utilitarian and cluttered screens into an elegant, tranquil study sanctuary styled with warm ivory parchment, deep pine ink, and rich forest olive accents.
- **Theater / Focus Mode**: Introduce a dedicated wide-screen theater mode in the lesson player to eliminate visual clutter and maximize immersion.
- **Seamless Video & Note Synchronization**: Polish the YouTube IFrame player integration with reliable timecode syncing, one-click timecode note capture, and instantaneous video seeking.
- **Frictionless "Video Replay Loop" in Quizzes**: Fix the modal occlusion problem so that clicking "Replay this lesson segment" allows learners to immediately see the video without losing quiz state.
- **Empowering Diagnostic Results**: Turn the placement test results into a celebrated personal milestone featuring tangible "Time Saved" ticket stubs, transparent syllabus toggles, and live day recalculations.
- **Zero API or Business Logic Regressions**: Preserve 100% of existing server endpoints, data contracts, and client-side state handling.

---

## 2. Background & Problem Statement

### 2.1 Current Implementation Audit (`public/app.js`)

| Function | Lines in `public/app.js` | Current Responsibilities | Key UX & Architectural Flaws |
|---|---|---|---|
| `coursePage(course)` | ~1362–1444 | Renders course detail header, banners, progress card, day tabs, lesson rows, pace selector, and further reading. | - 3-column header collapses poorly on mobile.<br>- Flat list of day tabs wraps chaotically on 10+ day courses.<br>- Stacked banners (placement, build ready, preview access) create visual clutter.<br>- Progress meters lack tactile milestones. |
| `lessonPage(course, num)` | ~1005–1058 | Renders topbar, video iframe, autoplay switch, lesson info, notes/study tabs, outline sidebar, and study tools. | - No theater or focus mode; 16:9 player is constrained in a 2-column grid.<br>- Taking notes requires scrolling away from the video.<br>- Markdown notes lack code copy buttons, callouts, and typographic hierarchy.<br>- Lesson outline sidebar has an unstyled fixed scroll container. |
| `initializeYouTubePlayer()` & `saveVideoWatchActivity()` | ~1676–1776 | Loads YouTube Iframe API, polls playback every 5s, syncs watch delta every 30s, detects 80% completion, triggers auto-advance. | - No visible buffering or sync status indicator for learners.<br>- Autoplay next lesson can navigate abruptly without a transition card. |
| Quiz Dialog & Submission | ~1053, 2034–2083 | Modal `<dialog>` with radio questions; POSTs answers to `/api/.../quiz-attempts`; shows correct/wrong feedback. | - When user clicks "Replay this lesson segment", modal remains open and blocks the video!<br>- Feedback feels punitive rather than formative.<br>- No mastery badge or direct "Next Lesson" CTA on quiz completion. |
| `placementPage(course, ...)` | ~1113–1220 | Multi-step placement quiz; result view with time saved, score, view switch, pace select, lesson toggles. | - Question progress bar segments are fragile and tiny on mobile.<br>- "Step 2 of 2" label is confusing when taken from catalog courses.<br>- Toggle switch with strikethrough feels destructive.<br>- Two-column result layout creates awkward scrolling disparities. |

---

## 3. Visual & Aesthetic Architecture

Aligned strictly with `design.md` and `public/tokens.css`:

### 3.1 Color & Surface Palette
- **Canvas / Paper**: Warm ivory parchment (`oklch(98% 0.012 85)` / `var(--color-paper)`) on light; deep obsidian pine (`oklch(18% 0.02 145)`) on nocturnal dark mode.
- **Surfaces**: Crisp white panels (`var(--color-white)`) with subtle borders (`var(--color-rule)`) and delicate shadows (`0 2px 12px var(--color-shadow)`).
- **Brand & Action**: Rich forest olive spruce (`oklch(43% 0.115 135)` / `var(--color-accent)`) with soft tinted backing (`var(--color-accent-soft)`).
- **Tactile Ticket Stubs**: Lichen moss tickets (`oklch(85% 0.09 125)` / `var(--color-ticket-bg)`) with perforated punch notches for metrics.
- **Status Accents**:
  - Success: Meadow emerald (`oklch(52% 0.13 145)` / `var(--color-success)`).
  - Review / Alert: Terracotta peach (`oklch(92% 0.04 55)` / `var(--color-peach-soft)`).

### 3.2 Typography Tokens
- **Display Headings**: `var(--font-display)` (`Newsreader` / `Fraunces`, serif, font-weight 600).
- **Body & UI**: `var(--font-body)` (`Plus Jakarta Sans`, grotesque sans-serif, font-weight 400/500/600).
- **Timestamps & Telemetry**: `var(--font-mono)` (`IBM Plex Mono`, monospace, tabular numbers).

### 3.3 Motion Tokens
- Brisk micro-transitions (`120ms var(--ease-out)`), short functional animations (`200ms var(--ease-out)`).
- Strictly `transform` and `opacity` only; zero layout thrashing.
- Full respect for `@media (prefers-reduced-motion: reduce)`.

---

## 4. Screen 1: Course Overview & Syllabus (`/courses/:slug`)

### 4.1 Layout & Hierarchy

```
+---------------------------------------------------------------------------------------------------------+
| [appSidebar] | [workspace-main]                                                                         |
|              |   <a class="course-back-link">← Back to courses</a>                                      |
|              |                                                                                         |
|              |   +-----------------------------------------------------------------------------------+ |
|              |   | .course-hero-card (Two-column layout)                                             | |
|              |   |   +--------------------------+   <div class="course-hero-content">                | |
|              |   |   | .course-hero-media       |     [Badge: Sample / Public / Enrolled]             | |
|              |   |   |   [Cover Image / Video]  |     <h1 class="course-title">Mastering React 19</h1>  | |
|              |   |   |   [Duration: 4h 12m]     |     <p class="course-description">...</p>             | |
|              |   |   +--------------------------+     <div class="course-meta-strip">                 | |
|              |   |                                      [Creator] · [Duration] · [Lessons] · [Pace]   | |
|              |   |                                    <div class="course-hero-actions">               | |
|              |   |                                      [Resume Lesson 3 →] [Placement Test] [⋮ Options]| |
|              |   +-----------------------------------------------------------------------------------+ |
|              |                                                                                         |
|              |   +-----------------------------------------------------------------------------------+ |
|              |   | .placement-fasttrack-card (Tactile perforated alert strip)                         | |
|              |   |   🎟️ "Fast-track your learning: 4 lessons skipped (Saved 1h 20m). [Adjust Plan →]" | |
|              |   +-----------------------------------------------------------------------------------+ |
|              |                                                                                         |
|              |   +-----------------------------------------------------------------------------------+ |
|              |   | .syllabus-section (#plan-section)                                                 | |
|              |   |   <header class="syllabus-header">                                                | |
|              |   |     <h2>Curriculum & Study Plan</h2>                                              | |
|              |   |     <div class="syllabus-pace-badge">6 Days at 45 min/day</div>                   | |
|              |   |   </header>                                                                       | |
|              |   |                                                                                   | |
|              |   |   [ .course-progress-card: Lessons Done (3/16) · 19% · Progress Bar · [Pill] ]     | |
|              |   |                                                                                   | |
|              |   |   [ .day-tabs-slider: [Day 1 ✓] [Day 2 •] [Day 3] [Day 4] [Day 5] [Day 6] ]       | |
|              |   |                                                                                   | |
|              |   |   <section class="day-panel">                                                     | |
|              |   |     <div class="day-panel-heading">                                               | |
|              |   |       <h3>Day 2 · State Management & Hooks</h3>                                   | |
|              |   |       <span>3 lessons · 42 minutes</span> [Today's Target Pill]                  | |
|              |   |     </div>                                                                        | |
|              |   |                                                                                   | |
|              |   |     <div class="lesson-cards-list">                                               | |
|              |   |       [Lesson Row 4: 04 · useState & Immutability · 14:10 · Done ✓]                | |
|              |   |       [Lesson Row 5: 05 · useEffect Lifecycle · 18:45 · Resume ▶]                 | |
|              |   |       [Lesson Row 6: 06 · Custom Hook Patterns · 09:20 · Locked/Queue]            | |
|              |   |     </div>                                                                        | |
|              |   |   </section>                                                                      | |
|              |   |                                                                                   | |
|              |   |   [ .pace-calibration-bar: "Daily Study Pace" [Select: 45 min] [Save Pace] ]      | |
|              |   +-----------------------------------------------------------------------------------+ |
|              |                                                                                         |
|              |   [ .further-reading-grid: External curated resources and reference docs ]              |
+---------------------------------------------------------------------------------------------------------+
```

### 4.2 Key Component Specifications

#### A. Course Hero Card (`.course-hero-card`)
- **Structure**: Two-column responsive card (`minmax(18rem, 24rem) 1fr`).
- **Media Thumb**: 16:9 ratio with subtle border-radius `var(--radius-xl)`, overlaid with duration pill (`4h 12m`) in bottom-right corner.
- **Metadata**: Instructor byline with avatar circle, lesson count, total duration, and personalized completion status.
- **Dynamic Primary CTA**:
  - *Not enrolled*: "Enroll & Start Course" (primary button) + "Sign in" fallback.
  - *Enrolled / 0%*: "Start from Lesson 1 →" (primary button).
  - *In Progress*: "Resume Lesson X →" (primary button with current lesson title).
  - *Completed (100%)*: "Review Course ↺" (secondary button) + "Course Completed ✓" pill badge.
- **Options Dropdown Popover (`#course-menu`)**:
  - Accessible menu button (`aria-haspopup="menu"`, `aria-expanded="false"`).
  - Items: "Share course link", "Add to roadmap", "Toggle community visibility", "Make private".

#### B. Fast-Track / Placement Banner (`.placement-banner-card`)
- **Tactile Aesthetics**: Ticket-stub styling with perforation border, warm moss or soft peach accent.
- **Three Dynamic States**:
  1. *Unattempted*: "Fast-track your learning · Take a 2-minute diagnostic to skip what you already know." CTA: `[Take Placement Test →]`.
  2. *In-Progress*: "Diagnostic in progress · Resume your saved test." CTA: `[Continue Diagnostic →]`.
  3. *Applied / Personalized*: "Personalized plan active: X lessons skipped (Saved Y hours). Review or change skipped lessons." CTA: `[View Placement Results →]`.

#### C. Day Navigator & Syllabus Grid
- **Day Tabs Carousel (`.day-tabs`)**:
  - Horizontally scrollable pill container with smooth momentum scrolling on mobile.
  - Each pill indicates Day Number (`Day 1`), Completion Status (Checkmark SVG if 100% completed), Current Active Day (solid accent dot or filled pill).
- **Day Panel (`#day-panel`)**:
  - Heading displaying day index, subtitle, lesson count, and total duration.
  - Status pill: "Today's Target", "Completed", or "Upcoming".
- **Lesson Rows (`.lesson-row`)**:
  - Grid: `[Number / Checkmark] | [Title + Summary] | [Duration + Format Tags] | [Action / Play Button]`.
  - Number badge: 36px circular badge (`var(--color-paper-2)`); converts to solid olive (`var(--color-accent)`) with white tick icon when completed.
  - Interactive state: Hover elevates row by `-1px` with border color transition.
  - Locked state: Subtle opacity, lock icon, tooltip prompting enrollment.

#### D. Daily Pace Calibration (`#plan-form`)
- Inline form allowing users to select daily study commitment (`30, 45, 60, 90, 120` minutes).
- Triggers instant plan recalculation via `PUT /api/courses/:slug/plan`, preserving current progress.

---

## 5. Screen 2: Lesson Player Workspace (`/courses/:slug/:lessonNumber`)

### 5.1 Layout & Theater Mode Engine

```
+---------------------------------------------------------------------------------------------------------+
| [lesson-topbar]                                                                                         |
|   <a class="lesson-back">← Back to Course</a> · <span class="lesson-step">Lesson 3 of 16</span>        |
|   [Center: Day 2 · 18 min remaining]                                                                    |
|   [Right: [Autoplay Toggle] | [⛶ Theater Mode] | [✓ Mark Completed] | [< Prev] [Next >]]               |
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
|   STANDARD MODE:                                                                                        |
|   +----------------------------------------------------------+ +--------------------------------------+ |
|   | .lesson-main-column (1.45fr)                             | | .lesson-course-sidebar (Sticky 24rem)| |
|   |   +----------------------------------------------------+ | |   +--------------------------------+ | |
|   |   | .lesson-player (16:9 responsive YouTube Embed)     | | |   | .lesson-outline-card           | | |
|   |   +----------------------------------------------------+ | |   |   Course Title · Progress Bar  | | |
|   |                                                          | |   |   Day Tabs: [Day 1] [Day 2]    | | |
|   |   [ .lesson-telemetry-bar: Watched 08:12/14:10 · 65% ]   | |   |   Lesson List:                 | | |
|   |   [ .lesson-activity-badges: Video Watched ✓ | Quiz ✓ ]  | |   |     • Lesson 1 ✓               | | |
|   |                                                          | |   |     • Lesson 2 ✓               | | |
|   |   <h1 class="lesson-title">useEffect & Lifecycle</h1>    | |   |     • Lesson 3 (Current) ▶     | | |
|   |   <p class="lesson-summary">Mastering dependencies...</p>| |   |     • Lesson 4                 | | |
|   |                                                          | |   +--------------------------------+ | |
|   |   [ .lesson-instructor-row: Avatar · Creator · YT ↗ ]    | |                                      | |
|   |                                                          | |   +--------------------------------+ | |
|   |   +----------------------------------------------------+ | |   | .study-tools-card              | | |
|   |   | .lesson-content-tabs: [Study Notes] | [My Notes (3)] | |   |   [Quiz: 3 Qs] [Add Note]      | | |
|   |   |----------------------------------------------------| | |   |   [Flashcards] [Day Test]      | | |
|   |   | <article class="study-notes-markdown">             | | |   +--------------------------------+ | |
|   |   |   ## Key Takeaways                                 | | +--------------------------------------+ |
|   |   |   ... Markdown rendered content with code copy ... | |                                          |
|   |   +----------------------------------------------------+ |                                          |
|   +----------------------------------------------------------+                                          |
|                                                                                                         |
|   THEATER MODE (.is-theater):                                                                           |
|   +---------------------------------------------------------------------------------------------------+ |
|   | .lesson-player (Full Width Container 84rem, 16:9 Cinematic Experience)                           | |
|   +---------------------------------------------------------------------------------------------------+ |
|   | Lower Two-Column Grid: [Study Notes / Annotations (1.6fr)] | [Curriculum Sidebar (1fr)]           | |
+---------------------------------------------------------------------------------------------------------+
```

### 5.2 Key Component Specifications

#### A. Lesson Topbar (`.lesson-topbar`)
- **Breadcrumb Navigation**: Safe truncation ensuring mobile viewports do not overflow.
- **Theater Mode Switcher**:
  - Button with expandable icon: `[⛶ Theater Mode]`.
  - Toggles `.is-theater` on `.lesson-workspace`.
  - State persisted to `localStorage('courseit-theater-mode')`.
  - Keyboard shortcut: Press `T` to toggle theater mode.
- **Step Navigation (`.lesson-step-nav`)**:
  - Accessible previous (`‹`) and next (`›`) buttons with `title` attributes and disabled states at boundaries.
  - Hover states show preview popover of target lesson title and duration.
- **Completion Button (`[data-complete-lesson]`)**:
  - Large button with green checkmark SVG.
  - If completed: disabled with label "Completed ✓".
  - If incomplete: active button "Mark as completed".

#### B. Video Synchronization Engine
- **Player API (`loadYouTubeApi()`)**:
  - Embedded iframe with parameters: `enablejsapi=1`, `origin=location.origin`, `start=startSeconds`.
  - Tracks playback with 5s polling interval.
  - Watched delta accumulation: buffers watched seconds without double-counting skips.
  - Server synchronization: POST to `/api/progress` every 30 seconds of watched video.
- **Completion Criteria**:
  - Triggers video completion when playback reaches `currentTime >= endSeconds - 2` AND `watchedSeconds >= 80%` of target duration.
  - Updates UI in real-time (`setProgressState(progress)`).
  - Autoplay trigger: If "Autoplay next lesson" is checked AND (quiz is completed OR not required), advances automatically to the next lesson URL with a 3-second countdown toast.

#### C. Study Notes & Markdown Engine (`.lesson-study-notes`)
- **Enhanced Markdown Parser (`renderMarkdown`)**:
  - Generates semantic `<h2>`, `<h3>`, `<p>`, `<ul>`, `<ol>`.
  - Inline code: `<code class="inline-code">`.
  - Code blocks: Fenced code blocks rendered with language badge, copy code button (`navigator.clipboard.writeText`), and syntax styling.
  - Callout blocks: Detects `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]` and transforms them into styled callout cards with corresponding icons and background tints.

#### D. Personal Timecoded Notes System (`#my-notes-pane`)
- **Timecode Pinned Notes**:
  - Each note card displays a timestamp pill button: `[ 04:15 ]`.
  - Clicking timestamp immediately seeks video (`seekYouTube(seconds)`).
- **Rapid Note Composer (`#note-form`)**:
  - "Use current video time" button automatically pulls `youtubePlayer.getCurrentTime()`.
  - Clean textarea with placeholder "Capture key insight at this moment...".
  - Keyboard shortcut: `Ctrl+Enter` / `Cmd+Enter` to submit.
  - Deletion confirmation dialog for individual notes.

#### E. Curriculum Outline Sidebar (`.lesson-outline-card`)
- Sticky positioning (`position: sticky; top: var(--space-4)`).
- Day selector tabs inside sidebar to inspect lessons across different days.
- Current lesson automatically highlighted and scrolled into view on load (`scrollIntoView({ block: 'nearest' })`).

---

## 6. Screen 3: Knowledge Checks & Quizzes (Modal Dialog & Replay Loop)

### 6.1 Modal Architecture & The "Smart Video Replay Loop"

```
+---------------------------------------------------------------------------------------------------------+
| .lesson-quiz-dialog (Centered Native <dialog>, Backdrop Blur)                                           |
|   <header class="quiz-dialog-head">                                                                     |
|     <div>                                                                                               |
|       <span class="quiz-eyebrow">Lesson 3 Active Recall Check</span>                                     |
|       <h2>Knowledge Check</h2>                                                                          |
|     </div>                                                                                              |
|     <button class="quiz-close" data-close-quiz aria-label="Close quiz">×</button>                       |
|   </header>                                                                                             |
|                                                                                                         |
|   <p class="quiz-prompt">                                                                               |
|     Active recall reinforces long-term memory. If you get an answer wrong, we’ll replay                 |
|     the exact video moment explaining the concept.                                                      |
|   </p>                                                                                                  |
|   <div class="quiz-score-badge" id="quiz-score">Score: 0 / 2 correct</div>                               |
|                                                                                                         |
|   <form id="lesson-quiz-form">                                                                          |
|     <!-- Question Card 1 -->                                                                            |
|     <fieldset class="quiz-question-card">                                                               |
|       <legend class="quiz-question-title"><span class="q-num">1.</span> Why does useEffect run after... |
|       <div class="quiz-options-grid">                                                                   |
|         <label class="quiz-option">                                                                     |
|           <input type="radio" name="question-0" value="0">                                              |
|           <span class="quiz-option-text">To prevent blocking the browser paint cycle</span>              |
|         </label>                                                                                        |
|         <label class="quiz-option">                                                                     |
|           <input type="radio" name="question-0" value="1">                                              |
|           <span class="quiz-option-text">Because React forgets state variables</span>                   |
|         </label>                                                                                        |
|       </div>                                                                                            |
|       <div class="quiz-question-result" data-question-result="0"></div>                                 |
|     </fieldset>                                                                                         |
|                                                                                                         |
|     <!-- Question Result State (Post-Submission) -->                                                    |
|     <div class="quiz-result-banner is-wrong">                                                           |
|       <strong>Review this moment</strong>                                                              |
|       <p>Effects execute asynchronously after render commits to keep UI responsive.</p>                 |
|       <!-- THE REPLAY FIX BUTTON -->                                                                    |
|       <button type="button" class="button button-replay" data-quiz-replay="142">                        |
|         <span>Replay video at 02:22 & Minimize Quiz ↺</span>                                           |
|       </button>                                                                                         |
|     </div>                                                                                              |
|                                                                                                         |
|     <footer class="quiz-footer">                                                                        |
|       <button type="submit" class="button button-primary quiz-submit-btn">Check answers</button>        |
|     </footer>                                                                                           |
|   </form>                                                                                               |
+---------------------------------------------------------------------------------------------------------+
```

### 6.2 The "Smart Video Replay" Problem & Solution
- **The Critical Bug**: In the existing implementation, clicking "Replay this lesson segment" invokes `seekYouTube(answer.replaySeconds)`. However, the `<dialog>` element stays open in full modal elevation, completely hiding the video player! The user cannot see the video they just asked to replay.
- **The Redesign Solution**:
  1. When learner clicks "Replay video moment", the quiz dialog closes or minimizes into a floating pill in the bottom corner (`#quiz-docked-pill`).
  2. The YouTube player immediately seeks to `answer.replaySeconds` and begins playback.
  3. A floating bar appears at the bottom of the screen:  
     `[ ↺ Reviewing 02:22 · "Effects execute asynchronously" ] [ Re-open Quiz ↗ ]`
  4. The user watches the explanation, then clicks "Re-open Quiz" to resume testing without losing their entered answers or score.

### 6.3 Completion Celebration & Mastery Badge
- Upon submitting a 100% correct quiz (or passing attempt):
  - The dialog displays a congratulatory celebration card:
    - Illustrated checkmark laurel.
    - "Lesson Knowledge Check Mastered! (3/3 Right)".
    - Automatic progress update: updates quiz activity badge to "Quiz complete ✓".
    - Primary Action: `[ Continue to Next Lesson → ]`.

---

## 7. Screen 4: Placement Test & Diagnostic Engine (`/build/:slug/test`)

### 7.1 Multi-Step Flow

```
Flow:
[Course Built or "Take Test" clicked]
       │
       ▼
[In-Progress Diagnostic (/build/:slug/test?attempt=:id)]
       │ (10 Questions assessing course lessons)
       │ • Answer choices A, B, C, D
       │ • "Skip question" (keeps lesson in plan)
       ▼
[Submission to /api/placement-tests/:id/answer]
       │
       ▼
[Personalized Results Screen (/build/:slug/test?result=:id)]
       │
       ├─► Ticket 1: TIME SAVED (e.g. 2h 15m Saved)
       ├─► Ticket 2: DIAGNOSTIC SCORE (e.g. 8/10 Matched)
       ├─► Plan Controls: Pace (30-120 min) & View Switch ("My Course" vs "Full Course")
       ├─► Interactive Syllabus Toggles:
       │     • Skipped Lessons (You know this) [Toggle: Keep in plan]
       │     • Included Lessons (You'll learn this) [Toggle: Skip lesson]
       ▼
[Click "Start Learning" -> POST /api/placement-tests/:id/apply]
       │
       ▼
[Redirect to /courses/:slug/:firstLessonNumber with custom curriculum]
```

### 7.2 Diagnostic In-Progress Interface
- **Topbar**:
  - `← Back to course` (quiet button).
  - Center: `Diagnostic Test · [Course Title]`.
  - Right: `Skip test →` (aborts test and keeps full curriculum).
- **Progress Header**:
  - Segmented progress bar: 10 segments representing the questions.
  - Active segment illuminated in deep pine ink (`var(--color-ink)`); completed segments in forest olive (`var(--color-accent)`).
- **Assessed Lesson Badge**:
  - `Assesses Lesson 4: Asynchronous JavaScript & Promises`.
  - Connects the question directly to the real syllabus value.
- **Answer Selection**:
  - 4 clean answer cards (A, B, C, D) with letter circle indicator.
  - Separate tactile skip button: `[ ? ] Skip this question (keep this lesson in my plan)`.
  - Explanatory note: "No penalties for skipping. Skipping simply guarantees this lesson remains in your daily plan."

### 7.3 Diagnostic Results Screen
- **Celebratory Hero Banner**:
  - Headline: "You already know *4 of 12 lessons!*"
  - Subhead: "CourseIt has tailored your curriculum to focus only on what you haven't mastered yet."
- **Perforated Ticket Stubs (Key Metric Cards)**:
  - **Ticket A (TIME SAVED)**: `1h 45m Saved` (Original: 4h 30m → Personalized: 2h 45m).
  - **Ticket B (DIAGNOSTIC SCORE)**: `8 / 10 Correct`.
  - **Ticket C (DAYS REDUCED)**: `2 Fewer Study Days`.
- **Curriculum View Switcher**:
  - Pill switch: `[ Personalized Plan (8 Lessons) ]` vs `[ Full Syllabus (12 Lessons) ]`.
- **Transparent Lesson Toggles**:
  - Two distinct cards:
    1. *Lessons You Know (Skipped)*: Shows matched lessons. Switch allows user to "Include anyway" with real-time recalculation of total study hours.
    2. *Lessons You'll Learn (Included)*: Shows remaining lessons with duration and difficulty.
- **Primary Action**:
  - Large button: `Start Personalized Course →` (calls `/apply` and routes to first incomplete lesson).

---

## 8. Roadmap & Learning Path Continuity

### 8.1 Roadmap Integration
- Courses connect into broader multi-stage roadmaps (e.g. "Full-Stack AI Engineer").
- **Roadmap Picker Modal (`#roadmap-picker-dialog`)**:
  - Accessible via Course Menu -> "Add to a roadmap".
  - Lists existing user roadmaps with course counts and stage breakdowns.
  - Quick inline roadmap creator form: "Create new roadmap and add this course".
- **Roadmap Progress Badging**:
  - On the course overview, if a course belongs to an active roadmap, a subtle badge links back to the roadmap stage:  
    `📍 Part of "Frontend Mastery" · Stage 2`.

---

## 9. State Management & API Compatibility Matrix

To ensure **zero regression** during implementation by `@frontend-impl`, all existing state keys and API contracts are mapped below:

### 9.1 Client-Side State Contracts (`state.*`)

| State Key | Type | Used By | Purpose |
|---|---|---|---|
| `state.day` | `number` | `coursePage`, `lessonPage` | Currently selected day tab (1-based index). |
| `state.lesson` | `object \| null` | `lessonPage` | Current active lesson metadata and user progress. |
| `state.notes` | `array` | `lessonPage` | Notes belonging to current active lesson. |
| `state.lessonTab` | `string` | `lessonPage` | Active tab in lesson content (`"study-notes"` or `"my-notes"`). |
| `state.placement` | `object \| null` | `placementPage` | Active placement test attempt object. |
| `state.placementChoice` | `number \| null`| `placementPage` | Selected answer index for current question. |
| `state.placementSkipChoice` | `boolean` | `placementPage` | Whether user chose to skip current question. |
| `state.placementPace` | `number` | `placementPage` | Minutes per day chosen in placement result view. |
| `state.placementView` | `string` | `placementPage` | `"my"` (personalized) or `"full"` course view. |
| `state.placementShowDays` | `boolean` | `placementPage` | Boolean toggle to show/hide day-by-day plan breakdown. |
| `state.theaterMode` | `boolean` (New) | `lessonPage` | Whether video player is expanded in theater mode. |

### 9.2 API Call Contracts (Preserved Exactly)

| Endpoint | Method | Payload | Expected Response Shape |
|---|---|---|---|
| `/api/courses/:slug/enroll` | POST | `{}` | `{ alreadyEnrolled: boolean }` |
| `/api/courses/:slug/plan` | PUT | `{ minutesPerDay: number }` | `{ course: object }` |
| `/api/courses/:slug/lessons/:num` | GET | None | `{ lesson: object, progress: object }` |
| `/api/courses/:slug/lessons/:num/notes` | GET | None | `{ notes: Array<Note> }` |
| `/api/courses/:slug/lessons/:num/notes` | POST | `{ body: string, videoSecond: number }` | `{ note: Note }` |
| `/api/notes/:id` | DELETE | None | `{ success: true }` |
| `/api/courses/:slug/lessons/:num/quiz-attempts` | POST | `{ answers: Array<number> }` | `{ attempt: { correctCount, total, feedback, progress, questions } }` |
| `/api/progress` | POST | `{ courseSlug, lessonNumber, status?, watchedSeconds?, videoCompleted? }` | `{ progress: object }` |
| `/api/courses/:slug/placement-tests` | POST | `{}` | `{ attempt: object }` |
| `/api/placement-tests/:id` | GET | None | `{ attempt: object }` |
| `/api/placement-tests/:id/answer` | POST | `{ questionIndex: number, answerIndex: number \| null }` | `{ attempt: object }` |
| `/api/placement-tests/:id/apply` | POST | `{ includedLessonNumbers: Array<number>, minutesPerDay?: number }` | `{ attempt: object, firstLessonNumber: number }` |
| `/api/placement-tests/:id/retake` | POST | `{}` | `{ attempt: object }` |

---

## 10. Accessibility (WCAG 2.1 AA) & Responsive Standards

### 10.1 Accessibility Guardrails
- **Color Contrast**: All typography and icon elements meet minimum contrast ratio of `4.5:1` against their respective backgrounds in both light and nocturnal themes.
- **Focus Rings**: All interactive controls (buttons, tabs, radios, inputs, links) feature a conspicuous focus ring: `outline: 2px solid var(--color-focus); outline-offset: 2px`.
- **ARIA Semantics**:
  - Day navigation uses `role="tablist"` with individual buttons bearing `role="tab"`, `aria-selected="true|false"`, and `aria-controls="day-panel"`.
  - Quiz dialog uses native `<dialog>` with `aria-labelledby="lesson-quiz-title"`.
  - In-progress placement quiz uses `role="progressbar"` with `aria-valuenow`, `aria-valuemin="1"`, `aria-valuemax="10"`.
- **Keyboard Traps**: Modals properly trap focus, and `Escape` closes dialogs cleanly without losing data.

### 10.2 Responsive Viewports
- **Desktop (1200px+)**: Multi-column layouts; sticky outline sidebar; side-by-side placement results.
- **Tablet (768px – 1024px)**: Single column with sidebar collapsing below video or into expandable drawers; horizontally scrollable day tabs.
- **Mobile (<768px)**:
  - 100% width edge-to-edge player frame.
  - Touch targets minimum `44px × 44px`.
  - Horizontally swipeable day tabs strip.
  - Bottom-docked action bar for primary next/prev buttons.

---

## 11. Implementation Plan & Verification Guardrails

### 11.1 File Edit Scope for `@frontend-impl`
1. `public/tokens.css`: Verify all learning tokens, theater mode variables, and ticket stub colors are present.
2. `public/styles.css`: Implement updated CSS rules for `.course-hero-card`, `.lesson-workspace`, `.is-theater`, `.quiz-dialog`, and `.placement-result-grid`.
3. `public/app.js`: Update `coursePage()`, `lessonPage()`, `placementPage()`, `lessonRows()`, `bindInteractions()` for quiz replay docking and theater toggle.

### 11.2 Verification Checklist
- [ ] `node -c public/app.js` passes with zero syntax errors.
- [ ] Route `/courses/:slug` loads course overview with accurate progress and day tabs.
- [ ] Route `/courses/:slug/:lessonNumber` loads player, timecode notes, and outline sidebar.
- [ ] Theater mode toggles smoothly without breaking YouTube playback.
- [ ] Video playback triggers 30s watch sync and 80% completion accurately.
- [ ] Quiz submission evaluates answers correctly; replay button docks quiz and seeks YouTube player.
- [ ] Placement test route `/build/:slug/test` operates cleanly from questions to personalized results.
- [ ] Applying placement test recalculates curriculum and redirects to first lesson.
- [ ] `graphify update .` executes cleanly after code changes.
