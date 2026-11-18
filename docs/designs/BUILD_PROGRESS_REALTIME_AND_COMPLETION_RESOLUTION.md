# Architecture & UI Resolution: Real-Time Build Pipeline, Visual Stepper & Completion Experience

**Document Status**: EGM Resolution (Approved for Implementation)  
**Author**: Elephant Coordinator & Implementer  
**Auditors**: `egm-design` (Hostile Design Critic) & `egm-implementation-readiness` (Implementation Readiness Auditor)  
**Date**: 2026-11-16  

---

## 1. Resolution Matrix of Audit Findings

| ID | Finding | Severity | Agreed Resolution |
|---|---|---|---|
| **1** | Polling concurrency & zombie loops in `trackActiveBuild` | **Blocker** | Introduce `let activePollGeneration = 0;`. On each invocation, `const currentGen = ++activePollGeneration;`. Check `if (currentGen !== activePollGeneration) return;` at every loop iteration. Export `stopActiveBuildTracking()` to cancel polling on route unmount. |
| **2** | Placement test preference lost on reload & bypassed | **Blocker** | Persist session options in `localStorage.setItem("courseit-active-build", JSON.stringify({ jobId, takePlacementTest, customPace, startedAt: Date.now() }))`. On completion, `#build-success-card` dynamically configures primary CTA (`/build/:slug/test` vs `/courses/:slug?built=1`) and routes auto-redirect accordingly. |
| **3** | Duplicate indicators from legacy CSS in `styles.css` | **Blocker** | Replace lines 7348–7448 in `public/styles.css`. Remove all `.job-step.* strong::before` pseudo-element injections so only `.job-step-indicator` renders the icon/number. |
| **4** | Undefined helper functions in `public/app.js` | **Blocker** | Implement concrete helper functions `updateLiveBuildUI(job)`, `handleBuildSuccess(job, options)`, and `handleBuildError(err)` with strict null-checks on every DOM element (`#build-status`, `#build-progress-bar`, `#sidebar-build-pct`, etc.). |
| **5** | Stale `localStorage` keys triggering false completion | **Major** | Add 60-minute TTL validation (`Date.now() - saved.startedAt < 3600000`) and explicitly remove `courseit-active-build` on terminal states (`completed`, `failed`) and form reset. |
| **6** | Premature polling abort on transient offline network drops | **Major** | Decouple client network errors from server terminal errors. If `fetch` fails, show "Reconnecting to live build..." and back off up to 10s without aborting unless 15 consecutive network failures occur (30+ seconds). |
| **7** | Stepper `innerHTML` clobbering resets keyframe animations | **Major** | Maintain `lastRenderedStepsHash`. Only overwrite `#build-steps.innerHTML` when step statuses or labels change. For detail strings, perform targeted in-place text updates on `.job-step-detail`. |
| **8** | Sidebar active build card DOM mismatch & collapsed sidebar | **Major** | Update `appSidebar()` template in `public/app.js` with structured markup (`.active-build-head`, `.active-build-dot`, `#sidebar-build-pct`, `.active-build-title`, `.active-build-bar`, `#sidebar-build-bar-fill`). Add `.workspace-shell.is-collapsed` rules to hide text and show centered pulsing indicator. |
| **9** | `#build-success-card` missing from template & CSS | **Major** | Add static `<div class="build-completion-card" id="build-success-card" hidden>` inside `buildCourseForm()`. Provide complete CSS with warm terracotta accents, completion spark, action buttons, and countdown timer. |
| **10** | Missing keyframes (`pulseDot`, `pulseSoft`) & sub-floor font sizes | **Nit** | Define `@keyframes pulseDot` and `@keyframes pulseSoft` using `transform` and `opacity`. Use `var(--text-xs)` (12px minimum floor) for all badges and kickers. Support `prefers-reduced-motion`. |
| **11** | Auto-navigation countdown timer & stay option | **Nit** | Set auto-redirect countdown to 6 seconds with visual progress indicator. Provide a "Stay on this page" button that cancels navigation. |

---

## 2. Concrete Implementation Blueprint

### 2.1 CSS Updates (`public/styles.css`)
1. Replace lines 7348–7448 with:
   - Clean `.build-target-banner`, `.build-target-badge`, `.build-target-info`, `.build-target-title`, `.build-target-meta` (eliminating the "Java Full Course 202650 video(s)" run-on bug).
   - Robust `.job-step` 3-column layout: `.job-step-indicator`, `.job-step-content`, `.job-step-header`, `.job-step-label`, `.step-pill` (with `.step-pill-done`, `.step-pill-running`, `.step-pill-queued`, `.step-pill-failed`, `.step-pill-skipped`), and `.job-step-detail`.
   - Remove `.job-step strong::before` pseudo-elements.
   - Sidebar `.sidebar-active-build-card`, `.active-build-head`, `.active-build-dot`, `.active-build-kicker`, `.active-build-pct`, `.active-build-title`, `.active-build-bar`.
   - Collapsed sidebar override for `.workspace-shell.is-collapsed .sidebar-active-build-card`.
   - Celebration card: `.build-completion-card`, `.completion-hero`, `.completion-sparkle`, `.completion-actions`, `.completion-countdown`.
   - Keyframes: `@keyframes pulseDot`, `@keyframes pulseSoft`, `@keyframes stepSpinner`.
   - `@media (prefers-reduced-motion: reduce)` cancellation.

### 2.2 JavaScript Updates (`public/app.js`)
1. Update `renderBuildStepper(job)`: Ensure semantic output matching the CSS selectors.
2. Update `buildCourseForm()`:
   - Standardize `<span class="build-target-badge" id="build-target-kind"></span>`.
   - Include `<div class="build-completion-card" id="build-success-card" hidden>` template.
3. Update `appSidebar()`:
   - Render structured `.sidebar-active-build-card` with `#sidebar-build-pct` and `#sidebar-build-bar-fill`.
4. Implement Centralized Polling Engine:
   - `let activePollGeneration = 0;`
   - `let completionCountdownTimer = null;`
   - `function stopActiveBuildTracking()`
   - `function trackActiveBuild(jobId, options = {})`
   - `function updateLiveBuildUI(job)`
   - `function handleBuildSuccess(job, options)`
   - `function handleBuildError(error)`
5. Wire Route Lifecycle:
   - In `bindEvents()`, check `state.inbox` and `localStorage.getItem("courseit-active-build")`. If active, reattach via `trackActiveBuild`.
   - On SPA navigation (`navigateTo()`), invoke `stopActiveBuildTracking()`.
   - On `buildForm.addEventListener("submit")`, initiate `trackActiveBuild(jobId, { takePlacementTest, customPace })`.

---

## 3. Verification & Sign-off Criteria
- Run `node scripts/test_runner.mjs` (34/34 pass).
- Run `node scripts/test_live_server.mjs` (100% pass).
- Verify via Playwright:
  1. No text concatenation between title and video count in `#build-target-banner`.
  2. No text concatenation between label and status pill in `.job-step-header`.
  3. Single status indicator per card (no duplicate icons).
  4. Sidebar active build card renders with clean background, no underline, and responsive bar.
  5. Completion card renders with primary/secondary actions and clear countdown.
  6. Desktop and mobile screenshots captured and verified.
- Run `graphify update .`.
