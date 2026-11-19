# EGM Resolution Document: CourseIt Kinetic Frontend Overhaul
## Goldfish Findings Evaluation & Architectural Remediation Plan

**Document Status**: Approved EGM Resolution (Elephant-Goldfish Synthesis)  
**Date**: November 19, 2026  
**Participants**: 
- **Elephant**: Lead System Architect
- **egm-design**: Hostile Design Critic
- **egm-implementation-readiness**: Pragmatic Tech Lead
**Target Codebase**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `scripts/test_runner.mjs`  
**Governing Specification**: `docs/designs/KINETIC_FRONTEND_REDESIGN_SPEC.md`

---

## 1. Summary of Audit Findings & Consensus

Both Goldfish auditors (`egm-design` and `egm-implementation-readiness`) conducted an exhaustive review of `KINETIC_FRONTEND_REDESIGN_SPEC.md`. While strongly praising the core creative direction—the rejection of AI/vibe-coded SaaS clichés, the 60fps kinetic waveform demuxer, the 5-act feeling curve, and the tactile hardware atelier aesthetic—they identified critical blockers that would cause test failures, memory leaks, and workflow regressions if left unaddressed.

All blocker, major, and minor findings have been reviewed, synthesized, and unanimously resolved with concrete technical contracts below.

---

## 2. Detailed Findings & Remediation Agreements

### Finding 1: Dual Identity of `/courses/:slug` (Prevent Enrolled Workspace Regression)
* **Raised by**: `egm-design` [Blocker 1], `egm-implementation-readiness` [Major 6]
* **Problem**: In `public/app.js`, `/courses/:slug` is rendered by `coursePage(course)`. It serves both prospective guests and active enrolled students/owners. Treating it purely as a marketing overview would destroy the enrolled learner syllabus workspace, daily completion tabs, and pace controls.
* **Resolution**:
  - The specification explicitly bifurcates `coursePage(course)`:
    1. **Unenrolled / Guest View** (`!course.isEnrolled && !course.isOwner`): Renders the new Cinematic Kinetic Preview—video showcase, syllabus topic topology, time-saved calculation, and instant enrollment/start CTA.
    2. **Enrolled / Owner View** (`course.isEnrolled || course.isOwner`): Strictly preserves the functional syllabus workspace, active day completion tabs (`#day-panel`), the "Resume Lesson X" launchpad, and the custom pace selector form (`#plan-form`), restyled with the Kinetic Atelier token system.

### Finding 2: Route Protection Scope for `/roadmaps`
* **Raised by**: `egm-implementation-readiness` [Blocker 1]
* **Problem**: The root `/roadmaps` route is tested in `test_runner.mjs:372` as a protected workspace route guarded by `isProtectedRoute("/roadmaps")`. Changing it to public would fail security tests.
* **Resolution**:
  - `/roadmaps` remains strictly a protected workspace route.
  - Public roadmap discovery is anchored under `/community?tab=roadmaps`, and individual public roadmaps are viewable at `/roadmaps/:id`.

### Finding 3: Headless Node.js VM Crash Protection (`test_runner.mjs`)
* **Raised by**: `egm-implementation-readiness` [Blocker 2]
* **Problem**: `scripts/test_runner.mjs` executes `public/app.js` in a Node.js `vm.createContext` sandbox with a `MockElement` class that lacks canvas APIs (`getContext`). Unconditional canvas initialization would throw `TypeError` and crash CI.
* **Resolution**:
  - Mandate strict defensive initialization in `public/app.js`:
    ```javascript
    const canvas = document.getElementById("atelier-stream-canvas");
    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    ```
  - Headless test runners safely bypass the rendering loop without errors, while real browsers initialize the full 60fps canvas engine.

### Finding 4: Substring Contracts in Test Suite Invariants
* **Raised by**: `egm-implementation-readiness` [Blocker 3]
* **Problem**: `scripts/test_runner.mjs` checks exact substrings:
  - Route `/`: `html.includes("Turn any YouTube video into")`
  - Route `/pricing`: `html.includes("No payment required")`
  - Route `/login`: `html.includes("Sign in") || html.includes("Continue with")`
* **Resolution**:
  - These exact string tokens are declared as immutable invariant contracts in the specification and code. The hero title retain `"Turn any YouTube video into"`, the pricing manifesto retains `"No payment required"`, and the auth vault retains `"Sign in"` and `"Continue with"`.

### Finding 5: Single-Page Application (SPA) Canvas Lifecycle & Teardown
* **Raised by**: `egm-design` [Blocker 2], `egm-implementation-readiness` [Major 4]
* **Problem**: Client-side navigation (`navigateTo()`) replaces `app.innerHTML`. Without explicit teardown, 60fps `requestAnimationFrame` loops and event listeners leak on detached DOM nodes.
* **Resolution**:
  - Implement a dedicated `destroyHeroCanvas()` lifecycle function.
  - Store `heroCanvasRafId`, event listener references, and observer instances in module scope.
  - Invoke `destroyHeroCanvas()` in `render()` and `clearHomeTimers()` prior to replacing `app.innerHTML`.
  - Attach an `IntersectionObserver` to the hero canvas container: pause the rAF loop when scrolled out of view, and resume when scrolled back into view.
  - Respect `prefers-reduced-motion`: render a single architectural schematic frame and bypass the continuous animation loop.

### Finding 6: Elimination of Refusal Hypocrisy (Replace Comparison Matrix with Local Sovereignty Telemetry Audit)
* **Raised by**: `egm-design` [Major 1]
* **Problem**: The proposed "Open Hardware Manifesto vs Video Monopoly Matrix" is still a 3-column SaaS comparison table, violating the spec's own refusal list.
* **Resolution**:
  - Completely replace the comparison table with a **Local Sovereignty Telemetry Audit & Architecture Spec**:
    - Live local SQLite database schema and storage inspect panel (showing active table sizes, 0 tracking cookies, local JSON export payload preview).
    - Privacy architecture blueprint proving direct client-to-YouTube/Nemotron stream paths with zero intermediary surveillance.

