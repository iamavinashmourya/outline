# EGM Resolution: Settings Page Responsive Optimization

**Document Status**: Resolved & Approved for Implementation  
**Date**: November 18, 2026  
**Auditors Involved**:
- Elephant (System Context & Lead Architect)
- `egm-design` (Hostile Design Critic)
- `egm-implementation-readiness` (Implementation Readiness Auditor)

---

## 1. Synthesis of Goldfish Findings & Consensus

Both independent Goldfish auditors conducted rigorous reviews and converged on key architectural refinements:

| # | Topic | Goldfish Finding | Resolution Consensus |
|---|-------|------------------|----------------------|
| **1** | **Bento Grid Stacking** | Spec diagnosed the 640px gap but Section 3.2 omitted explicit CSS for `.settings-bento-grid`. | **Accepted**: Add explicit CSS at `@media (max-width: 68rem)` reflowing `.settings-bento-grid` to 1-column with `grid-column: span 1` across all span classes. |
| **2** | **Phantom Component** | Spec specified responsive rules for `.integration-cat-grid`, but `/settings` only has 5 cards. | **Accepted**: Remove Service Diagnostics matrix from `/settings` spec. Align scope purely with the 5 actual cards rendered by `settingsPage()`. |
| **3** | **Legacy CSS Collision** | `public/styles.css` lines 5945–6001 had an old `@media (max-width: 640px)` block. | **Accepted**: Completely replace lines 5945–6001 with the clean, tiered `@media (max-width: 68rem)` and `@media (max-width: 48rem)` responsive suite. |
| **4** | **Double Bottom Padding** | Adding `5.5rem + safe-area` to `.settings-page` duplicates the shell's `.workspace-content-scroll` padding, creating ~240px dead void. | **Accepted**: Do not add extra safe-area bottom padding to `.settings-page`. Keep standard padding `var(--space-6)` (24px) on mobile and `var(--space-10)` on desktop. |
| **5** | **Card Padding Math** | `.settings-card` 24px padding + 16px page padding wastes 80px (25%) on 360px phones. | **Accepted**: Set `.settings-card { padding: var(--space-4); }` under `@media (max-width: 48rem)`. Unlocks 16px critical horizontal width. |
| **6** | **Tap Target Standard** | Section 3.2 mentioned 42px in one place while Section 4.1 mandated 44px. | **Accepted**: Standardize all touch targets to `min-height: 44px` across pills, buttons, and switches (WCAG 2.1 AA). |
| **7** | **Scroll Trapping (Scrolljacking)** | Presets grid inside stacked Avatar Studio intercepts vertical page scroll on touch devices. | **Accepted**: Add `overscroll-behavior-y: contain;` and set max-height to `260px` on mobile. |
| **8** | **Desktop Anchor Mask** | Global `mask-image` on fit-content desktop anchor nav causes blurry edge pills. | **Accepted**: Scope `mask-image` and `-webkit-mask-image` strictly inside `@media (max-width: 48rem)`. Include `::-webkit-scrollbar { display: none; }`. |

---

## 2. Updated Specification: Final Action Plan

### 2.1 CSS Implementation Strategy in `public/styles.css`

#### Action A: Update Core Component Declarations
1. **`.avatar-custom-input-row`**:
   ```css
   .avatar-custom-input-row {
     display: flex;
     gap: var(--space-2);
     flex-wrap: wrap;
   }
   .avatar-custom-input-row input {
     flex: 1 1 180px;
     min-width: 0;
   }
   ```
2. **`.settings-actions`**:
   ```css
   .settings-actions {
     display: flex;
     align-items: center;
     gap: var(--space-3);
     flex-wrap: wrap;
   }
   ```

#### Action B: Replace Legacy `@media (max-width: 640px)` (lines 5945–6001)

Replace with the complete responsive suite:

```css
/* ==========================================================================
   SETTINGS PAGE RESPONSIVE SUITE
   ========================================================================== */

/* Tier 1: Tablet Reflow (< 68rem / 1088px) */
@media (max-width: 68rem) {
  .settings-bento-grid {
    grid-template-columns: 1fr;
    gap: var(--space-5);
  }

  .settings-span-7,
  .settings-span-5,
  .settings-span-6,
  .settings-span-12 {
    grid-column: span 1;
  }

  .avatar-studio-layout {
    grid-template-columns: 1fr;
    gap: var(--space-5);
  }
}

/* Tier 2: Mobile & Small Devices (< 48rem / 768px) */
@media (max-width: 48rem) {
  .settings-page {
    width: 100%;
    padding-inline: var(--space-4);
    padding-top: var(--space-3);
    padding-bottom: var(--space-6);
    gap: var(--space-4);
  }

  .settings-card {
    padding: var(--space-4);
    border-radius: var(--radius-xl);
  }

  /* Anchor Navigation Pill Strip with Edge Fade Mask */
  .settings-anchor-nav {
    width: 100%;
    overflow-x: auto;
    flex-wrap: nowrap;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    padding: var(--space-2) var(--space-3);
    mask-image: linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent);
    -webkit-mask-image: linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent);
  }

  .settings-anchor-nav::-webkit-scrollbar {
    display: none;
  }

  .settings-anchor-pill {
    white-space: nowrap;
    flex-shrink: 0;
    min-height: 44px;
    padding: 0.5rem 1rem;
  }

  /* Avatar Studio Presets Grid */
  .avatar-presets-grid {
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: var(--space-2);
    max-height: 260px;
    overscroll-behavior-y: contain;
  }

  /* Study Cadence & Projection */
  .cadence-weekly-projection {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
    text-align: left;
  }

  .projection-divider {
    display: none;
  }

  .projection-tier {
    align-items: flex-start;
    text-align: left;
  }

  .pace-choice-list {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .pace-choice span {
    width: 100%;
    min-height: 44px;
    justify-content: center;
  }

  .daily-pace-save-row {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
  }

  .daily-pace-save-row .button {
    width: 100%;
    min-height: 44px;
  }

  /* Quota Progress Meter Wrap */
  .quota-meters-wrap {
    padding: var(--space-3);
  }

  .quota-meter-header {
    flex-wrap: wrap;
    gap: 4px;
  }

  /* Tactile Switch Touch Target */
  .setting-switch {
    min-width: 48px;
    min-height: 44px;
    justify-content: center;
  }

  /* Account Actions Stack */
  .settings-actions {
    display: flex;
    flex-direction: column;
    width: 100%;
    gap: var(--space-2);
  }

  .settings-actions .button {
    width: 100%;
    min-height: 44px;
    justify-content: center;
    text-align: center;
  }
}

/* Tier 3: Compact Mobile (< 24rem / 384px) */
@media (max-width: 24rem) {
  .avatar-presets-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .avatar-custom-input-row {
    flex-direction: column;
    align-items: stretch;
  }

  .avatar-custom-input-row input {
    width: 100%;
  }

  .avatar-custom-input-row button {
    width: 100%;
    min-height: 44px;
  }

  .pace-choice-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
```

---

## 3. Verification Criteria
1. Zero horizontal overflow across:
   - 360px (Small Mobile)
   - 390px (iPhone Pro)
   - 768px (iPad Portrait)
   - 1024px (iPad Landscape)
   - 1280px (Desktop)
2. `test_runner.mjs` (36/36) and `test_live_server.mjs` pass cleanly.
3. Screenshots captured across all viewports in light and dark mode.
4. `graphify update .` executed.
