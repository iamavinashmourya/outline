# Architecture & Design Specification: Profile Hero Card Overhaul

**Document Status**: Approved EGM Specification  
**Date**: November 18, 2026  
**Target Systems**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `scripts/test_runner.mjs`  
**Reference Screenshot**: `media_1794983488449_30e579e0.png` (Profile Hero Card)

---

## 1. Executive Summary & Problem Analysis

### 1.1 The Symptom
The user submitted a screenshot of the top hero card on `/profile` (`media_1794983488449_30e579e0.png`) with the request:
> *"redesign this"*

### 1.2 Root Cause Decomposition
A visual and architectural analysis of the existing `.profile-hero-card` reveals four major design deficiencies:

1. **Fragmented & Wrapping Pill Badges ("Chip Clutter")**:
   - The card currently dumps 6 miscellaneous items into a wrapping flex row:
     `[0 lessons completed] [0 quizzes] [0 notes] [0m this week] [Goal: 160 min/day]`
     `[Streak: 0 days (Best: 0)]`
   - Because pill widths depend on arbitrary text lengths, on standard viewports they wrap unpredictably into 2 or 3 uneven lines.
   - The dangling streak badge on its own line looks accidental and disjointed.
   - They visually read as clickable filter tags or search chips rather than authoritative learner achievements.

2. **Severe Spatial Imbalance ("The Right-Side Void")**:
   - The two action buttons (`Settings & Pace` and `Build Course`) are anchored to the top-right corner (`align-items: flex-start`).
   - The entire lower right ~45% of the card is empty whitespace, while the left side is congested with stacked badges.

3. **Passive Avatar Presentation**:
   - The avatar sits as a static 76px circle with a green online dot.
   - Although CourseIt features a full **GenZ Avatar Studio** in `/settings`, the user has no direct interactive affordance on their profile hero to customize or preview their avatar.

4. **Inconsistent Typography & Card Depth**:
   - The user display name renders in high-contrast serif font without balanced vertical alignment to the badge and action buttons.
   - The card lacks structural separation between *Identity* and *Key Metrics*.
   - In dark mode, the card surface lacks specular highlights, crisp interior dividers, and luminous accent treatment.

---

## 2. Proposed Architecture: The "Executive Learner" Hero Banner

### 2.1 Two-Tier Spatial Architecture
Rather than a single loose flexbox container, `.profile-hero-card` is redesigned into a unified two-tier card layout:

```
+---------------------------------------------------------------------------------------------------------+
| [Avatar + Edit]  TESTING USERMUI   [Free Plan]                              [Settings & Pace]  [Build Course] |
|                  pillking421@gmail.com · Member since Nov 2026 · Target: 160m/day                         |
+---------------------------------------------------------------------------------------------------------+
| [Graduation] 7 Lessons       [Checklist] 3 Quizzes (45%)    [Note] 0 Notes    [Clock] 17m Week   [Flame] 3d Streak |
+---------------------------------------------------------------------------------------------------------+
```

### 2.2 Tier 1: Identity & Action Bar (Top)
- **Left: Identity Cluster**:
  - **Interactive Avatar Frame**:
    - Diameter: 76px (`4.75rem`), with a smooth circular border (`2px solid var(--color-rule)`).
    - Status Indicator: Active emerald dot (`#22c55e`) anchored with a white/dark ring.
    - Avatar Studio Quick Action: Permanent floating badge button anchored to `bottom: 0; right: 0;` (`width: 1.75rem; height: 1.75rem; border-radius: 50%; background: var(--color-paper-2); border: 1.5px solid var(--color-rule);`) linking to `/settings#section-avatar` with `aria-label="Customize avatar in Avatar Studio"`, clean focus-visible ring, and minimum 44px tap target.
  - **Name & Tier**:
    - Display Name: `font-size: 1.625rem` (26px), `font-weight: 700`, `letter-spacing: -0.02em`, `color: var(--color-ink)`, with ellipsis truncation for extreme lengths (`max-width: 32ch`).
    - Plan Badge: Next to the name, a modern pill badge: `"Free Plan"`, styled with `var(--color-accent-soft)` and `var(--color-accent)`.
  - **Meta Line**:
    - Email address (`font-family: var(--font-mono)`, `font-size: 0.8125rem`).
    - Subtle bullet separator (`·`).
    - Member since date (`Member since [date]`).
    - Subtle bullet separator (`·`).
    - Daily Target badge: `🎯 Target: <strong>[X] min/day</strong>`.
- **Right: Action Group**:
  - `Settings & Pace`: Secondary quiet button with gear/slider icon.
  - `Build Course`: Primary vibrant terracotta button with plus icon.

### 2.3 Tier 2: The Integrated Learner Metrics Strip (Bottom)
- A dedicated, full-width metrics ribbon spanning the bottom of the card, separated from Tier 1 by a refined 1px border (`var(--color-rule)`).
- Divided into 5 balanced, structured metric items:
  1. **Lessons**: Graduation cap SVG + bold count + `"Lessons completed"` label.
  2. **Quizzes**: Clipboard check SVG + bold count (with percentage only if attempts > 0) + `"Practice quizzes"` or `"No quizzes yet"` label.
  3. **Notes**: Notebook SVG + bold count + `"Study notes"` label.
  4. **Study Time**: Clock SVG + bold minutes + `"Watched this week"` label.
  5. **Streak**: Luminous flame SVG + bold days (`"X days"`) + `"Best: Yd"` (or `"Start streak today"` if 0) label, with warm amber glow on active streaks.

### 2.4 Responsive Breakdown (< 48rem / 768px & < 68rem / 1088px)
- **Desktop (> 68rem)**: 5-column horizontal grid (`grid-template-columns: repeat(5, 1fr)`).
- **Tablet (48rem - 68rem)**: 3-column grid (`grid-template-columns: repeat(3, 1fr)`).
- **Mobile (< 48rem)**:
  - Top Tier: Stacks vertically (Avatar + Name cluster first, full-width Action Buttons below).
  - Bottom Metrics Strip: Reflows to 2-column mobile bento grid, with Streak spanning 2 columns (`.profile-metric-cell.is-streak { grid-column: span 2; }`).

### 2.5 Dark Mode Architecture
- Surface: Deep obsidian glass (`rgba(22, 25, 30, 0.96)`) with `backdrop-filter: blur(16px)`.
- Border & Bevel: `1px solid rgba(255, 255, 255, 0.08)` with inner top rim `inset 0 1px 0 rgba(255, 255, 255, 0.06)`.
- Metric Cells: Subtle translucent card backing (`rgba(255, 255, 255, 0.03)`) with hover micro-lift.
- Flame Badge: Luminous amber glow (`0 0 12px rgba(249, 115, 22, 0.25)`).

---

## 3. Technical Changes Breakdown

### 3.1 `public/app.js` (`profilePage()`)
- Restructure `.profile-hero-card` to use `.profile-hero-top` and `.profile-hero-metrics`.
- Add avatar edit badge anchor targeting `/settings#section-avatar`.
- Update `updatePageMetaAndFocus()` to handle `/profile` with title `"My Profile · CourseIt"`.

### 3.2 `public/styles.css`
- Update `.profile-hero-card` with `padding: var(--space-6) var(--space-8);` and `flex-direction: column`.
- Add `.profile-hero-top`, `.profile-avatar-edit-badge`, `.profile-hero-metrics`, and `.profile-metric-cell` styles.
- Add responsive styles for `< 68rem` and `< 48rem`.
- Add dark mode rules and `prefers-reduced-motion` overrides.

### 3.3 `scripts/test_runner.mjs`
- Add `/profile` to route verification suite.
