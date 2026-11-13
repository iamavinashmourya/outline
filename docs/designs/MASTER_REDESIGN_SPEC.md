# CourseIt Master Product & UX Redesign Specification (v2.0)

**Document**: `docs/designs/MASTER_REDESIGN_SPEC.md`  
**Status**: APPROVED ARCHITECTURE & HANDOFF READY  
**Lead Author**: `@ux-architect` (Worker 1 — Product & UX Architecture)  
**Target Consumers**: `@design-system`, `@shell-dashboard`, `@learning-exp`, `@admin-instructor`, `@responsive-mobile`, `@a11y-quality`, `@frontend-impl`, `@coordinator`  
**Date**: November 2026  
**System Architecture**: Single Page Application (Vanilla ES Modules / Virtual DOM-free reactive pipeline / Node.js HTTP server)

---

## 1. Executive Summary & Vision: The Alpine Sanctuary 2.0

### 1.1 Product Philosophy & Aesthetic Intent
CourseIt is a calm, distraction-free **Alpine Study Sanctuary** that transforms unstructured YouTube video playlists into structured, tactile, and completed curricula. Unlike generic SaaS applications characterized by aggressive purple gradients, artificial AI sparkles, and cookie-cutter dashboard cards, CourseIt embodies **intentional craftsmanship, tactile paper metaphors, and optical typography**:
- **Tactile Parchment & Pine**: Warm ivory parchment in day mode; nocturnal obsidian pine under study lamp light.
- **Perforated Ticket Stubs & Physicality**: Learning progress, streak counters, and syllabus passes feel like physical transit and study passes with perforated punch-out notches.
- **Editorial Typography**: Elegant serif display typography (`Fraunces` / `Newsreader`) coupled with crisp, hyper-legible geometric interface body (`Plus Jakarta Sans`) and engineering monospace for timestamps and metrics (`IBM Plex Mono`).
- **Focus & Sanctuary Over Clutter**: No irrelevant ads, no YouTube recommended video rabbit holes, no synthetic gamification bloat. Every pixel serves the learner's comprehension and momentum.

### 1.2 The Master Redesign Imperative
The initial implementation demonstrated the core value proposition (playlist-to-course generation, placement testing, timestamped notes, and video tracking). However, organic growth resulted in architectural drift:
1. **Shell Dissonance**: Public pages feature a floating pill header while internal workspaces feature a rigid sidebar, leading to abrupt structural leaps between `/community` and `/dashboard`.
2. **The 3-Column Squeeze**: The Lesson workspace forces a full 264px outer app sidebar, a video center, and a 320px course outline drawer simultaneously, squishing the video player into unusable dimensions on standard laptops.
3. **Hardcoded Data Bugs**: In `activeLearningDashboard`, placeholder copy (*"13 lessons left in Day 1."*) and mocked stats (*41 lessons this week*) override real user progress data.
4. **Navigation Traps**: Hardcoded back-links (`/my-courses`), missing breadcrumbs, and isolated diagnostic flows leave learners disoriented.
5. **Mobile Neglect**: On handheld devices, the sidebar becomes an intrusive vertical stack, obscuring the primary learning workspace with no bottom navigation bar.

This Master Specification unifies every route, screen, component, and interaction into a cohesive, production-ready system.

---

## 2. Complete Route & Surface Architecture

CourseIt operates on an expressive SPA router (`public/app.js`) backed by Node.js session routing (`server.mjs`). Below is the comprehensive matrix of all application surfaces:

