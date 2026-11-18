# Design Specification: Universal Responsive Architecture & Premium Experience on Every Screen (V1.1.0 - RESOLVED)
## Zero-Collapse Fluid Typography, Adaptive Header Architecture, Seamless Mobile Navigation & Multi-Device Polish

**Feature**: Universal Responsive Engine & Premium Multi-Device Experience  
**Status**: APPROVED & RESOLVED FOR EXECUTION (EGM Dual Review Passed)  
**Version**: 1.1.0  
**Date**: 2026-11-16  
**Target Files**:
- `public/index.html`: Add `viewport-fit=cover` to meta viewport for iOS safe-area inset activation.
- `public/styles.css`: Typography normalization (`overflow-wrap: break-word`), fluid layouts, adaptive topbar breadcrumbs, greeting header stacking, bento grid responsiveness, safe-area ergonomics, touch targets, drawer scroll-lock, and video player mobile optimizations.
- `public/tokens.css`: Responsive spacing scale and layout clamp tokens.

---

## 1. Executive Summary & Root Cause Analysis

### 1.1 Root Causes
1. **Catastrophic Heading Collapse on Mobile (`media_1794815839624_b0868ebd.png`)**:
   - In `public/styles.css:49`, `h1, h2, h3, h4` were styled with `overflow-wrap: anywhere;`. Under CSS Text Level 3 specifications, `overflow-wrap: anywhere` introduces soft-wrap opportunities between *every single character*. In flexbox containers with `min-width: 0`, the browser calculates the element's min-content intrinsic width as the width of the single widest character (approx 10px).
   - In `.dashboard-greeting-header`, `.greeting-left` has `min-width: 0` while the sibling `.greeting-badge-wrap` has `flex-shrink: 0`. On mobile viewports (<= 48rem), the badge or container edge forces `.greeting-left` to shrink down to its min-content width, causing `"Good afternoon, Local"` to wrap into a single-character vertical column (`G \n o \n o \n d ...`).
   - The date kicker (`.dashboard-date-kicker`) similarly lacked `white-space: nowrap`, collapsing into 3 jagged lines (`MON, \n NOV \n 16`).

2. **Top Bar Header Collision & Truncation on Small Screens**:
   - On mobile screens (320px–414px), the top bar is constrained.
   - The top bar holds: Mobile Drawer Hamburger (`30px`), Breadcrumbs (`Workspace > Today`, ~150px), Bell Icon (`30px`), Theme Toggle (`30px`), and Profile Avatar (`30px`), plus container padding.
   - Total required width exceeds 360px, causing both the parent segment and current page to aggressively truncate into unreadable fragments (`Worksp... > To...`).

3. **Touch Ergonomics & Safe-Area Insets**:
   - WebKit (iOS Safari) evaluates `env(safe-area-inset-*)` to `0px` unless `viewport-fit=cover` is set in the meta viewport tag.
   - Top notch and Dynamic Island collision on mobile headers require `padding-top: env(safe-area-inset-top, 0px)`.
   - All interactive elements must enforce 40px–44px minimum touch targets per WCAG standards.

---

## 2. Breakpoint Architecture & Responsive Strategy

| Tier | Breakpoint Query | Representative Devices | Layout Behavior |
| :--- | :--- | :--- | :--- |
| **Micro / Compact Mobile** | `max-width: 26rem` (416px) | iPhone SE, Galaxy Fold (cover), small Androids | Single column; 0.75rem container padding; heading clamp down to 1.35rem; breadcrumbs show active page title only; week streak tracker compact. |
| **Standard Mobile** | `max-width: 48rem` (768px) | iPhone 13/14/15/16 Pro Max, Pixel 7/8, Galaxy S23/S24 | Mobile drawer navigation + fixed bottom bar (5 items); greeting stacks vertically; 1-col bento hero; 2-col metric strip; builder form stacks vertically. |
| **Tablet Portrait / Foldable** | `max-width: 64rem` (1024px) | iPad 10.2", iPad Air portrait, Surface Pro | Sidebar collapsible; 2-col bento hero; 2-col metric strip; balanced 1.25rem container padding. |
| **Compact Desktop / Tablet Landscape** | `max-width: 76rem` (1216px) | iPad Pro 12.9" landscape, MacBook Air 13" | Full 2-col workspace shell; 4-tile metric row; standard breadcrumb trail. |
| **Widescreen & 4K** | `min-width: 76.01rem` (> 1216px) | iMac 24", 1440p / 4K Monitors, Ultra-wide 34" | Centered container (`max-width: 76rem` to `82rem`), auto margins, preventing over-extended line lengths. |

