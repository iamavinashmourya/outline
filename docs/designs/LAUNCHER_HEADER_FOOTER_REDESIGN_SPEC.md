# Architecture & Design Specification: Course Launcher Card, Stageshow Triad Tabs & Complete Header/Footer Redesign

**Document Status**: Draft EGM Specification (Ready for Goldfish Review)  
**Date**: November 18, 2026  
**Target Systems**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `scripts/test_runner.mjs`  
**User Request**:
> *"this thing want better design improve it and redesign completely new header and footer"*  
> Attached:
> 1. Course Launcher Card (`media_1795001722749_86813a50.png`)
> 2. Stageshow Triad Switcher Tabs (`media_1795001730117_b431fae1.png`)

---

## 1. Problem Statement & Design Objectives

### 1.1 The Problems in the Current Design
1. **Course Launcher Card (`.special-launcher-card`)**:
   - The mode pills (`Full Curriculum`, `Diagnostic Skip`, `Daily Paced`) look like disconnected grey pills with generic emojis.
   - The input row is a plain text box beside an isolated button. There is no feeling of an intelligent AI studio command console.
   - The starter chips have dashed borders that look like wireframe placeholders rather than enticing, real courses.
   - Lack of visual depth, tactile feedback, and clear value indicators.

2. **Stageshow Triad Tabs (`.stageshow-tabs`)**:
   - Displayed as a raw pill capsule with centered plain text labels that awkwardly line-break on 2 lines (`Adaptive Placement \n Test`).
   - Zero visual distinction between the active and inactive tabs, lacking icons, value taglines, or tactile elevation.
   - Looks like an unstyled wireframe component rather than the headline showcase of CourseIt's three superpowers.

3. **Site Header (`header()`, `.site-header`)**:
   - The floating pill is currently generic: a plain graduation cap icon, plain text links with no indicators, and a basic button.
   - Needs a completely new, world-class glassmorphic header with elevated brand mark, indicator dots, active page/section awareness, refined theme switcher, and responsive mobile navigation drawer.

4. **Site Footer (`footer()`, `.site-footer`)**:
   - Currently a bare 4-column block with minimal typographic contrast and plain text links.
   - Needs a completely redesigned high-trust editorial footer: live system status pill (`● All systems operational · NVIDIA Nemotron 120B`), rich curriculum direct links, local-first sovereignty badge, and refined copyright/disclaimer grid.

---

## 2. Component Architecture & Detailed Redesigns

### 2.1 Redesign 1: The Studio Course Launcher Card (`.special-launcher-card`)
A tactile command console that feels like a professional studio tool:
- **Card Container**:
  - Warm paper floating surface (`var(--color-paper-floating)`) with dual-ring hairline border (`1px solid var(--color-rule)`) and deep ambient shadow (`0 20px 48px -12px rgba(0,0,0,0.08), 0 8px 24px -4px rgba(0,0,0,0.04)`).
  - Subtle top hairline gradient highlighting the interactive surface.
- **Segmented Mode Selector (`.launcher-modes-deck`)**:
  - 3 rich mode tabs with distinct iconography and micro-benefits:
    - **`⚡ Full Curriculum`** · *Every chapter, lecture & AI study note*
    - **`🎯 Diagnostic Skip`** · *Test out of known topics & cut duration 50%+*
    - **`⏱️ Daily Paced Habit`** · *Custom daily minute goal tailored to your schedule*
  - Sliding active pill with soft vermilion glow and bold typography.
- **Unified Command Input Bar (`.launcher-input-console`)**:
  - Integrated command bar:
    - Left: YouTube icon badge with pulsing red recording/ready dot.
    - Center: `<input>` with clean placeholder: `"Paste any YouTube video or playlist URL (e.g. youtube.com/playlist?list=...)"` + clear button when text is present.
    - Right: High-contrast primary action button: `Build My Course →` with subtle warm specular gradient, hover lift (`translateY(-1px)`), and active press state.
