# Stageshow Motion Header & Footer Redesign Specification

**Status**: PROPOSED (Elephant Phase)  
**Target Milestone**: CourseIt Frontend Architecture & Visual Fidelity v2.5  
**Design Reference**: Stageshow Skill (`references/backgrounds.md`, `references/craft.md`, `references/motion.md`)  
**Scope**: Site Header Redesign & Scroll Clearance, Kinetic Motion Footer with Aurora Mesh, Course Launcher Grid Alignment, and Stageshow Video Player Surface Full-Bleed Fix.

---

## 1. Problem Statement & User Feedback Analysis

In the latest user review, 4 critical visual and layout defects were identified across the frontend:

### Defect 1: Header Overlap & Hero Clipping (Image 1)
- **Symptom**: The floating architectural header capsule (`.site-header.architectural-header`) has insufficient top clearance with the hero section (`.special-hero`), causing the hero title `"Turn any YouTube video into a course you actually finish"` to be awkwardly obscured and poked directly under the bottom edge of the sticky header.
- **Root Cause**: The hero container uses `padding-top: 5.5rem`, while the sticky header occupies ~4.25rem height plus top margin, leaving only ~1.25rem of clearance before text scrolls directly into the header boundary.
- **Requirement**: Completely redesign the site header with architectural elegance, frosted glass blur, refined pill typography, and provide generous clearance (`padding-top: clamp(6.5rem, 10vw, 8.5rem)`) so the hero headline never clips under the header.

### Defect 2: Launcher Mode Tabs & Starter Chips Wrapping Unevenly (Image 2)
- **Symptom**: 
  - Top mode tabs wrap into 2 lines: Tab 1 (`Full Curriculum`) and Tab 2 (`Diagnostic Skip`) on line 1, and Tab 3 (`Daily Paced Habit`) dangling alone on line 2.
  - Curated masterclass chips wrap into 2 lines: Chip 1 (`Python 3`) and Chip 2 (`React & Next.js`) on line 1, and Chip 3 (`Docker & Kubernetes`) dangling alone on line 2.
  - Input bar prefix (`YOUTUBE URL`) squashes the input placeholder text (`Paste YouTube video or...`), and the `Build My Course ->` submit button awkwardly overlaps the input box.
- **Root Cause**: Both `.launcher-mode-tabs` and `.starter-chips-cluster` use unconstrained `display: flex; flex-wrap: wrap;` without column grid enforcement, causing the third element to break onto a new row. The input bar's flex properties shrink the input field against the fixed prefix and button.
- **Requirement**: Convert both mode tabs and curated starter chips into a symmetrical, 3-column equal-width grid (`display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; width: 100%;`). Streamline the input bar prefix to a high-visibility SVG emblem, giving the input field 100% fluid width and housing the submit button cleanly.

### Defect 3: Stageshow Video Player Canvas 146px White Vertical Gap (Image 3)
- **Symptom**: Inside the Stageshow macOS-style stage window, the black video player surface (`.stage-player-surface`) stops prematurely, exposing a glaring 146px white vertical stripe along the right edge of the window.
- **Root Cause**: In `public/styles.css`, `.stage-player-surface` has `aspect-ratio: 16 / 9; max-height: 440px;`, which constrains its width to `440px * (16 / 9) = 782px`. However, the enclosing `.stageshow-stage-window` is `max-width: 58rem` (928px). Because the parent `.stage-canvas-wrap` had a white background, the leftover `928px - 782px = 146px` renders as a bright white vertical strip.
- **Requirement**: Set `.stage-player-surface` to `width: 100%; min-height: 420px; box-sizing: border-box; background: #080706;` and set `.stage-canvas-wrap` to `background: #080706; overflow: hidden;` so the player canvas is completely full-bleed with 0px gap.

