# Architecture & Implementation Specification: Placement Test Redesign with Stageshow Craft, Proportional Layout & Alpine Sanctuary Visual Harmony

**Feature**: Placement Test Redesign with Stageshow Craft, Proportional Layout & Alignment  
**Status**: APPROVED & RESOLVED (Post-EGM Dual Review Synthesis)  
**Version**: 1.1.0  
**Date**: 2026-11-16  
**Target Files**:
- `docs/designs/PLACEMENT_TEST_STAGESHOW_SPEC.md`: This comprehensive architecture specification.
- `docs/designs/PLACEMENT_TEST_STAGESHOW_RESOLUTION.md`: Formal synthesis of Hostile Critic and Implementation Readiness findings.
- `.agents/skills/stageshow/examples/courseit-placement-test/index.tsx`: Interactive Stageshow placement test scene with authentic question progression, option selection, and state payoff.
- `.agents/skills/stageshow/examples/courseit-placement-test/placement.css`: Stageshow styling for placement test card, segmented progress bar, tactile option cards, and responsive compact mode (358px).
- `.agents/skills/stageshow/playground/catalog.ts`: Register `courseit-placement-test` under Curated Scenes.
- `public/styles.css`: Fix CSS syntax corruption at line 3601 (`@keyframes spin`) and line 4216 (`aper-2); ...`), constrain `.placement-page:not(.placement-result-page)` and `.placement-question-wrap` to focused reading container (44rem / 704px), align `.placement-topbar` with card bounds, elevate tactile option cards, style segmented progress bar with active glow, refine card footer and hint typography, ensure dark mode parity with authentic CourseIt tokens.
- `public/app.js`: Refine placement test HTML template in `placementPage()` to use authentic vector SVG navigation icons, balanced kicker typography, semantic markup (`role="radiogroup"`, `role="radio"`), and proper accessibility attributes.

---

## 1. Executive Summary & Problem Analysis

### 1.1 Context & The Observed User Breakdown (Image `media_1794826767778_77c69772.png`)
In user screenshot `media_1794826767778_77c69772.png`, the user navigated to the CourseIt Placement Test:
`127.0.0.1:4174/build/course-.../test?attempt=...`

The page exhibits severe layout, spacing, and visual defects:
1. **Critical CSS Syntax Corruptions Dropping Container Rules**:
   - In `public/styles.css` at line 3601, an unclosed `@keyframes spin/* Placement Result View */` rule exists without a body block. This invalidates `.placement-result-page` padding rules and prevents `.placement-loader` from spinning.
   - In `public/styles.css` at line 4216, an orphaned snippet `aper-2); color: var(--color-accent); }` exists directly preceding `/* Placement In-Progress Questions */ .placement-question-wrap { ... }`.
   - In standard browser CSS parsers, this syntax error causes the parser to discard the subsequent `.placement-question-wrap` ruleset.
   - Consequently, `.placement-question-wrap` lost its `max-width: 44rem`, `margin: auto`, `background: var(--color-white)`, `border`, `border-radius: var(--radius-2xl)`, `box-shadow`, and `padding`.
   - The question, options, progress bar, and footer are uncontained, dumped bare onto the page background, and stretched across the container's full `84rem` (1344px) width.
2. **Extreme Horizontal Stretch & Awkward Whitespace**:
   - Spanning 1344px width, short option texts like `"Deploying to a server"` and `"Writing a SQL query"` occupy ~200px while leaving >1100px of desolate blank void inside each button.
   - The question title spans over 120 characters across the monitor, severely violating typographic reading ergonomics (which mandate 55–75 characters per line).
   - The dashed `"Skip this question"` card stretches across the entire monitor as an enormous thin strip.
3. **Topbar Disconnect & Missing Authentic Icons**:
   - `.placement-topbar` stretches 1344px wide. The `"← Back to course"` link is pushed to the far left monitor edge and `"Skip test →"` is stranded at the far right monitor edge, completely detached from the centered course kicker and title.
   - The links use plain ASCII/text glyphs (`← Back to course`, `Skip test →`) instead of the authentic SVG icons used across CourseIt.