- **Curated Starter Curriculums Shelf (`.launcher-starters-shelf`)**:
  - Label: `"⚡ Or launch an instant masterclass:"`
  - Starter cards with duration badge & technology icon:
    - `🐍 Python 3 Masterclass` · `4h 20m`
    - `⚛️ React 19 & Next.js` · `6h 15m`
    - `🐳 Docker & Kubernetes` · `3h 45m`
  - Clicking any chip instantly prefills the input and highlights the launch button.
- **Trust & Telemetry Micro-Bar**:
  - Footer of card: `"🔒 100% Private local SQLite storage · Real-time Nemotron synthesis · Zero YouTube ads"`.

---

### 2.2 Redesign 2: The Stageshow Superpower Switcher Deck (`.stageshow-switcher-deck`)
Replacing the bare 3-button pill with a **trio of rich interactive superpower tiles**:
- **3-Up Superpower Tile Grid**:
  - Instead of squishing 3 buttons into a single cramped pill, create a connected 3-card switcher or segmented tile bar:
    1. **Tile 1: Diagnostic Skip**
       - Badge: `01 · TIME SAVED`
       - Title: `Adaptive Placement Test`
       - Tagline: `Cut 6-hour playlists to 2.5 hours by skipping what you already know.`
       - Metric Pill: `Save 50%+`
    2. **Tile 2: Bounded Focus**
       - Badge: `02 · DISTRACTION-FREE`
       - Title: `Bounded Video Player`
       - Tagline: `Zero ads, zero sidebar rabbit holes, synchronized live AI study notes.`
       - Metric Pill: `1080p · Synchronized`
    3. **Tile 3: Active Recall**
       - Badge: `03 · SIGNATURE FEATURE`
       - Title: `Timestamp Replay Quiz`
       - Tagline: `Miss a checkpoint question? Jump directly to the exact 10s explaining it.`
       - Metric Pill: `▶ Replay 03:12`
- **Active State Behavior**:
  - The currently active superpower tile receives an elevated card treatment:
    - Accent hairline border (`var(--color-accent)`).
    - Ambient tinted glow (`var(--color-accent-soft)`).
    - Glowing top accent line.
  - On click, smoothly transitions the miniature Stageshow window below without jump or layout shift.
- **Mobile Responsive Reflow**:
  - On desktop (`> 48rem`): 3-column connected deck.
  - On mobile (`< 48rem`): Horizontal snap-scrolling rail or compact stacked segmented tabs with clear icons and active states.

---

### 2.3 Redesign 3: Completely New Site Header (`header()`, `.site-header`)
A modern, frosted glass architectural header that adapts across all viewports:
- **Header Shell**:
  - Fixed or sticky with floating glassmorphism (`background: rgba(252, 251, 247, 0.85)` in light, `rgba(18, 17, 16, 0.85)` in dark).
  - Blur: `backdrop-filter: blur(20px) saturate(180%)`.
  - Border: delicate bottom rule `1px solid var(--color-rule)`.
- **Brand Identity**:
  - New refined CourseIt logo:
    - Custom graduation cap emblem with warm terracotta accent.
    - Wordmark `"CourseIt"` in refined Plus Jakarta Sans (semi-bold) with a subtle `"v2.4"` or `"AI"` pill badge.
- **Center Navigation**:
  - Clean interactive navigation links with animated indicator underline:
    - `Features` (anchors to `#features`)
    - `How It Works` (anchors to `#how-it-works`)
    - `Curriculums` (anchors to `#courses`)
    - `Pricing & Free Access` (links to `/pricing`)
    - `Community` (links to `/community`)
- **Right Action Cluster**:
  - **Live Operational Pill**: Subtle pulse dot: `● Nemotron 120B Ready`.
  - **Refined Theme Toggle**: Circular tactile toggle button with smooth icon transition (sun/moon) and micro-tooltip.
  - **Auth State Branching**:
    - **Guest**:
      - Ghost link: `Sign In` (`/login`).
      - High-contrast button: `Start Learning Free →` (`/login?callbackUrl=/new`).
    - **Authenticated**:
      - Avatar pill with user picture/initials and online dot.
      - Direct `Dashboard →` button.
- **Mobile Navigation Drawer**:
  - On mobile (`< 48rem`), a clean hamburger button opens an elegant frosted glass slide-down / overlay menu containing all navigation links, theme toggle, and CTAs.