### Defect 4: New Site Footer with Kinetic Motioned Background (Image 4)
- **User Directive**: *"want new design of footer and header and footer will be motioned bg work in footer"*.
- **Requirement**: Build a luxury Stageshow-crafted footer featuring an animated, living ambient motion background:
  - Multi-layered kinetic background using Stageshow craft:
    - Layer 1: Dark cosmic obsidian base (`#0e0d0b`) with subtle dot-matrix texture (`references/backgrounds.md` `bg-ground--dots`).
    - Layer 2: Organic glowing aurora mesh blobs (terracotta `#c2410c`, amber `#d97706`, and indigo `#4f46e5`) drifting smoothly in opposite orbital loops with `@keyframes auroraDrift` and `filter: blur(80px);`.
    - Layer 3: Radiant top horizon accent line with an animated shimmer pulse (`@keyframes horizonShimmer`).
  - Architectural 4-column layout:
    - Col 1: CourseIt radiant crest, tagline, mission statement, and pulsing live Nemotron telemetry pill.
    - Col 2: Product navigation (Curriculum Builder, Adaptive Placement, Timestamp Quizzes, Course Library, Free Access).
    - Col 3: Platform & Legal (Privacy Policy with dynamic `policyHref()`, Terms of Service with dynamic `policyHref()`, Security Architecture, Open Community).
    - Col 4: Connect (Contact Support with dynamic `supportEmail`, Community Roadmaps, GitHub Repository).
  - Bottom bar: Copyright, YouTube API compliance notice, local SQLite data sovereignty badge, and a functional "Back to top ↑" smooth scroll button.

---

## 2. Technical Contracts & Invariants

| Contract Name | Target File | Verification Requirement |
| :--- | :--- | :--- |
| **Test Runner Suite** | `scripts/test_runner.mjs` | Must pass 36/36 tests with zero exceptions. |
| **Live Server Suite** | `scripts/test_live_server.mjs` | Must pass 100% across all API and page routes. |
| **Drawer Test Contract** | `public/styles.css` | `.workspace-drawer` and `.mobile-bottom-nav` must remain untouched. |
| **Policy Invariant** | `public/app.js` | Footer must invoke `policyHref("privacy", "/privacy")` and `policyHref("terms", "/terms")` with conditional targets. |
| **Support Email Invariant** | `public/app.js` | Must conditionally render `state.config?.supportEmail`. |
| **Theme Toggle Contract** | `public/app.js` | Header must retain `.header-icon-button.theme-toggle` with `.theme-icon-light` and `.theme-icon-dark`. |
| **Superpower Tab Contract**| `public/app.js` | Must retain `data-stage-tab="placement"`, `data-stage-tab="player"`, `data-stage-tab="quiz"` and support tab switching. |
| **Zero Viewport Overflow**| Playwright Audits | 1280px, 1024px, 768px, 390px, 360px must report `hasOverflow === false`. |

---

## 3. Detailed Component Architecture

### 3.1 Architectural Header System
```html
<header class="site-header architectural-header" role="banner">
  <div class="header-container container">
    <div class="header-brand-group">
      <a class="brand header-brand" href="/" aria-label="CourseIt home">
        <span class="brand-crest" aria-hidden="true">
          <!-- Graduation Cap SVG -->
          <span class="crest-glow"></span>
        </span>
        <span class="brand-wordmark">CourseIt</span>
        <span class="brand-sub-badge">v2.5</span>
      </a>
    </div>
    <nav class="main-nav architectural-nav" aria-label="Main navigation">
      <a class="nav-link" href="/#features">Features</a>
      <a class="nav-link" href="/#how-it-works">How It Works</a>
      <a class="nav-link" href="/#courses">Courses</a>
      <a class="nav-link" href="/pricing">Pricing</a>
      <a class="nav-link" href="/community">Community</a>
    </nav>
    <div class="header-right-actions">
      <div class="header-telemetry-pill" title="NVIDIA Nemotron 70B Active">
        <span class="telemetry-dot"></span>
        <span class="telemetry-text">Nemotron 70B</span>
      </div>
      <button class="header-icon-button theme-toggle" type="button" aria-label="Toggle theme">
        <!-- Sun / Moon SVGs -->
      </button>
      <!-- Auth CTAs -->
      <button class="header-icon-button mobile-nav-toggle" id="mobile-nav-toggle" type="button" aria-label="Toggle menu">
        <!-- Hamburger SVGs -->
      </button>
    </div>
  </div>
  <!-- Mobile Drawer -->
</header>
```

