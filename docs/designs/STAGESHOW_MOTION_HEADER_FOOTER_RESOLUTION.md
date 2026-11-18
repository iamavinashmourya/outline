# Stageshow Motion Header & Footer Redesign Resolution

**Status**: APPROVED & READY FOR IMPLEMENTATION (Resolution Phase)  
**Auditors**: `egm-design` (Hostile Design Critic) & `egm-implementation-readiness` (Pragmatic Tech Lead)  
**Milestone**: CourseIt Frontend Architecture & Visual Fidelity v2.5  

---

## 1. Executive Summary & Review Synthesis

The EGM review process audited `docs/designs/STAGESHOW_MOTION_HEADER_FOOTER_SPEC.md` and synthesized all blockers and major defects into concrete, production-ready engineering solutions:

1. **Video Player Canvas Isolation (Zero Collateral Damage)**: Confine the `#080706` background strictly to `.stage-view-player` and remove `aspect-ratio: 16 / 9`, expanding `.stage-player-surface` to `width: 100%; min-height: 420px;`. Keep `.stage-canvas-wrap` neutral/paper so View 1 (Placement) and View 3 (Quiz) retain 100% WCAG AA contrast in both light and dark themes.
2. **Mobile Overflow Immunity for `.grid-triad`**: The 3-column equal grid applies on desktop (`>= 681px`), while gracefully reflowing to a vertical stacked layout (`grid-template-columns: 1fr;`) on screens `<= 680px`, guaranteeing zero horizontal overflow on 360px and 390px viewports.
3. **GPU-Composited Footer Motion (Zero Paint Storms)**: The animated horizon beam replaces `background-position` with GPU-composited `transform: translate3d()` on a pseudo-element. Aurora blobs animate ONLY `translate3d()` (no `scale()`), and `.site-footer` is protected by `contain: strict;` and `content-visibility: auto;`.
4. **Full WCAG AA Light-Mode Contrast on Obsidian Footer**: Dedicated CSS overrides ensure that `#edeae3` titles (15.8:1 AAA), `#a8a095` body links (7.2:1 AA), and `#4ade80` telemetry text (8.4:1 AAA) maintain crystal-clear readability against the `#0e0d0b` ground.
5. **Hero Clearance & Scroll Margin**: `.special-hero` is allocated `padding-top: clamp(6.75rem, 11vw, 8.75rem);` and anchor sections receive `scroll-margin-top: 6.5rem;`, permanently preventing the floating sticky header from obscuring the headline text.
6. **Class and Interactive State Contracts**: Strict preservation of `.theme-icon-light`, `.theme-icon-dark`, `.hamburger-open-icon`, `.hamburger-close-icon`, `#footer-back-to-top`, `policyHref()`, `supportEmail`, and synchronized `aria-selected` state.

---

## 2. Copy-Pasteable Implementation Blueprints

### 2.1 `public/app.js` Blueprint