| Route Pattern | Surface Name | Access Role | Shell Wrapper | Data Dependencies | Primary User Action |
|---|---|---|---|---|---|
| `/` | **Landing Showcase** | Public / Guest | Floating Pill Header + Footer | `GET /api/courses` | Discover value prop, test demo speed slider, click "Start learning" |
| `/pricing` | **Free Access & Limits** | Public | Floating Pill Header + Footer | `GET /api/config` | Review rate limits (build hours, monthly quotas), read FAQ |
| `/login` | **Authentication Gateway** | Public / Guest | Floating Pill Header + Footer | `GET /api/config` | OAuth (Google, GitHub, X), Demo Learner login |
| `/dashboard` | **Learner Sanctuary Hub** | Protected (Auth) | `appShell()` (Internal Workspace) | `GET /api/dashboard`, `GET /api/courses` | Resume active course, review streak, daily pace check, quick build |
| `/my-courses` | **Learner Course Shelf** | Protected (Auth) | `appShell()` (Internal Workspace) | `GET /api/dashboard` | Browse enrolled and built courses, filter by completion |
| `/courses/:slug` | **Course Overview & Syllabus** | Hybrid (Public/Auth) | `appShell()` (if auth) / Header+Footer (guest) | `GET /api/courses`, `/api/courses/:slug` | Inspect syllabus, adjust daily pace, take placement test, enroll, share |
| `/courses/:slug/lessons/:num` | **Lesson Player Studio** | Protected (Enrolled) | Distraction-Free Theater Shell | `GET /api/courses/:slug/lessons/:num`, notes | Watch video, take moment-pinned notes, take quiz, advance lesson |
| `/build/:slug/test` | **Diagnostic Placement** | Protected (Enrolled) | Minimal Focused Test Shell | `GET /api/courses/:slug/placement-tests` | Answer 10 diagnostic questions, view time-saved, apply pruned plan |
| `/build/:slug` | **Build Onboarding** | Protected (Owner) | `appShell()` | `GET /api/courses/:slug` | Step 1 review, opt into placement diagnostic or start lesson 1 |
| `/new` | **Course Creation Studio** | Protected (Auth) | `appShell()` | `POST /api/courses`, live job polling | Paste YouTube link, set title/creator/pace, monitor generation |
| `/inbox` | **Activity Ledger & Studio** | Protected (Auth) | `appShell()` | `GET /api/inbox` (live polling) | Monitor active transcript jobs, filter statuses, 1-click retry failed |
| `/community` | **The Commons Catalog** | Hybrid (Public/Auth) | `appShell()` (if auth) / Header+Footer (guest) | `GET /api/courses`, `GET /api/community/roadmaps` | Topic filter (Python, Backend, Web), search, enroll in course/roadmap |
| `/roadmaps` | **Roadmaps Index** | Protected (Auth) | `appShell()` | `GET /api/dashboard` | View created roadmaps, following roadmaps, create new roadmap |
| `/roadmaps/:id` | **Roadmap Pathway Editor** | Hybrid (Public/Auth) | `appShell()` (if auth) / Header+Footer (guest) | `GET /api/roadmaps/:id` | Organize multi-course stages, reorder, enroll, share with community |
| `/notes` | **Global Study Repository**| Protected (Auth) | `appShell()` | `GET /api/notes` | Search notes across all courses, jump to video timestamp, delete notes |
| `/settings` | **Pace & Account Control** | Protected (Auth) | `appShell()` | `GET /api/dashboard`, `PUT /api/account` | Calibrate daily minutes (30-120m), verify email, inspect limits, export/delete |
| `/about`, `/privacy`, `/terms`| **Legal & Policies** | Public | Floating Pill Header + Footer | `GET /api/config` | Read policies, support email contact |
| `*` (any invalid) | **404 Not Found** | Public / Hybrid | Adaptive Shell | None | Friendly return to Dashboard or Home |

---

## 3. Persona & Role-Based Access Control (RBAC) Matrix

| Permission / Capability | Anonymous Guest | Enrolled Learner | Course Creator / Owner | Roadmap Curator | System Operator |
|---|:---:|:---:|:---:|:---:|:---:|
| Browse Landing, Pricing, Legal | âœ… | âœ… | âœ… | âœ… | âœ… |
| Explore Community Courses & Roadmaps | âœ… (Preview only) | âœ… | âœ… | âœ… | âœ… |
| Preview Public Course Overview | âœ… | âœ… | âœ… | âœ… | âœ… |
| Access Full Lesson Player & Video | â Œ (Redirects to Login) | âœ… | âœ… | âœ… | âœ… |
| Create Notes Pinned to Video Moments | â Œ | âœ… | âœ… | âœ… | âœ… |
| Submit Lesson Quizzes & Track Score | â Œ | âœ… | âœ… | âœ… | âœ… |
| Take Course Placement Diagnostic | â Œ | âœ… | âœ… | âœ… | âœ… |
| Build New Course from YouTube Link | â Œ (Redirects to Login) | âœ… | âœ… | âœ… | âœ… |
| Toggle Course Visibility (Public/Private)| â Œ | â Œ | âœ… | â Œ | âœ… |
| Publish/Remove Course from Community | â Œ | â Œ | âœ… | â Œ | âœ… |
| Edit Roadmap Stages & Curriculum | â Œ | â Œ | â Œ | âœ… | âœ… |
| Calibrate Global Study Pace (min/day) | â Œ | âœ… | âœ… | âœ… | âœ… |
| Export Complete Account Data (JSON) | â Œ | âœ… | âœ… | âœ… | âœ… |
| Access Diagnostics / Provider Health | â Œ | â Œ | â Œ | â Œ | âœ… (`/settings`) |

