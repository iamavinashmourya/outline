# Design Specification: Redesign of the New Course Studio (`/new`)

**Status**: Resolved & Review-Ready  
**Version**: 2.0.0 (Post-Goldfish EGM Audit)  
**Target Files**: `public/app.js`, `public/styles.css`, `design.md`

---

## 1. Executive Summary & Purpose

This specification details the comprehensive redesign of the **New Course Creation Screen** (`/new`) for **CourseIt**, transforming it from a raw, developer-centric utility into a serene, tactile **Alpine Course Studio**.

### Core Changes:
1. **Elimination of "Connected services" on `/new`**: The raw API health grid (YouTube, NVIDIA, Tavily status) is removed from the learner's creation flow. To preserve self-hoster and operator observability, this diagnostic grid is relocated to the `/settings` page under an **Operator & Service Diagnostics** card.
2. **Alpine Sanctuary Studio Hero**: A scenic mountain landscape banner (`dashboardLandscapeSvg()`) atop a translucent, frosted glass studio card with editorial serif typography (`Fraunces`/`Newsreader`).
3. **Ergonomic Studio Builder Form**: Direct input, 1-click starter course shortcuts, expandable study calibration (pace and placement testing), and active polling recovery.
4. **Three-Pillar Distillation Strip**: A clean, horizontal micro-strip explaining CourseIt's unique process (Intelligent Sift, Paced Study Passes, Active Recall).
5. **Truthful Privacy & Learning Guarantees**: Replaces false tier claims with exact architectural realities: private builds by default, distraction-free environment, and full JSON account/syllabus export.

---

## 2. Background & Problem Statement

### 2.1 Current Implementation (`public/app.js:356–359`)
```javascript
function createCoursePage() {
  const content = '<main id="main" class="workspace-page new-course-page"><section class="builder-feature"><div class="builder-glass"><span class="welcome-pill">New course</span><h1>Turn a playlist into a <em>learning plan.</em></h1><p>Paste a public YouTube video or playlist. We’ll build real lessons, notes, quizzes, and a daily plan.</p>' + buildCourseForm(true) + '</div></section><section class="section-tight"><p class="eyebrow">Connected services</p><div class="integration-grid" id="integration-list"><p>Loading provider status…</p></div></section></main>';
  return appShell(content, "/new");
}
```

### 2.2 Critical Flaws Addressed
- **Operator Leakage**: Learners see raw backend connection cards (`Missing environment values`, `Connected from server environment`). This creates anxiety and breaks the learning immersion.
- **Occluded & Constrained Layout**: `.new-course-page` is currently constrained to `max-width: 44rem` (704px), preventing modern responsive multi-column layouts.
- **Disjointed Inspiration Flow**: Learners without a URL must manually search YouTube or navigate away, risking drop-off.

---

## 3. Visual & Aesthetic Architecture

Aligned strictly with [`design.md`](../../design.md):

- **Palette**: Natural warm ivory parchment (`oklch(98% 0.012 85)`) on light canvas; obsidian pine (`oklch(18% 0.02 145)`) in dark mode. Accents in rich forest olive spruce (`oklch(43% 0.115 135)`) and luminous meadow moss (`oklch(74% 0.15 130)`).
- **Typography Hierarchy**:
  - Headings: `var(--font-display)` (`Fraunces`, `Newsreader`, optical-size serif, font-weight 600).
  - Body & Form: `var(--font-body)` (`Plus Jakarta Sans`, font-weight 400/500).
  - Pacing & Timestamps: `var(--font-mono)` (`IBM Plex Mono`).
- **Surface Elevation**: Frosted glass panels (`backdrop-filter: blur(16px)`, border: `1px solid var(--color-rule)`).
- **Mountain Landscape Header**: Vector landscape (`dashboardLandscapeSvg()`) rendered as a scenic top canopy with a subtle gradient fade to prevent occluding peak silhouettes.

---

## 4. Component Structure & Complete DOM Template

