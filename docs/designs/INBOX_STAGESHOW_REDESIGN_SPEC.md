# Design Specification: CourseIt Studio Ledger (Inbox) Complete Redesign & Stageshow Showcase (V1.0.0)
## High-Density Ledger Cards, Inline Micro-Steppers, Humanized Diagnostics & Stageshow Interactive Showcase

**Feature**: CourseIt Studio Ledger & Build Inbox Complete Redesign with Stageshow  
**Status**: Draft for EGM Dual Review  
**Version**: 1.0.0  
**Date**: 2026-11-16  
**Target Files**:
- `.agents/skills/stageshow/examples/courseit-inbox/index.tsx`: Stageshow interactive faux UI scene showing the redesigned ledger, active build progression, filter tab switching, diagnostic drawer expansion, and retry payoff.
- `.agents/skills/stageshow/examples/courseit-inbox/inbox.css`: Stageshow component styling matching CourseIt Alpine Sanctuary tokens, high-density card layouts, inline micro-steppers, and 358px mobile framing.
- `.agents/skills/stageshow/playground/catalog.ts`: Register `courseit-inbox` under Curated Scenes.
- `public/app.js`: Refactored `inboxPage()`, `inboxCard()`, `inboxEmptyState()`, inline micro-steppers, diagnostic drawers, filter tabs, and clear/dismiss actions.
- `public/styles.css`: Complete styling overhaul for `.inbox-page`, `.inbox-card`, `.inbox-micro-stepper`, `.inbox-diagnostic-drawer`, `.inbox-thumbnail`, dark mode support, and mobile responsive rules (< 48rem / 768px).

---

## 1. Problem Statement & User Experience Critique

The user provided screenshot `media_1794851160619_31ee4749.png` depicting the existing `/inbox` page. While functional, it exhibits severe aesthetic and informational UX deficiencies:

1. **Cavernous Blank Whitespace**:
   - Each build card is a bloated vertical container with a huge white void separating the title/metadata from the bottom-right action button (`Study Now →`).
   - The card wastes over 120px of vertical space with zero informational density.
2. **Harsh, Unhelpful Error Callouts**:
   - Failed builds render an unstyled, jarring red banner displaying raw developer runtime errors (e.g., `Cannot read properties of undefined (reading 'length')`) rather than an informative, humanized explanation with recovery actions.
3. **No Course Artwork / Thumbnail**:
   - Builds originate from YouTube playlists or videos, yet the cards lack video thumbnails or visual anchors, making the ledger feel like a generic database table rather than a vibrant learning studio.
4. **Opaque Pipeline Progression**:
   - Users cannot see which phase a build is in without manually expanding a `<details>` tag containing plain unstyled text.
   - There is no at-a-glance visualization of the 5 pipeline stages (`Metadata` → `Transcripts` → `Scaffold` → `Day 1` → `Background Synthesis`).