---

## 4. End-to-End User Journeys & State Transitions

### 4.1 Journey 1: Guest Discovery to Active Learner
```mermaid
flowchart TD
    A["Guest Lands on /"] --> B["Explores Tour Showcase & Speed Slider"]
    B --> C["Browses Starter Courses or /community"]
    C --> D["Clicks Course Preview (/courses/:slug)"]
    D --> E["Clicks 'Enroll in Course' or 'Lesson 1'"]
    E --> F["Routed to /login?callbackUrl=/courses/:slug"]
    F --> G["Authenticates via OAuth or Demo"]
    G --> H["Session Initialized & Auto-Enrolled"]
    H --> I["Landed on /dashboard with Active Hero Banner"]
    I --> J["Launches /courses/:slug/lessons/1"]
```

### 4.2 Journey 2: Raw YouTube Link to Tailored Course Pass
```mermaid
flowchart TD
    A["Learner on /dashboard or /new"] --> B["Pastes YouTube Video or Playlist Link"]
    B --> C["Sets Target Daily Study Time (e.g. 45 min)"]
    C --> D["Clicks 'Build My Course'"]
    D --> E["Job Dispatched: Queued -> Extracting -> Synthesizing"]
    E --> F["Live Status in /inbox or /new Build Modal"]
    F --> G["Job Completes -> Navigates to /build/:slug"]
    G --> H{"Opt to take Placement Test?"}
    H -- "Yes" --> I["Navigates to /build/:slug/test"]
    H -- "No" --> J["Starts Lesson 1 (/courses/:slug/lessons/1)"]
    I --> K["Answers 10 Rapid Diagnostic Questions"]
    K --> L["Diagnostic Computes Known vs To-Learn Topics"]
    L --> M["Fast-Track Plan Displayed: 6h down to 2h40m"]
    M --> N["Clicks 'Apply This Plan' -> Pruned Syllabus Saved"]
```

### 4.3 Journey 3: The Daily Study Pass & Active Recall Loop
```mermaid
flowchart LR
    A["Open Dashboard"] --> B["Click 'Continue Lesson X'"]
    B --> C["Enter Theater Mode Workspace"]
    C --> D["Watch Video with Auto-Progress Tracking"]
    D --> E["Pin Timestamped Note at Video Key Moment"]
    E --> F["Trigger 'Knowledge Check' Quiz Dialog"]
    F --> G{"Answers Correct?"}
    G -- "Wrong" --> H["One-Click Jump to Timestamp Explaining Concept"]
    G -- "Right" --> I["Mark Lesson Completed & Update Streak"]
    I --> J["Advance to Lesson X+1 or Finish Day Pass"]
```

---

## 5. Architectural UX Flaws & Friction Audit

A rigorous screen-by-screen audit of the existing codebase revealed several critical friction points that must be rectified:

### 5.1 Application Shell & Layout Friction
1. **The Competing Double Sidebar**: In `lessonPage()`, the standard `appShell()` is rendered around the lesson stage. This places the 264px primary app sidebar on the left and the 320px course outline drawer on the right, squeezing the 16:9 YouTube video player into a cramped box on screens under 1440px width.
   - *Fix*: The lesson workspace must operate in **Focused Theater Mode**, where the outer app sidebar is automatically hidden or collapsed into an ultra-thin 56px icon rail with a quick-return back button to the course overview.
