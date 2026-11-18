# Architecture & UI Specification: Real-Time Build Pipeline, Visual Stepper & Completion Experience

**Document Status**: Elephant Draft (For Goldfish Review)  
**Author**: Antigravity Assistant (Elephant Context)  
**Target Date**: 2026-11-16  
**Scope**: Course Studio (`/new`), Dashboard (`/dashboard`), App Sidebar, Build Polling Engine, and Completion Flow

---

## 1. Executive Summary & Problem Formulation

### 1.1 Context & Observed Visual / Functional Deficiencies
The user shared three screenshots of the active course generation process (`media_1794827424897_c174d87e.jpg`, `media_1794827439611_76c65624.png`, `media_1794827445635_cbcd6f4f.png`) and requested:
> *"design this part with real time update and completeion"*

Inspection of the shared artifacts and the codebase revealed four interconnected defects:

1. **Broken Card Alignment & Text Concatenation in Pipeline Stepper**:
   - In `renderBuildStepper()`, `.job-step` uses `display: flex; justify-content: space-between;`. The step indicator (checkmark/spinner/number) sits on the far left, while the entire `.job-step-content` is pushed to the far right.
   - The `.job-step-header` containing `<strong class="job-step-label">` and `<span class="step-pill">` lacks flex layout. Because both are inline elements, the status pill text is concatenated directly to the label text with zero spacing:
     - `"Validate the YouTube sourceCompleted"`
     - `"Load public video metadataCompleted"`
     - `"Read or analyze video contentCompleted"`
     - `"Generate lessons, notes and quizzesIn progress"`
     - `"Find further readingQueued"`
     - `"Save your private courseQueued"`
   - Neither `.job-step-content`, `.job-step-header`, `.job-step-label`, nor `.step-pill` had dedicated CSS styling in `public/styles.css`.

2. **Source Banner Title & Metadata Collision**:
   - In `#build-target-banner`, `.build-target-title` and `.build-target-meta` are inside `.build-target-info` with no block or flex layout.
   - Result: `"Java Full Course 202650 video(s) · 3333 mins · adapted to fair-use capacity"` — the video count `"50 video(s)"` was appended directly onto the course title year `"2026"`.

3. **Sidebar "Active Build" Card Missing Styles**:
   - `.sidebar-active-build-card`, `.active-build-dot`, `.active-build-info`, `.active-build-label`, and `.active-build-title` had no CSS classes defined in `public/styles.css`.
   - Result: The sidebar rendered an unstyled default `<a>` tag with standard browser underline, cramming `"Building Course...Java Full Course 2026"` onto one line.

4. **Missing Real-Time Polling Reattach & Disconnected Completion State**:
   - In `public/app.js`, when visiting `/new` or `/dashboard` while a build job is running in the background, lines 5143–5163 rendered a static snapshot from `state.inbox`, but did **not** start a polling loop. The screen remained frozen at whatever percentage was loaded (e.g., 70%) unless refreshed.
   - When the build finished on the server, a user returning to `/new` or reloading did not get an animated completion transition; they were left wondering if the build was stuck or finished.
   - On submission, if the build finished, it abruptly navigated away without celebrating completion or presenting a dedicated course ready card with actionable next steps.

---

## 2. Technical Architecture & Component Design

### 2.1 Track 1: Stepper Visual Redesign & Spacing System

#### A. Structured Step Card Layout
Each `.job-step` card inside `#build-steps` must follow a clear 3-column / 2-row layout:
```
+-----------------------------------------------------------------------------------+
| [Indicator]  [Step Title: Validate the YouTube source]     [Badge: Completed]     |
|              [Detail: Public YouTube playlist URL accepted.]                      |
+-----------------------------------------------------------------------------------+
```

- **Container (`.job-step`)**:
  - `display: flex; align-items: flex-start; gap: var(--space-4);`
  - `padding: var(--space-4) var(--space-5);`
  - `border-radius: var(--radius-xl);`
  - `background: var(--color-white);`
  - `border: 1px solid var(--color-rule);`
  - `transition: all var(--dur-short) var(--ease-out);`
  - Subtle box shadow: `box-shadow: 0 1px 3px var(--color-shadow);`

- **Indicator (`.job-step-indicator`)**:
  - `width: 2rem; height: 2rem; flex: 0 0 2rem; display: grid; place-items: center; border-radius: 50%; font-weight: 600; font-size: var(--text-sm);`
  - **Done**: Background `var(--color-success-soft)`, border `1px solid var(--color-success)`, icon color `var(--color-success-ink)`.
  - **Running**: Background `var(--color-accent-soft)`, border `1.5px solid var(--color-accent)`, glowing ring, custom spinning icon.
  - **Queued**: Background `var(--color-paper-2)`, border `1px solid var(--color-rule)`, muted number color.
  - **Failed**: Background `var(--color-danger-soft)`, border `1px solid var(--color-danger)`, icon color `var(--color-danger-ink)`.