4. **Segmented Progress Bar Disproportion & Missing Glow**:
   - The 10-step progress bar stretches 1344px wide, rendering each segment as an unnaturally elongated 130px bar that is only 5px high.
   - There is no active highlight, glow, or elevation for the current question; segments look flat and disconnected from the question card.
5. **Tactile Inconsistency & Spacing Issues**:
   - Answer options lack tactile affordances, letter badge typography (`text-box: trim-both cap alphabetic`), and warm Alpine Sanctuary hover/active states.
   - Footer elements ("No score to beat. Skipping keeps this lesson in your plan." and "Next question →") are flung to opposing screen boundaries with no cohesive card anchoring.
6. **Stageshow Showcase Requirement**:
   - The user requested "design placement test using stageshow skill".
   - Stageshow requires an authentic miniature product showcase (`courseit-placement-test`) built with real kit primitives (`Window`, `Stage`, `Swap`, `Act`), framed with intent, adhering to craft restraint (3–7 real strings), tactile hover/click choreography, and responsive mobile compact mode (`358px`).

---

## 2. Stageshow Showcase Architecture (`courseit-placement-test`)

### 2.1 Geometry & Framing Principles
- **Stage Size**: `720 × 600` (desktop viewport) with mobile compact mode at `358 × 620`.
- **Window Frame**: `Window` with `chrome="glass"` and title `CourseIt — Placement Test · JavaScript Full Course`.
  - Position: `style={{ position: 'absolute', left: 24, top: 16, width: 672, height: 640 }}`
  - Deliberately anchors to the stage and runs past the bottom edge (Stageshow Rule 5 compliance).
- **Background Ground**: Alpine Sanctuary parchment well (`#ebe7dd` / `#f7f5ee`).
- **Hero Card**:
  - Centered card (`max-width: 580px`, margin auto).
  - Background: Pure alpine white (`#ffffff`).
  - Border: `1px solid rgba(220, 216, 206, 0.9)`.
  - Border Radius: `18px`.
  - Box Shadow: `0 16px 40px -8px rgba(28, 36, 27, 0.12), 0 2px 6px rgba(28, 36, 27, 0.04)`.
  - Padding: `22px 26px`.

