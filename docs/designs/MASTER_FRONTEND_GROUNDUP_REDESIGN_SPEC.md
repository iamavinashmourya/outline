# Architecture & Design Specification: CourseIt Master Frontend Ground-Up Overhaul
## Premium Scroll-Craft Knowledge Atelier & Realistic Interactive Motion Experience

**Document Status**: Draft for Dual Goldfish Review (EGM Phase 1)  
**Date**: November 19, 2026  
**Author**: Elephant (Lead System Architect)  
**Target Codebase**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `public/index.html` (Strictly scoped to frontend website; ZERO modification to dashboard/workspace views)  
**Design Reference Standards**: 
- `scroll-craft` (Approved Ten-Site Standard & Refuse List)
- `stageshow` (Believable Miniature Product UI & Tactical Micro-interactions)
- `Google Flow 3D` (Fluid Streamline Vector Field with Physical Inertia & Depth Planes)
- `motion-design` (Timing, Stagger, Choreography & Narrative Physics)

---

## 1. Executive Rationale: The "AI / Vibe-Coded" Purge

### 1.1 The Anti-Pattern to Eradicate
Previous iterations fell into the classic "vibe-coded" AI template trap:
- Pseudo-sci-fi buzzwords: `"Quantum Observatory"`, `"Neural Demuxer"`, `"Holo-Decks"`, `"Diagnostic Warp"`, `"Acoustic & Waveform Slicing"`.
- Clichéd visual tropes: Neon purple/cyan drop shadows, floating badge pills with lightning bolts, artificial `01 / 06` corner chips, and generic gradient text.
- Hollow statistics: Claims disconnected from actual application mechanics.

### 1.2 The New Standard: The Precision Learning Atelier
CourseIt solves an authentic, painful human problem: **people drown in 10-hour YouTube tutorial playlists because video is linear, passive, and distracting.**

CourseIt transforms long-form video into an active, structured learning workspace:
1. **Interactive Curriculum Mapping**: Deconstructs video into daily modules.
2. **Diagnostic Placement**: Tests out of known concepts to skip up to 50%+ of redundant content.
3. **Bounded Focus Player**: Removes algorithmic distractions and provides synchronized notes.
4. **Active Recall Verification**: Timestamped quizzes that jump straight to the source moment on mistakes.

The frontend website must feel like a **precision-machined software instrument**—tactile, grounded, calm, and intensely capable.

---

## 2. Scroll-Craft Protocol & The 6-Dimension Fingerprint Gate

To guarantee an unrepeatable, distinctive build that rejects standard web templates:

| Dimension | Standard AI / SaaS Pattern | CourseIt Precision Atelier | Compliance Rule |
|:---|:---|:---|:---|
| **1. Page Grammar** | Stacked 3-column bento grids | **Live Surface & Chaptered Split-Stage** | Hybrid editorial-instrument layout |
| **2. Navigation** | Floating rounded pill with generic links | **Architectural Studio Masthead** | Asymmetric, sub-pixel milled border, integrated system telemetry |
| **3. Hero Stage** | Centered headline with purple glow blob | **Asymmetric Command Stage with Google Flow 3D Field** | Left: Editorial input deck. Right/Background: Interactive 3D vector streamline field |
| **4. Feature Acts** | 4 identical boxed cards with icons | **3 Tactile Stageshow Demonstrations** | Believable interactive product surfaces with authentic physics & zero CLS |
| **5. Closing Structure**| Big centered CTA box | **Local Sovereignty Telemetry Audit & Architecture Manifest** | Proof of local SQLite storage, zero tracking cookies, embedded player ethics |
| **6. Signature Move** | Loop CSS pulse or floating card | **Google Flow 3D Vector Streamlines & Interactive Stageshow Scrubber** | Pointer-reactive 60fps particle fluid dynamics & live lesson fast-track simulator |

---

## 3. The 5 Spatial Acts & Emotional Curve

```
[Act 1: The Command Stage] 
   -> [Act 2: The Three Tactile Demonstrations] 
      -> [Act 3: The Daily Cadence Engine] 
         -> [Act 4: The Curated Masterclasses] 
            -> [Act 5: Data Sovereignty Manifest & Archival Footer]
```

