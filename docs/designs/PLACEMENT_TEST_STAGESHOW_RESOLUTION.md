# EGM Resolution Document: Placement Test Redesign with Stageshow Craft, Proportional Layout & Alpine Sanctuary Visual Harmony (V1.1.0)

**Feature**: Placement Test Redesign with Stageshow Craft, Proportional Layout & Alignment  
**Status**: APPROVED & RESOLVED (Post-EGM Dual Review Synthesis)  
**Version**: 1.1.0  
**Date**: 2026-11-16  

---

## 1. Resolution Matrix of Dual Goldfish Findings

| ID | Finding | Source | Resolution | Status |
|---|---|---|---|---|
| **R1** | Line number for orphaned CSS debris is at **line 4216**, not line 4203 | Readiness | Target deletion is explicitly set to line 4216 `aper-2); color: var(--color-accent); }`, preserving line 4203 `.placement-days li a`. | **Resolved** |
| **R2** | Second CSS syntax corruption at **line 3601** (`@keyframes spin`) missing body | Both | Restore `@keyframes spin { to { transform: rotate(360deg); } }` at line 3601 directly preceding `/* Placement Result View */`. | **Resolved** |
| **R3** | Token hallucinations: `--color-surface` and `--space-7` do not exist in `tokens.css` | Both | Replaced `--color-surface` with `var(--color-white)` (which maps to `oklch(20% 0.016 45)` in dark mode) and `var(--color-paper-2)`. Replaced `--space-7` with `var(--space-6)` (1.5rem / 24px) or `var(--space-8)` (2rem / 32px). | **Resolved** |
| **R4** | Stageshow Script API contract: `a.click()` requires explicit `await a.set(...)`, missing `poster`, and abrupt content swap | Both | Fully implemented complete `courseit-placement-test/index.tsx` with `initial`, `poster`, `play="once"`, explicit `await a.set(...)`, and `<Swap>` transition primitive between question beats. | **Resolved** |
| **R5** | Stageshow Window geometry violates Rule 5 ("Floating window with air on 4 sides") | Design | Sized and positioned Window at `left: 24, top: 16, width: 672, height: 640`, bleeding off the bottom stage boundary to anchor viewport. | **Resolved** |
| **R6** | Container width divergence across sections (42.5rem, 44rem, 46rem) | Both | Standardized on `44rem` (704px) across `.placement-page:not(.placement-result-page)` and `.placement-question-wrap`, ensuring topbar and card share identical alignment. | **Resolved** |
| **R7** | Mobile `<540px` footer squashing and DOM inversion | Both | Added `@media (max-width: 540px)` with `flex-direction: column-reverse; align-items: stretch; gap: var(--space-3);`, `.placement-next-btn { width: 100%; min-height: 3rem; }`, and hint centered underneath. | **Resolved** |
| **R8** | Accessibility & Focus Rings (`aria-pressed` vs `role="radiogroup"`) | Both | Switched option container to `role="radiogroup"` with options using `role="radio"` and `aria-checked`, added `:focus-visible` outline with 2px offset. | **Resolved** |
| **R9** | Dark mode contrast on "Skip" card and hardcoded terracotta `rgba()` shadow | Design | Used `color-mix(in oklch, var(--color-accent) 18%, transparent)` for shadows, ensured dashed border on `.placement-skip-answer` meets >3:1 contrast against dark background. | **Resolved** |
| **R10** | Missing "Active Glow" on current progress bar segment | Design | Implemented `.placement-progress-segment.is-current` with `background: var(--color-accent); box-shadow: 0 0 8px color-mix(in oklch, var(--color-accent) 60%, transparent);`. | **Resolved** |
| **R11** | Mobile topbar title crushing under 480px | Design | Added responsive rules for `.placement-topbar-center` under 540px to truncate gracefully or hide kicker to protect button tap targets. | **Resolved** |

---

## 2. Complete File Implementation Specifications

### 2.1 File 1: `.agents/skills/stageshow/examples/courseit-placement-test/index.tsx`
- Complete drop-in Stageshow scene using kit primitives (`Stage`, `Window`, `Swap`, `Act`).
- Defined `initial` (Question 1 at rest), `poster` (Question 2 answered and payoff holding).
- Script choreography (10.5s loop with `play="once"`):
  - Beat 1 (0-1.2s): View Q1.
  - Beat 2 (1.2-2.5s): Cursor glides to Option A (`data-target="opt-0"`).
  - Beat 3 (2.5-3.8s): Click Option A, `await a.set({ selectedOption: 0, isNextActive: true })`.
  - Beat 4 (3.8-5.0s): Cursor clicks "Next question →" (`data-target="next-btn"`).
  - Beat 5 (5.0-6.8s): `<Swap>` cross-fade transition to Q2, progress segment 1 marks `is-done`, segment 2 marks `is-current`.
  - Beat 6 (6.8-8.2s): Cursor clicks Option B (`await a.set({ selectedOption: 1, isNextActive: true })`).
  - Beat 7 (8.2-10.5s): Payoff hold for viewer evaluation.