2. **Disjointed Header Paradigms**: Public pages (`/`, `/pricing`, `/community` for guests) render `floating-pill-header`, while authenticated pages render `appSidebar`. When an authenticated user visits `/community`, they are placed inside `appShell`, but the layout padding and mountain canopy clip awkwardly against the sidebar.
   - *Fix*: Unify the canvas margins and provide consistent elevation tokens across public and authenticated shells.
3. **Hardcoded Mock Text in `activeLearningDashboard`**:
   - `line 475`: `const title = finished ? "Course completed!" : "13 lessons left in Day 1.";` (Hardcoded string regardless of true course contents!).
   - `line 491`: `(Number(stats.lessonsThisWeek) || 41)` (Hardcoded `41` fallback for lessons this week!).
   - *Fix*: Bind directly to real computed metrics: calculate remaining lessons in the current day pass from `course.lessonsByDay[currentDay]` and use `0` as truthful fallback for weekly lessons.
4. **Hardcoded Back Navigation**:
   - Course overview features: `<a class="course-back-link" href="/my-courses">Back to courses</a>`. If a user entered from `/community`, `/dashboard`, or a Roadmap, clicking this forcefully kicks them to `/my-courses`.
   - *Fix*: Implement context-aware breadcrumb navigation (`Origin -> Course Title -> Lesson Number`).

### 5.2 Navigation & Routing Disconnects
1. **Broken Profile & Settings Flyout**: The user profile widget in the sidebar has a simple `<div class="sidebar-profile-menu" hidden>` toggled by inline class manipulation. It lacks keyboard navigation (ESC key to dismiss), click-outside detection, and ARIA attributes (`aria-haspopup="menu"`, `aria-expanded`).
2. **Missing Search & Command Navigation**: Learners cannot quickly search across their courses, roadmaps, and notes from a unified shortcut (`Cmd+K`).
3. **Mobile Drawer Absence**: When the viewport drops below 768px, `.workspace-shell` turns to `display: block`, pushing the entire sidebar into a massive 400px vertical block before the dashboard content begins.
   - *Fix*: On mobile, replace the static top-stacked sidebar with a **Persistent Bottom Navigation Bar** (`Today`, `Courses`, `Inbox`, `Commons`, `Profile`) and an off-canvas drawer for secondary links.

### 5.3 Learning Experience & Interactive Disconnects
1. **Placement Test Result Disconnect**: After completing `/build/:slug/test`, the summary shows the time saved, but when returning to `/courses/:slug`, the syllabus rows don't visually highlight which lessons were exempted by the diagnostic test.
   - *Fix*: Badge exempted lessons with a perforated moss pill (`âœ“ Tested Out`) in the syllabus outline.
2. **Notes Repository Context Loss**: On `/notes`, notes from all courses are listed together in a single flat list without course grouping, search, or filtering.
   - *Fix*: Group notes by course and stage, with 1-click video timestamp jump.
3. **Roadmap Course Addition Friction**: In the Roadmap Editor, adding a course currently requires typing/pasting a raw YouTube URL. If a user already built or enrolled in 5 courses, they cannot select them from a dropdown or picker.
   - *Fix*: Provide a dual-mode course selector: *"Choose from your courses"* or *"Paste new URL"*.

---

## 6. Master Application Shell & Navigation Architecture

### 6.1 Dual-Shell System
The redesign maintains two complementary shell modes, both bound to the unified design tokens:

#### A. Public Sanctuary Shell (Guest & Marketing)
- **Top Navigation**: Floating frosted glass pill (`backdrop-filter: blur(16px)`, border `1px solid var(--color-rule)`). Contains CourseIt insignia, anchor links (`Features`, `Tour`, `Courses`, `Pricing`), theme toggle, and primary CTA (`Start learning` or `Dashboard`).
- **Footer**: Three-column structured footer with Product, Company, Legal, and creator attribution notice (*"Videos play in YouTube's own player. Creators keep their views."*).

