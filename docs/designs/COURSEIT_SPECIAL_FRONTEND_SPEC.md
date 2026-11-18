# Architecture & Design Specification: CourseIt Special Bespoke Frontend Overhaul with Stageshow Interactive UI

**Document Status**: Approved EGM Specification (Post-Goldfish Resolution)  
**Date**: November 18, 2026  
**Auditors & Authors**: Elephant (Lead Architect), `egm-design`, `egm-implementation-readiness`  
**Target Systems**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `scripts/test_runner.mjs`  
**Core Benchmark**: Native CourseIt Alpine Sanctuary Design System & Bespoke CourseIt Stageshow Engines (`.agents/skills/stageshow/examples/courseit-*`)  
**Resolution Document**: `docs/designs/COURSEIT_SPECIAL_FRONTEND_RESOLUTION.md`  
**User Request**: *"redesign not liked I want special design based on my application and for my frontend site"*

---

## 1. Executive Summary & Design Philosophy

### 1.1 Why the Generic External Redesign Failed
The previous proposal attempted to clone an external API search service (Tavily), introducing terminal code tabs (cURL, Python SDK, JSON schemas), neon cyberpunk palettes, and generic developer-search copy.

CourseIt is not a developer API search engine. **CourseIt is an autonomous video-to-mastery university companion** designed to solve a universal human frustration:
> *People save 6-hour, 12-hour, or 20-hour YouTube video tutorials to "Watch Later" or playlists, but almost never finish them.*

CourseIt transforms those passive, overwhelming videos into **structured, distraction-free daily lessons with AI study notes, adaptive diagnostic skips, and interactive timestamp-replay quizzes that learners actually complete.**

### 1.2 The Bespoke Design System: Alpine Sanctuary Editorial
The frontend redesign must celebrate CourseIt's authentic, premium identity:
- **Canvas & Surface**: Warm, tactile alabaster paper (`--color-paper: #fcfbf7` / `#f5f3ec`) in light mode; deep warm graphite (`#121110`) with specular warm amber in dark mode.
- **Brand Accent**: Vermilion / Terracotta primary accent (`--color-accent: #c2410c` / `oklch(55% 0.18 42)`), communicating intellectual focus, warmth, and craftsmanship.
- **Typography**: High-contrast literary editorial serif (`--font-display: "Newsreader", "Fraunces", Georgia, serif`) for commanding headlines, paired with crisp Plus Jakarta Sans (`--font-body`) for UI clarity.
- **Tactile Depth**: Frosted glassmorphism (`backdrop-filter: blur(18px)`), crisp hairline rules (`1px solid var(--color-rule)`), subtle warm drop shadows, and pill badge accents.

---

## 2. Page Structure & Component Decomposition

The special CourseIt frontend consists of 7 deeply integrated, application-specific sections:

