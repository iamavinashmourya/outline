# Design Specification: Transparent Video Navigation Panel & Responsive Sidebar Fix (V1.1.0)
## Resolved & Turnkey Ready: Translucent Player Navigation with Auto-Hide & Multi-Tier Responsive Sidebar

**Feature**: Transparent Video Navigation Panel (Auto-Hide) & Small-Screen Responsive Sidebar Fix  
**Status**: Resolved & Turnkey Ready (Post-EGM Dual Review Synthesis)  
**Version**: 1.1.0  
**Date**: 2026-11-14  
**Target Files**:
- `public/styles.css`: Deepened translucent gradient backdrop with drop-shadows (WCAG AA compliant), focus-within overrides, fine-pointer cursor suppression, top scrim idle fade, two-tier responsive sidebar (`<= 68rem` icon rail, `<= 48rem` mobile drawer), header toggle visibility.
- `public/app.js`: Auto-hide controller with hover/focus immunity guards, touch tap-to-reveal on click-overlay, `startApp()` initial viewport collapse detection.

---

## 1. Executive Summary & Problem Resolution

### 1.1 Video Navigation Panel Transparency & Auto-Hide
- **Resolution**:
  - Replaced the opaque solid black controls bar with a modern translucent gradient:
    `background: linear-gradient(to top, rgba(8, 12, 8, 0.95) 0%, rgba(8, 12, 8, 0.82) 40%, rgba(8, 12, 8, 0.48) 75%, transparent 100%);`
    with `backdrop-filter: blur(8px);` and `border-top: none;`.
  - Added text/drop shadows to timer, buttons, and scrubber (`box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);`), ensuring WCAG 2.1 AA 4.5:1 contrast even over bright white code screencasts.
  - Auto-hide fades controls and hides fine-pointer cursor after 2500ms of inactivity while playing.
  - Controls are strictly immune to hiding when:
    - User is hovering over the controls (`:hover`).
    - Focus is inside the player (`:focus-within` or `focusin`).
    - Scrubber is being dragged.
    - Settings flyout menu is open.
    - Module ended.
  - On touch devices, the first tap on `#player-click-overlay` wakes the controls without accidentally pausing the video.

### 1.2 Multi-Tier Responsive Sidebar
- **Tier 1 (Intermediate Laptops & Tablets: `48.0625rem` to `68rem` / 769px–1088px)**:
  - Automatically transitions `.workspace-shell` to compact icon-rail (`3.5rem minmax(0, 1fr)`).
  - Encapsulates icon-rail styling directly under `@media (max-width: 68rem)`, shrinking `.app-sidebar` to 3.5rem, hiding text labels and search shortcuts, and centering icons.
  - Stacks `.lesson-workspace` into a single column (`grid-template-columns: minmax(0, 1fr);`), granting the video player 100% viewport width without clipping breadcrumbs or squeezing the playlist.
- **Tier 2 (Mobile Viewport: `<= 48rem` / 768px)**:
  - Strictly preserves existing 48rem mobile drawer and `scripts/test_runner.mjs` invariants.
  - Off-canvas drawer sliding in from the left over blurred backdrop.
- **Header Toggle Buttons**:
  - `.sidebar-expand-toggle` displays when collapsed on desktop (`> 48rem`).
  - `.mobile-menu-toggle` displays on mobile (`<= 48rem`).

---

## 2. Technical Architecture & Implementation Plan

### 2.1 Component A: Translucent Video Navigation Panel (`public/styles.css`)

```css
/* Translucent Video Navigation Panel */
.custom-player-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 25;
  padding: var(--space-4) var(--space-4) var(--space-3);
  background: linear-gradient(to top, rgba(8, 12, 8, 0.95) 0%, rgba(8, 12, 8, 0.82) 40%, rgba(8, 12, 8, 0.48) 75%, transparent 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-top: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: auto;
}

/* Auto-Hide Idle State */
.custom-player-controls.is-idle {
  opacity: 0;
  pointer-events: none;
  transform: translateY(8px);
}

/* Focus-Within Override (WCAG 2.4.7) */
.custom-video-player-container:focus-within .custom-player-controls,
.custom-player-controls:focus-within {
  opacity: 1 !important;
  pointer-events: auto !important;
  transform: translateY(0) !important;
}

/* Text & Glyph Shadows for Background Independence */
.player-time-display {
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
}

.player-btn svg {
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.75));
}

.player-scrubber-track {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
}

/* Hide Fine-Pointer Cursor on Idle */
@media (hover: hover) and (pointer: fine) {
  .custom-video-player-container.is-idle-cursor,
  .custom-video-player-container.is-idle-cursor * {
    cursor: none !important;
  }
}

/* Top Vignette Scrim Fades on Idle */
.custom-player-top-scrim {
  transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.custom-video-player-container.is-idle-cursor .custom-player-top-scrim {
  opacity: 0;
}
```

### 2.2 Component B: Auto-Hide Controller (`public/app.js`)