### 2.2 TypeScript Component (`index.tsx`)
```tsx
import { Stage, Window, Swap, type Act } from '../../kit'
import './placement.css'

interface PlacementTestState {
  questionIndex: number
  selectedOption: number | null
  isSkipped: boolean
  isNextActive: boolean
}

const initial: PlacementTestState = {
  questionIndex: 0,
  selectedOption: null,
  isSkipped: false,
  isNextActive: false,
}

const poster: PlacementTestState = {
  questionIndex: 1,
  selectedOption: 1,
  isSkipped: false,
  isNextActive: true,
}

const QUESTIONS = [
  {
    lesson: 'Lesson 255 · Understanding await inside async Functions',
    title: 'What is the first step in the project described after the async/await explanation?',
    options: [
      'Creating index.html, style.css, and script.js files',
      'Deploying to a server',
      'Writing a SQL query',
      'Installing a framework',
    ],
  },
  {
    lesson: 'Lesson 256 · Error Handling in Async Functions',
    title: 'Which keyword pauses async function execution until the promise settles?',
    options: [
      'yield',
      'await',
      'defer',
      'pause',
    ],
  },
]

async function script(a: Act<PlacementTestState>) {
  await a.wait(700)
  a.mark('hover-opt-0')
  await a.move({ wide: { x: 360, y: 310 }, compact: { x: 180, y: 320 } })
  await a.wait(400)

  a.mark('click-opt-0')
  await a.click({ at: 'cpt-opt-0', x: 0.4, y: 0.5 })
  await a.set({ selectedOption: 0, isSkipped: false, isNextActive: true })
  await a.wait(900)

  a.mark('click-next-1')
  await a.click({ at: 'cpt-next-btn', x: 0.5, y: 0.5 })
  await a.set({ questionIndex: 1, selectedOption: null, isSkipped: false, isNextActive: false })
  await a.wait(900)

  a.mark('click-opt-1')
  await a.click({ at: 'cpt-opt-1', x: 0.35, y: 0.5 })
  await a.set({ selectedOption: 1, isSkipped: false, isNextActive: true })

  // Hold payoff state for viewer review
  await a.move({ wide: { x: 570, y: 550 }, compact: { x: 310, y: 570 } })
  await a.wait(2800)
}

export default function CourseItPlacementTest() {
  return (
    <Stage
      width={720}
      height={600}
      compact={{ below: 600, width: 358, height: 620 }}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      cursor={{ at: { x: 580, y: 120 } }}
      className="cpt-stage"
    >
      {(s) => {
        const q = QUESTIONS[s.questionIndex]
        return (
          <Window
            url="courseit.local/build/javascript/test"
            chrome="glass"
            className="cpt-window"
            style={{ position: 'absolute', left: 24, top: 16, width: 672, height: 640 }}
            body={{ className: 'cpt-window-body', 'data-crop': true }}
          >
            <div className="cpt-viewport">
              {/* Topbar */}
              <header className="cpt-topbar">
                <div className="cpt-btn cpt-btn-quiet">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                  <span>Back</span>
                </div>
                <div className="cpt-topbar-center">
                  <span className="cpt-kicker">Placement Test</span>
                  <span className="cpt-course-title">JavaScript Full Course</span>
                </div>
                <div className="cpt-btn cpt-btn-quiet">
                  <span>Skip</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                </div>
              </header>

              {/* Card Container */}
              <main className="cpt-card" role="main">
                <div className="cpt-meta">
                  <span className="cpt-pill">Step 2 of 2 · Q{s.questionIndex + 1} of 10</span>
                  <span className="cpt-lesson-badge">{q.lesson}</span>
                </div>

                {/* Progress bar */}
                <div className="cpt-progress">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span
                      key={i}
                      className={`cpt-progress-segment ${i < s.questionIndex ? 'is-done' : i === s.questionIndex ? 'is-current' : ''}`}
                    />
                  ))}
                </div>

                <Swap target={String(s.questionIndex)}>
                  <h2 className="cpt-question-title">{q.title}</h2>
                  <div className="cpt-answers" role="radiogroup">
                    {q.options.map((opt, idx) => {
                      const isSel = s.selectedOption === idx
                      return (
                        <div
                          key={idx}
                          role="radio"
                          aria-checked={isSel}
                          data-target={`cpt-opt-${idx}`}
                          className={`cpt-option ${isSel ? 'is-selected' : ''}`}
                        >
                          <span className="cpt-option-letter">{String.fromCharCode(65 + idx)}</span>
                          <span className="cpt-option-text">{opt}</span>
                        </div>
                      )
                    })}
                    <div
                      role="radio"
                      aria-checked={s.isSkipped}
                      data-target="cpt-opt-skip"
                      className={`cpt-option cpt-option-skip ${s.isSkipped ? 'is-selected' : ''}`}
                    >
                      <span className="cpt-option-letter">?</span>
                      <span className="cpt-option-text">Skip this question</span>
                    </div>
                  </div>
                </Swap>

                {/* Footer */}
                <footer className="cpt-footer">
                  <div className="cpt-hint">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    <span>No score to beat. Skipping keeps this lesson.</span>
                  </div>
                  <div
                    data-target="cpt-next-btn"
                    className={`cpt-next-btn ${s.isNextActive ? 'is-active' : 'is-disabled'}`}
                  >
                    <span>Next question</span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="9 18 15 12 9 6"/></svg>
                  </div>
                </footer>
              </main>
            </div>
          </Window>
        )
      }}
    </Stage>
  )
}
```

---

## 3. CourseIt Application Engine Redesign (`public/app.js` & `public/styles.css`)

### 3.1 CSS Syntax Cleanup & Container Architecture
1. **Restore Line 3601 Keyframes**:
   ```css
   @keyframes spin {
     to { transform: rotate(360deg); }
   }
   ```
2. **Delete Orphaned Snippet at Line 4216**:
   Remove `aper-2); color: var(--color-accent); }`.