### 3.2 Studio Command Console (Course Launcher)
```html
<div class="special-launcher-card studio-command-console">
  <!-- 3 Equal-Width Symmetrical Mode Tabs -->
  <div class="launcher-mode-tabs grid-triad" role="tablist" aria-label="Generation Mode">
    <button class="launcher-mode-tab is-active" data-launcher-mode="full" type="button" role="tab" aria-selected="true">
      <span class="mode-tab-icon">⚡</span>
      <div class="mode-tab-info">
        <strong class="mode-tab-text">Full Curriculum</strong>
        <span class="mode-tab-sub">Comprehensive</span>
      </div>
    </button>
    <button class="launcher-mode-tab" data-launcher-mode="placement" type="button" role="tab" aria-selected="false">
      <span class="mode-tab-icon">🎯</span>
      <div class="mode-tab-info">
        <strong class="mode-tab-text">Diagnostic Skip</strong>
        <span class="mode-tab-sub save">Save 50%+</span>
      </div>
    </button>
    <button class="launcher-mode-tab" data-launcher-mode="paced" type="button" role="tab" aria-selected="false">
      <span class="mode-tab-icon">⏱️</span>
      <div class="mode-tab-info">
        <strong class="mode-tab-text">Daily Paced Habit</strong>
        <span class="mode-tab-sub">15-30m/day</span>
      </div>
    </button>
  </div>

  <!-- Command Input Bar -->
  <form class="special-launcher-form studio-command-form" id="special-launcher-form">
    <div class="studio-command-bar">
      <div class="studio-command-prefix" aria-hidden="true">
        <svg class="special-yt-icon" viewBox="0 0 24 24" width="22" height="22" fill="#ff0000">...</svg>
      </div>
      <input id="special-launcher-input" class="studio-command-input" type="url" placeholder="Paste YouTube video or playlist URL..." required autocomplete="off" />
      <button class="studio-command-clear" id="special-launcher-clear" type="button" aria-label="Clear URL" hidden>✕</button>
      <button class="button button-primary studio-command-submit" id="special-launcher-submit" type="submit">
        <span>Build My Course</span>
        <svg class="submit-arrow" viewBox="0 0 24 24" ...></svg>
      </button>
    </div>
  </form>

  <!-- 3 Equal-Width Symmetrical Curated Masterclass Chips -->
  <div class="special-launcher-starters-deck">
    <span class="starter-label">OR EXPLORE CURATED MASTERCLASSES:</span>
    <div class="starter-chips-cluster grid-triad">
      <button class="starter-chip" data-url="..." type="button">
        <span class="starter-chip-icon">🐍</span>
        <span class="starter-chip-title">Python 3 Masterclass</span>
        <span class="starter-chip-tag">100 Days</span>
      </button>
      <button class="starter-chip" data-url="..." type="button">
        <span class="starter-chip-icon">⚛️</span>
        <span class="starter-chip-title">React &amp; Next.js 15</span>
        <span class="starter-chip-tag">Modern</span>
      </button>
      <button class="starter-chip" data-url="..." type="button">
        <span class="starter-chip-icon">🐳</span>
        <span class="starter-chip-title">Docker &amp; Kubernetes</span>
        <span class="starter-chip-tag">DevOps</span>
      </button>
    </div>
  </div>
</div>
```

### 3.3 Stageshow Bounded Video Player Full-Bleed Fix
```css
/* Eliminates the 146px white gap completely */
.stage-canvas-wrap {
  position: relative;
  min-height: 420px;
  background: #080706;
  border-radius: 0 0 var(--radius-xl, 16px) var(--radius-xl, 16px);
  overflow: hidden;
}

.stage-player-surface {
  position: relative;
  width: 100%;
  min-height: 420px;
  background: #080706;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1.75rem;
  box-sizing: border-box;
  background-image: radial-gradient(circle at 50% 40%, rgba(30, 26, 22, 0.4) 0%, transparent 80%);
}
```

