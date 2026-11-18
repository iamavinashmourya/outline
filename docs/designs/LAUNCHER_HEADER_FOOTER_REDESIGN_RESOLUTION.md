# EGM Resolution: Course Launcher Card, Stageshow Triad Tabs & Header/Footer Redesign

**Document Status**: Resolved & Approved for Implementation  
**Date**: November 18, 2026  
**Auditors Involved**:
- Elephant (System Context & Lead Architect)
- `egm-design` (Hostile Design Critic)
- `egm-implementation-readiness` (Implementation Readiness Auditor)

---

## 1. Synthesis of Goldfish Findings & Consensus

Both independent Goldfish auditors conducted exhaustive audits of `LAUNCHER_HEADER_FOOTER_REDESIGN_SPEC.md` and converged on critical resolutions:

| # | Topic | Goldfish Finding | Resolution Consensus |
|---|-------|------------------|----------------------|
| **1** | **Footer Dynamic Policies** | Hardcoding static policy links breaks `state.config.legalPolicies` and omits support email. | **Accepted**: `footer()` retains dynamic `policyHref("privacy", "/privacy")`, `policyHref("terms", "/terms")`, and `state.config?.supportEmail`. |
| **2** | **DOM Selector Contracts** | Rewriting class names without preserving IDs breaks form submission and mode switching. | **Accepted**: Preserve `#special-launcher-form`, `#special-launcher-input`, `[data-launcher-mode="full\|placement\|paced"]`, `[data-stage-tab="placement\|player\|quiz"]`, and `.starter-pill`. |
| **3** | **Pre-Footer Consolidation** | Adding another URL input in global `footer()` duplicates Section 7 and clutters `/login`. | **Accepted**: Omit URL form from `footer()`. Section 7 on `homePage()` serves as the closing CTA banner. `footer()` remains an authoritative editorial directory. |
| **4** | **Header Mobile Scope** | Binding mobile drawer in `bindHomeInteractions()` breaks drawer on `/pricing`, `/login`, etc. | **Accepted**: Bind mobile nav drawer globally in `bindInteractions()` or delegated `document` click handler. Add `Escape` key close support in global keyboard listener. |
| **5** | **Superpower Deck Height** | Oversized superpower tiles push the preview window below the fold on 1080p laptop screens. | **Accepted**: Desktop superpower tiles capped at compact height (≤ 84px). Mobile reflows to compact horizontal segmented bar or snap rail. |
| **6** | **Header Mid-Screen Overflow** | Too many items in floating header collide on 850px–1050px viewports before 768px breakpoint. | **Accepted**: Streamline nav links ("Features", "How it works", "Courses", "Pricing"). Hide operational status pill `< 1180px`. Mobile drawer triggers at `< 54rem` (864px). |
| **7** | **Test Runner Test 32 Invariant** | Test 32 asserts that `public/styles.css` contains `.workspace-drawer`. | **Accepted**: Retain `.workspace-drawer` and `.mobile-bottom-nav` untouched in `public/styles.css`. |
| **8** | **Theme Switcher Contract** | Must preserve `.theme-toggle`, `.theme-icon-light`, and `.theme-icon-dark` for CSS and JS toggle behavior. | **Accepted**: Keep the exact class contract intact with polished circular glass styling. |

---

## 2. Component Markup & Architectural Blueprints