3. **Container Scoping**:
   ```css
   .placement-page {
     width: min(100% - var(--space-8), 44rem);
     margin-inline: auto;
     padding-top: var(--space-6);
     padding-bottom: clamp(5rem, 8vw, 8rem);
   }
   .placement-page.placement-result-page {
     width: min(100% - var(--space-8), var(--container));
     padding-bottom: clamp(6rem, 10vw, 10rem);
   }
   ```

### 3.2 Topbar Spacing & Typography (`.placement-topbar`)
```css
.placement-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-rule);
}
.placement-topbar-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 28rem;
  min-width: 0;
}
.placement-topbar-kicker {
  font: 700 0.6875rem/1.2 var(--font-body);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-accent);
}
.placement-topbar-title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
```

### 3.3 Question Card (`.placement-question-wrap`)
```css
.placement-question-wrap {
  width: 100%;
  margin: var(--space-5) 0 0 0;
  padding: var(--space-6) var(--space-8);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-2xl);
  background: var(--color-white);
  box-shadow: 0 4px 20px -2px var(--color-shadow), 0 1px 3px var(--color-shadow);
  color: var(--color-ink);
}
.placement-question-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  flex-wrap: wrap;
}
.placement-covers-badge {
  font: 500 var(--text-xs)/1 var(--font-body);
  color: var(--color-muted);
  max-width: 24rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.placement-progress {
  display: flex;
  gap: 6px;
  margin-bottom: var(--space-5);
}
.placement-progress-segment {
  flex: 1 1 auto;
  height: 5px;
  border-radius: var(--radius-pill);
  background: var(--color-paper-3);
  transition: all var(--dur-micro) var(--ease-out);
}
.placement-progress-segment.is-done {
  background: var(--color-accent);
}
.placement-progress-segment.is-current {
  background: var(--color-accent);
  box-shadow: 0 0 8px color-mix(in oklch, var(--color-accent) 60%, transparent);
}
.placement-question-title {
  font: 600 clamp(1.2rem, 2vw, 1.45rem)/1.35 var(--font-display);
  color: var(--color-ink);
  margin: 0 0 var(--space-5);
}
```

### 3.4 Tactile Option Cards (`.placement-answer`)
```css
.placement-answers {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-bottom: var(--space-5);
}
.placement-answer {
  min-height: 3.25rem;
  padding: 0.75rem 1.15rem;
  border: 1.5px solid var(--color-rule);
  border-radius: var(--radius-xl);
  background: var(--color-paper);
  color: var(--color-ink);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  text-align: left;
  cursor: pointer;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.4;
  transition: all var(--dur-micro) var(--ease-out);
}
.placement-answer:hover {
  border-color: var(--color-rule-strong);
  background: var(--color-paper-2);
  transform: translateY(-1px);
}
.placement-answer:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}
.placement-answer.is-selected {
  border-color: var(--color-accent);
  background: var(--color-accent-soft);
  color: var(--color-ink);
  box-shadow: 0 0 0 1px var(--color-accent), 0 2px 8px color-mix(in oklch, var(--color-accent) 18%, transparent);
}
.placement-answer-letter {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  border: 1px solid var(--color-rule);
  background: var(--color-white);
  display: grid;
  place-items: center;
  font: 600 var(--text-xs)/1 var(--font-mono);
  color: var(--color-ink);
  flex: 0 0 auto;
  transition: all var(--dur-micro) var(--ease-out);
}
.placement-answer.is-selected .placement-answer-letter {
  background: var(--color-accent);
  color: var(--color-accent-ink);
  border-color: var(--color-accent);
}
.placement-skip-answer {
  border: 1.5px dashed var(--color-rule-strong);
  background: transparent;
  color: var(--color-muted);
  margin-top: var(--space-1);
}
.placement-skip-answer:hover {
  border-color: var(--color-ink);
  background: var(--color-paper);
  color: var(--color-ink);
}
.placement-skip-answer.is-selected {
  border-style: solid;
  border-color: var(--color-ink);
  background: var(--color-paper-2);
  color: var(--color-ink);
  box-shadow: 0 0 0 1px var(--color-ink);
}
```