### 4.1 Page Layout Architecture
```
+-----------------------------------------------------------------------------------------+
| [appSidebar] | [workspace-main]                                                         |
|              |   <main class="workspace-page new-course-page">                          |
|              |     [🏔️ Scenic Mountain Landscape Banner (1200x180 viewBox)]              |
|              |                                                                         |
|              |     +-----------------------------------------------------------------+ |
|              |     | .studio-hero-card                                               | |
|              |     |   <span class="welcome-pill">Alpine Course Studio</span>         | |
|              |     |   <h1>Turn any playlist into an <em>intentional study path.</em>| |
|              |     |   <p class="studio-hero-desc">...</p>                           | |
|              |     |                                                                 | |
|              |     |   [ Build Course Form ]                                         | |
|              |     |     • URL Input + [Build my course →]                           | |
|              |     |     • Quick Starter Chips (Python 3, System Design, AI Basics)  | |
|              |     |     • Optional Calibration (<details class="build-details">)     | |
|              |     |         - Custom Title, Creator Name, Daily Pace, Placement Test| |
|              |     |     • Live Stepper (#build-status, aria-live="polite")          | |
|              |     +-----------------------------------------------------------------+ |
|              |                                                                         |
|              |     +-----------------------------------------------------------------+ |
|              |     | .studio-pillars-grid (3 Columns)                                | |
|              |     |   [01 · DISTILL]     |   [02 · SCHEDULE]    |   [03 · RETAIN]   | |
|              |     |   Intelligent Sift   |   Paced Study Passes |   Active Recall   | |
|              |     +-----------------------------------------------------------------+ |
|              |                                                                         |
|              |     +-----------------------------------------------------------------+ |
|              |     | .studio-trust-strip                                             | |
|              |     |   ✓ Private by default    ✓ Zero algorithmic ads                | |
|              |     |   ✓ Timestamped notes     ✓ Full JSON data export ready         | |
|              |     +-----------------------------------------------------------------+ |
|              |   </main>                                                               |
+-----------------------------------------------------------------------------------------+
```

### 4.2 Complete HTML String Template (`createCoursePage()`)
```javascript
function createCoursePage() {
  const content = 
    '<main id="main" class="workspace-page new-course-page">' +
      '<div class="studio-landscape-wrap" aria-hidden="true">' +
        dashboardLandscapeSvg() +
      '</div>' +
      '<section class="studio-hero-card">' +
        '<div class="studio-hero-content">' +
          '<span class="welcome-pill">Alpine Course Studio</span>' +
          '<h1>Turn any playlist into an <em>intentional study sanctuary.</em></h1>' +
          '<p class="studio-hero-desc">Paste a public YouTube video, lecture, or multi-part series. CourseIt analyzes transcripts, structures daily study passes, and generates active recall quizzes.</p>' +
          buildCourseForm(true) +
          '<div class="studio-inspiration-bar">' +
            '<span class="inspiration-label">Try a starter series:</span>' +
            '<div class="inspiration-chips">' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=UrsmFxEIp5k" data-title="Python Complete Guide" data-creator="Programming with Mosh">⚡ Python 3 Complete</button>' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=_itqpLVS660" data-title="Backend AI & System Design" data-creator="FreeCodeCamp">⚡ Backend & AI Architecture</button>' +
              '<button type="button" class="inspiration-chip" data-url="https://www.youtube.com/watch?v=ygXn5nV5qFc" data-title="Python for AI Beginners" data-creator="Edureka">⚡ Python for AI</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="studio-pillars-section">' +
        '<h2 class="visually-hidden">How CourseIt Structures Learning</h2>' +
        '<div class="studio-pillars-grid">' +
          '<article class="studio-pillar-card">' +
            '<span class="pillar-step">01 · DISTILL</span>' +
            '<h3>Intelligent Syllabus Sift</h3>' +
            '<p>Strips video padding, sponsor segments, and repetitive intros to isolate key conceptual milestones.</p>' +
          '</article>' +
          '<article class="studio-pillar-card">' +
            '<span class="pillar-step">02 · SCHEDULE</span>' +
            '<h3>Personalized Study Passes</h3>' +
            '<p>Recalculates overwhelming multi-hour runtimes into bite-sized 30 to 90 minute daily study commitments.</p>' +
          '</article>' +
          '<article class="studio-pillar-card">' +
            '<span class="pillar-step">03 · RETAIN</span>' +
            '<h3>Active Timestamp Recall</h3>' +
            '<p>Embeds quizzes and interactive study notes synchronized directly to exact video timestamps.</p>' +
          '</article>' +
        '</div>' +
      '</section>' +
      '<footer class="studio-trust-strip">' +
        '<span>✓ Private by default</span>' +
        '<span>✓ Zero distraction & ads</span>' +
        '<span>✓ Timestamp-anchored notes</span>' +
        '<span>✓ Full JSON export ready</span>' +
      '</footer>' +
    '</main>';
  return appShell(content, "/new");
}
```

