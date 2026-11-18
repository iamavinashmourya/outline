# Stageshow Detailed UI Polish Specification

**Status**: APPROVED & READY FOR IMPLEMENTATION  
**Date**: November 2026  
**Milestone**: Visual Fidelity & Layout Perfection v2.6  

---

## 1. Executive Problem Statement & Discovered Defects

Review of user-submitted screenshots (`media_1` through `media_9`) and independent audits by Hostile Design Critic and Implementation Readiness auditor identified 6 concrete layout, typography, and containment defects across the CourseIt frontend:

1. **Defect 1: Footer Giant 162px Bottom Void (Images 8 & 9)**
   - *Symptom*: A huge black void appears below the footer disclaimer badges and Back to Top button.
   - *Root Cause*: `.site-footer.editorial-footer.motion-footer` has `contain: strict; content-visibility: auto; contain-intrinsic-size: 500px;`. Chromium's `contain: size` engine calculates height without checking actual rendered children, freezing the box to 621px (vs 499px actual content). When combined with `content-visibility: auto`, it also triggers a 350px Cumulative Layout Shift (CLS) on mobile when scrolling into view.
   - *Remedy*: Replace `contain: strict;` with `contain: content;` on `.site-footer` (isolates layout and paint without freezing box height). Completely remove `content-visibility: auto;` and `contain-intrinsic-size: 500px;` from `.site-footer` to eliminate scroll jank. Retain `contain: strict;` exclusively on the absolute background layer `.footer-motion-canvas`. Calibrate `.site-footer` padding to `3.5rem 1.5rem 2rem;`.

2. **Defect 2: Course Launcher Input Overlap, 3rd Tab Clipping & Mode Placeholders (Images 4, 7, 10)**
   - *Symptom*:
     - When a long YouTube URL is entered, the `Build My Course ->` submit button overlaps and obscures the URL text inside the command bar.
     - In light mode and dark mode at tablet/intermediate viewports (680px–840px), the 3rd mode tab (`Daily Paced Habit 15-30m/day`) either clips at the right edge or drops to row 2.
     - The curated masterclasses chips wrap awkwardly across rows with the starter label.
   - *Root Cause*:
     - In `.studio-command-bar`, the input `#special-launcher-input` lacked proper flex-shrink protection and right padding, allowing the submit button to visually collide with input text and placeholder.
     - In `public/app.js:6025-6029`, dynamic `modePlaceholders` strings are 85 characters long, overwriting shortened HTML placeholders whenever a tab is clicked.
     - Rigid `.grid-triad` with `repeat(3, 1fr)` down to 680px forces Tab 1 (256px) and Tab 2 (232px) into 216px columns at 768px, causing severe truncation (`Full Curr...`).
   - *Remedy*:
     - In `.studio-command-bar`, enforce `display: flex; align-items: center; gap: 0.5rem;`. Give `.studio-command-input` `flex: 1 1 auto; min-width: 0; padding-right: 0.5rem;` and `.studio-command-submit` `flex-shrink: 0;` so the button never collides with text.
     - In `public/app.js:6025-6029`, update `modePlaceholders` to concise strings:
       - `full`: `"Paste YouTube link or playlist (e.g. https://youtube.com/...)"`
       - `placement`: `"Paste link to test & skip known concepts..."`
       - `paced`: `"Paste link to build a daily study habit..."`
     - Update tab text in `public/app.js` to `Daily Paced` and badge to `15-30m/d`.
     - In `public/styles.css`, configure `.launcher-mode-tabs` with `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem;` above 840px. Below 840px (`@media (max-width: 840px)`), switch to `display: flex; flex-wrap: wrap; gap: 0.5rem;` so tabs wrap naturally without text truncation.
     - Add `min-width: 0 !important;` to `.launcher-mode-tab` and `.starter-chip`.
     - Add `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` to `.mode-tab-text` and `.starter-chip-title`.