### Act 1: The Asymmetric Hero & Studio Command Console (0vh - 100vh)
- **Feeling**: Immediate clarity and agency—the relief of knowing a 10-hour lecture can be mastered efficiently.
- **Visual Composition**:
  - **Header (`.site-header`)**: Architectural precision masthead. Clean brand wordmark (`COURSEIT`), functional navigation links (`Curriculum`, `Interactive Stage`, `Pacing`, `Commons`, `Pricing`), discreet live status badge (`Local SQLite · YouTube Player API · Zero Tracking`), optical theme switch, and direct action button (`Launch Studio`).
  - **Left Stage (60% Desktop)**:
    - Kicker: `PRECISION VIDEO-TO-COURSE ENGINE`
    - Editorial Headline: Large display type with balanced tracking. Must contain immutable test invariant: `"Turn any YouTube video into a structured mastery workspace."`
    - Measure: 52ch maximum width. Crisp secondary text in calibrated slate.
    - **Studio Command Bar (`#special-launcher-form`)**:
      - Mode selection switches (`Full Curriculum`, `Fast-Track Diagnostic`, `Daily Paced`).
      - YouTube URL input with clean prefix icon, paste action, clear button (`#special-launcher-clear`), and primary submit trigger.
      - Starter Reel Presets: Direct one-click chips for authentic courses (Python 3 Masterclass, React 19 Architecture, Docker & Kubernetes Systems).
  - **Right Stage / Ambient Canvas (`#atelier-stream-canvas`)**:
    - **Google Flow 3D Vector Streamlines**: A custom HTML5 Canvas simulation rendering 3D particle streamlines that flow along mathematical curl noise vectors.
    - Reacts smoothly to mouse pointer movement with subtle fluid velocity.
    - 60fps performance with strict `requestAnimationFrame` lifecycle management and `IntersectionObserver` pause on scroll.
    - Gracefully handles `prefers-reduced-motion` by rendering an elegant static vector contour.

### Act 2: The Three Tactile Stageshow Demonstrations (100vh - 250vh)
- **Feeling**: Tangible confidence—seeing the actual software interfaces working in real time.
- **Interactive Stage Window (`.stageshow-stage-window`)**:
  - Authentic browser window chrome with macOS control dots, live URL pill (`courseit.local/courses/...`), and viewport telemetry.
  - Interactive 3-way hardware selector switch:
    1. **Demonstration 01: Adaptive Diagnostic Placement**:
       - An interactive mini-quiz question.
       - Selecting the correct answer visibly strikes through mastered syllabus lessons on the left rail and drops total course commitment from `6h 15m` down to `2h 40m` with a satisfying animation.
    2. **Demonstration 02: Bounded Focus Player**:
       - The antithesis of YouTube's algorithmic feed: zero recommended videos, zero comment distractions.
       - Realistic video viewport with custom playback scrub bar, speed toggle (1.25x), and synchronized interactive Markdown notes sliding into view as the playhead advances.
    3. **Demonstration 03: Active Recall Timestamp Replay**:
       - Interactive quiz checkpoint. Selecting an incorrect option displays a targeted "Replay 03:12 that explains it" action button with visual seeking.
  - **CLS Guarantee**: Container enforces a fixed minimum height (`min-height: 480px; overflow: hidden;`) to prevent layout shifts during tab switching.

### Act 3: The Daily Cadence Engine (250vh - 350vh)
- **Feeling**: Calm control—turning an intimidating marathon into an effortless daily habit.
- **Interactive Pace Console (`.special-pace-box`)**:
  - Tactile commitment pills: `15m / day`, `30m / day`, `45m / day`, `60m / day`, `90m / day`.
  - Dynamic milestone calculator: Computes finish date, daily chapter allocation, and projected study streak (`#demo-summary`, `#pace-preview-calc`, `#pace-preview-streak`).
  - Zero fake statistics; calculations are strictly mathematical based on real course lengths.

### Act 4: Curated Stream Catalog (350vh - 480vh)
- **Feeling**: Immediate utility—ready-to-learn masterclasses available right now.
- **Stream Grid (`#courses`)**:
  - Category filter pills: `All`, `Full-Stack Web`, `AI & Machine Learning`, `Systems & Cloud`, `Productivity`.
  - High-density course cards showing real video thumbnails, lesson counts, verified durations, and creator credits.
  - Direct links to course overviews and sample lessons.

### Act 5: Data Sovereignty Manifest & Archival Footer (480vh - 600vh)
- **Feeling**: Respect, privacy, and lasting trust.
- **The Sovereignty Vault**:
  - **Local SQLite Engine**: All notes, progress, and syllabi reside in the browser/local SQLite instance. No data harvesting.
  - **Official YouTube Player API**: Videos stream through YouTube's sanctioned player; creators receive full view counts, ad monetization, and watch time.
  - **Zero Surveillance Cookies**: No tracking pixels, no telemetry trackers. Single-digit millisecond load times.
  - **Open JSON Portability**: Complete 1-click export of your personal learning history.
- **Archival Footer (`.site-footer`)**:
  - Clean 4-column architectural layout: Architecture, Sovereignty, Community, Access.
  - Live system status badge: `LOCAL SQLITE ACTIVE // PRIVACY GUARANTEED`.
  - Keyboard shortcuts guide: `Ctrl+B` (Toggle Sidebar), `Esc` (Close Overlays).