### 2.1 Completely Redesigned Site Header (`header()`)
```javascript
function header() {
  return '<header class="site-header" id="site-header">' +
    '<div class="header-inner container">' +
      // Brand
      '<a class="brand" href="/" aria-label="CourseIt home">' +
        '<span class="brand-emblem" aria-hidden="true">' +
          iconCap +
        '</span>' +
        '<span class="brand-text">CourseIt</span>' +
        '<span class="brand-badge">v2.4</span>' +
      '</a>' +

      // Center Desktop Navigation
      '<nav class="main-nav" aria-label="Main navigation">' +
        '<a class="nav-link" href="/#features">Features</a>' +
        '<a class="nav-link" href="/#how-it-works">How it works</a>' +
        '<a class="nav-link" href="/#courses">Courses</a>' +
        '<a class="nav-link" href="/pricing">Pricing</a>' +
        '<a class="nav-link" href="/community">Community</a>' +
      '</nav>' +

      // Right Action Cluster
      '<div class="header-right-actions">' +
        // Operational status pill (desktop only)
        '<span class="header-status-pill" aria-label="AI System Status">' +
          '<span class="status-live-dot" aria-hidden="true"></span>' +
          '<span>Nemotron 120B</span>' +
        '</span>' +

        // Theme Toggle
        '<button class="header-icon-button theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">' +
          '<svg class="theme-icon-light" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
          '<svg class="theme-icon-dark" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
        '</button>' +

        // Auth CTA
        (state.session
          ? '<a class="button button-primary header-action" href="/dashboard"><span>Dashboard</span> →</a>'
          : '<a class="button button-quiet header-signin-link" href="/login">Sign in</a>' +
            '<a class="button button-primary header-action" href="/login?callbackUrl=/new"><span>Start learning</span> →</a>'
        ) +

        // Mobile Hamburger Toggle
        '<button class="header-icon-button mobile-nav-toggle" id="mobile-nav-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-nav-drawer">' +
          '<svg class="hamburger-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
          '<svg class="close-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>' +

    // Mobile Navigation Drawer
    '<div class="mobile-nav-drawer" id="mobile-nav-drawer" hidden>' +
      '<div class="mobile-nav-links">' +
        '<a class="mobile-nav-link" href="/#features">Features</a>' +
        '<a class="mobile-nav-link" href="/#how-it-works">How it works</a>' +
        '<a class="mobile-nav-link" href="/#courses">Courses</a>' +
        '<a class="mobile-nav-link" href="/pricing">Pricing</a>' +
        '<a class="mobile-nav-link" href="/community">Community</a>' +
      '</div>' +
      '<div class="mobile-nav-footer">' +
        (state.session
          ? '<a class="button button-primary button-full" href="/dashboard">Open Workspace Dashboard</a>'
          : '<a class="button button-quiet button-full" href="/login">Sign in to your account</a>' +
            '<a class="button button-primary button-full" href="/login?callbackUrl=/new">Start Learning Free</a>'
        ) +
      '</div>' +
    '</div>' +
  '</header>';
}
```

---