---

### 2.4 Redesign 4: Completely New Site Footer (`footer()`, `.site-footer`)
An authoritative, high-trust editorial footer:
- **Top Invitation / Pre-Footer Banner**:
  - A clean pre-footer band:
    `"Ready to turn passive watching into finished skills?"` + Quick URL input / `[Start Learning Free]` button.
- **Main 4-Column Editorial Grid**:
  1. **Brand & Mission Column (Span 4 of 12)**:
     - CourseIt brand emblem + wordmark.
     - Mission statement: *"The autonomous video-to-mastery platform. Transforming unwatched YouTube playlists into finished courses with AI notes, adaptive placement, and local SQLite data sovereignty."*
     - Live System Status Pill: `<span class="system-status"><span class="status-dot"></span> All AI models operational · Local-first runtime</span>`
  2. **Product Column (Span 3 of 12)**:
     - `Adaptive Placement Test`
     - `Bounded Video Player`
     - `Timestamp Replay Quizzes`
     - `Daily Pace & Habit Tracker`
     - `Offline SQLite Roadmaps`
  3. **Curriculums Column (Span 3 of 12)**:
     - `Python 3 Masterclass`
     - `Full-Stack React & Next.js`
     - `Docker & Kubernetes`
     - `Data Structures & Algorithms`
     - `AI & LLM Engineering`
  4. **Platform & Legal Column (Span 2 of 12)**:
     - `Free Access Limits`
     - `Local Data Sovereignty`
     - `Privacy Policy`
     - `Terms of Service`
     - `Community Commons`
- **Bottom Bar**:
  - Left: `© 2026 CourseIt Learning Platform. Built with Alpine Sanctuary design principles.`
  - Right: `YouTube™ is a trademark of Google LLC. Embedded videos play via YouTube nocookie API. Creators retain 100% of video views and metrics.`

---

## 3. Concrete Implementation Plan

### 3.1 Changes in `public/app.js`
1. **`header()`**:
   - Update markup to render the new frosted architectural header with brand mark, nav pills, status dot, theme toggle, and auth-aware CTAs.
   - Include mobile menu toggle button and mobile navigation drawer markup.
2. **`footer()`**:
   - Update markup to render the new pre-footer invitation, 4-column editorial grid with system telemetry, and legal disclaimer bar.
3. **`homePage()`**:
   - Update Section 1 to render the new Studio Launcher Card (`.special-launcher-card`) with 3-tab mode selector, console input with clear button, and rich starter cards.
   - Update Section 2 to render the new Stageshow Superpower Switcher Deck (`.stageshow-switcher-deck`) with rich superpower tiles.
4. **`bindHomeInteractions()` & Event Handling**:
   - Mobile menu toggle listener for header.
   - Launcher mode pills, input clear button, and starter chip click handlers.
   - Superpower deck tiles switcher handlers.

### 3.2 Changes in `public/styles.css`
1. Redesign `.site-header`, `.floating-pill-header`, `.main-nav`, `.header-right-actions`, `.mobile-nav-toggle`, and `.mobile-nav-drawer`.
2. Redesign `.site-footer`, `.footer-main`, `.footer-col`, `.footer-status-pill`, and `.footer-bottom`.
3. Redesign `.special-launcher-card`, `.launcher-modes-deck`, `.launcher-input-console`, and `.launcher-starters-shelf`.
4. Redesign `.stageshow-switcher-deck`, `.stageshow-tile`, and mobile reflow.

---

## 4. Verification & Safety Constraints
1. **Test Runner Invariant**: Must preserve `html.includes("Turn any YouTube video into")` in H1 and all title/link assertions for `scripts/test_runner.mjs`.
2. **Zero Regressions**: All 36 tests in `scripts/test_runner.mjs` and all tests in `scripts/test_live_server.mjs` must pass 100%.
3. **Zero Horizontal Overflow**: Zero overflow across 360px, 390px, 768px, 1024px, 1280px in both light and dark mode.
4. **Knowledge Graph**: Update via `graphify update .`.