### 2.2 File 2: `.agents/skills/stageshow/examples/courseit-placement-test/placement.css`
- Window styling, parchment ground (`#ebe7dd` / `#f7f5ee`).
- Placement test card container (`max-width: 620px`, border radius `20px`, Alpine Sanctuary elevation).
- Segmented progress bar with active glowing segment.
- Tactile option cards (min-height 52px, circular letter badge, selected ring, hover lift).
- Responsive compact styling for `width: 358px` mobile view.

### 2.3 File 3: `.agents/skills/stageshow/playground/catalog.ts`
- Append to `curated` array:
  ```typescript
  { id: 'courseit-placement-test', name: 'CourseIt Placement Test', kind: 'Scene', note: 'Interactive placement test card, tactile option selection, segmented progress, and responsive compact layout.' },
  ```

### 2.4 File 4: `public/styles.css`
- **Line 3601**: Fix missing `@keyframes spin` body:
  ```css
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  ```
- **Line 3589**: Standardize `.placement-page`:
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
- **Line 4216**: Delete orphaned `aper-2); color: var(--color-accent); }`.
- **Lines 4218–4240**: Rewrite `.placement-question-wrap` and related rules:
  - Width: `100%`, `margin: var(--space-5) 0 0 0`.
  - Background: `var(--color-white)`, border: `1px solid var(--color-rule)`.
  - Border radius: `var(--radius-2xl)`, box-shadow: `0 4px 20px -2px var(--color-shadow), 0 1px 3px var(--color-shadow)`.
  - Padding: `var(--space-6) var(--space-6)` (desktop: `1.5rem 2rem`).
  - Segmented progress bar: `gap: 6px`, segments `height: 5px; border-radius: var(--radius-pill); background: var(--color-paper-3);`.
  - Current segment: `background: var(--color-accent); box-shadow: 0 0 8px color-mix(in oklch, var(--color-accent) 60%, transparent);`.
  - Question title: `font: 600 clamp(1.2rem, 2vw, 1.45rem)/1.35 var(--font-display); color: var(--color-ink); margin: 0 0 var(--space-5);`.
  - Answer cards: `min-height: 3.25rem; padding: 0.75rem 1.15rem; border: 1.5px solid var(--color-rule); border-radius: var(--radius-xl); background: var(--color-paper); color: var(--color-ink);`.
  - Focus rings: `.placement-answer:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }`.
  - Selected state: `border-color: var(--color-accent); background: var(--color-accent-soft); box-shadow: 0 0 0 1px var(--color-accent), 0 2px 8px color-mix(in oklch, var(--color-accent) 18%, transparent);`.
  - Skip card: `border: 1.5px dashed var(--color-rule-strong); background: transparent;`.
  - Card footer: `display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding-top: var(--space-4); margin-top: var(--space-5); border-top: 1px solid var(--color-rule);`.
  - Footer hint: `display: inline-flex; align-items: center; gap: var(--space-2); font-size: var(--text-xs); color: var(--color-ink-2); line-height: 1.4;`.
  - Mobile breakpoint `<540px`:
    ```css
    @media (max-width: 540px) {
      .placement-page { width: min(100% - var(--space-4), 44rem); padding-top: var(--space-4); }
      .placement-question-wrap { padding: var(--space-5) var(--space-4); }
      .placement-card-footer { flex-direction: column-reverse; align-items: stretch; gap: var(--space-3); }
      .placement-next-btn { width: 100%; min-height: 3rem; }
      .placement-hint { justify-content: center; text-align: center; }
      .placement-topbar-center { display: none; }
    }
    ```

### 2.5 File 5: `public/app.js`
- In `placementPage()`, replace lines 3144–3177 with semantic, accessible HTML:
  - Vector SVG navigation icons for `Back to course` and `Skip test →`.
  - Semantic `role="radiogroup"` on `.placement-answers`, `role="radio"` and `aria-checked` on options.
  - Authentic info icon SVG in `.placement-hint`.
  - Exact preservation of interactive attributes (`data-placement-answer`, `data-placement-skip-answer`, `data-placement-next`, `data-placement-skip-test`).
