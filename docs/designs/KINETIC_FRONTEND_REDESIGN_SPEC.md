# Architecture & Design Specification: CourseIt Kinetic Frontend Overhaul
## Premium Scroll-Driven Knowledge Atelier & Kinetic Motion Experience

**Document Status**: Approved EGM Specification (Post-Goldfish Resolution)  
**Date**: November 19, 2026  
**Authors**: Elephant (Lead System Architect), `egm-design`, `egm-implementation-readiness`  
**Target Systems**: `public/app.js`, `public/styles.css`, `public/tokens.css` (Strictly scoped to frontend website; ZERO modification to dashboard/workspace views)  
**Design Reference Standards**: `scroll-craft` (Approved Ten-Site Standard & Refuse List), `stageshow` (Believable Miniature Product UI), `lemo-opuscar` (Filmic Materiality & Audio/Visual Choreography), `motion-design-skill` (Timing, Easing & Narrative Physics)  
**Resolution Document**: `docs/designs/KINETIC_FRONTEND_REDESIGN_RESOLUTION.md`  
**Verification Harness**: `scripts/test_runner.mjs`, Playwright Viewport Matrix (Desktop 1440/1280, Tablet 1024/768, Mobile 390/360)

---

## 1. Executive Summary & Design Rationale

### 1.1 The "AI / Vibe-Coded" Trap and Why It Fails
Most contemporary AI-generated or "vibe-coded" SaaS landing pages share an identical, instantly recognizable pattern:
1. **The Hero Clone**: An oversized centered headline with a multi-color gradient (`background-clip: text`), a floating purple/cyan glowing blur sphere behind it, floating pill badges with lightning bolt emojis (`AI-Powered ⚡`), and a generic rounded search box.
2. **The Bento Grid Clone**: Four or five bordered cards (`border: 1px solid rgba(255,255,255,0.1)` with 24px border radius), each featuring a tiny icon in a colored box, an artificial `01 / 06` counter, and a list of generic chips ("Zero Ads", "100% Private").
3. **The Fake Matrix & Accordion**: A 3-column table comparing "Passive YouTube" vs "Traditional MOOCs" vs "Us" filled with biased green checkmarks, followed by a generic accordion FAQ and a 4-column footer link dump.

This aesthetic is instantly dismissed by human users as generic, superficial, and unconvincing. It feels like an AI template rather than an authentic, high-mastery tool.

### 1.2 The New Standard: The Kinetic Knowledge Atelier
CourseIt is not a generic SaaS product. **CourseIt is an autonomous video-to-mastery workspace that liberates self-directed learners from the video completion crisis.**

People drown in 10-hour lecture playlists because video is linear, passive, and algorithmic. CourseIt decomposes video into atomic units of mastery:
- Adaptive diagnostic skips (cutting 50%+ of time)
- Synchronized AI study notes synthesized from spoken audio
- Bounded, ad-free focus video playback
- Active-recall timestamp-replay quizzes

The frontend experience must communicate this with **tactile physical realism, filmic craft, and cinematic motion**:
- **Grammar**: Chaptered Split-Stage Atelier with Kinetic Timeline & Spatial Canvas.
- **Physicality**: Architectural precision instrument aesthetic (monospaced tabular numbers, sub-pixel rules, tactile brass/amber focus, optical badges, and warm paper/obsidian canvas).
- **The Signature Move**: The **Interactive Waveform & Neural Decomposition Synthesizer**—a custom 60fps Canvas orthographic engine simulating the real-time demuxing of a chaotic YouTube video stream into structured knowledge crystals, playable and scrubbable by the user with zero CPU leaks or external dependencies.

---

## 2. The 6-Dimension Fingerprint Gate (Scroll-Craft Protocol)

To ensure this build is completely unrepeatable and distinct from standard web templates:

| Dimension | Standard SaaS / AI Template | CourseIt Kinetic Atelier | Verification Status |
|:---|:---|:---|:---|
| **1. Page Grammar** | Centered Stacked Bento Grid | **Chaptered Split-Stage & Kinetic Surface** | Passed (Distinct) |
| **2. Navigation Model** | Floating frosted capsule with generic links | **Architectural Instrument Bar** with integrated telemetry gauge and session-anchored profile portal | Passed (Distinct) |
| **3. Hero Architecture** | Centered headline with background purple blob | **Asymmetric Telemetry Deck & Live Neural Decomposer** with physical input bay and reactive starter reels | Passed (Distinct) |
| **4. Act Shape & Rhythm** | Identical 3-column cards repeated 4 times | **5 Distinct Spatial Acts**: Tension → Deconstruction → Kinetic Synthesis → Daily Orbit → The Open Ledger | Passed (Distinct) |
| **5. Closing Structure** | Centered CTA card with "Get Started Free" button | **Local Sovereignty Telemetry Audit & Architecture Spec** with instant interactive launcher dock | Passed (Distinct) |
| **6. Signature Move** | Static SVG screenshot or looping CSS spin | **Interactive Canvas Flow Synthesizer**: Live audio waveform raycasting & stream-to-lesson crystal transition | Passed (Bespoke) |

---

## 3. The 5 Spatial Acts & Feeling Curve

The page structure follows a deliberate emotional curve:

```
[Act 1: The Crisis (Tension)] 
   -> [Act 2: The Neural Demuxer (Discovery)] 
      -> [Act 3: The Three Proofs (Empowerment)] 
         -> [Act 4: The Habit Orbit (Rhythm)] 
            -> [Act 5: The Open Catalog & Atelier Invitation (Mastery)]
```

### Act 1: The Asymmetric Hero & Neural Intake Console (0vh - 100vh)
- **Feeling**: Intense focus and relief—the immediate recognition that long video overwhelm is solved.
- **Visual Structure**:
  - Top: Precision Architectural Studio Header (`.site-header`).
  - Left Stage (55% width desktop, 100% on mobile): Editorial display headline (`font-family: var(--font-display)`), measure capped at 52ch. Subtitle in calibrated slate with crisp optical tracking.
    - *Invariant Substring*: Must retain `"Turn any YouTube video into"` for test suite compatibility.
  - Command Deck (`#special-launcher-form`): Hardware input console featuring mode toggle selector (`[data-launcher-mode]`: `Full Curriculum`, `Diagnostic Skip`, `Daily Paced`), responsive input (`#special-launcher-input`), clear button (`#special-launcher-clear`), and submit button.
  - Cross-Auth Persistence: If a guest configures a URL and mode, it is saved in `sessionStorage("courseit-pending-build")` across the auth redirect.
  - Interactive Starter Reels: Clickable verified masterclasses for Python 3 (100 Days), React 19 Architecture, and Docker/Kubernetes that populate the command deck and update Act 2 telemetry in real time.
  - Right Stage (45% width desktop, full-width below): The **Interactive Kinetic Stream Synthesizer** (Canvas 2D orthographic raycaster simulating YouTube audio stream decomposition).

### Act 2: The Neural Demuxer (Deconstruction & Synthesis) (100vh - 200vh)
- **Feeling**: Fascination—watching passive video turn into structured knowledge.
- **Visual Structure**:
  - Live Cognitive Metrics Ribbon / Rail: Linked directly to the active starter reel (e.g. Python 3: 48h video → 22h mastery time; React 19: 14h video → 6.5h mastery time).
  - Transformation Pipeline:
    1. *Raw Ingestion*: Video packet stream & audio wave extraction.
    2. *Semantic Clustering*: Natural topic boundaries detected from transcript audio timestamps.
    3. *Lesson Crystalization*: Clean, timestamped lesson modules ready for study.