#### B. Internal Workspace Shell (`appShell`)
Used for all authenticated learner workflows:
```
+----------------------------------------------------------------------------------------------------+
| SIDEBAR (240px desktop / 64px collapsed) | TOP UTILITY BAR (Breadcrumb, Pace, Notifications, Theme)|
| - Brand & Collapse Toggle                +---------------------------------------------------------+
| - [+ New Course] Action Button           | MAIN CANVAS (minmax(0, 1fr))                            |
| - Navigation:                            |                                                         |
|     * Today (/dashboard)                 |   [Context-Specific Screen Content]                     |
|     * My courses (/my-courses)           |                                                         |
|     * Roadmaps (/roadmaps)               |                                                         |
|     * Notes (/notes)                     |                                                         |
|     * Inbox (/inbox) [Live Beacon]       |                                                         |
| - Recents Shelf (Last 3 active passes)   |                                                         |
| - Quota Card (Hours remaining)           |                                                         |
| - Explore: Community (/community)        |                                                         |
| - User Profile & Settings Trigger        |                                                         |
+----------------------------------------------------------------------------------------------------+
| MOBILE (<768px): Persistent Bottom Navigation Bar [ Today | Courses | Inbox | Commons | Settings ]  |
+----------------------------------------------------------------------------------------------------+
```

### 6.2 Focused Theater Mode (Lesson Workspace)
When navigating to `/courses/:slug/lessons/:num`:
1. The global application shell automatically transitions into **Theater Mode**.
2. The outer sidebar collapses into a minimal icon rail or is replaced with a **Dedicated Course Header Bar**:
   - Left: `[â†  Exit to Course Overview]` + Course Title breadcrumb.
   - Center: Current Day pass indicator (`Day 1: Lesson 3 of 8`).
   - Right: Daily pace tracker, Notes toggle, and Completion checkmark button.
3. The main workspace expands to 100% available viewport width:
   - **Left Column (Primary Stage - 68%)**: 16:9 responsive YouTube Player, followed by formatted Markdown Study Notes and Knowledge Check Quiz Dialog.
   - **Right Column (Study Rail - 32%)**: Day tabs, current day syllabus outline rows, and Study Tools (Timestamped Notes drawer, Flashcards, Retake Diagnostic).

---

## 7. Screen-by-Screen Redesign Specifications

### 7.1 Landing Page (`/`)
- **Hero Canopy**: Layered vector mountain horizon (`heroLandscapeSvg()`) with alpine peaks, evergreen pines, and soft ivory atmospheric mist.
- **Copy & Headline**: *"Turn any YouTube playlist into a course you actually finish."* (Emphasizing completion over mere bookmarking).
- **Interactive Tour Showcase**:
  - Live strikethrough demo: `6h 02m` struck through, transitioning to `2h 40m` with perforated known/to-learn badges.
  - Interactive Daily Pace Slider: `30 min`, `60 min`, `90 min`, `120 min`, dynamically updating projected completion dates.
- **Starter Curriculum Shelf**: Pre-seeded high-quality courses (Python for AI, Docker & System Design, Full-Stack Foundations).

### 7.2 Dashboard (`/dashboard`)
- **First-Time State (0 Started Courses)**:
  - Welcome banner with name greeting.
  - Prominent Course Studio URL input bar.
  - Starter shelf with 1-click enroll buttons.
- **Active Learner State (Courses in Progress)**:
  - **Sanctuary Hero Banner**: Panoramic mountain artwork backdrop, current study date, personal greeting (*"Good morning, Alex"*), accurate count of remaining lessons in today's study pass, and high-contrast primary CTA (*"Continue Lesson 4 â†’"*).
  - **Perforated Ticket Stat Strip**:
    1. `âš¡ STREAK`: Active day counter with encouraging streak preservation notice.
    2. `LESSONS THIS WEEK`: Verified database count of lessons finished in the past 7 days.
    3. `QUIZ ACCURACY`: Cumulative quiz score percentage with total questions answered.
    4. `WATCH TIME`: Formatted total hours and minutes consumed this week.
  - **Quick Build Bar**: One-line YouTube link input for instant course generation without leaving the dashboard.
  - **Course Shelf ("My Courses")**: Grid of active course cards with 16:9 thumbnails, creator attribution, and progress bars.

### 7.3 Course Overview & Syllabus (`/courses/:slug`)
- **Course Canopy**: High-resolution thumbnail preview, creator byline, duration badge, total lesson count, and community sharing pill.
- **Action Header**:
  - Primary button: *"Continue Learning"* (if enrolled) or *"Enroll in Course"* (if guest/preview).
  - Secondary buttons: *"Take Diagnostic Test"*, *"Add to Roadmap"*, *"Share Course"*.