### 2.2 Completely Redesigned Site Footer (`footer()`)
```javascript
function footer() {
  return '<footer class="site-footer" id="site-footer">' +
    '<div class="container">' +
      '<div class="footer-top-grid">' +
        // Brand & Mission Column
        '<div class="footer-brand-col">' +
          '<a class="footer-brand" href="/" aria-label="CourseIt home">' +
            '<span class="brand-emblem" aria-hidden="true">' + iconCap + '</span>' +
            '<span class="brand-text">CourseIt</span>' +
          '</a>' +
          '<p class="footer-mission-copy">' +
            'The autonomous video-to-mastery university companion. Transforming unwatched YouTube playlists into structured courses with AI notes, adaptive placement, and local SQLite data sovereignty.' +
          '</p>' +
          '<div class="footer-telemetry-pill">' +
            '<span class="status-live-dot" aria-hidden="true"></span>' +
            '<span>All AI pipelines operational · Nemotron 120B</span>' +
          '</div>' +
        '</div>' +

        // Column 1: Learning Superpowers
        '<div class="footer-nav-col">' +
          '<h3>Product</h3>' +
          '<a href="/#features">Adaptive Diagnostic Test</a>' +
          '<a href="/#features">Bounded Custom Player</a>' +
          '<a href="/#features">Timestamp Replay Quizzes</a>' +
          '<a href="/#how-it-works">Daily Pace Simulator</a>' +
          '<a href="/#how-it-works">100% Local SQLite Storage</a>' +
        '</div>' +

        // Column 2: Curriculums
        '<div class="footer-nav-col">' +
          '<h3>Curriculums</h3>' +
          '<a href="/#courses">Python 3 Masterclass</a>' +
          '<a href="/#courses">Full-Stack React &amp; Next.js</a>' +
          '<a href="/#courses">Docker &amp; Kubernetes</a>' +
          '<a href="/#courses">DSA Algorithms</a>' +
          '<a href="/community">Community Commons</a>' +
        '</div>' +

        // Column 3: Platform & Legal
        '<div class="footer-nav-col">' +
          '<h3>Platform &amp; Legal</h3>' +
          '<a href="/pricing">Free Access Limits</a>' +
          '<a href="/about">About CourseIt</a>' +
          (state.config?.supportEmail ? '<a href="mailto:' + escapeHTML(state.config.supportEmail) + '">Contact Support</a>' : '') +
          '<a href="' + policyHref("privacy", "/privacy") + '"' + (state.config?.legalPolicies?.privacy ? ' target="_blank" rel="noreferrer"' : '') + '>Privacy Policy</a>' +
          '<a href="' + policyHref("terms", "/terms") + '"' + (state.config?.legalPolicies?.terms ? ' target="_blank" rel="noreferrer"' : '') + '>Terms of Service</a>' +
        '</div>' +
      '</div>' +

      // Bottom Attribution & Copyright Bar
      '<div class="footer-bottom-bar">' +
        '<div class="footer-copyright">' +
          '<span>© 2026 CourseIt Learning Platform. Built with Alpine Sanctuary design principles.</span>' +
        '</div>' +
        '<div class="footer-attribution">' +
          '<span>YouTube™ is a trademark of Google LLC. Embedded videos stream via official YouTube API. Creators retain 100% of video views.</span>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</footer>';
}
```

---

### 2.3 Redesigned Studio Launcher Card
- Elevated command card styling (`.special-launcher-card`).
- 3 distinct mode selector tabs with icons, title, and micro-benefit:
  - `⚡ Full Curriculum` · *All chapters & notes*
  - `🎯 Diagnostic Skip` · *Skip known basics (50%+ saved)*
  - `⏱️ Daily Paced Habit` · *Schedules your daily time*
- Integrated input console (`.special-launcher-form`) with YouTube ready badge, responsive clear button, and deep terracotta action button: `Build My Course →`.
- Curated starter masterclass cards with technology tag, duration pill, and 1-click launch.
- Micro-trust footer: `🔒 Private local SQLite storage · Nemotron 120B · Zero YouTube ads`.

---

### 2.4 Redesigned Stageshow Superpower Switcher Deck
- Replaces cramped 3-button pill with **3 sleek superpower tiles** (`.stageshow-switcher-deck`, `.stageshow-tile`):
  1. `🎯 Diagnostic Skip` · *Test out of known topics & cut duration 50%+*
  2. `📺 Bounded Player` · *Zero ads, zero sidebar traps + live AI study notes*
  3. `🔁 Timestamp Replay` · *Miss a quiz question, jump straight to 03:12*
- Keeps `data-stage-tab="placement|player|quiz"` intact for full interaction & replay button compatibility.
- WAI-ARIA tablist semantics (`role="tablist"`, `role="tab"`, `aria-selected="true|false"`).
- Desktop height capped at ≤ 84px to keep video workspace in view. Mobile reflows cleanly to horizontal touch snap rail.

---

## 3. Verification & Safety Commitments
1. **Zero Test Regressions**: All 36 tests in `scripts/test_runner.mjs` pass.
2. **Preserve `.workspace-drawer`**: Never modify or remove `.workspace-drawer` in `public/styles.css`.
3. **Global Header Drawer Scoping**: Bound in global `bindInteractions()` with Escape key listener.
4. **Zero Overflow**: Audited at 1280px, 1024px, 768px, 390px, 360px.
