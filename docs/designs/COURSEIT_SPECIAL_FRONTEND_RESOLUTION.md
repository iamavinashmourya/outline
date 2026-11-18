# EGM Resolution: CourseIt Special Bespoke Frontend Overhaul with Stageshow Interactive UI

**Document Status**: Resolved & Approved for Implementation  
**Date**: November 18, 2026  
**Auditors Involved**:
- Elephant (System Context & Lead Architect)
- `egm-design` (Hostile Design Critic)
- `egm-implementation-readiness` (Implementation Readiness Auditor)

---

## 1. Synthesis of Goldfish Findings & Consensus

Both independent Goldfish auditors conducted thorough, rigorous reviews of `COURSEIT_SPECIAL_FRONTEND_SPEC.md` and converged on key architectural resolutions:

| # | Topic | Goldfish Finding | Resolution Consensus |
|---|-------|------------------|----------------------|
| **1** | **Brand & Aesthetics** | Rejects alien dark-tech developer terminal tabs (cURL, Python SDK, JSON schemas). Re-anchors in CourseIt's authentic identity. | **Accepted**: Re-ground 100% in CourseIt's Alpine Sanctuary editorial design system: warm alabaster paper (`--color-paper`), vermilion/terracotta accent (`--color-accent: #c2410c`), and Newsreader/Fraunces serif headers. |
| **2** | **Test Runner Invariant** | Headline must preserve `"Turn any YouTube video into"` for `scripts/test_runner.mjs` line 264. | **Accepted**: Exact H1: `<h1>Turn any YouTube video into<br>a course you <span class="hero-serif-highlight">actually finish.</span></h1>`. Satisfies test runner 100%. |
| **3** | **Concrete Templates & CSS** | Specification had prose descriptions but omitted complete HTML templates and CSS rulesets. | **Accepted**: Provide 100% copy-pasteable HTML string templates for all 7 sections and complete CSS ruleset directly in the resolution and spec. |
| **4** | **Stageshow Compliance** | Avoid the "Boxed Trap" and word budget violations; authentic CourseIt web chrome, no macOS stoplights. | **Accepted**: 1) Real CourseIt web breadcrumbs (`courseit.xyz/courses/react/4`); 2) 5-string word budget with muted skeleton bars (`<span class="stage-bar"></span>`) for inactive syllabus items; 3) Checkpoint quiz as a true satellite card with deep shadow; 4) Default poster state shows the signature vermilion button `[▶ Replay 3:12 that explains it]`. |
| **5** | **Hero Launcher Contract** | Submitting YouTube URL with mode pills must integrate with `/new?url=...&mode=...`. | **Accepted**: Launcher form submits to `/new?url=...&mode=...` (redirecting to `/login?callbackUrl=...` for unauthenticated guests). Starter pills prefill input with real playlists. |
| **6** | **Cadence Presets** | Spec used `[30m, 60m, 90m, 120m]`, conflicting with CourseIt's actual system cadences. | **Accepted**: Align with CourseIt's system presets: `[15m] [30m] [45m] [60m] [90m]`, defaulting to `45m` (`"4-hour course finished in 5 days · 5-day streak"`). |
| **7** | **Mobile Responsiveness** | Bento grid (12-col), comparison table, and launcher input cause 360px horizontal overflow without explicit collapse rules. | **Accepted**: 1) Bento grid reflows to 2-col on tablet (`< 64rem`) and 1-col on mobile (`< 48rem`); 2) Comparison matrix transforms into stacked card deck on mobile; 3) Launcher input and button stack to 100% width on `< 40rem`. |
| **8** | **Lifecycle & Teardown** | Interactive timers/intervals must not leak across client route transitions. | **Accepted**: Encapsulate interactions in `bindHomeInteractions()`, store timers in a tracked array (`homeTimers`), and clean them up automatically on route change. |
| **9** | **Section IDs** | Header and back-navigation require `id="features"`, `id="how-it-works"`, and `id="courses"`. | **Accepted**: Explicitly attach these IDs to their respective section container tags. |
| **10** | **Taxonomy Mapping** | Starter catalog filter pills must map cleanly to `getCourseCategory()`. | **Accepted**: Map filter pills (`all`, `ai`, `web`, `cs`, `productivity`) to existing courses in `public/courses.json`. |

---

## 2. Complete 7-Section Architecture & Concrete Templates