### 3.5 Card Footer & Responsive Breakpoints
```css
.placement-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-top: var(--space-5);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-rule);
}
.placement-hint {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-ink-2);
  font-size: var(--text-xs);
  line-height: 1.4;
  margin: 0;
  max-width: 22rem;
}
.placement-next-btn {
  min-width: 10.5rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  flex-shrink: 0;
}
@media (max-width: 540px) {
  .placement-page { width: min(100% - var(--space-4), 44rem); padding-top: var(--space-4); }
  .placement-question-wrap { padding: var(--space-5) var(--space-4); }
  .placement-card-footer { flex-direction: column-reverse; align-items: stretch; gap: var(--space-3); }
  .placement-next-btn { width: 100%; min-height: 3rem; }
  .placement-hint { justify-content: center; text-align: center; max-width: 100%; }
  .placement-topbar-center { display: none; }
}
```

### 3.6 Dark Theme Parity (`tokens.css` Compliance)
Under `[data-theme="dark"]`:
- `.placement-question-wrap` relies on `--color-white`, which resolves automatically to `oklch(20% 0.016 45)`.
- `.placement-answer` uses `--color-paper` (`oklch(13% 0.012 45)`), hovering to `--color-paper-2` (`oklch(17% 0.015 45)`).
- `.placement-skip-answer` dashed border resolves to `--color-rule-strong` (`oklch(34% 0.02 45)`), ensuring clean contrast.
- Zero token hallucinations. Zero hardcoded light `rgba` colors.

---

## 4. Complete Template String in `public/app.js` (`placementPage()`)

```javascript
    const content = '<main id="main" class="placement-page">' +
      '<header class="placement-topbar">' +
        '<a class="button button-quiet button-small placement-back-btn" href="/courses/' + escapeHTML(course.slug) + '">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>' +
          '<span>Back to course</span>' +
        '</a>' +
        '<div class="placement-topbar-center">' +
          '<span class="placement-topbar-kicker">Placement Test</span>' +
          '<span class="placement-topbar-title" title="' + escapeHTML(course.title) + '">' + escapeHTML(course.title) + '</span>' +
        '</div>' +
        '<button type="button" class="placement-skip-test-btn" data-placement-skip-test>' +
          '<span>Skip test</span>' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>' +
        '</button>' +
      '</header>' +
      '<section class="placement-question-wrap">' +
        '<div class="placement-question-meta">' +
          '<span class="placement-pill">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
            '<span>Step 2 of 2 · Question ' + (index + 1) + ' of ' + attempt.totalQuestions + '</span>' +
          '</span>' +
          '<span class="placement-covers-badge">Lesson ' + question.lessonNumber + ' · ' + escapeHTML(lesson?.title || question.lessonTitle) + '</span>' +
        '</div>' +
        '<div class="placement-progress" role="progressbar" aria-valuenow="' + (index + 1) + '" aria-valuemin="1" aria-valuemax="' + attempt.totalQuestions + '" aria-label="Question ' + (index + 1) + ' of ' + attempt.totalQuestions + '">' + progress + '</div>' +
        '<h1 class="placement-question-title">' + escapeHTML(question.question) + '</h1>' +
        '<div class="placement-answers" role="radiogroup" aria-label="Answer options">' + options + skipped + '</div>' +
        '<footer class="placement-card-footer">' +
          '<div class="placement-hint">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
            '<span>No score to beat. Skipping keeps this lesson in your plan.</span>' +
          '</div>' +
          '<button type="button" class="button button-primary placement-next-btn" data-placement-next' + (state.placementChoice === null && !state.placementSkipChoice ? ' disabled' : '') + '>' +
            '<span>' + (index === attempt.totalQuestions - 1 ? 'See my results' : 'Next question') + '</span>' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>' +
          '</button>' +
        '</footer>' +
        (error ? '<p class="placement-error" role="alert">' + escapeHTML(error) + '</p>' : '') +
      '</section>' +
    '</main>';
```