- **Content (`.job-step-content`)**:
  - `flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: var(--space-1);`

- **Header (`.job-step-header`)**:
  - `display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); width: 100%;`

- **Title (`.job-step-label`)**:
  - `font-size: var(--text-sm); font-weight: 600; color: var(--color-ink); line-height: 1.35;`

- **Status Pill (`.step-pill`)**:
  - Dedicated chip component:
    - `display: inline-flex; align-items: center; padding: 0.2rem 0.65rem; border-radius: var(--radius-pill); font-size: 0.725rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; line-height: 1; flex-shrink: 0;`
    - `.step-pill-done`: `background: var(--color-success-soft); color: var(--color-success-ink); border: 1px solid var(--color-success);`
    - `.step-pill-running`: `background: var(--color-accent-soft); color: var(--color-accent); border: 1px solid var(--color-accent); animation: pulseSoft 2s infinite ease-in-out;`
    - `.step-pill-queued`: `background: var(--color-paper-2); color: var(--color-muted); border: 1px solid var(--color-rule);`
    - `.step-pill-failed`: `background: var(--color-danger-soft); color: var(--color-danger-ink); border: 1px solid var(--color-danger);`

- **Detail (`.job-step-detail`)**:
  - `font-size: var(--text-xs); color: var(--color-muted); line-height: 1.45; word-break: break-word;`

- **Active Card Highlighting (`.job-step.running`)**:
  - `border-color: var(--color-accent); background: var(--color-paper); box-shadow: 0 4px 16px -2px var(--color-shadow), 0 0 0 1px var(--color-accent);`

---

### 2.2 Track 2: Source Target Banner Redesign

In `#build-target-banner`:
```html
<div class="build-target-banner" id="build-target-banner" hidden>
  <span class="build-target-badge" id="build-target-kind">Playlist</span>
  <div class="build-target-info">
    <strong class="build-target-title" id="build-target-title">Java Full Course 2026</strong>
    <span class="build-target-meta" id="build-target-meta">50 video(s) · 3333 mins · adapted to fair-use capacity</span>
  </div>
</div>
```

- **Styling**:
  - `.build-target-banner`: `display: flex; align-items: flex-start; gap: var(--space-4); padding: var(--space-4) var(--space-5); border-radius: var(--radius-xl); background: var(--color-paper-2); border: 1px solid var(--color-rule); margin-bottom: var(--space-5);`
  - `.build-target-badge`: `display: inline-flex; align-items: center; padding: 0.25rem 0.65rem; border-radius: var(--radius-pill); font-size: 0.725rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; background: var(--color-white); border: 1px solid var(--color-rule); color: var(--color-ink); flex-shrink: 0;`
  - `.build-target-info`: `display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; flex: 1 1 auto;`
  - `.build-target-title`: `display: block; font-size: var(--text-md); font-weight: 600; color: var(--color-ink); line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: normal;`
  - `.build-target-meta`: `display: block; font-size: var(--text-xs); color: var(--color-muted); font-weight: 500; line-height: 1.4;`

---

### 2.3 Track 3: Sidebar "Active Build" Card Redesign

In `appShell()`:
```html
<div class="sidebar-section active-build-section">
  <div class="sidebar-section-label">Active Build</div>
  <a href="/new" class="sidebar-active-build-card" title="Click to view live generation progress">
    <div class="active-build-head">
      <span class="active-build-dot" aria-hidden="true"></span>
      <span class="active-build-kicker">Generating</span>
      <span class="active-build-pct" id="sidebar-build-pct">70%</span>
    </div>
    <strong class="active-build-title">Java Full Course 2026</strong>
    <div class="active-build-bar"><span style="width: 70%"></span></div>
  </a>
</div>
```

- **Styling**:
  - `.sidebar-active-build-card`: `display: flex; flex-direction: column; gap: 0.35rem; padding: 0.65rem 0.75rem; border-radius: var(--radius-lg); background: var(--color-white); border: 1px solid var(--color-rule); text-decoration: none; color: var(--color-ink); transition: border-color var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out);`
  - Hover: `border-color: var(--color-accent); transform: translateY(-1px);`
  - `.active-build-head`: `display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;`
  - `.active-build-dot`: `width: 8px; height: 8px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 0 3px var(--color-accent-soft); animation: pulseDot 1.5s infinite ease-in-out;`
  - `.active-build-kicker`: `font-size: 0.675rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-accent);`
  - `.active-build-pct`: `font-size: 0.725rem; font-weight: 600; font-family: var(--font-mono); color: var(--color-muted);`
  - `.active-build-title`: `font-size: 0.8rem; font-weight: 600; color: var(--color-ink); line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`
  - `.active-build-bar`: `height: 4px; border-radius: var(--radius-pill); background: var(--color-paper-2); overflow: hidden;`
  - `.active-build-bar span`: `display: block; height: 100%; border-radius: var(--radius-pill); background: var(--color-accent); transition: width 0.3s ease;`