---

## 5. Interaction Contracts & State Handling

### 5.1 Inspiration Chip Behavior
When a learner clicks `.inspiration-chip`:
1. **URL Population**: Sets `#build-url.value = chip.dataset.url`.
2. **Title & Calibration**: If `chip.dataset.title` exists, sets `#build-title.value = chip.dataset.title` and `#build-creator.value = chip.dataset.creator`. Automatically opens `<details class="build-details">` so the learner sees the populated fields.
3. **Form Event Dispatch**: Dispatches native `input` and `change` events on `#build-url` to satisfy form validity checks.
4. **Visual Feedback**: Applies `.input-flash` to `#build-url` (180ms background highlight) and focuses the input.
5. **Busy State Guard**: If `#build-status` is active or the form is submitting, all `.inspiration-chip` buttons have `disabled = true` to prevent data corruption during generation.

### 5.2 Motion Tokens & Contract (Strict Compliance with `design.md`)
- **No Layout Dimension Animations**: Width and height are never animated.
- **Micro-Transitions**: `120ms` for buttons, chips, and input focus states using `var(--ease-out)`.
- **Drawer Summary Indicator**: Summary arrow uses `transform: rotate(90deg)` transition (`160ms`), content toggles immediately.
- **Reduced Motion**: Under `@media (prefers-reduced-motion: reduce)`, flash animations and button transforms are disabled; only border-color and opacity change.

---

## 6. Risk Mitigations & Failure Modes

| Failure Mode | Trigger / Condition | System Behavior & Mitigation |
| :--- | :--- | :--- |
| **Missing AI / YouTube Keys** | Server `.env` missing `YOUTUBE_API_KEY` or `NVIDIA_API_KEY` | `POST /api/courses` returns HTTP 503. The client captures the response and renders a friendly alpine callout: *"Course generation is temporarily unconfigured on this server. Please contact the administrator or verify API keys."* |
| **Rate Limit / Build Exhaustion** | Learner exceeds 3 builds/hr or 5 builds/month | Returns HTTP 429. `#build-error` reveals: *"You have reached the monthly fair-use limit for course generation. Existing enrolled courses remain fully accessible."* |
| **Generation Timeout (>10m)** | Multi-hour playlist transcript parsing exceeds 600s | The polling loop gracefully concludes with: *"This build is taking longer than usual. It is still processing in the background; you can monitor progress in your Inbox."* |
| **Active Build Recovery** | Learner navigates away or refreshes `/new` | When `/new` loads, client checks if active build exists in `state.inbox`. If a build is pending, it automatically re-mounts the build progress stepper. |

---

## 7. Migration of "Connected Services" Diagnostics

To satisfy developer operations without exposing internal plumbing to learners:
1. **Target Location**: `/settings` page.
2. **Component**: Rendered inside a collapsible card:
   ```html
   <section class="settings-section">
     <div class="settings-section-heading">
       <h2>Operator Diagnostics</h2>
       <p>Provider credentials and transcription service status.</p>
     </div>
     <div class="integration-grid" id="integration-list">
       <!-- Polled from /api/integrations -->
     </div>
   </section>
   ```