3. **Defect 3: Header Actions Styling, Touch Targets & Mobile Viewport Protection (Image 6)**
   - *Symptom*:
     - Theme toggle button in light mode is transparent with no background pill.
     - In dark mode, focusing the theme toggle displays a harsh 6px rectangular orange outline colliding with the avatar button.
     - Avatar button contains both avatar and username `Local`, which overflows fixed 30px width containers.
     - Sub-44px touch targets violate Apple HIG and Android Material guidelines.
   - *Remedy*:
     - Use existing semantic tokens `var(--color-paper-2)` and `var(--color-rule)` (no undefined tokens or raw hex).
     - Style `.header-icon-button.theme-toggle` as a 34px circular pill (`width: 2.125rem; height: 2.125rem; border-radius: 9999px;`) with background `var(--color-paper-2)`, border `1px solid var(--color-rule)`, and pill `:focus-visible` (`border-radius: 9999px !important; outline-offset: 2px;`).
     - Scope capsule padding (`padding: 0.2rem 0.75rem 0.2rem 0.3rem !important; width: auto !important;`) strictly to `.header-avatar-btn:has(.header-user-name)`, keeping workspace header avatar buttons as 1:1 circles (`width: 2.125rem !important; padding: 0 !important;`).
     - Add invisible 44px touch targets via `::after` (`position: absolute; inset: -5px; border-radius: inherit;`).
     - Hide `.header-user-name` on screens <= 640px (`display: none !important;`) to prevent horizontal overflow on 360px mobile viewports.
     - Ensure `.special-hero` has adequate top padding (`clamp(7rem, 12vw, 9rem)`) so the floating sticky header never clips the top of the hero title.

4. **Defect 4: Profile Hero Card Typography & Metrics Balance (Image 1)**
   - *Symptom*: `TESTING USERMUI` appears in an all-caps serif font that clashes with modern UI standards. The action buttons (`Settings & Pace`, `Build Course`) float high in the top right corner with empty space below, and the metrics badges wrap unevenly.
   - *Remedy*:
     - Set `.profile-hero-name` font to modern sans-serif: `font-family: var(--font-sans, "Plus Jakarta Sans", system-ui, sans-serif); font-size: 1.5rem; font-weight: 700; letter-spacing: -0.01em;`.
     - Align `.profile-hero-top` with `align-items: center; justify-content: space-between;`.
     - Ensure `.profile-badges-row.profile-hero-metrics` uses a structured grid: `grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.5rem;`.
     - Calibrate `.profile-badge-pill` to uniform height (34px) with subtle borders and clear icons.

5. **Defect 5: Avatar Category Tabs Deformed Pill (Image 2)**
   - *Symptom*: The 4 avatar categories (`All Archetypes`, `Curated Personas`, `Abstract & Mesh`, `Editorial Craft`) wrap into a 2x2 grid inside an oval pill (`border-radius: 9999px`), cutting off borders and looking deformed.
   - *Remedy*:
     - Remove `border-radius: var(--radius-pill);` from `.avatar-category-tabs`.
     - Style `.avatar-category-tabs` as an intentional 2x2 segmented matrix card:
       ```css
       .avatar-category-tabs {
         display: grid !important;
         grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
         gap: 4px !important;
         padding: 4px !important;
         background: var(--color-paper-2) !important;
         border: 1px solid var(--color-rule) !important;
         border-radius: var(--radius-lg, 12px) !important;
         width: 100% !important;
         box-sizing: border-box !important;
       }
       .avatar-category-tab {
         border-radius: var(--radius-md, 8px) !important;
         min-height: 36px !important;
         padding: 0.4rem 0.6rem !important;
         font-size: var(--text-xs) !important;
         font-weight: 600 !important;
       }
       ```

6. **Defect 6: Avatar Studio Custom Photo URL Form Split (Image 3)**
   - *Symptom*: `Custom Photo URL` and `(HTTPS link or data URI)` wrap into awkward column fragments (`Custom Photo \n URL` and `(HTTPS link or data \n URI)`). The input and button have unbalanced heights.
   - *Remedy*:
     - Style `.avatar-custom-header` with stacked layout:
       ```css
       .avatar-custom-header {
         display: flex;
         flex-direction: column;
         gap: 2px;
         width: 100%;
         margin-bottom: 0.5rem;
       }
       ```
     - Enforce matching 2.25rem heights on `.avatar-custom-input-row input` and `.avatar-custom-btn`.

---

## 2. Invariants & Verification Requirements

1. **Test Runner Suites**: Must pass 100% (36/36 in `node scripts/test_runner.mjs`, all suites in `node scripts/test_live_server.mjs`).
2. **Test Hooks Preserved**: `#special-launcher-input`, `#special-launcher-submit`, `#footer-back-to-top`, `.theme-toggle`, `.theme-icon-light`, `.theme-icon-dark`, `.header-avatar-btn`.
3. **Zero Horizontal Overflow**: Verified at 1280px, 1024px, 768px, 640px, 390px, and 360px viewports.
4. **Zero Layout Shifts**: Footer void eliminated without introducing scroll jumping.