---

## 3. Detailed Component Implementation Plan

### 3.1 Global Typography Normalization (`public/styles.css:49`)
Replace `overflow-wrap: anywhere;` with:
```css
h1, h2, h3, h4 {
  min-width: 0;
  margin: 0;
  font-family: var(--font-display);
  font-weight: 500;
  line-height: 1.15;
  overflow-wrap: break-word; /* Prevents character-by-character column collapse */
  word-break: normal;
  text-wrap: balance;
}
```
And date kicker:
```css
.dashboard-date-kicker {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

### 3.2 Dashboard Greeting & Pacing Header (`.dashboard-greeting-header`)
In `@media (max-width: 48rem)`:
```css
.dashboard-greeting-header {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}
.greeting-left {
  width: 100%;
  min-width: 0;
}
.dashboard-heading {
  font-size: clamp(1.4rem, 6vw, 1.85rem);
  line-height: 1.2;
  text-wrap: balance;
}
.greeting-badge-wrap {
  width: 100%;
}
.pace-status-pill {
  max-width: 100%;
  font-size: 0.75rem;
}
```

### 3.3 Top Bar Breadcrumbs & Mobile Controls (`.workspace-top-header`)
- Set `viewport-fit=cover` in `public/index.html`.
- In `@media (max-width: 48rem)`:
```css
.workspace-top-header {
  padding: 0 0.75rem;
  padding-top: env(safe-area-inset-top, 0px);
  height: calc(3.25rem + env(safe-area-inset-top, 0px));
  min-height: calc(3.25rem + env(safe-area-inset-top, 0px));
}
.header-left {
  min-width: 0;
  flex: 1 1 auto;
}
.header-breadcrumbs {
  min-width: 0;
  flex: 1 1 auto;
}
.breadcrumb-list {
  min-width: 0;
}
.header-right {
  flex-shrink: 0;
  gap: 4px;
}
/* On mobile, prioritize active page title and suppress intermediate ancestors */
.breadcrumb-item:not(:last-child),
.breadcrumb-separator {
  display: none !important;
}
.breadcrumb-item span[aria-current="page"] {
  display: block;
  min-width: 0;
  max-width: min(12rem, 36vw);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.9375rem;
  font-weight: 600;
}
.header-icon-button {
  width: 2.25rem;
  height: 2.25rem;
}
```

### 3.4 Mobile Drawer Background Scroll Lock
```css
body:has(.workspace-shell.mobile-drawer-open) {
  overflow: hidden !important;
  touch-action: none;
}
```

### 3.5 Course Studio Builder (`/new`) Mobile Ergonomics
In `@media (max-width: 48rem)`:
```css
.build-input-wrap {
  flex-direction: column;
  align-items: stretch;
  border-radius: var(--radius-xl);
  padding: 0.5rem;
  gap: 0.5rem;
}
.build-input-wrap input {
  width: 100%;
  padding: 0.75rem 0.85rem;
}
.build-input-wrap .button-primary {
  width: 100%;
  min-height: 2.75rem;
}
.inspiration-chips {
  flex-wrap: wrap;
  gap: 0.5rem;
}
.inspiration-chip {
  flex: 1 1 auto;
  text-align: center;
}
```

### 3.6 Course Details & Syllabus (`/courses/:slug`)
In `@media (max-width: 48rem)`:
```css
.day-tabs {
  overflow-x: auto;
  flex-wrap: nowrap;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding-bottom: 4px;
}
.day-tabs::-webkit-scrollbar {
  display: none;
}
.day-tab {
  flex-shrink: 0;
}
```

### 3.7 Micro-Mobile (<= 26rem / 416px) Ribbon Reflow
```css
@media (max-width: 26rem) {
  .week-tracker {
    gap: 0.25rem !important;
  }
  .week-day-box {
    width: 1.85rem !important;
    height: 1.85rem !important;
  }
  .week-day-label {
    font-size: 0.6875rem !important;
  }
}
```

### 3.8 Video Player Mobile Ergonomics
In `@media (max-width: 48rem)`:
```css
#player-btn-theater,
.player-volume-group {
  display: none !important;
}
.player-time-display {
  font-size: 0.75rem;
}
```

---

## 4. Verification Protocol
1. **Unit Tests**: `node scripts/test_runner.mjs` (must pass 31/31).
2. **Server Integration Tests**: `node scripts/test_live_server.mjs` (must pass 100%).
3. **Graphify Sync**: `graphify update .`.