### 3.4 Kinetic Motioned Editorial Footer
```html
<footer class="site-footer editorial-footer motion-footer" role="contentinfo">
  <!-- Kinetic Motion Background Layer -->
  <div class="footer-motion-canvas" aria-hidden="true">
    <div class="footer-aurora-blob aurora-1"></div>
    <div class="footer-aurora-blob aurora-2"></div>
    <div class="footer-aurora-blob aurora-3"></div>
    <div class="footer-dot-matrix"></div>
    <div class="footer-horizon-beam"></div>
  </div>

  <div class="footer-top-grid container">
    <div class="footer-brand-col">
      <a class="footer-brand" href="/" aria-label="CourseIt home">
        <span class="brand-crest" aria-hidden="true">...</span>
        <span class="brand-wordmark">CourseIt</span>
      </a>
      <p class="footer-mission-statement">
        The autonomous video-to-mastery workspace. CourseIt transforms public YouTube videos and lectures into structured curriculums, active-recall quizzes, and habit-forming daily study passes.
      </p>
      <div class="footer-telemetry-pill" aria-label="System status">
        <span class="telemetry-dot live"></span>
        <span class="telemetry-label">Nemotron 70B Engine Online</span>
      </div>
    </div>

    <div class="footer-nav-col">
      <h4 class="footer-col-title">Product</h4>
      <ul class="footer-nav-list">
        <li><a href="/#features">Curriculum Builder</a></li>
        <li><a href="/#features">Adaptive Placement</a></li>
        <li><a href="/#features">Timestamp Quizzes</a></li>
        <li><a href="/#courses">Course Library</a></li>
        <li><a href="/pricing">Free Access Plan</a></li>
      </ul>
    </div>

    <div class="footer-nav-col">
      <h4 class="footer-col-title">Platform &amp; Legal</h4>
      <ul class="footer-nav-list">
        <li><a href="...">Privacy Policy</a></li>
        <li><a href="...">Terms of Service</a></li>
        <li><a href="/about">Security Architecture</a></li>
        <li><a href="/community">Open Community</a></li>
      </ul>
    </div>

    <div class="footer-nav-col">
      <h4 class="footer-col-title">Connect</h4>
      <ul class="footer-nav-list">
        <li><a href="/about">About CourseIt</a></li>
        <li><a href="...">Contact Support</a></li>
        <li><a href="/community">Community Roadmaps</a></li>
        <li><a href="https://github.com" target="_blank" rel="noreferrer">GitHub Repository</a></li>
      </ul>
    </div>
  </div>

  <div class="footer-bottom-bar container">
    <div class="footer-bottom-inner">
      <p class="footer-copyright">© 2026 CourseIt Learning Workspace. Built for autonomous lifelong mastery.</p>
      <div class="footer-disclaimer-badges">
        <span class="footer-disclaimer-pill">Videos play via YouTube Embedded Player API. Creators retain all views &amp; monetization.</span>
        <span class="footer-disclaimer-pill highlight">Zero tracking cookies · Local SQLite data sovereignty</span>
        <button class="footer-back-to-top" id="footer-back-to-top" type="button" aria-label="Scroll back to top">Back to top ↑</button>
      </div>
    </div>
  </div>
</footer>
```

```css
/* Kinetic Motion Background Styles */
.site-footer.editorial-footer.motion-footer {
  position: relative;
  overflow: hidden;
  background: #0e0d0b;
  color: #edeae3;
  padding: 5rem 0 2.5rem;
  margin-top: 5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.footer-motion-canvas {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.footer-aurora-blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.22;
  will-change: transform;
}

.footer-aurora-blob.aurora-1 {
  width: 450px;
  height: 450px;
  background: radial-gradient(circle, #c2410c 0%, rgba(194, 65, 12, 0) 70%);
  top: -100px;
  left: 10%;
  animation: auroraOrbit1 18s ease-in-out infinite alternate;
}

.footer-aurora-blob.aurora-2 {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, #d97706 0%, rgba(217, 119, 6, 0) 70%);
  bottom: -150px;
  right: 15%;
  animation: auroraOrbit2 22s ease-in-out infinite alternate;
}

.footer-aurora-blob.aurora-3 {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, #4f46e5 0%, rgba(79, 70, 229, 0) 70%);
  top: 20%;
  right: 35%;
  animation: auroraOrbit3 25s ease-in-out infinite alternate;
}

@keyframes auroraOrbit1 {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(60px, 40px) scale(1.15); }
  100% { transform: translate(-40px, 80px) scale(0.9); }
}

@keyframes auroraOrbit2 {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-80px, -50px) scale(1.2); }
  100% { transform: translate(50px, -30px) scale(0.85); }
}

@keyframes auroraOrbit3 {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(40px, -60px) scale(1.1); }
  100% { transform: translate(-70px, 30px) scale(0.95); }
}

.footer-dot-matrix {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(255, 255, 255, 0.12) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: radial-gradient(ellipse 70% 60% at 50% 50%, #000 30%, transparent 85%);
  -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 50%, #000 30%, transparent 85%);
  opacity: 0.6;
}

.footer-horizon-beam {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(194, 65, 12, 0.5) 25%, rgba(217, 119, 6, 0.8) 50%, rgba(79, 70, 229, 0.5) 75%, transparent 100%);
  background-size: 200% 100%;
  animation: horizonBeamScan 8s linear infinite;
}

@keyframes horizonBeamScan {
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}

.footer-top-grid, .footer-bottom-bar {
  position: relative;
  z-index: 1;
}

.footer-back-to-top {
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.06);
  color: #edeae3;
  padding: 0.25rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.footer-back-to-top:hover {
  background: rgba(194, 65, 12, 0.2);
  border-color: #c2410c;
  color: #f97316;
  transform: translateY(-2px);
}

@media (prefers-reduced-motion: reduce) {
  .footer-aurora-blob, .footer-horizon-beam {
    animation: none !important;
  }
}
```