```
+---------------------------------------------------------------------------------------------------+
| 1. HERO & INTERACTIVE COURSE BUILDER LAUNCHER                                                     |
|    - Kicker: "⚡ AUTONOMOUS CURRICULUM ENGINE · POWERED BY NEMOTRON 120B"                         |
|    - Editorial Headline: "Turn any YouTube video into a course you actually finish."              |
|    - Subtitle: "Paste a link. Get lessons, study notes, diagnostic skips, and a daily pace."     |
|    - Tactile Course Builder Card:                                                                 |
|      * Mode pills: [⚡ Full Course] [🎯 Diagnostic Skip] [⏱️ Daily Paced]                         |
|      * Input: [ Paste YouTube playlist or video URL... ] + [ Build My Course → ]                 |
|      * Instant Starter Links: [Complete Python 3] · [React Deep Dive] · [Docker & K8s]           |
+---------------------------------------------------------------------------------------------------+
| 2. THE STAGESHOW INTERACTIVE SHOWCASE TRIAD                                                       |
|    Experience CourseIt's three authentic superpowers in interactive miniature UI:                |
|    - Tab 1: "Adaptive Placement Test" (Diagnostic Skip: 6h 02m -> 2h 40m)                         |
|    - Tab 2: "Bounded Distraction-Free Player" (Translucent controls, zero YouTube ads/sidebar)     |
|    - Tab 3: "Timestamp Replay Quiz" ("Miss one, jump straight to 3:12 explaining it")             |
+---------------------------------------------------------------------------------------------------+
| 3. TACTILE DAILY PACE & STREAK SIMULATOR                                                          |
|    - Interactive minutes-per-day selector: [30 min] [60 min] [90 min] [120 min]                   |
|    - Dynamic rolling calendar projection: "A 6-hour curriculum finishes in 4 days with 5d streak!"|
+---------------------------------------------------------------------------------------------------+
| 4. THE 4 PILLARS OF COURSEIT BENTO GRID                                                           |
|    - Card 1 (Span 7): Bounded Video Player (No rabbit holes, zero ads, synchronized AI notes)     |
|    - Card 2 (Span 5): Miss One, Replay the Moment (Instant video jump on incorrect quiz answers)  |
|    - Card 3 (Span 5): Adaptive Diagnostic Testing (Skip basics you already know, save 50%+ time)  |
|    - Card 4 (Span 7): 100% Local-First Sovereignty (Local SQLite, offline roadmaps, zero ads)     |
+---------------------------------------------------------------------------------------------------+
| 5. STARTER CURRICULUM CATALOG (FILTERABLE)                                                        |
|    - Category filter pills: [All Curriculums] [Programming & AI] [Web & Frontend] [DevOps]       |
|    - Editorial cards with duration, lesson count, difficulty badge, and "Start Course" CTA       |
+---------------------------------------------------------------------------------------------------+
| 6. COURSEIT VS PASSIVE YOUTUBE COMPARISON MATRIX                                                  |
|    - High-clarity comparison table: Endless unwatched playlists vs Active CourseIt completion     |
+---------------------------------------------------------------------------------------------------+
| 7. EDITORIAL CLOSING INVITATION HERO                                                              |
|    - "Your next course starts today. Paste a video or playlist and start lesson 1 in seconds."    |
|    - Quick input + [Start Learning Free] button                                                   |
+---------------------------------------------------------------------------------------------------+
```

---

## 3. Detailed Component Specifications

### 3.1 Section 1: Hero & Interactive Course Launcher
- **Kicker**:
  ```html
  <div class="hero-kicker">
    <span class="nemotron-badge">
      <span class="nemotron-dot" aria-hidden="true"></span>
      Autonomous Curriculum Engine · Powered by NVIDIA Nemotron
    </span>
  </div>
  ```
- **Headline** (preserves test runner assertion):
  ```html
  <h1 class="special-hero-title">
    Turn any YouTube video into<br>
    a course you <span class="hero-serif-highlight">actually finish.</span>
  </h1>
  ```
- **Subtitle**:
  "Paste any video or playlist link. CourseIt generates structured lessons, synchronized AI study notes, and diagnostic checkpoint quizzes that adapt to your daily pace."
- **Interactive Course Launcher Card (`.special-launcher-card`)**:
  - Mode selector pills: `[⚡ Full Course]`, `[🎯 Diagnostic Skip]`, `[⏱️ Daily Paced]`.
  - Input field with YouTube icon: `<input id="special-hero-url" type="url" placeholder="Paste YouTube playlist or video URL (e.g. https://youtube.com/playlist?list=...)" required />`
  - Action button: `<button class="button button-primary special-launcher-btn" type="submit"><span>Build My Course</span> →</button>`
  - Starter links: `Complete Python 3 Tutorial`, `React & Next.js`, `Docker & Kubernetes`.

---

### 3.2 Section 2: Stageshow Interactive Showcase Triad (`id="features"`)
Built using the bespoke CourseIt stageshow components (`.agents/skills/stageshow/examples/courseit-*`):
- **Switcher Tabs**:
  `[ 1. Adaptive Placement Test ]` · `[ 2. Bounded Video Player ]` · `[ 3. Timestamp Replay Quiz ]`
- **Showcase View 1: Adaptive Placement Test (`courseit-placement-test`)**:
  - Header: `<del class="tour-strike-time">6h 02m</del> <span class="tour-fast-time">2h 40m for you</span>`
  - Syllabus items with status pills:
    - `JSX basics` → `<span class="status-pill status-known">● Known</span>`
    - `Components & Props` → `<span class="status-pill status-known">● Known</span>`
    - `State with useState` → `<span class="status-pill status-tolearn">● To Learn</span>`
  - Interactive quiz question: *"Which keyword pauses execution until the promise settles?"*
    Clicking `[await]` highlights green, marks it known, and flashes "+45m saved!".