3. **`/new` Route Isolation**: `/new` no longer requests `/api/integrations`, saving network roundtrips and removing technical jargon.

---

## 8. CSS Specification (`public/styles.css`)

```css
/* Container Override */
.new-course-page {
  max-width: var(--content);
  margin-inline: auto;
  padding-top: var(--space-2);
}

/* Scenic Landscape Wrap */
.studio-landscape-wrap {
  position: relative;
  height: 11rem;
  border-radius: var(--radius-2xl) var(--radius-2xl) 0 0;
  overflow: hidden;
  margin-bottom: -4rem;
  mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
}
.studio-landscape-wrap svg {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Studio Hero Card */
.studio-hero-card {
  position: relative;
  padding: var(--space-8);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-2xl);
  background: var(--color-white);
  box-shadow: 0 8px 32px var(--color-shadow);
  backdrop-filter: blur(16px);
}
.studio-hero-content h1 {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.5vw, 2.75rem);
  font-weight: 600;
  margin-block: var(--space-3) var(--space-2);
  line-height: 1.2;
}
.studio-hero-desc {
  color: var(--color-muted);
  font-size: var(--text-md);
  margin-bottom: var(--space-6);
  max-width: 44rem;
  line-height: 1.6;
}

/* Inspiration Chips */
.studio-inspiration-bar {
  margin-top: var(--space-4);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.inspiration-label {
  font-size: var(--text-xs);
  color: var(--color-muted);
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.inspiration-chip {
  padding: 0.35rem 0.75rem;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-pill);
  background: var(--color-paper);
  color: var(--color-ink);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition: transform var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out);
}
.inspiration-chip:hover:not(:disabled) {
  border-color: var(--color-accent);
  transform: translateY(-1px);
}

/* Three Pillars Section */
.studio-pillars-section {
  margin-top: var(--space-8);
}
.studio-pillars-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}
.studio-pillar-card {
  padding: var(--space-5);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-xl);
  background: var(--color-white);
  box-shadow: 0 2px 10px var(--color-shadow);
}
.pillar-step {
  display: block;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--color-accent);
  letter-spacing: 0.05em;
  margin-bottom: var(--space-2);
}
.studio-pillar-card h3 {
  font-size: var(--text-base);
  font-weight: 600;
  margin-bottom: var(--space-2);
}
.studio-pillar-card p {
  color: var(--color-muted);
  font-size: var(--text-xs);
  line-height: 1.5;
}

/* Trust Strip */
.studio-trust-strip {
  margin-top: var(--space-8);
  padding: var(--space-4) var(--space-6);
  border: 1px dashed var(--color-rule);
  border-radius: var(--radius-lg);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-around;
  gap: var(--space-3);
  font-size: var(--text-xs);
  color: var(--color-muted);
  font-family: var(--font-mono);
}

/* Flash Keyframes */
@keyframes inputFlash {
  0% { background-color: var(--color-accent-soft); }
  100% { background-color: var(--color-white); }
}
.input-flash {
  animation: inputFlash 240ms ease-out;
}

/* Responsive Breakpoints */
@media (max-width: 56rem) {
  .studio-pillars-grid {
    grid-template-columns: 1fr;
  }
  .studio-landscape-wrap {
    height: 7rem;
    margin-bottom: -2.5rem;
  }
}
```

---

## 9. Verification & Approval Checklist

- [x] Connected Services removed from `/new`
- [x] Connected Services relocated to `/settings` (zero loss of diagnostic capability)
- [x] All false tier claims (Pro/Max) eliminated; aligned with 100% free fair-use reality
- [x] Exact DOM template provided for `createCoursePage()`
- [x] Container width increased to `var(--content)` with responsive breakpoints
- [x] Mountain backdrop positioned as scenic canopy without occluding peaks
- [x] Strict `design.md` motion compliance (no layout property transitions)
- [x] Comprehensive failure modes and recovery specified