---

## 4. Frontend Website Pages Scope (A to Z)

| Route | Page | Scope & Redesign Specifications |
|:---|:---|:---|
| `/` | **Home Page** | Complete 5-act Precision Atelier experience with Google Flow 3D canvas, Stageshow demonstrations, Pace dial, catalog, and sovereignty vault. |
| `/pricing` | **Pricing & Fair Use** | Re-engineered as the **Zero-Rent Open Architecture Manifesto**. Clear telemetry of fair-use limits (5 builds, 30h rolling), comparison against bloated course subscription models, and interactive FAQ. *Must contain immutable string "No payment required".* |
| `/login` | **Authentication Vault** | High-tactile authentication screen with crisp OAuth keys (Google, GitHub, X), development demo login button, and data privacy notice. *Must contain immutable strings "Sign in" / "Continue with".* |
| `/courses/:slug` (Guest View) | **Course Overview** | Cinematic course syllabus preview for prospective learners. Displays creator credentials, course duration, interactive daily modules breakdown, sample lesson access, and direct "Enroll" / "Start Learning" triggers. |
| `/about` | **About CourseIt** | System architecture whitepaper: explaining the YouTube-to-mastery compiler, local SQLite storage engine, and distraction-free philosophy. |
| `/privacy` | **Privacy Policy** | Clear, plain-language privacy pledge: zero tracking cookies, local client-side state, API transmission boundaries. |
| `/terms` | **Terms of Service** | Fair use compliance, YouTube API Terms of Service alignment, creator rights preservation. |
| `/community` (Public) | **Commons Hub** | Public syllabi and roadmaps shared by self-directed learners worldwide. |

---

## 5. Scope Boundary & Protection of Dashboard

To strictly respect the user's directive:
- **STRICT EXCLUSION**: The authenticated workspace shell (`.workspace-shell`, `#app-sidebar`, `#app-header`, `/dashboard`, `/my-courses`, `/new`, `/roadmaps`, `/notes`, `/inbox`, `/settings`, `/profile`, and the lesson player controller `CustomPlayerController`) is **100% OFF LIMITS** and must remain completely untouched.
- **CSS Isolation**: All new styles must be strictly prefixed and encapsulated under `.site-header`, `.site-footer`, `.atelier-site-wrap`, `.atelier-hero`, `.stageshow-window`, `.pricing-page`, `.legal-page`, `.auth-stage`. No bleeding into `.workspace-shell` or `.lesson-workspace`.

---

## 6. Technical & Performance Specifications

### 6.1 Google Flow 3D Canvas Lifecycle & Safety Contract
```javascript
let heroCanvasRafId = null;
let heroCanvasObserver = null;

function initHeroCanvas() {
  const canvas = document.getElementById("atelier-stream-canvas");
  // Defensive guard for Node.js vm.createContext test runner
  if (!canvas || typeof canvas.getContext !== "function") return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    renderStaticHeroCanvas(canvas);
    return;
  }
  destroyHeroCanvas();

  const ctx = canvas.getContext("2d");
  let width = (canvas.width = canvas.parentElement.offsetWidth);
  let height = (canvas.height = canvas.parentElement.offsetHeight);

  // Particle vector streamline field calculation
  // ...
  
  // Pause rAF when scrolled out of view to save battery & CPU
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

### 6.2 Test Suite Invariant Assertions
The following string and selector invariants must be strictly maintained to guarantee 100% test pass on `scripts/test_runner.mjs`:
1. `/`: Contains `"Turn any YouTube video into"`
2. `/pricing`: Contains `"No payment required"`
3. `/login`: Contains `"Sign in"` or `"Continue with"`
4. Form selectors: `#special-launcher-form`, `#special-launcher-input`, `#special-launcher-clear`
5. Navigation and catalog anchors: `#courses`, `#features`, `#how-it-works`
6. Stageshow controls: `[data-stage-tab]`, `#stage-chrome-url`, `#stage-player-play-btn`, `#stage-replay-jump-btn`
7. Pace controls: `.pace-button[data-pace]`, `#demo-summary`, `#pace-preview-calc`, `#pace-preview-streak`

---

## 7. Verification Plan

1. **Syntax & Unit Test Verification**: Run `node scripts/test_runner.mjs` (must pass 36/36 tests with 0 failures).
2. **Live Integration Verification**: Run `node scripts/test_live_server.mjs` (must verify API contracts, auth routes, and static assets).
3. **Multi-Viewport Headless Audit**: Run responsive verification on 1440px, 1280px, 1024px, 768px, 390px, and 360px viewports with zero horizontal scrolling and zero CLS.
4. **Graphify AST Update**: Run `graphify update .` to keep codebase knowledge graph synchronized.