In `CustomPlayerController`:
```javascript
resetIdleTimer() {
  if (this.controls) this.controls.classList.remove("is-idle");
  if (this.container) this.container.classList.remove("is-idle-cursor");
  if (this.idleTimer) clearTimeout(this.idleTimer);
  try {
    if (youtubePlayer && youtubePlayer.getPlayerState() === 1) {
      this.idleTimer = setTimeout(() => {
        const isHoveredOnControls = this.controls?.matches(":hover");
        const isFocusedWithin = this.container?.matches(":focus-within");
        const isMenuOpen = this.settingsMenu && !this.settingsMenu.classList.contains("is-hidden");
        if (!this.isDragging && !isHoveredOnControls && !isFocusedWithin && !isMenuOpen && !this.hasEnded) {
          this.controls?.classList.add("is-idle");
          this.container?.classList.add("is-idle-cursor");
        }
      }, 2500);
    }
  } catch {}
}
```

In `CustomPlayerController.bindEvents()`:
```javascript
// Focus listener for keyboard Tab navigation
this.controls?.addEventListener("focusin", () => this.resetIdleTimer());

// Mouse leave on container triggers quick idle
this.container?.addEventListener("mouseleave", () => {
  if (youtubePlayer && youtubePlayer.getPlayerState() === 1) {
    const isMenuOpen = this.settingsMenu && !this.settingsMenu.classList.contains("is-hidden");
    if (!this.isDragging && !isMenuOpen && !this.hasEnded) {
      this.controls?.classList.add("is-idle");
      this.container?.classList.add("is-idle-cursor");
    }
  }
});

// Tap-to-reveal on touch screens without pausing video
this.clickOverlay?.addEventListener("click", e => {
  if (this.controls?.classList.contains("is-idle")) {
    e.stopPropagation();
    this.resetIdleTimer();
    return;
  }
  // Standard play/pause toggle when controls are visible
  togglePlay();
});
```

---

### 2.3 Component C: Responsive Sidebar & Layout Fix (`public/styles.css` & `public/app.js`)

#### 1. Header Toggles (`public/styles.css`)
```css
/* Base: Hide both header toggles by default */
.header-icon-button.sidebar-expand-toggle,
.header-icon-button.mobile-menu-toggle {
  display: none;
}

/* Desktop (> 48rem): Show expand toggle only when collapsed */
@media (min-width: 48.0625rem) {
  .workspace-shell.is-collapsed .header-icon-button.sidebar-expand-toggle {
    display: inline-grid !important;
    place-items: center;
  }
}

/* Mobile (<= 48rem): Show mobile menu drawer toggle */
@media (max-width: 48rem) {
  .header-icon-button.mobile-menu-toggle {
    display: inline-grid !important;
    place-items: center;
  }
  .header-icon-button.sidebar-expand-toggle {
    display: none !important;
  }
}
```

#### 2. Intermediate Breakpoint (`@media (max-width: 68rem)`)
```css
@media (max-width: 68rem) {
  .workspace-shell {
    grid-template-columns: 3.5rem minmax(0, 1fr);
  }
  .workspace-shell .app-sidebar {
    width: 3.5rem;
    padding: 10px 6px;
    align-items: center;
  }
  .workspace-shell .sidebar-brand,
  .workspace-shell .sidebar-wordmark,
  .workspace-shell .sidebar-link-label,
  .workspace-shell .sidebar-kbd,
  .workspace-shell .sidebar-section-label,
  .workspace-shell .sidebar-link-badge,
  .workspace-shell .sidebar-recents,
  .workspace-shell .sidebar-usage-card,
  .workspace-shell .profile-text,
  .workspace-shell .profile-chevron-svg {
    display: none !important;
  }
  .workspace-shell .sidebar-collapse,
  .workspace-shell .new-course-button,
  .workspace-shell .sidebar-link,
  .workspace-shell .sidebar-profile {
    width: 30px;
    height: 30px;
    padding: 0;
    justify-content: center;
    margin: 0 auto;
  }
  .lesson-workspace {
    grid-template-columns: minmax(0, 1fr);
  }
  .lesson-course-sidebar {
    position: static;
    margin-top: var(--space-6);
  }
}
```

#### 3. Initial Viewport Collapse Detection (`public/app.js`)
In `startApp()`:
```javascript
try {
  const saved = localStorage.getItem("courseit-local-sidebar-collapsed");
  state.sidebarCollapsed = saved !== null
    ? saved === "true"
    : (window.innerWidth <= 1088);
} catch {}
```

---

## 3. Verification & Acceptance Criteria

1. **Transparent Controls**:
   - Navigation panel has smooth translucent gradient; video shines through behind controls.
   - Text, timer, and icons remain sharp and legible with drop shadows on pure white screencasts.
2. **Auto-Hide Functionality**:
   - After 2.5s of no mouse movement while playing, controls fade out and mouse cursor hides.
   - Any mouse movement immediately restores controls and cursor.
   - Controls never hide while dragging, focusing, or using the settings menu.
   - On touch devices, first tap wakes controls without accidentally pausing video.
3. **Sidebar on Small Screens**:
   - On viewports <= 1088px (tablets, laptop windows, snapped half-screen), sidebar defaults to compact 3.5rem icon-rail.
   - Lesson workspace stacks into a clean single column: video player is 100% width, no squishing of breadcrumbs or syllabus drawer.
   - Header bar shows toggle button to expand/collapse sidebar.
4. **Test Suite**:
   - All 31 tests in `scripts/test_runner.mjs` pass cleanly.
   - All live server tests in `scripts/test_live_server.mjs` pass cleanly.