- **The Study Plan Canvas**:
  - Daily pace selector: Allows recalibrating course between 30, 60, 90, 120 min/day, instantly re-rendering the day schedule.
  - Interactive Day Tabs: `Day 1`, `Day 2`, `Day 3`... with checkmark badges for completed days.
  - Syllabus Rows:
    * Lesson index and status indicator (Completed, Current, Locked, Tested Out).
    * Video duration and key concept bullets.
    * One-click start/resume button.
- **Further Reading Drawer**: Curated external documentation and references generated by AI.

### 7.4 Lesson Player Studio (`/courses/:slug/lessons/:num`)
- **Theater Stage**: Crisp YouTube embed with zero distraction elements, bound to YouTube IFrame API.
- **Interactive Study Tabs**:
  1. `Study Notes`: Comprehensive, beautifully formatted markdown notes synthesized from the transcript, with key terms and code blocks.
  2. `My Notes`: Real-time note taker. Typing and pressing Enter creates a note pinned to `currentVideoTime`, rendering a clickable timestamp button (`04:12`) that instantly seeks the video.
  3. `Knowledge Check`: 2-4 question active recall quiz. Selecting wrong answers highlights the timestamp where the instructor explained the answer, with a 1-click replay button.
- **Sticky Lesson Drawer**: Persistent day navigation, allowing instant jumps between lessons without leaving the player.

### 7.5 Diagnostic Placement Test (`/build/:slug/test`)
- **Test Mode**:
  - Clean, distraction-free questionnaire.
  - 10 concept diagnostic questions with 4 distinct choices + *"I don't know this yet (Skip)"*.
  - Step counter: `Question 4 of 10` with horizontal segmented progress meter.
- **Diagnostic Result Mode**:
  - Hero ticket stub showing: **"You saved 3 hours 22 minutes!"**
  - Visual breakdown: `6 lessons marked known`, `14 lessons scheduled to learn`.
  - Recalculated timeline: *"Finish in 3 days instead of 7 days at your 60 min/day pace"*.
  - Action buttons: `[Apply This Accelerated Plan]` or `[Keep Full Syllabus]`.

### 7.6 Course Studio (`/new`)
- **Alpine Studio Hero**: Frosted glass card with clear instructions and privacy guarantee (*"Private by default. Share with Community whenever you choose"*).
- **Ergonomic Studio Form**:
  - High-visibility URL input accepting single videos or full playlists.
  - Expandable study settings: Custom title, creator name, daily pace override, placement test opt-in.
  - Quick starter chips for instant testing.
- **Live Pipeline Monitor**: When submitted, displays real-time step execution:
  1. Parsing playlist metadata & video duration.
  2. Extracting accurate English captions/transcripts.
  3. Synthesizing modular lessons & syllabus structure.
  4. Formulating active recall quizzes & key concepts.
  5. Generating diagnostic placement questions.

### 7.7 Activity Ledger & Inbox (`/inbox`)
- **Metric Strip**: `Total Builds`, `In Progress`, `Ready to Learn`, `Failed`.
- **Status Filter Tabs**: `All Activity`, `In Progress`, `Completed`, `Needs Attention`.
- **Ledger Cards**:
  - Live beacon for running jobs with current step name and progress bar.
  - Completed builds with relative timestamps and *"Study Now â†’"* button.
  - Failed builds with error explanations and a 1-click *"Retry in Studio"* button.
- **Expandable Step Timeline**: `<details>` drawer showing granular timestamped execution steps, preserved across live polling cycles.

### 7.8 The Commons / Community Catalog (`/community`)
- **Dual Audience Adaptation**: Seamlessly renders inside `appShell` for authenticated members or in the public floating-pill layout for guests.
- **Topic Navigation Strip**: Quick filter chips (*All*, *Python & AI*, *Backend & Systems*, *Web & Frontend*, *Foundations*).
- **Tokenized Search Bar**: Real-time filtering matching course titles, topics, and instructor names.
- **Community Cards**:
  - **Course Card**: 16:9 thumbnail, duration and lesson badges, creator attribution, learner count ticket stub, and preview/enroll button.
  - **Roadmap Card**: 4-thumbnail stage collage, stage count badge, follower count, and personal progress bar for enrolled members.

