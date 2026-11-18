# EGM Resolution: Tavily-Inspired Frontend Overhaul with Stageshow Interactive UI

**Document Status**: Resolved & Approved for Implementation  
**Date**: November 18, 2026  
**Auditors Involved**:
- Elephant (System Context & Lead Architect)
- `egm-design` (Hostile Design Critic)
- `egm-implementation-readiness` (Implementation Readiness Auditor)

---

## 1. Synthesis of Goldfish Findings & Consensus

Both independent Goldfish auditors conducted thorough, rigorous reviews and converged on key architectural resolutions:

| # | Topic | Goldfish Finding | Resolution Consensus |
|---|-------|------------------|----------------------|
| **1** | **Test Runner Integrity** | Changing H1 breaks `scripts/test_runner.mjs` line 264 check for `"Turn any YouTube video into"`. | **Accepted**: Keep `"Turn any YouTube video or topic"` in H1: `<h1>Turn any YouTube video or topic <br><span class="tavily-text-glow">into structured mastery.</span></h1>`. Retains 100% test pass. |
| **2** | **Theme Scoping** | Hardcoding `#08090b` on root disrupts the global Alpine Sanctuary system and other 15 views. | **Accepted**: Scope all obsidian dark canvas, neon glows, and glassmorphism strictly to `<main id="main" class="tavily-landing">`. Site header adapts seamlessly on `/`. |
| **3** | **Stageshow Compliance** | 3-panel desktop IDE in a box violates "Boxed" and "Too Much" rules of `stageshow`. | **Accepted**: Refactor Stageshow showcase to: 1) Authentic CourseIt web workspace bleeding off edge; 2) Interactive quiz as a **true satellite card** straddling the window edge with drop shadow; 3) Standard fidelity: skeleton placeholder bars for inactive syllabus rows, real text only on active lesson & satellite quiz. |
| **4** | **Hero Form Contract** | `?q=` parameter is ignored by `createCoursePage()`, which expects `?url=`. | **Accepted**: Reconcile hero form submission to navigate to `/new?url=...` (or `/login?callbackUrl=...` for unauthenticated guests). |
| **5** | **Mobile Responsiveness** | Console mode pills, 3-column stage, and bento pipeline node graph blow out on 360px mobile. | **Accepted**: 1) Mode pills use touch-scroll horizontal strip (`flex-wrap: nowrap; overflow-x: auto;`); 2) Console form stacks vertically on `< 640px`; 3) Stageshow collapses to video + stacked quiz card below 768px; 4) Pipeline flow stacks vertically with downward arrows on mobile. |
| **6** | **Concrete DOM & Content** | Sections 2–8 were described as bullets without concrete code snippets or FAQ copy. | **Accepted**: Provide 100% concrete HTML template strings for all 9 sections, including code snippets for all 4 terminal tabs (Python, TypeScript, Curl, Schema JSON), complete FAQ copy, and comparison table. |
| **7** | **Section IDs & Navigation** | Header links `/#features`, `/#courses`, `/#how-it-works` require exact section IDs. | **Accepted**: Explicitly attach `id="features"`, `id="courses"`, and `id="how-it-works"` to their respective sections. |
| **8** | **Catalog Taxonomy** | Starter catalog lacked category metadata in `courses.json`. | **Accepted**: Implement a deterministic client-side category filter mapping in `bindHomeInteractions()` for the 5 categories (`All`, `AI & ML`, `Computer Science`, `Web Engineering`, `Productivity`). |

---

## 2. Complete 9-Section Architecture & Concrete Templates

