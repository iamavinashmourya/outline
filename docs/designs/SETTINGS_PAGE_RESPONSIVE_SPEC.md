# Architecture & Design Specification: Settings Page Responsive Optimization

**Document Status**: Approved EGM Specification  
**Date**: November 18, 2026  
**Target Systems**: `public/styles.css`, `public/app.js`, `scripts/test_runner.mjs`, `scratch/capture_settings_viewports.mjs`  
**User Request**: *"Setting page design optimized for mobile and all screen devices size"*

---

## 1. Executive Summary & Problem Analysis

### 1.1 The Requirement
The Settings page (`/settings`) serves as CourseIt's central control hub for learning cadence, personalization (GenZ Avatar Studio), plan and compute quotas, notification preferences, and account lifecycle.

The user explicitly requested:
> *"Setting page design optimized for mobile and all screen devices size"*

To deliver a truly high-end experience, the settings interface must look intentional, ergonomically accessible, and visually balanced across all five device form-factor tiers:
1. **Small Mobile** (360px - 389px, e.g. Galaxy S8/S20, compact Androids)
2. **Standard Mobile** (390px - 480px, e.g. iPhone 13/14/15/16 Pro, Pixel 8)
3. **Phablet & Foldables** (481px - 767px)
4. **Tablet Portrait & Landscape** (768px - 1088px, e.g. iPad Mini, iPad 10th gen, iPad Air/Pro)
5. **Desktop & Widescreen** (1089px+, e.g. laptops, monitors 1280px - 2560px)

---

## 2. Diagnostic Audit of Layout Deficiencies

Using automated headless Playwright diagnostics (`scratch/analyze_settings.mjs` and `scratch/debug_all_culprits.mjs`), concrete defects were identified in the previous implementation:

### 2.1 Defect 1: The Tablet Breakpoint Gap (`@media (max-width: 640px)`)
- **Previous Behavior**: In `public/styles.css`, the bento grid breakpoint was configured at `max-width: 640px`. Between 640px and 1088px (which includes iPad 768px, iPad 820px, and landscape tablets at 1024px), the desktop 12-column grid remained active.
- **Impact**:
  - The 15rem sidebar took 240px, leaving only ~500px–750px of content width.
  - The Study Cadence card (`settings-span-7`, 7/12) and Studio Quota card (`settings-span-5`, 5/12) were forced side by side.
  - On 768px, the Quota card was compressed to only **293px total width** with **243px internal meters width**, severely crushing labels, progress bars, and percentages.
  - Email Notifications (`settings-span-6`) and Account Profile (`settings-span-6`) were also forced side by side into cramped 356px columns.

### 2.2 Defect 2: Mobile 360px Horizontal Viewport Overflow (`diff: +55px`)
- **Previous Behavior**: On 360px viewports, `#section-avatar` produced horizontal overflow (`scrollWidth: 340px` vs `clientWidth: 326px`).
- **Root Cause**: In `.avatar-custom-input-row`, the custom photo `<input>` and `<button>` sat in a flex row without `min-width: 0` or wrapping. The button required ~110px and the native input had an intrinsic min-width of ~180px, creating a total child width of 299px inside a 244px container (`diff: 55px`).
- **Impact**: The page developed horizontal jitter/scrolling on compact mobile phones.

### 2.3 Defect 3: Dead Card Padding Consuming ~25% Screen Width
- **Previous Behavior**: `.settings-card` had 24px inline padding (`var(--space-6)`). On a 360px viewport, combined with 16px page padding, 80px was lost to padding alone, leaving only 280px for cards and 248px inside nested forms.

### 2.4 Defect 4: Anchor Navigation Pill Strip Ergonomics
- **Previous Behavior**: `.settings-anchor-nav` contained 5 pills (`#section-avatar`, `#section-cadence`, `#section-quota`, `#section-notifications`, `#section-account`). On touch devices it lacked edge fade masks and adequate touch padding, appearing abruptly clipped.

### 2.5 Defect 5: Avatar Presets Grid Scrolljacking
- **Previous Behavior**: Vertical touch swipes on mobile phones were intercepted by the nested overflow container of `.avatar-presets-grid`, trapping users while scrolling down the page.

---

## 3. Architecture & Responsive Grid Design

### 3.1 Multi-Tier Breakpoint Architecture

```
+-----------------------------------------------------------------------------------------+
| Breakpoint Tier      | Viewport Range   | Bento Layout      | Key Behaviors              |
+----------------------+------------------+-------------------+----------------------------+
| Desktop              | >= 68rem (1088px)| 12-column bento   | Side-by-side cards,        |
|                      |                  |                   | 2-col Avatar Studio        |
+----------------------+------------------+-------------------+----------------------------+
| Tablet               | 48rem - 67.99rem | 1-column stack    | Full-width cards,          |
|                      | (768px - 1087px) |                   | Avatar Studio stacked      |
+----------------------+------------------+-------------------+----------------------------+
| Mobile & Small       | < 48rem (767px)  | 1-column fluid    | Compact card padding 16px, |
|                      | down to 320px    |                   | touch-friendly >= 44px,    |
|                      |                  |                   | fade-masked anchor nav     |
+----------------------+------------------+-------------------+----------------------------+
```

### 3.2 Component-by-Component Specifications

#### 3.2.1 Core Rules in `public/styles.css`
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

.settings-actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
```

#### 3.2.2 Full Responsive Replacement (Replacing lines 5945–6001)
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

## 4. Accessibility & Quality Standards (WCAG 2.1 AA)

1. **Tap Targets**: Every interactive element (anchor pills, avatar presets, pace pills, toggles, action buttons) has a minimum touch target bounding box of `44px x 44px` or `min-height: 44px` on mobile.
2. **Focus Visibility**: `:focus-visible` ring on custom pace input, anchor pills, switches, and buttons (`2px solid var(--color-accent); outline-offset: 2px`).
3. **Zero Horizontal Overflow**: `document.documentElement.scrollWidth === window.innerWidth` across all viewports (360px, 390px, 768px, 1024px, 1280px).