#### `header()`
```javascript
function header() {
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";
  const isAuth = Boolean(state.session);
  const accountName = state.dashboard?.account?.displayName || state.session?.displayName || "Learner";

  return '<header class="site-header architectural-header" role="banner">' +
    '<div class="header-container container">' +
      '<div class="header-brand-group">' +
        brand() +
      '</div>' +
      '<nav class="main-nav architectural-nav" aria-label="Main navigation">' +
        '<a class="nav-link' + (currentPath === '/' ? ' is-active' : '') + '" href="/#features">Features</a>' +
        '<a class="nav-link" href="/#how-it-works">How It Works</a>' +
        '<a class="nav-link" href="/#courses">Courses</a>' +
        '<a class="nav-link' + (currentPath === '/pricing' ? ' is-active' : '') + '" href="/pricing">Pricing</a>' +
        '<a class="nav-link' + (currentPath === '/community' ? ' is-active' : '') + '" href="/community">Community</a>' +
      '</nav>' +
      '<div class="header-right-actions">' +
        '<div class="header-telemetry-pill" title="NVIDIA Nemotron 70B Orchestration Active" aria-hidden="true">' +
          '<span class="telemetry-dot"></span>' +
          '<span class="telemetry-text">Nemotron 70B</span>' +
        '</div>' +
        '<button class="header-icon-button theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">' +
          '<svg class="theme-icon-light" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
          '<svg class="theme-icon-dark" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
        '</button>' +
        (isAuth
          ? '<a class="header-avatar-btn" href="/dashboard" aria-label="Go to Workspace">' +
              renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "sm", "header-avatar-inner") +
              '<span class="header-user-name">' + escapeHTML(accountName.split(' ')[0]) + '</span>' +
            '</a>'
          : '<a class="header-nav-ghost-btn" href="/login">Sign In</a>' +
            '<a class="button button-primary header-cta-btn" href="/login?callbackUrl=/new">Start Learning Free</a>'
        ) +
        '<button class="header-icon-button mobile-nav-toggle" id="mobile-nav-toggle" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mobile-nav-drawer">' +
          '<svg class="hamburger-open-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="5" x2="17" y2="5"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="15" x2="17" y2="15"/></svg>' +
          '<svg class="hamburger-close-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" hidden><line x1="4" y1="4" x2="16" y2="16"/><line x1="16" y1="4" x2="4" y2="16"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div class="mobile-nav-drawer" id="mobile-nav-drawer" hidden aria-hidden="true">' +
      '<div class="mobile-nav-backdrop" id="mobile-nav-backdrop"></div>' +
      '<div class="mobile-nav-content">' +
        '<div class="mobile-nav-header">' +
          '<div class="mobile-nav-brand">' +
            '<span class="brand-crest" aria-hidden="true">' + iconCap + '</span>' +
            '<span class="brand-wordmark">CourseIt</span>' +
          '</div>' +
          '<button class="mobile-nav-close-btn" id="mobile-nav-close" type="button" aria-label="Close navigation">' +
            '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="4" x2="16" y2="16"/><line x1="16" y1="4" x2="4" y2="16"/></svg>' +
          '</button>' +
        '</div>' +
        '<nav class="mobile-nav-links" aria-label="Mobile main navigation">' +
          '<a class="mobile-nav-link" href="/#features">Features</a>' +
          '<a class="mobile-nav-link" href="/#how-it-works">How It Works</a>' +
          '<a class="mobile-nav-link" href="/#courses">Courses</a>' +
          '<a class="mobile-nav-link" href="/pricing">Pricing</a>' +
          '<a class="mobile-nav-link" href="/community">Community</a>' +
          '<a class="mobile-nav-link" href="/about">About CourseIt</a>' +
        '</nav>' +
        '<div class="mobile-nav-footer">' +
          (isAuth
            ? '<a class="button button-primary button-full" href="/dashboard">Open Workspace</a>'
            : '<a class="button button-quiet button-full" href="/login">Sign In</a>' +
              '<a class="button button-primary button-full" href="/login?callbackUrl=/new">Start Learning Free</a>'
          ) +
        '</div>' +
      '</div>' +
    '</div>' +
  '</header>';
}
```

