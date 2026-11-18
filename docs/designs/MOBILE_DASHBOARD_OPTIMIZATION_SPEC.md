# Design Specification: Mobile-First Optimized Dashboard Architecture & Stageshow Mobile Showcase (V1.1.0 - RESOLVED)
## Native-Grade Mobile Information Architecture, One-Tap Lesson Resume, Compact Habit Momentum & Ergonomic Touch Navigation

**Feature**: Mobile-First Dashboard Redesign & Complete Mobile Optimization  
**Status**: APPROVED & RESOLVED FOR EXECUTION (EGM Dual Review Passed)  
**Version**: 1.1.0  
**Date**: 2026-11-16  
**Target Files**:
- `.agents/skills/stageshow/examples/courseit-mobile-dashboard/index.tsx`: Stageshow mobile showcase inside an iPhone Pro frame (`<Phone width={358} frame="pro" island>`) with `cursor={{ style: 'touch' }}`, authentic SVG icons, and smooth touch gesture walkthrough.
- `.agents/skills/stageshow/examples/courseit-mobile-dashboard/mobile.css`: Mobile dashboard styles, Cupertino/Material-grade touch ergonomics, frosted glass bar, tactile buttons, and terracotta accents.
- `.agents/skills/stageshow/playground/catalog.ts`: Register `courseit-mobile-dashboard` under Curated Scenes.
- `public/styles.css`: Mobile dashboard layout rules, compact greeting, horizontal action chips (44px min-height), 2x2 metric tiles down to 320px, and safe-area touch ergonomics.
- `public/app.js`: Render mobile-optimized hero card with dominant primary CTA (`.focus-primary-cta`) and horizontal action chip row (`Syllabus`, `Notes`, `Quiz`).

---

## 1. Executive Summary & Problem Analysis

### 1.1 The Problems on Mobile Devices
1. **Vertical Space Inefficiency (Above-the-Fold Crowding)**:
   - On desktop, cards are arranged side-by-side in a 2-column bento grid (`1.8fr 1.2fr`).
   - On mobile screens (360px–430px width), stacked desktop components push the actual learning content far down:
     - The top bar (`52px`) + Date kicker (`20px`) + Heading (`50px`) + Subtitle (`30px`) + Pace pill (`40px`) consume over `200px` before the user reaches the active course card.
   - Inside the focus card, three full-width action buttons (`Continue lesson 4`, `See the plan`, `Notes`) are vertically stacked, consuming an additional `150px` of vertical height.
   - As a result, the habit streak, consistency tracker, and metrics are pushed completely off-screen, requiring extensive scrolling just to check daily momentum.

2. **Action Fragmentation & Thumb Zone Ergonomics**:
   - The primary goal of a learner opening CourseIt on their phone is **instant resumption** ("Jump Back In").
   - Primary action must be a dominant, thumb-friendly tap target (`Resume Lesson · X min remaining`).
   - Secondary actions (`Syllabus`, `Notes`, `Quiz`) should not compete with the primary button; they belong in a sleek, horizontal micro-action row with clear icons and >= 44px touch targets.

3. **Metric Card Stacking Fatigue**:
   - On mobile, 4 separate full-width metric cards create excessive scroll fatigue.
   - An optimized mobile layout uses a precision **2x2 compact grid** with bold numbers, micro-icons, and clear labels, fitting in a single 160px vertical band.

---

## 2. Mobile-First Dashboard Information Architecture

```
┌──────────────────────────────────────────────┐
│  ☰  Today                     🔔  🌙  [L]   │  <- Sticky Frosted Glass Top Bar
├──────────────────────────────────────────────┤
│  MON, NOV 16                                 │  <- Compact Date Kicker
│  Good afternoon, Local.                      │  <- Editorial Serif Heading
│  ● 3d streak · Daily pace: 60m               │  <- Combined Habit & Pace Chip
├──────────────────────────────────────────────┤
│  ┌────────────────────────────────────────┐  │
│  │ CURRENT FOCUS · DAY 1 OF 20 [In Prog]  │  │  <- Hero Action Card ("Jump Back In")
│  │ Python Language Full Course (2026)     │  │
│  │ By Shradha Khapra                      │  │
│  │                                        │  │
│  │  ▶ NEXT UP · LESSON 4 (5m)             │  │
│  │  Printing Output and Basic Expressions │  │
│  │  [=======----------------] 3% (3/114)  │  │
│  │                                        │  │
│  │  [ ▶ Continue lesson 4 (5m)          ] │  │  <- Dominant Thumb-Friendly CTA (48px)
│  │                                        │  │
│  │  [ 📋 Syllabus ]  [ 📝 Notes ] [ ❓ Quiz ]│  <- Sleek Horizontal Action Chips (44px)
│  └────────────────────────────────────────┘  │
├──────────────────────────────────────────────┤
│  ┌────────────────────────────────────────┐  │
│  │ MOMENTUM & STREAK               3 days │  │  <- 7-Day Consistency Habit Card
│  │  (M)   (T)   (W)   (T)   (F)   (S)   (S)│  │
│  │  [✓]   [·]   [·]   [·]   [·]   [·]   [·]  │
│  │  TODAY                                 │  │
│  │  ✓ Today counts! Goal achieved         │  │
│  └────────────────────────────────────────┘  │
├──────────────────────────────────────────────┤
│  ┌───────────────────┬───────────────────┐  │
│  │ ⚡ 3 days          │ ⏱ 17m             │  │  <- 2x2 Compact Metric Grid
│  │ Active streak     │ This week         │  │
│  ├───────────────────┼───────────────────┤  │
│  │ 📚 7              │ 🎯 45%            │  │
│  │ Completed lessons │ Quiz score        │  │
│  └───────────────────┴───────────────────┘  │
├──────────────────────────────────────────────┤
│  [☀️ Today] [📚 Courses] [+] [🗺️ Roads] [📥]│  <- Safe-Area Mobile Bottom Nav
└──────────────────────────────────────────────┘
```