### Act 3: The Three Tactile Proofs (Stageshow Showcase) (200vh - 350vh)
- **Feeling**: Tangible confidence—the user sees real, believable product interfaces operating with realistic physics.
- **Visual Structure**:
  - Anchor `id="features"`.
  - Fixed aspect-ratio container (`min-height: 480px; overflow: hidden;`) guaranteeing **0 CLS**.
  - Interactive 3-way hardware selector switch:
    - **Proof 01: Adaptive Diagnostic Placement**: Test out of fundamentals; dynamic strikethrough of known lessons, recalculating course duration from 6h 02m down to 2h 40m in real time.
    - **Proof 02: Bounded Focus Player**: The anti-YouTube player. No recommendation sidebars, no algorithmic traps, frosted controls, synchronized AI study notes sliding into view alongside video audio.
    - **Proof 03: Timestamp Replay Checkpoint**: Active recall quiz where an incorrect answer illuminates a direct "Jump to 03:12" button with video playhead seek.
  - Stageshow Browser Chrome: Authentic window chrome with status dot, live URL pill (`#stage-chrome-url`), and telemetry indicator.

### Act 4: The Daily Habit Orbit (350vh - 450vh)
- **Feeling**: Calm control—learning is no longer a chaotic mountain, but a manageable daily rhythm.
- **Visual Structure**:
  - Interactive Tactile Pace Dial: 15m, 30m, 45m, 60m, 90m daily commitment buttons (`.pace-button[data-pace]`).
  - Projected Finish Date & Dynamic Orbit Tracker: Calculates completion milestones and continuous streak visualization with zero AI puffery (`#demo-summary`, `#pace-preview-calc`, `#pace-preview-streak`).

### Act 5: Curated Curriculums & Local Sovereignty Audit (450vh - 600vh)
- **Feeling**: Sovereignty and invitation.
- **Visual Structure**:
  - Filterable Masterclass Catalog: Anchor `id="courses"`. Category switches (`.special-cat-filter[data-cat-filter]`: `all`, `ai`, `web`, `cs`, `productivity`) with high-density course cards (`#special-course-grid`, `.course-card[data-category]`).
  - **Local Sovereignty Telemetry Audit & Architecture Spec**:
    - Live local SQLite database schema and storage inspect panel (showing active table sizes, 0 tracking cookies, local JSON export payload preview).
    - Privacy architecture blueprint proving direct client-to-YouTube/Nemotron stream paths with zero intermediary surveillance.
  - Editorial Closing Invitation: Fast launcher with zero friction.
  - Archival Console Footer (`footer.site-footer`): Hardware diagnostic status, local SQLite data guarantees, keyboard shortcuts guide (`Ctrl+B`, `Esc`), and navigation links.

---

## 4. Frontend Website Pages Scope (A to Z)

| Route | Page | Purpose & Redesign Scope |
|:---|:---|:---|
| `/` | **Home Page** | The complete 5-act Kinetic Atelier experience with the Canvas Waveform Synthesizer, Stageshow proof triad, tactile pace dial, catalog, and closing deck. |
| `/pricing` | **Pricing & Quota Page** | The "Zero-Rent Manifesto". Displays fair-use quotas (5 builds, 30h/mo), token economics explanation, and FAQ. *Must include substring "No payment required".* |
| `/login` | **Authentication Portal** | Tactile focus vault entrance. Clean provider auth cards (Google, GitHub, X), development demo learner button, and privacy assurances. *Must include substrings "Sign in" / "Continue with".* |
| `/courses/:slug` | **Course Page (Bifurcated)** | **Guest / Unenrolled**: Cinematic overview with video showcase, syllabus topic topology, time-saved calculation, and enrollment CTA. <br>**Enrolled / Owner**: Strictly preserved functional syllabus workspace (`#day-panel`, lesson links, `#plan-form` pace controls). |
| `/roadmaps` | **Roadmaps (Protected Workspace)** | **Remains strictly an authenticated workspace route**. Public roadmap discovery is anchored under `/community?tab=roadmaps`, and individual public roadmaps are viewable at `/roadmaps/:id`. |
| `/community` (public) | **Community Hub** | Public learner showcases, shared roadmaps, and community contributions. |
| `/about` | **About CourseIt** | System architecture, local-first philosophy, NVIDIA Nemotron 70B integration, and local SQLite data sovereignty. |
| `/privacy` | **Privacy Policy** | Forensic policy detailing zero tracking cookies, local browser storage, and API transmission boundaries. |
| `/terms` | **Terms of Service** | Intellectual property rights (YouTube creators retain 100% video rights and views), fair use guidelines. |

