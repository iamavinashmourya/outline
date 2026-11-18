# EGM Resolution Document: Profile Hero Card Redesign

**Specification Target**: `docs/designs/PROFILE_HERO_REDESIGN_SPEC.md`  
**Reviewers**: `egm-design` (Hostile Design Critic), `egm-implementation-readiness` (Implementation Auditor)  
**Date**: November 18, 2026  
**Status**: Resolved & Ready for User Approval  

---

## 1. Synthesis of Goldfish Findings

The unbiased subagent reviews identified 9 concrete findings across technical, architectural, and visual layers:

| ID | Finding | Reviewer | Severity | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **F1** | Invalid token `var(--space-7)` | Both | **Blocker** | Replace with standard `padding: var(--space-6) var(--space-8);` |
| **F2** | Dead anchor `#avatar-studio` | Both | **Blocker** | Link to `/settings#section-avatar` and alias `id="avatar-studio"` |
| **F3** | Missing HTML template contract for Tier 2 metrics | Implementation | **Blocker** | Provide explicit semantic `<section>` and `<ul>/<li class="profile-metric-cell">` markup contract |
| **F4** | Avatar hover-only overlay is inaccessible on touch & keyboard | Both | **Major** | Replace with permanent floating badge button (`width: 1.75rem; height: 1.75rem`) with 44px tap target |
| **F5** | 5-column blowout on tablet (<68rem) & missing mobile rules | Both | **Major** | Implement 3-tier responsive grid: 5-col desktop, 3-col tablet, 2-col mobile with streak spanning 2 columns |
| **F6** | Missing explicit `html[data-theme="dark"]` CSS overrides | Both | **Major** | Add obsidian glass, bevel highlight, and amber flame glow rules |
| **F7** | Punitive zero-state (`0%`) for unattempted quizzes | Design | **Major** | If `quizAttempts === 0`, omit percentage or show `No quizzes yet` |
| **F8** | Plan badge ambiguity ("Free Plan" vs "Pro Plan") | Implementation | **Major** | Standardize to `"Free Plan"` matching sidebar popover |
| **F9** | Missing `/profile` in `test_runner.mjs` & page title announcement | Implementation | **Nit** | Add `/profile` test assertion and page meta title |

---

## 2. Agreed Architectural & Visual Design