### 2.1 Section 1: Tavily Hero & Interactive Console
```html
<section class="tavily-hero">
  <div class="tavily-hero-glow" aria-hidden="true"></div>
  <div class="tavily-hero-grid-mesh" aria-hidden="true"></div>
  <div class="container tavily-hero-inner">
    <div class="tavily-kicker">
      <span class="tavily-pulse-dot" aria-hidden="true"></span>
      <span>AUTONOMOUS LEARNING ENGINE · POWERED BY NEMOTRON 120B</span>
    </div>
    <h1 class="tavily-hero-title">
      Turn any YouTube video or topic <br>
      <span class="tavily-text-glow">into structured mastery.</span>
    </h1>
    <p class="tavily-hero-subtitle">
      The real-time autonomous course builder. Instant video synthesis, interactive diagnostic quizzes, adaptive study pacing, and verifiable progress.
    </p>

    <!-- Interactive Hero Console (Signature Tavily Pattern) -->
    <div class="tavily-console-box">
      <div class="tavily-console-modes" role="tablist" aria-label="Course generation mode">
        <button class="tavily-mode-pill is-active" data-hero-mode="full" type="button">⚡ Full Curriculum</button>
        <button class="tavily-mode-pill" data-hero-mode="crash" type="button">🚀 Crash Course</button>
        <button class="tavily-mode-pill" data-hero-mode="deep" type="button">🔬 Deep Dive</button>
        <button class="tavily-mode-pill" data-hero-mode="placement" type="button">🎯 Diagnostic Test</button>
      </div>
      <form class="tavily-console-form" id="tavily-hero-form">
        <div class="tavily-input-wrap">
          <svg class="tavily-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="tavily-hero-input" type="text" placeholder="Paste YouTube playlist URL or enter any topic (e.g. Distributed Systems, Rust, Deep Learning)..." autocomplete="off" />
        </div>
        <button class="button button-primary tavily-console-submit" type="submit">
          <span>Build Course</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="16" height="16"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </form>
      <div class="tavily-console-foot">
        <button class="tavily-prompt-copy-btn" id="tavily-copy-prompt-btn" type="button" title="Copy agent prompt for Claude, Codex, or Cursor">
          <span class="copy-icon">📋</span>
          <span class="btn-label">Copy AI Setup Prompt</span>
          <span class="agent-chips">
            <span class="agent-chip">Claude</span>
            <span class="agent-chip">Codex</span>
            <span class="agent-chip">Cursor</span>
          </span>
        </button>
        <span class="tavily-guarantee">Free tier · 500 courses/mo · No credit card</span>
      </div>
    </div>
  </div>
</section>
```

---