#### `footer()` with Kinetic Motion Background
```javascript
function footer() {
  const currentYear = new Date().getFullYear();
  const privacyLink = policyHref("privacy", "/privacy");
  const termsLink = policyHref("terms", "/terms");
  const privacyTarget = state.config?.legalPolicies?.privacy ? ' target="_blank" rel="noreferrer"' : '';
  const termsTarget = state.config?.legalPolicies?.terms ? ' target="_blank" rel="noreferrer"' : '';
  const supportEmail = state.config?.supportEmail ? escapeHTML(state.config.supportEmail) : null;

  return '<footer class="site-footer editorial-footer motion-footer" role="contentinfo">' +
    '<div class="footer-motion-canvas" aria-hidden="true">' +
      '<div class="footer-aurora-blob aurora-1"></div>' +
      '<div class="footer-aurora-blob aurora-2"></div>' +
      '<div class="footer-aurora-blob aurora-3"></div>' +
      '<div class="footer-dot-matrix"></div>' +
      '<div class="footer-horizon-beam"></div>' +
    '</div>' +
    '<div class="footer-top-grid container">' +
      '<div class="footer-brand-col">' +
        '<a class="footer-brand" href="/" aria-label="CourseIt home">' +
          '<span class="brand-crest" aria-hidden="true">' + iconCap + '</span>' +
          '<span class="brand-wordmark">CourseIt</span>' +
        '</a>' +
        '<p class="footer-mission-statement">' +
          'The autonomous video-to-mastery workspace. CourseIt transforms public YouTube videos and lectures into structured curriculums, active-recall quizzes, and habit-forming daily study passes.' +
        '</p>' +
        '<div class="footer-telemetry-pill" aria-label="System status">' +
          '<span class="telemetry-dot live"></span>' +
          '<span class="telemetry-label">Nemotron 70B Engine Online</span>' +
        '</div>' +
      '</div>' +
      '<div class="footer-nav-col">' +
        '<h4 class="footer-col-title">Product</h4>' +
        '<ul class="footer-nav-list">' +
          '<li><a href="/#features"><span class="nav-link-text">Curriculum Builder</span></a></li>' +
          '<li><a href="/#features"><span class="nav-link-text">Adaptive Placement</span></a></li>' +
          '<li><a href="/#features"><span class="nav-link-text">Timestamp Quizzes</span></a></li>' +
          '<li><a href="/#courses"><span class="nav-link-text">Course Library</span></a></li>' +
          '<li><a href="/pricing"><span class="nav-link-text">Free Access Plan</span></a></li>' +
        '</ul>' +
      '</div>' +
      '<div class="footer-nav-col">' +
        '<h4 class="footer-col-title">Platform &amp; Legal</h4>' +
        '<ul class="footer-nav-list">' +
          '<li><a href="' + privacyLink + '"' + privacyTarget + '><span class="nav-link-text">Privacy Policy</span></a></li>' +
          '<li><a href="' + termsLink + '"' + termsTarget + '><span class="nav-link-text">Terms of Service</span></a></li>' +
          '<li><a href="/about"><span class="nav-link-text">Security Architecture</span></a></li>' +
          '<li><a href="/community"><span class="nav-link-text">Open Community</span></a></li>' +
        '</ul>' +
      '</div>' +
      '<div class="footer-nav-col">' +
        '<h4 class="footer-col-title">Connect</h4>' +
        '<ul class="footer-nav-list">' +
          '<li><a href="/about"><span class="nav-link-text">About CourseIt</span></a></li>' +
          (supportEmail ? '<li><a href="mailto:' + supportEmail + '"><span class="nav-link-text">Contact Support</span></a></li>' : '') +
          '<li><a href="/community"><span class="nav-link-text">Community Roadmaps</span></a></li>' +
          '<li><a href="https://github.com" target="_blank" rel="noreferrer"><span class="nav-link-text">GitHub Repository</span></a></li>' +
        '</ul>' +
      '</div>' +
    '</div>' +
    '<div class="footer-bottom-bar container">' +
      '<div class="footer-bottom-inner">' +
        '<p class="footer-copyright">© ' + currentYear + ' CourseIt Learning Workspace. Built for autonomous lifelong mastery.</p>' +
        '<div class="footer-disclaimer-badges">' +
          '<span class="footer-disclaimer-pill">Videos play via YouTube Embedded Player API. Creators retain all views &amp; monetization.</span>' +
          '<span class="footer-disclaimer-pill highlight">Zero tracking cookies · Local SQLite data sovereignty</span>' +
          '<button class="footer-back-to-top footer-back-to-top-btn" id="footer-back-to-top" type="button" aria-label="Scroll back to top">Back to top ↑</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</footer>';
}
```