---

### 2.4 Track 4: Continuous Polling Engine & Real-Time Synchronization

#### A. Centralized Polling Controller (`trackActiveBuild(jobId)`)
Instead of duplicating polling loops in `buildForm.addEventListener("submit")` and ignoring re-navigations, introduce a dedicated, reentrant polling manager:
```javascript
let activeBuildPollTimer = null;

async function trackActiveBuild(jobId, options = {}) {
  if (activeBuildPollTimer) {
    clearTimeout(activeBuildPollTimer);
    activeBuildPollTimer = null;
  }
  
  try { localStorage.setItem("courseit-active-build-id", jobId); } catch {}
  
  let consecutiveErrors = 0;
  for (let attempt = 0; attempt < 1200; attempt++) {
    let jobResp;
    try {
      jobResp = await api("/api/generation-jobs/" + encodeURIComponent(jobId));
      consecutiveErrors = 0;
    } catch (err) {
      consecutiveErrors++;
      if (consecutiveErrors >= 5) {
        handleBuildError(err);
        return;
      }
      await new Promise(r => setTimeout(r, 2000));
      continue;
    }
    
    const job = jobResp?.job;
    if (!job) break;
    
    // Update live DOM on /new and /dashboard
    updateLiveBuildUI(job);
    
    // Handle Terminal States
    if (job.status === "completed") {
      handleBuildSuccess(job, options);
      return;
    }
    if (job.status === "failed") {
      handleBuildError(new Error(job.error || "Course generation stopped."));
      return;
    }
    
    await new Promise(r => setTimeout(r, 1000));
  }
}
```

#### B. On Route Mount (Navigation Reattach)
Whenever `loadCurrentRoute()` runs and renders `/new` or `/dashboard`:
- Check for running job in `state.inbox` OR check `localStorage.getItem("courseit-active-build-id")`.
- If an active job is present, immediately attach `trackActiveBuild(activeJobId)`.
- The UI un-hides `#build-status`, disables the URL input form, populates the course target banner, and displays the real-time stepper.

---

### 2.5 Track 5: Engaging Course Completion Experience

When `job.status === "completed"`:
1. **Immediate Visual Transition**:
   - Stepper: All 6 stages marked completed with green checkmarks.
   - Progress bar: Animates cleanly to `100%`.
   - Heading: Updates to `"Your course is ready! 🎉"`.
   - Subtitle: `"All 6 stages synthesized. Your personalized study plan and interactive quizzes are ready."`
   - Icon wrap: Forest green circle with checkmark.
2. **Dedicated Course Completion Card (`#build-success-card`)**:
   Instead of abruptly vanishing or redirecting without explanation, `#build-status` renders an inviting celebration panel:
   ```html
   <div class="build-completion-card" id="build-success-card">
     <div class="completion-hero">
       <span class="completion-sparkle">✨</span>
       <h3>Ready for your first session</h3>
       <p>We’ve extracted <strong id="completion-lesson-count">...</strong> lessons, structured a daily study schedule, and prepared active recall quizzes.</p>
     </div>
     <div class="completion-actions">
       <a class="button button-primary" id="completion-start-btn" href="/courses/.../1">Start lesson 1 →</a>
       <a class="button button-quiet" id="completion-plan-btn" href="/courses/...">View syllabus</a>
     </div>
   </div>
   ```
3. **Auto-Navigation with Option to Stay**:
   - Provide clear countdown notification (e.g. "Opening course in 3 seconds... or click above") with a cancel button if the learner wants to inspect the completed pipeline log.

---

## 3. Accessibility & Responsive Safety

1. **Screen Readers**:
   - Live announcements on stage transition using `announceA11y("Build progress: " + step.label + " (" + pct + "%)")`.
   - Terminal announcement: `announceA11y("Course generation complete. Your course is ready to study.")`.
2. **Reduced Motion**:
   - On `@media (prefers-reduced-motion: reduce)`, pulse animations on `.step-pill-running` and `.active-build-dot` are disabled.
3. **Responsive Constraints**:
   - On mobile screens (`< 48rem`), `.job-step` switches to compact padding, `.job-step-header` wraps gracefully if needed, and badges stay anchored.

---

## 4. Verification Plan

1. **Unit & Regression Tests**:
   - Run `node scripts/test_runner.mjs` (all 34+ tests must pass).
   - Run `node scripts/test_live_server.mjs` (100% pass).
2. **Playwright Visual Verification**:
   - Initiate a course build or mock an active job state on `/new`.
   - Measure gap between `.job-step-label` and `.step-pill` (must be distinct elements with >= 8px gap).
   - Verify `#build-target-title` and `#build-target-meta` are on separate lines with no string concatenation.
   - Verify `.sidebar-active-build-card` has card background, no underline, pulsing dot, and progress bar.
   - Capture desktop and mobile screenshots into artifacts directory.