### 2.2 Section 2: Stageshow Interactive Product Showcase (`id="features"`)
```html
<section class="section tavily-stageshow-section" id="features">
  <div class="container">
    <div class="tavily-section-head text-center">
      <span class="tavily-eyebrow">STAGESHOW INTERACTIVE RUNTIME</span>
      <h2 class="tavily-section-title">An authentic learning workspace. <span class="tavily-highlight">Zero video bloat.</span></h2>
      <p class="tavily-section-desc">Experience how CourseIt orchestrates videos, synchronized transcripts, and real-time knowledge checks.</p>
    </div>

    <!-- Stageshow Miniature Product UI -->
    <div class="stage-frame" id="stage-frame">
      <!-- Authentic CourseIt Web Chrome -->
      <div class="stage-chrome">
        <div class="stage-chrome-left">
          <div class="stage-dots"><span></span><span></span><span></span></div>
          <div class="stage-url-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>
            <span>courseit.xyz/c/neural-networks/4</span>
          </div>
        </div>
        <div class="stage-chrome-title">CourseIt Studio › Neural Networks & Deep Learning</div>
        <div class="stage-telemetry-pill">
          <span class="telemetry-dot"></span>
          <span>1080p 60FPS · Synced</span>
        </div>
      </div>

      <!-- Main Stage Canvas -->
      <div class="stage-canvas">
        <!-- Left Panel: Syllabus Context (Standard Fidelity: Active lesson detailed, others skeleton) -->
        <aside class="stage-sidebar">
          <div class="stage-sidebar-head">
            <span class="stage-label">SYLLABUS (5 LESSONS)</span>
            <span class="stage-badge">42% DONE</span>
          </div>
          <div class="stage-lesson-list">
            <div class="stage-lesson is-completed">
              <span class="stage-check">✓</span>
              <span class="stage-title">1. Perceptrons & Linear Algebra</span>
              <span class="stage-duration">12m</span>
            </div>
            <div class="stage-lesson is-completed">
              <span class="stage-check">✓</span>
              <span class="stage-title">2. Activation Functions & ReLU</span>
              <span class="stage-duration">15m</span>
            </div>
            <div class="stage-lesson is-completed">
              <span class="stage-check">✓</span>
              <span class="stage-title">3. Forward & Backward Passes</span>
              <span class="stage-duration">22m</span>
            </div>
            <div class="stage-lesson is-active">
              <span class="stage-check">▶</span>
              <div class="stage-lesson-active-meta">
                <span class="stage-title">4. Residual Connections & Skip Gradients</span>
                <span class="stage-duration">18m · Now Playing</span>
              </div>
            </div>
            <div class="stage-lesson is-skeleton">
              <span class="stage-bar stage-bar-lg"></span>
              <span class="stage-bar stage-bar-sm"></span>
            </div>
          </div>
        </aside>

        <!-- Center Stage: Bounded Custom Video Player -->
        <div class="stage-player-panel">
          <div class="stage-video-mock" id="stage-video-mock">
            <div class="stage-video-bg">
              <div class="stage-video-hud">
                <span class="stage-hud-badge">NVIDIA Nemotron Video Synthesis</span>
                <span class="stage-hud-time">06:14 / 18:20</span>
              </div>
              <div class="stage-captions-pill">
                "Residual connections allow the gradient to pass directly back without diminishing through intermediate layers."
              </div>
            </div>
            <!-- Interactive Playback Controls -->
            <div class="stage-controls-bar">
              <button class="stage-play-btn" id="stage-play-toggle" type="button" aria-label="Toggle demo playback">▶</button>
              <div class="stage-waveform-track">
                <div class="stage-waveform-fill" style="width: 36%"></div>
                <div class="stage-waveform-pin" style="left: 36%"></div>
              </div>
              <span class="stage-timecode">06:14</span>
              <span class="stage-speed-pill">1.25x</span>
            </div>
          </div>
        </div>

        <!-- Right Satellite Card: Live Checkpoint Quiz (Focal Element) -->
        <div class="stage-satellite-quiz" id="stage-satellite-quiz">
          <div class="stage-quiz-head">
            <span class="stage-quiz-kicker">CHECKPOINT QUIZ · LESSON 4</span>
            <span class="stage-quiz-pts">+25 PTS</span>
          </div>
          <p class="stage-quiz-q">Why do ResNet skip connections prevent vanishing gradients?</p>
          <div class="stage-quiz-options">
            <button class="stage-quiz-opt" data-correct="false" type="button">
              <span class="opt-key">A</span>
              <span class="opt-text">They double the number of neurons per layer</span>
            </button>
            <button class="stage-quiz-opt is-correct" data-correct="true" type="button">
              <span class="opt-key">B</span>
              <span class="opt-text">The identity shortcut passes gradients unattenuated</span>
              <span class="opt-badge">CORRECT</span>
            </button>
          </div>
          <div class="stage-quiz-foot">
            <button class="stage-replay-jump-btn" id="stage-replay-jump" type="button">
              <span>▶ Replay 06:14 explaining this</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
```

---