### Finding 7: Starter Reel Metric Coherence (No Invented Statistics)
* **Raised by**: `egm-design` [Major 2]
* **Problem**: Hardcoded static numbers for imaginary videos in Act 2 violate Refusal Rule 4 ("NO Invented Statistics").
* **Resolution**:
  - Anchor the telemetry numbers to authentic starter reel playlists:
    - Python 3 Masterclass: 100 days, 48 hours video → 22 hours mastery time.
    - React 19 Architecture: 32 lessons, 14 hours video → 6.5 hours mastery time.
    - Docker & Kubernetes: 24 lessons, 9 hours video → 4 hours mastery time.
  - Clicking any starter reel updates the telemetry indicators dynamically with verified data.

### Finding 8: Cross-Auth Command Deck Intent Persistence
* **Raised by**: `egm-design` [Major 3]
* **Problem**: Guests who configure a URL and mode in the hero command deck and are redirected to `/login` could lose their input upon OAuth callback.
* **Resolution**:
  - Store pending build intent `{ url, mode, pace, timestamp }` in `sessionStorage` (`courseit-pending-build`).
  - Upon session resolution in `startApp()`, automatically rehydrate the pending build intent and route directly to `/new`.

### Finding 9: Mobile Viewport, Touch & CLS 0 Guarantees
* **Raised by**: `egm-design` [Major 4], `egm-implementation-readiness` [Major 7]
* **Problem**: Sticky sidebars on mobile trap scrolling, Stageshow tab changes can cause layout shifts (CLS), and canvas touch interactions could block page scrolling.
* **Resolution**:
  - Set `touch-action: pan-y` on the hero canvas element.
  - At `@media (max-width: 48rem)` (768px), collapse Act 1 split stages to a single column and reset Act 2 sidebar to `position: static`.
  - Set a calibrated fixed height (`min-height: 480px`) and `overflow: hidden` on `.stageshow-stage-window` to guarantee zero layout shifts (CLS 0) during tab switching.

### Finding 10: DOM Element Selector & Interaction Contract
* **Raised by**: `egm-implementation-readiness` [Major 5]
* **Problem**: Renaming IDs or data attributes without updating event listeners in `bindHomeInteractions()` would break interactive features.
* **Resolution**:
  - Preserve all functional selector contracts:
    - Form: `#special-launcher-form`, `#special-launcher-input`, `#special-launcher-clear`
    - Mode: `[data-launcher-mode]`, starter chips: `.starter-chip[data-url]`
    - Catalog: Anchor `id="courses"`, filters: `.special-cat-filter[data-cat-filter]`, grid: `#special-course-grid`, card: `[data-category]`
    - Stageshow: `[data-stage-tab]`, `#stage-chrome-url`, `#stage-player-play-btn`, `#stage-replay-jump-btn`
    - Pace: `.pace-button[data-pace]`, `#demo-summary`, `#pace-preview-calc`, `#pace-preview-streak`

---

## 3. Approved Implementation Plan

With the above remediations approved, the execution is structured into 4 precise phases:

1. **Phase 1: Token & Design System Modernization (`public/tokens.css`, `public/styles.css`)**
   - Retain baseline token assertions (`--color-paper`, `--color-ticket-sub`).
   - Define architectural precision tokens: milled aluminum borders (`--color-rule`), tactile elevation levels, calibrated monospace typography (`IBM Plex Mono`), and optical focus rings.
   - Implement the complete responsive styling for the Atelier Header, 5 Acts, Stageshow window, and Archival Console Footer.

2. **Phase 2: Canvas Kinetic Waveform Engine & Lifecycle (`public/app.js`)**
   - Implement `initHeroCanvas()` with defensive Node.js VM guards (`if (!canvas || !canvas.getContext) return;`).
   - Implement `destroyHeroCanvas()` with rAF cancellation and `IntersectionObserver` pause/resume.
   - Implement the 2D orthographic audio raycaster & particle lattice simulation.

3. **Phase 3: Frontend Website Route Overhaul (`public/app.js`)**
   - Overhaul `header()`: Architectural instrument bar with live telemetry and session-aware navigation.
   - Overhaul `footer()`: Archival Console Deck with SQLite metrics, privacy guarantees, and shortcut guide.
   - Overhaul `homePage()`: 5-Act Kinetic Atelier with Starter Reels, Stageshow Triad, Pace Dial, and Local Sovereignty Audit.
   - Overhaul `pricingPage()`: Zero-Rent Manifesto with interactive fair-use quota calculator.
   - Overhaul `authPage()`: Focus Vault Entrance with quick provider keys and privacy assurances.
   - Overhaul `coursePage(course)`: Bifurcated guest preview vs enrolled student workspace.
   - Overhaul `legalPage(kind)`: Forensic legal & architectural specifications for `/about`, `/privacy`, and `/terms`.

4. **Phase 4: Verification & Multi-Viewport Audit**
   - Run `node scripts/test_runner.mjs` to ensure 36/36 tests pass with 0 regressions.
   - Run `scratch/verify_frontend_viewports.mjs` against 1440px, 1280px, 1024px, 768px, 390px, and 360px with zero horizontal overflow.
   - Run `graphify update .` to synchronize the AST graph.

---

## 4. Final Sign-Off
- **egm-design**: APPROVED WITH REMEDIATIONS  
- **egm-implementation-readiness**: APPROVED WITH REMEDIATIONS  
- **Elephant**: READY FOR IMPLEMENTATION UPON USER CONFIRMATION