### 2.1 Component Structure (`public/app.js`)
```html
<section class="profile-hero-card" role="region" aria-label="Learner profile summary">
  <!-- Tier 1: Identity & Action Bar -->
  <div class="profile-hero-top">
    <div class="profile-hero-main">
      <div class="profile-avatar-wrap">
        <div class="profile-avatar-large" aria-hidden="true">
          ${renderAvatarMarkup(account, "xl", "profile-hero-avatar-img")}
        </div>
        <span class="profile-avatar-status" title="Active Learner"></span>
        <a class="profile-avatar-edit-badge" href="/settings#section-avatar" title="Customize avatar in Avatar Studio" aria-label="Customize avatar in Avatar Studio">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </a>
      </div>
      <div class="profile-hero-details">
        <div class="profile-hero-name-row">
          <h1 class="profile-hero-name">${escapeHTML(name)}</h1>
          <span class="profile-tier-badge">Free Plan</span>
        </div>
        <p class="profile-meta">
          <span class="profile-meta-email">${escapeHTML(email)}</span>
          <span class="profile-meta-sep" aria-hidden="true">·</span>
          <span>Member since ${joinDate}</span>
          <span class="profile-meta-sep" aria-hidden="true">·</span>
          <span class="profile-meta-goal">🎯 Target: <strong>${dailyMins} min/day</strong></span>
        </p>
      </div>
    </div>
    <div class="profile-hero-actions">
      <a class="button button-quiet button-small" href="/settings">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span>Settings & Pace</span>
      </a>
      <a class="button button-primary button-small" href="/new">Build Course</a>
    </div>
  </div>

  <!-- Tier 2: Integrated Learner Metrics Strip -->
  <ul class="profile-hero-metrics" role="list" aria-label="Key learning statistics">
    <li class="profile-metric-cell">
      <span class="profile-metric-icon" aria-hidden="true"><!-- graduation-cap svg --></span>
      <div class="profile-metric-content">
        <strong class="profile-metric-value">${completedCount}</strong>
        <span class="profile-metric-label">Lessons completed</span>
      </div>
    </li>
    <li class="profile-metric-cell">
      <span class="profile-metric-icon" aria-hidden="true"><!-- check-square svg --></span>
      <div class="profile-metric-content">
        <strong class="profile-metric-value">${quizAttempts ? quizAttempts + (quizScore ? ' (' + quizScore + '%)' : '') : '0'}</strong>
        <span class="profile-metric-label">${quizAttempts > 0 ? 'Practice quizzes' : 'No quizzes yet'}</span>
      </div>
    </li>
    <li class="profile-metric-cell">
      <span class="profile-metric-icon" aria-hidden="true"><!-- file-text svg --></span>
      <div class="profile-metric-content">
        <strong class="profile-metric-value">${noteCount}</strong>
        <span class="profile-metric-label">Study notes</span>
      </div>
    </li>
    <li class="profile-metric-cell">
      <span class="profile-metric-icon" aria-hidden="true"><!-- clock svg --></span>
      <div class="profile-metric-content">
        <strong class="profile-metric-value">${studyMinsThisWeek}m</strong>
        <span class="profile-metric-label">Watched this week</span>
      </div>
    </li>
    <li class="profile-metric-cell is-streak ${streak > 0 ? 'is-active-streak' : ''}">
      <span class="profile-metric-icon flame-icon" aria-hidden="true"><!-- flame svg --></span>
      <div class="profile-metric-content">
        <strong class="profile-metric-value">${streak} ${streak === 1 ? 'day' : 'days'}</strong>
        <span class="profile-metric-label">${streak > 0 ? 'Best: ' + bestStreak + 'd' : 'Start streak today'}</span>
      </div>
    </li>
  </ul>
</section>
```

### 2.2 Complete CSS Architecture (`public/styles.css`)
- **Card Container**:
  - `display: flex; flex-direction: column; gap: var(--space-6); padding: var(--space-6) var(--space-8);`
  - Fully responsive, unified with `.consistency-card` and `.profile-momentum-card`.
- **Avatar Edit Badge**:
  - Permanent floating badge button anchored to `bottom: 0; right: 0;` of `.profile-avatar-wrap`.
  - Accessible touch target with `min-width: 44px; min-height: 44px` via pseudo-element.
  - Hover background transition and explicit `:focus-visible` dual ring.
- **Metric Strip**:
  - Desktop (> 68rem): `display: grid; grid-template-columns: repeat(5, 1fr); gap: var(--space-3); padding-top: var(--space-5); border-top: 1px solid var(--color-rule);`
  - Tablet (48rem–68rem): `grid-template-columns: repeat(3, 1fr);`
  - Mobile (< 48rem): `grid-template-columns: repeat(2, 1fr);` with `.profile-metric-cell.is-streak { grid-column: span 2; }`.
- **Dark Mode**:
  - `html[data-theme="dark"] .profile-hero-card { background: rgba(22, 25, 30, 0.96); border-color: rgba(255, 255, 255, 0.08); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 8px 32px var(--color-shadow); }`
  - `html[data-theme="dark"] .profile-metric-cell { background: rgba(255, 255, 255, 0.03); border-color: rgba(255, 255, 255, 0.06); }`
  - `html[data-theme="dark"] .profile-metric-cell.is-active-streak { box-shadow: 0 0 16px rgba(249, 115, 22, 0.2); border-color: rgba(249, 115, 22, 0.4); }`

---

## 3. Implementation Plan
1. Update `docs/designs/PROFILE_HERO_REDESIGN_SPEC.md` to approved state incorporating all resolution fixes.
2. Request User Approval on this resolution plan before executing code modifications.
3. Upon approval:
   - Implement markup in `public/app.js` (`profilePage()`).
   - Implement CSS in `public/styles.css`.
   - Update `updatePageMetaAndFocus()` for `/profile`.
   - Add `/profile` validation in `scripts/test_runner.mjs`.
   - Run tests and capture light & dark mode screenshots.
   - Run `graphify update .`.