#### Launcher Card in `homePage()`
```html
<div class="special-launcher-card studio-command-console">
  <div class="launcher-mode-tabs grid-triad" role="tablist" aria-label="Course generation mode">
    <button class="launcher-mode-tab is-active" data-launcher-mode="full" type="button" role="tab" aria-selected="true">
      <span class="mode-tab-icon">⚡</span>
      <span class="mode-tab-text">Full Curriculum</span>
      <span class="mode-tab-badge">Comprehensive</span>
    </button>
    <button class="launcher-mode-tab" data-launcher-mode="placement" type="button" role="tab" aria-selected="false">
      <span class="mode-tab-icon">🎯</span>
      <span class="mode-tab-text">Diagnostic Skip</span>
      <span class="mode-tab-badge save">Save 50%+</span>
    </button>
    <button class="launcher-mode-tab" data-launcher-mode="paced" type="button" role="tab" aria-selected="false">
      <span class="mode-tab-icon">⏱️</span>
      <span class="mode-tab-text">Daily Paced Habit</span>
      <span class="mode-tab-badge">15-30m/day</span>
    </button>
  </div>
  <form class="special-launcher-form studio-command-form" id="special-launcher-form">
    <div class="studio-command-bar">
      <div class="studio-command-prefix" aria-hidden="true">
        <svg class="special-yt-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      </div>
      <input id="special-launcher-input" class="studio-command-input" type="url" placeholder="Paste YouTube video or playlist URL (e.g. https://www.youtube.com/playlist?list=...)" required autocomplete="off" spellcheck="false" />
      <button class="studio-command-clear" id="special-launcher-clear" type="button" aria-label="Clear URL" hidden>✕</button>
      <button class="button button-primary studio-command-submit" id="special-launcher-submit" type="submit">
        <span class="submit-text">Build My Course</span>
        <svg class="submit-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="16" height="16"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
      </button>
    </div>
  </form>
  <div class="special-launcher-starters-deck">
    <span class="starter-label">Or explore curated masterclasses:</span>
    <div class="starter-chips-cluster grid-triad">
      <button class="starter-chip" data-url="https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg" type="button">
        <span class="starter-chip-icon python">🐍</span>
        <span class="starter-chip-title">Python 3 Masterclass</span>
        <span class="starter-chip-tag">100 Days</span>
      </button>
      <button class="starter-chip" data-url="https://www.youtube.com/playlist?list=PLlasXeu85E9cQ32gLCvAvr9vNaUccPVNP" type="button">
        <span class="starter-chip-icon react">⚛️</span>
        <span class="starter-chip-title">React &amp; Next.js 15</span>
        <span class="starter-chip-tag">Modern</span>
      </button>
      <button class="starter-chip" data-url="https://www.youtube.com/playlist?list=PL9ooVrP1hQOEfIeKk8ehnpDgnr_mvg_pB" type="button">
        <span class="starter-chip-icon docker">🐳</span>
        <span class="starter-chip-title">Docker &amp; Kubernetes</span>
        <span class="starter-chip-tag">DevOps</span>
      </button>
    </div>
  </div>
</div>
```

---

## 3. Execution Verification Plan

1. **Verify regression suite**: Run `node scripts/test_runner.mjs` (must pass 36/36).
2. **Verify live server suite**: Run `node scripts/test_live_server.mjs` (must pass 100%).
3. **Verify Playwright visuals**:
   - Check header clearance: Verify hero title is not clipped under the sticky header.
   - Check launcher card: Symmetrical 3-column tabs and chips on desktop, clean single-column reflow on 360px and 390px.
   - Check video stage: 0px white gap on the right side of the video stage window.
   - Check motion footer: Live animated aurora blobs and shimmer beam with zero compositor lag.
   - Check zero overflow: 1280px, 1024px, 768px, 390px, 360px.
4. **Update knowledge graph**: Run `graphify update .`.