---

## 5. Refuse List & Quality Floor

1. **NO Gradient Text**: Headings must be rendered in true, high-contrast typography (`var(--color-ink)`).
2. **NO Stock AI Purple / Cyan Blobs**: Lighting is physical, specular, and warm (amber/vermilion/gold on paper or obsidian).
3. **NO Repetitive Bento Grids**: No 4-box grids with identical borders and meaningless chip strips.
4. **NO Invented Statistics or Puffery**: No "Loved by 100,000+ developers". Only authentic system telemetry tied to real starter reels and local SQLite metrics.
5. **NO Floating Fraction Badges (01 / 06)**: Numbered fraction badges floating on card corners are prohibited (ordinal index of hardware tabs/proofs is permitted).
6. **NO Horizontal Scrollbars**: Layouts must be tested on 1280px, 1024px, 768px, 390px, and 360px viewports with zero horizontal overflow.
7. **NO Layout Shifts (CLS 0)**: Stageshow window must enforce fixed container height (`min-height: 480px; overflow: hidden;`).

---

## 6. Kinetic Canvas & Lifecycle Engine Specification

```javascript
// Lifecycle & Defensive Node.js VM Safety Contract
let heroCanvasRafId = null;
let heroCanvasObserver = null;

function initHeroCanvas() {
  const canvas = document.getElementById("atelier-stream-canvas");
  if (!canvas || typeof canvas.getContext !== "function") return; // Node.js VM safety!
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    renderStaticHeroCanvas(canvas);
    return;
  }
  destroyHeroCanvas();
  
  const ctx = canvas.getContext("2d");
  // 60fps orthographic raycaster simulation loop
  // ...
  
  heroCanvasObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) resumeHeroCanvas();
    else pauseHeroCanvas();
  });
  heroCanvasObserver.observe(canvas);
}

function destroyHeroCanvas() {
  if (heroCanvasRafId) {
    cancelAnimationFrame(heroCanvasRafId);
    heroCanvasRafId = null;
  }
  if (heroCanvasObserver) {
    heroCanvasObserver.disconnect();
    heroCanvasObserver = null;
  }
}
```

---

## 7. DOM Contract & Functional Selector Mapping Table

| Component | Selector ID / Data Attribute | Functional Contract |
|:---|:---|:---|
| **Command Deck** | `#special-launcher-form` | Submit handler builds course or redirects to `/login` with stored intent |
| **URL Input** | `#special-launcher-input` | Validates YouTube URL |
| **Clear Button** | `#special-launcher-clear` | Clears URL input |
| **Mode Selector** | `[data-launcher-mode]` | Toggles `full`, `placement`, `paced` |
| **Starter Reels** | `.starter-chip[data-url]` | Fills input and updates Act 2 telemetry |
| **Catalog Anchor** | `#courses` | Contextual back navigation anchor (`getCourseBackNavigation()`) |
| **Category Filters**| `.special-cat-filter[data-cat-filter]` | Filters `.course-card[data-category]` |
| **Stageshow Triad** | `[data-stage-tab]` | Switches between `placement`, `player`, `quiz` views |
| **Pace Dial** | `.pace-button[data-pace]` | Recalculates `#demo-summary`, `#pace-preview-calc`, `#pace-preview-streak` |

---

## 8. Verification & Multi-Viewport Plan
1. `scripts/test_runner.mjs`: All 36 regression & route dispatch tests must pass.
2. `scratch/verify_frontend_viewports.mjs`: Multi-viewport headless Playwright test (1440, 1280, 1024, 768, 390, 360) verifying zero horizontal overflow.
3. `graphify update .`: Synchronize the codebase AST knowledge graph post-implementation.