- **Showcase View 2: Bounded Custom Video Player (`courseit-player`)**:
  - Authentic 16:9 lecture window showing code walkthrough.
  - Floating translucent controls bar with frosted glass backdrop blur and auto-hide simulation.
  - Waveform progress bar, format toggle (`[Video]` vs `[Article Study Notes]`), and play/pause toggle.
- **Showcase View 3: Timestamp Replay Checkpoint Quiz (`courseit-quiz`)**:
  - Question: *"Why does the gradient vanish in deep neural networks?"*
  - Incorrect answer option trigger: Clicking option A triggers the signature CourseIt banner:
    `<button class="button button-primary button-small replay-quiz-button" type="button"><span aria-hidden="true">▶</span> Replay 3:12 that explains it</button>`
  - Clicking the replay button animates the player jumping straight to timestamp 3:12!

---

### 3.3 Section 3: Tactile Daily Pace & Streak Simulator
- **Controls Bar**:
  - `Minutes per day`: `[ 30m ]` `[ 60m ]` `[ 90m ]` `[ 120m ]`
- **Dynamic Projection Output**:
  - Live recalculates:
    - 30 min/day → *"4-hour course finished in 8 days · 8-day streak"*
    - 60 min/day → *"4-hour course finished in 4 days · 4-day streak"*
    - 90 min/day → *"4-hour course finished in 3 days · 3-day streak"*
    - 120 min/day → *"4-hour course finished in 2 days · 2-day streak"*

---

### 3.4 Section 4: The 4 Pillars Bento Grid (`id="how-it-works"`)
- **Card 1 (Span 7)**: *Bounded Distraction-Free Player* (Zero ads, no algorithmic rabbit holes, distraction-free focus).
- **Card 2 (Span 5)**: *Miss One, Replay the Exact Moment* (Direct timestamp deep links for every missed quiz question).
- **Card 3 (Span 5)**: *Adaptive Placement Testing* (Skip what you already know, cut curriculum duration in half).
- **Card 4 (Span 7)**: *Zero-Cloud Data Sovereignty* (Local SQLite database, 100% private notes and roadmaps, 1-click JSON export).

---

### 3.5 Section 5: Filterable Starter Catalog (`id="courses"`)
- Filter pills: `[All Curriculums]`, `[Programming & AI]`, `[Web & Frontend]`, `[DevOps & Systems]`.
- Renders the 6 curated courses from `public/courses.json` with duration badges, lesson counts, plan days, and direct enrollment links.

---

### 3.6 Section 6 & 7: Comparison Matrix & Closing Invitation
- **Comparison Table**: CourseIt vs Passive YouTube vs Generic MOOCs.
- **Closing Hero**:
  - Heading: "Your next course starts today."
  - Direct input form + "Start learning free" button.

---

## 4. Technical Implementation & State Architecture

### 4.1 Modifications in `public/app.js`
1. **`homePage()`**: Render the special bespoke CourseIt 7-section layout.
2. **`bindHomeInteractions()`**:
   - Hero launcher submission: Navigates to `/new?url=` + encoded URL (or `/login?callbackUrl=` for guests).
   - Starter links click handler: Prefills launcher input with sample playlist.
   - Stageshow triad switcher: Toggles between Placement Test, Bounded Player, and Replay Quiz.
   - Interactive placement test question click: Updates time saved and option state.
   - Interactive quiz answer click: Reveals timestamp replay button.
   - Daily pace selector buttons (`.pace-button`): Dynamically updates `#demo-summary`.
   - Starter catalog category filter pills: Filters course cards by topic keywords.

### 4.2 Stylesheet Architecture in `public/styles.css`
1. Scoped under `.special-home-page` utilizing CourseIt's native Alpine Sanctuary palette and Fraunces/Newsreader serif typography.
2. Seamless responsiveness across desktop (1280px+), tablet (768px - 1024px), and mobile (360px - 390px) with zero horizontal overflow.

---

## 5. Verification Plan

1. **Automated Viewport Validation**:
   - Audit across 1280px, 1024px, 768px, 390px, and 360px viewports ensuring `overflow === false`.
2. **Visual Screenshot Regression**:
   - Capture authenticated & guest renders in light and dark mode.
3. **Test Suites**:
   - `node scripts/test_runner.mjs` (36/36 passing).
   - `node scripts/test_live_server.mjs` (100% passing).
4. **Knowledge Graph Sync**:
   - `graphify update .`.