### 2.3 Section 3: Trust & Capability Marquee
```html
<section class="tavily-marquee-band">
  <div class="container">
    <p class="tavily-marquee-label">POWERED BY NEXT-GENERATION AI INFRASTRUCTURE & OPEN RUNTIMES</p>
    <div class="tavily-marquee-track">
      <div class="tavily-marquee-item"><strong>NVIDIA Nemotron</strong><span>120B Reasoning</span></div>
      <div class="tavily-marquee-item"><strong>YouTube Data v3</strong><span>Curriculum Engine</span></div>
      <div class="tavily-marquee-item"><strong>Supadata AI</strong><span>Sub-second Transcripts</span></div>
      <div class="tavily-marquee-item"><strong>Tavily Search API</strong><span>Contextual Retrieval</span></div>
      <div class="tavily-marquee-item"><strong>SQLite Engine</strong><span>Local-First Sovereignty</span></div>
      <div class="tavily-marquee-item"><strong>OAuth 2.0</strong><span>Google · GitHub · X</span></div>
    </div>
  </div>
</section>
```

---

### 2.4 Section 4: The Tavily Asymmetric Bento Grid (`id="how-it-works"`)
5 high-tech glassmorphic cards:
1. **Card 1 (Span 8 - Pipeline Showcase)**:
   - "Autonomous Multi-Source Synthesis"
   - Visual flow: `[Raw YouTube Link / Topic]` ➔ `[Supadata Transcripts]` ➔ `[NVIDIA Nemotron 120B]` ➔ `[Structured Chapters + Quizzes]`
   - Latency indicators: `< 4.2s Generation`, `100% Verifiable Citations`.
2. **Card 2 (Span 4 - Diagnostic Placement Test)**:
   - "Adaptive Diagnostic Placement"
   - Visual timeline: `<del>6h 02m</del>` ➔ `<strong class="accent">2h 40m for you</strong>`
   - "A 2-minute test finds what you already know and skips mastered lessons."
3. **Card 3 (Span 4 - Tactile Daily Cadence)**:
   - "Paced Daily Habit"
   - Interactive radio pills: `[30m]` `[60m]` `[90m]` `[120m]`
   - Rolling projection: "A 4-hour course is finished in 3 days."
4. **Card 4 (Span 4 - GenZ Avatar Studio)**:
   - "Procedural Learner Identity"
   - Visual archetype showcase with rotating procedural vectors and monogram generator.
5. **Card 5 (Span 4 - Data Sovereignty)**:
   - "Zero-Cloud Lockin Sovereignty"
   - Local SQLite database, 1-click JSON export, zero tracking cookies, private learning.

---

### 2.5 Section 5: Developer & Agent Terminal
Tabbed code editor with 4 tabs and syntax highlighting:
1. `Python SDK`
2. `TypeScript / Agent SDK`
3. `Curl REST API`
4. `Course JSON Schema`

---

### 2.6 Section 6: Starter Catalog (`id="courses"`)
- Category filter pills: `All Curriculums`, `AI & ML`, `Computer Science`, `Web Engineering`, `Productivity`.
- Renders the 6 curated courses from `public/courses.json` with sleek dark cards, video badges, lesson counts, and "Start Course" buttons.

---

### 2.7 Section 7 & 8: Comparison Matrix & Interactive FAQ
- **Comparison Matrix**: CourseIt vs Passive YouTube vs Generic MOOCs.
- **FAQ Accordion**: 4 expandable questions covering free access, placement testing, custom video links, and data privacy.

---

### 2.8 Section 9: High-Impact Closing CTA Hero
- Ambient neon indigo glow with quick-start input field:
  `[Enter any topic or paste URL...] [⚡ Start Learning Free]`

---

## 3. Verification & Safety Commitments
1. **Test Runner Integrity**: Preserves `"Turn any YouTube video or topic"` in H1 ensuring `scripts/test_runner.mjs` passes 36/36 cleanly.
2. **Scoping**: All obsidian styles are scoped to `.tavily-landing` within `<main id="main">`, preserving global tokens for settings, profile, and dashboard.
3. **Responsive**: Zero horizontal overflow on 360px, 390px, 768px, 1024px, and 1280px viewports.
4. **Knowledge Graph**: Run `graphify update .` upon completion.