### 7.9 Roadmaps & Pathway Editor (`/roadmaps` & `/roadmaps/:id`)
- **Roadmap Overview (`/roadmaps`)**: List of learner-created roadmaps and followed community roadmaps, with progress bars and stage counts.
- **Roadmap Detail & Stage Editor (`/roadmaps/:id`)**:
  - Stage hierarchy: Stage 1 (Foundations), Stage 2 (Core Frameworks), Stage 3 (Advanced Systems).
  - Add courses to stage: From existing enrolled courses or via new YouTube URL.
  - Drag-and-drop or push-button stage reordering.
  - Community publishing toggle: One click to share roadmap with The Commons.

### 7.10 Notes Repository (`/notes`)
- Global repository of all notes captured during video lessons.
- Grouped by Course and Lesson.
- Interactive timestamp buttons that jump straight to that lesson and video second.
- Markdown export button for importing notes into Obsidian, Notion, or Logseq.

### 7.11 Settings & Pace Calibration (`/settings`)
- **Daily Pace Calibration**: Visual radio selectors for `30`, `60`, `90`, `120` minutes, or custom numeric input (5 to 480 min/day). Changes immediately recalculate day plans across all enrolled courses.
- **Account & Email Verification**: Status badge for verified email, resend verification button.
- **Quota & Usage Counters**: Exact tracker of monthly video hours used, course limits, and renewal dates.
- **Operator Diagnostics**: Relocated server health status (YouTube API, NVIDIA Nemotron, Tavily search) safely isolated from normal learners.
- **Data Sovereignty**: 1-click *"Export Account Data (JSON)"* and permanent account deletion dialog with confirmation survey.

---

## 8. Master Visual Design Directives (Handoff to `@design-system`)

Worker 2 (`@design-system`) must implement the complete design system in `public/tokens.css` and `docs/designs/DESIGN_SYSTEM_TOKENS.md` aligned with these architectural directives:

1. **Color Tokens (OKLCH Native)**:
   - `--canvas-bg`: Parchment `oklch(98% 0.012 85)` (light) / Nocturnal pine `oklch(18% 0.02 145)` (dark).
   - `--surface-paper`: `oklch(100% 0 0)` (light) / `oklch(22% 0.025 145)` (dark).
   - `--surface-glass`: Semi-transparent with `18px` backdrop blur.
   - `--brand-primary`: Forest olive spruce `oklch(43% 0.115 135)` (light) / Meadow moss `oklch(74% 0.15 130)` (dark).
   - `--ticket-accent`: Warm moss lichen with physical perforated punch-out borders.
   - `--status-alert`: Soft sunset terracotta `oklch(92% 0.04 55)` for study alerts and failed jobs.
   - `--text-ink`: Deep pine charcoal `oklch(20% 0.025 140)` with warm slate-moss secondary copy.
2. **Typography System**:
   - Display/Titles: `Fraunces` / `Newsreader` (optical size editorial serif).
   - UI/Body: `Plus Jakarta Sans` (crisp grotesque, font weights 400, 500, 600).
   - Numbers/Cadence: `IBM Plex Mono` (calibrated tabular figures for timestamps and pace math).
3. **Component Primitives Required**:
   - `Button`: Primary (spruce/moss), Quiet (subtle ghost), Secondary (outline), Danger (terracotta).
   - `Input/Select`: Form control tokens with distinct alpine focus rings (`box-shadow: 0 0 0 3px var(--color-focus-ring)`).
   - `TicketCard`: Tactile card with rounded punch notches on left/right edges for metric strips.
   - `StatusBadge`: Pill indicators for Known, To-learn, Queued, Transforming, Ready, and Failed.
   - `ModalDialog`: Native HTML `<dialog>` styling with backdrop blur and keyboard trap.

---

## 9. Mobile & Responsive UX Directives (Handoff to `@responsive-mobile`)

Worker 6 (`@responsive-mobile`) must adhere to these responsive architectural constraints:
1. **Breakpoints**:
   - Desktop Wide: `> 1280px` (Full sidebar 240px + multi-column grid).
   - Laptop / Standard: `1024px - 1280px` (Auto-collapsed 64px icon rail on lesson pages).
   - Tablet: `768px - 1023px` (Collapsible off-canvas drawer).
   - Mobile: `< 768px` (Persistent bottom tab bar + stacked single-column feeds).