---

## 3. Component Implementation Specifications

### 3.1 Mobile Page Padding & Greeting Strip (`public/styles.css` & `public/app.js`)
In `@media (max-width: 48rem)`:
```css
.dashboard-page {
  padding: 1rem 1rem 3rem 1rem;
}
.dashboard-greeting-header {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.greeting-left {
  width: 100%;
  min-width: 0;
}
.dashboard-heading {
  font-size: clamp(1.4rem, 6vw, 1.85rem);
  line-height: 1.2;
}
.greeting-badge-wrap {
  width: 100%;
}
.pace-status-pill {
  max-width: 100%;
  font-size: 0.8125rem;
  padding: 0.35rem 0.75rem;
}
```

In `public/app.js`:
```javascript
'<div class="pace-status-pill">' +
  '<span class="pulse-beacon-dot" aria-hidden="true"></span>' +
  '<span><strong>' + streak + 'd streak</strong> · Daily pace: <strong>' + dailyMins + ' min/day</strong></span>' +
'</div>'
```

### 3.2 Hero Focus Card with Dominant CTA & Horizontal Action Chips (`public/app.js` & `public/styles.css`)
- **Markup**:
```html
<div class="focus-card-actions">
  <a class="button button-primary focus-primary-cta" href="/courses/${slug}/${nextLessonNumber}">
    <span>Continue lesson ${nextLessonNumber}</span>
  </a>
  <div class="focus-action-chips">
    <a class="focus-chip" href="/courses/${slug}#plan-section">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/></svg>
      <span>Syllabus</span>
    </a>
    <a class="focus-chip" href="/notes">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
      <span>Notes</span>
    </a>
    <a class="focus-chip" href="/courses/${slug}/${nextLessonNumber}#quiz">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <span>Quiz</span>
    </a>
  </div>
</div>
```

- **Styles**:
```css
.focus-card-actions {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-top: 0.75rem;
}
.focus-primary-cta {
  width: 100%;
  min-height: 3rem;
  font-size: 1rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: var(--radius-pill);
}
.focus-action-chips {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}
.focus-chip {
  flex: 1 1 0;
  min-width: 0;
  min-height: 2.75rem; /* 44px WCAG 2.5.5 touch target */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 0.35rem clamp(0.2rem, 1vw, 0.5rem);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-md);
  background: var(--color-paper-2);
  color: var(--color-ink);
  font-size: clamp(0.72rem, 2.4vw, 0.8125rem);
  font-weight: 500;
  text-decoration: none;
  transition: all var(--dur-micro) var(--ease-out);
}
.focus-chip:hover {
  background: var(--color-paper-3);
  border-color: var(--color-rule-strong);
}
.focus-chip:active {
  transform: scale(0.98);
}
```

### 3.3 2x2 Metric Grid Refactor (`public/styles.css:1946-1965`)
Refactor lines 1950–1965 to maintain 2 columns down to 320px with compact padding:
```css
.dashboard-metric-strip,
.ticket-stat-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}
@media (max-width: 56rem) {
  .dashboard-metric-strip,
  .ticket-stat-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.65rem;
  }
}
@media (max-width: 48rem) {
  .dashboard-metric-card,
  .ticket-card {
    padding: 0.85rem 0.95rem;
    border-radius: 12px;
  }
  .dashboard-metric-card .metric-value,
  .ticket-card strong {
    font-size: 1.35rem;
  }
  .dashboard-metric-card .metric-caption {
    font-size: 0.72rem;
  }
}
```

### 3.4 7-Day Consistency Tracker Fluid Touch Sizing
```css
.week-tracker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(4px, 1.5vw, 10px);
}
.week-day-box {
  width: clamp(1.75rem, 6.5vw, 2.25rem);
  height: clamp(1.75rem, 6.5vw, 2.25rem);
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
}
```

### 3.5 Stageshow Component: `courseit-mobile-dashboard`
- **Location**: `.agents/skills/stageshow/examples/courseit-mobile-dashboard/`
- **Frame**: `<Phone width={358} frame="pro" island dark={false}>` with `cursor={{ style: 'touch' }}`
- **Story Choreography**:
  - **Beat 1 (0ms - 1500ms)**: Phone rests at top of dashboard. Touch circle enters smoothly.
  - **Beat 2 (1500ms - 3200ms)**: Touch taps `Continue lesson 4 (5m)`. Button scales with tactile feedback (`scale(0.97)`).
  - **Beat 3 (3200ms - 5200ms)**: Touch flicks/scrolls up, revealing the 7-day consistency habit checkmark and the 2x2 metric tiles.
  - **Beat 4 (5200ms - 7200ms)**: Touch taps `Syllabus` action chip.
  - **Beat 5 (7200ms - 9000ms)**: Payoff holds, smooth snap back to 0ms for continuous loop.

---

## 4. Verification Protocol
1. **Unit Tests**: `node scripts/test_runner.mjs` (must pass 31/31).
2. **Server Integration Tests**: `node scripts/test_live_server.mjs` (must pass 100%).
3. **Multi-Screen Visual Audit**: Capture `360 × 740`, `390 × 844`, `768 × 1024`, `1440 × 900`.
4. **Stageshow Film**: Film poster still and 16-frame motion contact sheet.
5. **Graphify Sync**: `graphify update .`.