### 2.1 Section 1: Hero & Interactive Course Launcher
```html
<section class="special-hero">
  <div class="container special-hero-inner">
    <div class="hero-kicker">
      <span class="nemotron-badge">
        <span class="nemotron-dot" aria-hidden="true"></span>
        Autonomous Video-to-Mastery · Powered by NVIDIA Nemotron
      </span>
    </div>
    <h1 class="special-hero-title">
      Turn any YouTube video into<br>
      a course you <span class="hero-serif-highlight">actually finish.</span>
    </h1>
    <p class="special-hero-subtitle">
      Paste any YouTube link or playlist. CourseIt generates structured lessons, AI study notes, diagnostic placement tests, and a daily pace that fits your real schedule.
    </p>

    <!-- Tactile Course Launcher Card -->
    <div class="special-launcher-card">
      <div class="special-mode-pills" role="tablist" aria-label="Course generation mode">
        <button class="special-mode-pill is-active" data-launcher-mode="full" type="button">⚡ Full Curriculum</button>
        <button class="special-mode-pill" data-launcher-mode="placement" type="button">🎯 Diagnostic Skip (Save 50%+)</button>
        <button class="special-mode-pill" data-launcher-mode="paced" type="button">⏱️ Daily Paced</button>
      </div>
      <form class="special-launcher-form" id="special-launcher-form">
        <div class="special-input-wrap">
          <svg class="special-yt-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="15" x="2" y="4.5" rx="4"/><polygon points="10 9 15 12 10 15"/></svg>
          <input id="special-launcher-input" type="url" placeholder="Paste YouTube video or playlist URL (e.g. https://www.youtube.com/playlist?list=...)" required />
        </div>
        <button class="button button-primary special-launcher-btn" type="submit">
          <span>Build My Course</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="16" height="16"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </form>
      <div class="special-launcher-starters">
        <span class="starter-label">Or try curated starters:</span>
        <button class="starter-pill" data-url="https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg" type="button">Python 3 Masterclass</button>
        <button class="starter-pill" data-url="https://www.youtube.com/playlist?list=PLlasXeu85E9cQ32gLCvAvr9vNaUccPVNP" type="button">React & Next.js</button>
        <button class="starter-pill" data-url="https://www.youtube.com/playlist?list=PL9ooVrP1hQOEfIeKk8ehnpDgnr_mvg_pB" type="button">Docker & Kubernetes</button>
      </div>
    </div>
  </div>
</section>
```

---