2. **Touch Targets**: All interactive elements (day tabs, quiz options, note timestamp triggers, play buttons) must guarantee a minimum touch footprint of `44x44px`.
3. **Zero Horizontal Overflow**: All tables, code blocks, topic chips, and ticket strips must wrap or scroll within controlled horizontal containers (`overflow-x: auto; -webkit-overflow-scrolling: touch`).

---

## 10. Accessibility (a11y) & Quality Directives (Handoff to `@a11y-quality`)

Worker 7 (`@a11y-quality`) must guarantee WCAG 2.1 AA compliance:
1. **Semantic Landmarks**: Every rendered screen must have `<main id="main">`, `<header>`, `<aside>`, and `<nav aria-label="...">`.
2. **Focus Management**:
   - Visible, high-contrast focus rings on all interactive elements (`:focus-visible`).
   - Modal dialogs must trap focus upon open and restore focus to the trigger upon dismissal.
3. **Live Regions & Screen Readers**:
   - Async build jobs in `/inbox` and `/new` must use `aria-live="polite"`.
   - Quiz feedback and error banners must have `role="alert"`.
4. **Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` by removing transform animations while preserving state color feedback.

---

## 11. Backend & Data Compatibility Guardrails (Handoff to `@backend-audit` & `@frontend-impl`)

1. **State Preservation**: The frontend state store (`state` in `public/app.js`) must preserve its canonical contracts: `state.session`, `state.dashboard`, `state.inbox`, `state.lesson`, `state.notes`, `state.placement`.
2. **API Endpoint Zero-Breakage**:
   - `GET /api/session`, `POST /api/auth/demo`, `POST /api/auth/logout`.
   - `GET /api/courses`, `POST /api/courses`, `GET /api/courses/:slug`.
   - `POST /api/courses/:slug/enroll`, `PUT /api/courses/:slug/plan`.
   - `GET /api/courses/:slug/lessons/:num`, `POST /api/courses/:slug/lessons/:num/notes`.
   - `POST /api/progress`, `POST /api/courses/:slug/lessons/:num/quiz-attempts`.
   - `GET /api/inbox`, `GET /api/dashboard`, `GET /api/community/roadmaps`.
3. **No Unsanctioned Client Dependencies**: Keep the application purely client-side modern vanilla JS (no React, no bundler dependency, zero build step required). All templates remain pure, highly maintainable ES modules.

---

## 12. Swarm Execution Plan & Worker Assignments

To implement this Master Specification without conflicts:
1. **Worker 1 (`@ux-architect`)**: Deliver this specification and alert `@design-system` and `@coordinator`. âœ…
2. **Worker 2 (`@design-system`)**: Formulate `docs/designs/DESIGN_SYSTEM_TOKENS.md` and upgrade `public/tokens.css`.
3. **Worker 3 (`@shell-dashboard`)**: Author `docs/designs/SHELL_AND_DASHBOARD_SPEC.md` covering the unified header/sidebar and active dashboard.
4. **Worker 4 (`@learning-exp`)**: Author `docs/designs/LEARNING_EXPERIENCE_SPEC.md` detailing the theater mode lesson player, notes, quiz modal, and diagnostic test.
5. **Worker 5 (`@admin-instructor`)**: Author `docs/designs/ADMIN_AND_STUDIO_SPEC.md` covering Studio `/new`, Inbox `/inbox`, Roadmap editor, and Settings.
6. **Worker 6 (`@responsive-mobile`)**: Author `docs/designs/RESPONSIVE_SPEC.md` detailing mobile drawers and touch ergonomics.
7. **Worker 7 (`@a11y-quality`)**: Author `docs/designs/A11Y_QUALITY_SPEC.md` auditing ARIA, keyboard traps, and contrast.
8. **Worker 8 (`@frontend-impl`)**: Implement the unified specs sequentially into `public/tokens.css`, `public/styles.css`, and `public/app.js`.
9. **Worker 10 (`@qa-regression`)**: Run functional and syntax verification.
10. **Worker 11 (`@design-critic`)**: Hostile design critique.
11. **Worker 12 (`@final-verifier`)**: Final sign-off.