5. **Lack of Lifecycle Controls**:
   - Failed or stale jobs accumulate indefinitely (e.g., "13 Failed" builds visible in the user's screenshot), cluttering the UI with no way to dismiss, clear, or bulk-manage them.
6. **Absence of a Stageshow Showcase**:
   - Stageshow requires a polished, authentic product demonstration illustrating the ledger's motion, filter transitions, and diagnostic workflow.

---

## 2. Solution Architecture & Design System

### A. Live Application Architecture (`public/app.js` & `public/styles.css`)

#### 1. Modern Header & Metric Summary Strip
- **Eyebrow & Serif Title**: Refined `Studio Ledger` badge with `Build Activity & Transformations.`
- **Interactive Metric Strip**:
  - `Total Builds` pill.
  - `In Progress` pill with live pulsating terracotta beacon.
  - `Ready to Learn` pill with emerald checkmark icon.
  - `Needs Attention` pill with amber warning icon.
- **Filter Navigation**: Pill-segmented filter bar (`All Activity`, `In Progress`, `Ready to Learn`, `Needs Attention`) with reactive active styling and count badges.
- **Header Actions**: Added "Clear Failed Builds" utility action when failed items exist.

#### 2. High-Density Horizontal Card Layout
Each card transitions to an intentional, high-density layout:
```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [Thumb]  Java Full Course 2026                    [✓ READY TO LEARN]   [Study Now →]  │
│ [ 16:9 ] just now · 141 lessons · 55h 33m                                             │
│          ●──●──●──●──● [5/5 Pipeline Steps Complete]      [View Diagnostics ▾]         │
└────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Thumbnail Anchor**: 16:9 rounded thumbnail container with fallback video icon or YouTube playlist badge.
- **Primary Information Block**:
  - Course title with direct link to syllabus.
  - Metadata row: relative timestamp, total lesson count, formatted total duration, provider tag (`configured-providers`).
- **Inline Micro-Stepper**:
  - Visual 5-segment track representing:
    1. `Metadata`: Video titles and durations validated.
    2. `Transcripts`: Closed captions and speech-to-text extracted.
    3. `Scaffold`: SQLite course structure and lesson slots generated.
    4. `Day 1 Synthesis`: Notes and active recall quiz generated for Day 1.
    5. `Background Engine`: Dual-lane pool synthesizing remaining modules.
  - Each segment features micro-dots (green check for completed, pulsating terracotta ring for active, subtle gray for queued, crimson for failed).
- **Status & Action Cluster**:
  - Clear status badge (`✓ READY TO LEARN`, `● SYNTHESIZING (75%)`, `⚠ BUILD FAILED`).
  - Action buttons:
    - Completed: `Study Now →` (terracotta primary pill button).
    - In Progress: `View Live Progress →` or `Jump to Day 1 →` if Day 1 is ready.
    - Failed: `Retry in Studio ↻` and `Dismiss ×`.
- **Diagnostic Drawer**:
  - Collapsible drawer revealing human-readable diagnostics:
    - Friendly summary of root cause (e.g., "YouTube video was made private or transcript was restricted").
    - Raw technical error collapsed under a "Diagnostic log" toggle.
    - Step-by-step audit log with timestamps.

---

### B. Stageshow Showcase (`.agents/skills/stageshow/examples/courseit-inbox/`)

Adhering to the Stageshow specification in [SKILL.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/.agents/skills/stageshow/SKILL.md):
- **Medium & Dimensions**: Desktop window stage (`760 × 440px`), with responsive mobile framing (`358px`).
- **Palette**: Alpine Sanctuary light theme (`--color-bg: #fbf9f4`, `--color-ink: #1c1917`, `--color-terracotta: #c2410c`, `--color-paper: #ffffff`, `--color-rule: #e7e5e4`).
- **Typography**: Newsreader editorial serif headings, Inter body, and JetBrains Mono metadata numbers.
- **Story & Choreography (5 Beats)**:
  - **Beat 1 (Arrival)**: Ledger loads with "All Activity (3)" active. Top card "Java Full Course 2026" displays active background synthesis (Step 4 of 5, progress bar advancing 68% → 82%).
  - **Beat 2 (Filter Switch)**: Cursor moves with natural easing to "Needs Attention (1)" tab and clicks. The ledger smoothly filters to reveal the failed build card.
  - **Beat 3 (Diagnostic Inspection)**: Cursor clicks "Inspect Diagnostic ▾" on the failed card. The diagnostic drawer slides open, displaying the humanized failure explanation and pipeline trace.
  - **Beat 4 (Action & Recovery)**: Cursor clicks "Retry with AI Transcription ↻". The button provides tactile press feedback (`active` transform).
  - **Beat 5 (Payoff & State Transformation)**: The card transforms from `Build Failed` to `Queued for AI Transcription` with a glowing orange pulse and animated progress pill.
- **Poster State**: Balanced, stable frame showing the active ledger with one completed card, one active transforming card, and refined metrics.

---

## 3. Detailed Component & DOM Specifications

### `inboxPage()` Markup Template:
```html
<main id="main" class="workspace-page inbox-page">
  <div class="inbox-header-wrap">
    <div class="inbox-header-top">
      <div class="inbox-title-group">
        <span class="welcome-pill">Studio Ledger</span>
        <h1>Build Activity & <em>Transformations.</em></h1>
        <p>Track real-time YouTube transcript parsing, AI lesson synthesis, and completed study plans.</p>
      </div>
      <div class="inbox-header-actions">
        <!-- Rendered if failed builds exist -->
        <button class="button button-quiet button-small" type="button" data-clear-failed-jobs>
          Clear Failed Builds
        </button>
      </div>
    </div>
    <div class="inbox-metric-strip" role="region" aria-label="Build activity statistics">
      <div class="metric-pill"><strong>20</strong> Total Builds</div>
      <div class="metric-pill is-active-metric"><span class="beacon-dot"></span><strong>1</strong> In Progress</div>
      <div class="metric-pill"><span class="check-dot">✓</span><strong>7</strong> Ready to Learn</div>
      <div class="metric-pill is-warning-metric"><span class="warn-dot">⚠</span><strong>12</strong> Needs Attention</div>
    </div>
  </div>

  <nav class="inbox-filter-bar" role="tablist" aria-label="Build status filters">
    <button class="inbox-filter-tab is-active" role="tab" data-inbox-filter="all">All Activity <span class="tab-count">(20)</span></button>
    <button class="inbox-filter-tab" role="tab" data-inbox-filter="running">In Progress <span class="tab-count">(1)</span></button>
    <button class="inbox-filter-tab" role="tab" data-inbox-filter="completed">Ready to Learn <span class="tab-count">(7)</span></button>
    <button class="inbox-filter-tab" role="tab" data-inbox-filter="failed">Needs Attention <span class="tab-count">(12)</span></button>
  </nav>

  <div class="inbox-ledger-list" id="inbox-ledger-list" aria-live="polite">
    <!-- inboxCard items -->
  </div>
</main>
```

### `inboxCard(item)` Markup Template:
```html
<article class="inbox-card inbox-card-{status}" id="inbox-item-{id}">
  <div class="inbox-card-main">
    <div class="inbox-card-thumb">
      <img src="{thumbnailUrl}" alt="" loading="lazy">
      <span class="inbox-thumb-duration">{duration}</span>
    </div>
    
    <div class="inbox-card-body">
      <div class="inbox-card-row-top">
        <h2 class="inbox-card-title"><a href="/courses/{slug}">{title}</a></h2>
        <span class="inbox-badge inbox-badge-{status}">{statusText}</span>
      </div>
      
      <div class="inbox-card-meta">
        <span>{relativeTime}</span>
        <span class="meta-dot">·</span>
        <span>{lessonCount} lessons</span>
        <span class="meta-dot">·</span>
        <span>{duration}</span>
        <span class="meta-dot">·</span>
        <span class="provider-pill">{providerMode}</span>
      </div>
      
      <!-- Inline Micro-Stepper -->
      <div class="inbox-micro-stepper" aria-label="Pipeline progress">
        <div class="stepper-dots">
          <span class="stepper-dot is-done" title="Metadata Loaded"></span>
          <span class="stepper-line is-done"></span>
          <span class="stepper-dot is-done" title="Transcripts Parsed"></span>
          <span class="stepper-line is-done"></span>
          <span class="stepper-dot is-done" title="Scaffold Created"></span>
          <span class="stepper-line is-active"></span>
          <span class="stepper-dot is-active" title="Day 1 Synthesizing"></span>
          <span class="stepper-line"></span>
          <span class="stepper-dot" title="Background Lessons"></span>
        </div>
        <span class="stepper-label">{currentStepLabel}</span>
      </div>
    </div>

    <div class="inbox-card-side-actions">
      {primaryActionButton}
      <button class="inbox-toggle-diag-btn" data-toggle-details="{id}" aria-expanded="false">
        <span>Diagnostics</span>
        <svg class="chevron-icon" width="12" height="12" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      </button>
    </div>
  </div>

  <!-- Collapsible Diagnostic / Steps Drawer -->
  <div class="inbox-diagnostic-drawer" id="inbox-diag-{id}" hidden>
    {errorExplanation}
    <ol class="inbox-step-timeline">
      {stepItems}
    </ol>
  </div>
</article>
```

---

## 4. Design System Tokens & Accessibility Requirements

1. **Color Contrast & WCAG AA**:
   - Status text contrast $\ge 4.5:1$ against badge backgrounds.
   - Badge completed: `#047857` text on `#ecfdf5` background (contrast $> 7.5:1$).
   - Badge failed: `#b91c1c` text on `#fef2f2` background (contrast $> 6.8:1$).
   - Badge in-progress: `#c2410c` text on `#fff7ed` background with pulsating dot.
2. **Keyboard Accessibility**:
   - Filter tabs support arrow navigation (`Left`/`Right`) and activate with `Enter`/`Space`.
   - Collapsible diagnostics support `Enter`/`Space` and properly toggle `aria-expanded`.
3. **Motion & Reduced Motion**:
   - Animations respect `prefers-reduced-motion: reduce`.
   - Micro-stepper transitions and drawer expansions utilize `var(--ease-out)` timing.

---

## 5. Verification Plan
1. **Unit & Server Regression**: `node scripts/test_runner.mjs` and `node scripts/test_live_server.mjs`.
2. **Stageshow Dev Server & Film Verification**:
   - Build `.agents/skills/stageshow/examples/courseit-inbox/`.
   - Verify scene in browser on `http://127.0.0.1:5188/?capture=courseit-inbox`.
   - Film still and rehearsal gate: `node .agents/skills/stageshow/scripts/film.mjs "http://127.0.0.1:5188/?capture=courseit-inbox" --still --out inbox_stageshow_preview.png`.
3. **Live UI Visual Verification**:
   - Playwright automated script `scripts/verify_inbox_redesign.mjs` testing `/inbox` on desktop and mobile (390px).
   - High-resolution screenshots captured and inspected.
4. **Knowledge Graph**: Run `graphify update .`.