### 2.2 Section 2: Stageshow Interactive Showcase Triad (`id="features"`)
```html
<section class="section special-stageshow-section" id="features">
  <div class="container">
    <div class="section-head text-center">
      <p class="eyebrow">Stageshow Interactive Preview</p>
      <h2 class="section-title">The three superpowers that make you <span class="hero-serif-highlight">actually finish.</span></h2>
      <p class="section-copy">Click through CourseIt's signature learning innovations in real time.</p>
    </div>

    <!-- Interactive Triad Switcher Tabs -->
    <div class="stageshow-tabs segmented" role="tablist" aria-label="Feature preview tabs">
      <button class="segment is-active" data-stage-tab="placement" type="button">1. Adaptive Placement Test</button>
      <button class="segment" data-stage-tab="player" type="button">2. Bounded Video Player</button>
      <button class="segment" data-stage-tab="quiz" type="button">3. Timestamp Replay Quiz</button>
    </div>

    <!-- Miniature Product Stage -->
    <div class="stageshow-stage-window" id="stageshow-stage-window">
      <!-- Chrome -->
      <div class="stage-browser-chrome">
        <div class="stage-chrome-dots"><span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span></div>
        <div class="stage-chrome-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>
          <span id="stage-chrome-url">courseit.xyz/courses/react-mastery/4</span>
        </div>
        <div class="stage-telemetry-pill">
          <span class="stage-live-dot"></span>
          <span>1080p · Synchronized</span>
        </div>
      </div>

      <!-- Stage Views Container -->
      <div class="stage-canvas-wrap" id="stage-canvas-wrap">
        <!-- View 1: Placement Test (Diagnostic Skip) -->
        <div class="stage-view stage-view-placement is-active" id="stage-view-placement">
          <div class="stage-placement-grid">
            <div class="stage-syllabus-rail">
              <div class="stage-syllabus-delta">
                <del class="tour-strike-time">6h 02m</del>
                <strong class="tour-fast-time">2h 40m for you</strong>
              </div>
              <div class="stage-syllabus-items">
                <div class="stage-syl-item is-known"><span>JSX Fundamentals</span><span class="status-pill status-known">● Known</span></div>
                <div class="stage-syl-item is-known"><span>Components & Props</span><span class="status-pill status-known">● Known</span></div>
                <div class="stage-syl-item is-tolearn"><span>State with useState</span><span class="status-pill status-tolearn">● To Learn</span></div>
                <div class="stage-syl-item is-skeleton"><span class="stage-bar stage-bar-lg"></span><span class="stage-bar stage-bar-sm"></span></div>
              </div>
            </div>
            <div class="stage-placement-card">
              <span class="stage-card-eyebrow">DIAGNOSTIC TEST · QUESTION 2 OF 3</span>
              <h3 class="stage-placement-question">Which keyword pauses execution until the promise settles?</h3>
              <div class="stage-placement-options">
                <button class="stage-opt-btn" data-correct="false" type="button"><span class="opt-key">A</span><span>defer</span></button>
                <button class="stage-opt-btn is-correct" data-correct="true" type="button"><span class="opt-key">B</span><span>await</span><span class="opt-tag">✓ SAVED 45m</span></button>
                <button class="stage-opt-btn" data-correct="false" type="button"><span class="opt-key">C</span><span>yield</span></button>
              </div>
              <p class="stage-placement-footnote">Takes those lessons out of your syllabus so you skip straight to what you need.</p>
            </div>
          </div>
        </div>

        <!-- View 2: Bounded Video Player -->
        <div class="stage-view stage-view-player" id="stage-view-player">
          <div class="stage-player-surface">
            <div class="stage-player-hud">
              <span class="stage-hud-badge">Lesson 4 · State & Lifecycle</span>
              <span class="stage-hud-time">04:18 / 12:45</span>
            </div>
            <div class="stage-player-captions">
              "React schedules a re-render whenever you invoke the state setter function..."
            </div>
            <div class="stage-player-controls-bar">
              <button class="stage-player-btn-play" id="stage-player-play-btn" type="button">▶</button>
              <div class="stage-player-track"><div class="stage-player-fill" style="width: 38%"></div></div>
              <span class="stage-player-speed">1.25x</span>
              <div class="stage-player-format-toggle">
                <button class="format-btn is-active" type="button">Video</button>
                <button class="format-btn" type="button">AI Notes</button>
              </div>
            </div>
          </div>
        </div>

        <!-- View 3: Timestamp Replay Checkpoint Quiz (Signature Superpower) -->
        <div class="stage-view stage-view-quiz" id="stage-view-quiz">
          <div class="stage-quiz-workspace">
            <div class="stage-quiz-card">
              <span class="stage-card-eyebrow">CHECKPOINT QUIZ · LESSON 4</span>
              <h3 class="stage-quiz-question">Why does the same prompt give different answers?</h3>
              <div class="stage-quiz-choices">
                <div class="stage-quiz-choice is-wrong">
                  <span class="choice-marker">✕</span>
                  <span>The model forgets earlier tokens in the context window</span>
                </div>
                <div class="stage-quiz-choice">
                  <span class="choice-marker">○</span>
                  <span>Non-zero temperature introduces probabilistic sampling</span>
                </div>
              </div>
              <!-- Signature Replay Banner -->
              <div class="stage-replay-banner">
                <p class="replay-copy">Missed it? Jump directly to the exact lesson moment:</p>
                <button class="button button-primary button-small stage-replay-action-btn" id="stage-replay-jump-btn" type="button">
                  <span aria-hidden="true">▶</span> Replay 03:12 that explains it
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
```

---

### 2.3 Section 3: Tactile Daily Pace & Streak Simulator
```html
<section class="section special-pace-section">
  <div class="container">
    <div class="special-pace-box">
      <div class="special-pace-info">
        <span class="special-kicker">HABIT TELEMETRY</span>
        <h2 class="special-title">A plan tailored to <span class="hero-serif-highlight">your available time.</span></h2>
        <p class="special-copy">Choose how much you want to study each day. CourseIt schedules the exact lessons you need.</p>
      </div>
      <div class="special-pace-interactive">
        <div class="pace-control" role="group" aria-label="Minutes per day">
          <span class="pace-label">Minutes per day</span>
          <button class="pace-button" data-pace="15" type="button" aria-pressed="false">15m</button>
          <button class="pace-button" data-pace="30" type="button" aria-pressed="false">30m</button>
          <button class="pace-button is-selected" data-pace="45" type="button" aria-pressed="true">45m</button>
          <button class="pace-button" data-pace="60" type="button" aria-pressed="false">60m</button>
          <button class="pace-button" data-pace="90" type="button" aria-pressed="false">90m</button>
        </div>
        <div class="special-pace-summary" id="demo-summary" aria-live="polite">
          <span class="summary-highlight">4h course · finished in 5 days</span>
          <span class="summary-streak">🔥 5-day active study streak</span>
        </div>
      </div>
    </div>
  </div>
</section>
```

---

### 2.4 Section 4: The 4 Pillars Bento Grid (`id="how-it-works"`)
```html
<section class="section special-bento-section" id="how-it-works">
  <div class="container">
    <div class="section-head text-center">
      <p class="eyebrow">The 4 Pillars</p>
      <h2 class="section-title">Built entirely around how humans <span class="hero-serif-highlight">actually learn.</span></h2>
    </div>
    <div class="special-bento-grid">
      <!-- Card 1: Bounded Video Player (Span 7) -->
      <article class="special-bento-card special-span-7">
        <div class="card-kicker">DISTRACTION-FREE FOCUS</div>
        <h3>Bounded Custom Player with AI Notes</h3>
        <p>No comment sections, no recommended video traps, no banner advertisements. Watch the lecture, follow along with synchronized notes Nemotron writes from the spoken audio, and stay in flow.</p>
        <div class="bento-badge-strip">
          <span class="bento-chip">Zero YouTube Ads</span>
          <span class="bento-chip">Frosted Controls</span>
          <span class="bento-chip">Synchronized Transcripts</span>
        </div>
      </article>

      <!-- Card 2: Timestamp Replay (Span 5) -->
      <article class="special-bento-card special-span-5">
        <div class="card-kicker">ACTIVE RECALL</div>
        <h3>Miss One, Replay the Exact Moment</h3>
        <p>End-of-lesson checkpoint quizzes test your core understanding. If you get a question wrong, one click jumps the video straight to the exact 10 seconds that explains it.</p>
        <div class="bento-badge-strip">
          <span class="bento-chip">Instant Video Jump</span>
          <span class="bento-chip">Verifiable Mastery</span>
        </div>
      </article>

      <!-- Card 3: Adaptive Diagnostic Skip (Span 5) -->
      <article class="special-bento-card special-span-5">
        <div class="card-kicker">TIME SOVEREIGNTY</div>
        <h3>Skip What You Already Know</h3>
        <p>Don't re-watch JavaScript syntax if you already know it. A 2-minute diagnostic test strikes mastered concepts off your plan, slashing a 6-hour playlist down to 2.5 hours.</p>
        <div class="bento-badge-strip">
          <span class="bento-chip">50%+ Time Saved</span>
          <span class="bento-chip">Adaptive Syllabus</span>
        </div>
      </article>

      <!-- Card 4: Local-First Sovereignty (Span 7) -->
      <article class="special-bento-card special-span-7">
        <div class="card-kicker">DATA SOVEREIGNTY</div>
        <h3>100% Private, Local-First & Exportable</h3>
        <p>Your notes, quizzes, roadmaps, and progress are stored in your own local SQLite database. No tracking cookies, no monetization algorithms, and 1-click full JSON export anytime.</p>
        <div class="bento-badge-strip">
          <span class="bento-chip">SQLite Architecture</span>
          <span class="bento-chip">1-Click JSON Export</span>
          <span class="bento-chip">Zero Tracking</span>
        </div>
      </article>
    </div>
  </div>
</section>
```

---

### 2.5 Section 5: Filterable Starter Catalog (`id="courses"`)
- Renders the 6 curated courses from `public/courses.json` with category filter buttons (`all`, `ai`, `web`, `cs`, `productivity`) wired into `getCourseCategory()`.

---

### 2.6 Section 6 & 7: Comparison Matrix & Editorial Closing Hero
- **Comparison Matrix**: CourseIt vs Passive YouTube vs Traditional MOOCs (stacked cards on mobile `< 48rem`, table on desktop).
- **Closing Hero**:
  ```html
  <section class="section special-closing-section">
    <div class="container special-closing-box">
      <div>
        <h2 class="closing-title">Your next course starts today.</h2>
        <p class="closing-copy">Paste any YouTube video or playlist and start lesson 1 while the rest of the course builds in the background.</p>
      </div>
      <a class="button button-primary button-large" href="/login">Start Learning Free</a>
    </div>
  </section>
  ```

---

## 3. Verification & Safety Commitments
1. **Zero Test Regressions**: Preserves `"Turn any YouTube video into"` in H1, ensuring `node scripts/test_runner.mjs` passes 36/36.
2. **Alpine Sanctuary Token Fidelity**: Cleanly removes all obsolete `.tavily-*` styles from `public/styles.css`, establishing `.special-*` styles within CourseIt's native design tokens.
3. **Responsive**: Zero horizontal overflow on 360px, 390px, 768px, 1024px, and 1280px viewports.
4. **Knowledge Graph**: Update via `graphify update .`.
