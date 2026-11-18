# Specification: Sidebar/Top-Bar Alignment, Single Toggle Authority, and Universal Auto-Hide

**Version**: 1.1.0  
**Status**: Approved & Resolved (EGM Workflow)  
**Author**: Antigravity  
**Target Files**: `public/styles.css`, `public/app.js`  

---

## 1. Executive Summary & Root Cause Analysis

### 1.1 Problem Statement
The user reported three distinct issues across screen sizes and playback modes:
1. **Sidebar and Top Bar Merging / Collision on Small/Intermediate Screens**:
   - Visual step-down fracture where the sidebar and top header meet.
   - Breadcrumbs squished or truncated.
   - Sticky sidebar forced to 14rem or 16.5rem on intermediate viewports (800px–1080px).
2. **Minimize Button Duplication**:
   - Both `.sidebar-collapse` (in the sidebar header / rail) and `.header-icon-button.sidebar-expand-toggle` (in the top bar) rendering simultaneously, cluttering the top bar with redundant controls.
3. **Navigation Panel Auto-Hide Failure in Fullscreen and Widescreen (Theater Mode)**:
   - Clicking playback buttons (Fullscreen, Theater, Play) caused controls to lock open permanently because mouse click focus and hover blocked the idle timer and CSS `:focus-within` forced `opacity: 1 !important`.

---

### 1.2 Root Cause Analysis & Detailed Findings

#### A. Sidebar / Top-Bar Collision & 10px Discontinuity
1. **Vertical Discontinuity**: `.workspace-top-header` starts at `y = 0` with `height: 3rem; min-height: 3rem; border-bottom: 1px solid var(--color-rule)`. `.app-sidebar` had `padding: 10px 10px 12px 10px`. This 10px top padding pushed `.sidebar-header` down so its bottom border sat at `y = 10px + 36px = 46px` (or `58px` when height was increased to 48px). At the seam between column 1 and column 2, there was an awkward 10px vertical step-down fracture.
2. **Conflicting Media Queries**: In `public/styles.css#L6176`, `@media (max-width: 64rem)` declared `.workspace-shell { grid-template-columns: 14rem minmax(0, 1fr); }`, which cascaded *after* the intermediate 3.5rem rule, breaking tablet / half-screen layouts.
3. **Legacy Rail Conflict**: `public/styles.css#L623` still declared `.workspace-shell.is-collapsed { grid-template-columns: 4.5rem minmax(0, 1fr); }`, fighting line 1416 (`3.5rem`).

#### B. Minimize Button Duplication
1. Both `.sidebar-collapse` (inside `.app-sidebar`) and `.header-icon-button.sidebar-expand-toggle` (inside `.workspace-top-header`) rendered in the DOM.
2. In collapsed rail mode, both were set to `display: grid !important` / `display: inline-grid !important`, displaying identical icons side-by-side.
3. On mobile drawer open, tapping `.sidebar-collapse` toggled desktop `is-collapsed` instead of closing `.mobile-drawer-open`, trapping mobile users.

#### C. Controls Auto-Hide Failure
1. Clicking buttons inside `.custom-player-controls` gives them DOM focus. In CSS, `.custom-video-player-container:focus-within` forced `opacity: 1 !important`.
2. In JS, `resetIdleTimer()` checked `isHovered` and `isFocused`. If the cursor hovered the button after clicking fullscreen or theater mode, the timer aborted.
3. Note on Accessibility: Calling `blur()` on button click is **forbidden** because it ejects keyboard (Tab/Enter) and screen reader users to `document.body` (violating WCAG 2.1 SC 2.4.3). Instead, `:focus-visible` must be used to cleanly differentiate keyboard focus from mouse clicks.

---

## 2. Architectural Design & Specifications

### 2.1 Single Authority Sidebar Toggle & Continuous Border Alignment

```
0px  +-----------------------+-----------------------------------------------+
     | [Logo] CourseIt   [<] | [Workspace > My courses > Lesson 1]   (Icons) |
48px +-----------------------+-----------------------------------------------+
     |                       |                                               |
     |   .app-sidebar        |   .workspace-main                             |
     |   (3.5rem rail or     |                                               |
     |    16rem desktop)     |                                               |
```

#### A. Single Authority Rule for Toggle Button
1. **Desktop & Intermediate Viewports (`> 48rem` / > 768px)**:
   - The **SOLE** sidebar toggle button is `.sidebar-collapse` inside `.app-sidebar .sidebar-header`.
   - When **expanded**: sits at top-right of `.sidebar-header`.
   - When **collapsed (3.5rem icon rail)**: centered at top of `.sidebar-header`.
   - In `.workspace-top-header`, `<button class="header-icon-button sidebar-expand-toggle">` is completely removed from the DOM and styled `display: none !important;`.
   - Dynamic `aria-expanded="${!state.sidebarCollapsed}"` and `announceA11y()` added on toggle.
2. **Mobile Viewports (`<= 48rem` / <= 768px)**:
   - Sidebar is an off-canvas drawer (`transform: translateX(-100%)`).
   - `.header-icon-button.mobile-menu-toggle` (hamburger) in the top header opens the drawer.
   - Clicking `.sidebar-collapse` on mobile (`window.innerWidth <= 768` or when `.mobile-drawer-open` is active) **closes the mobile drawer** (`shell.classList.remove("mobile-drawer-open")`), preventing the mobile drawer trap.

#### B. Continuous 48px Horizontal Dividing Border
1. **Zero Out `.app-sidebar` Top Padding**:
   ```css
   .app-sidebar {
     padding: 0 10px 12px 10px; /* zero top padding */
   }
   .workspace-shell.is-collapsed .app-sidebar {
     padding: 0 6px 12px 6px; /* zero top padding */
   }
   ```
2. **Align `.sidebar-header` to 48px with Seamless Negative Margins**:
   ```css
   .sidebar-header {
     height: 3rem;
     min-height: 3rem;
     margin: 0 -10px var(--space-3) -10px;
     padding: 0 10px;
     border-bottom: 1px solid var(--color-rule);
     display: flex;
     align-items: center;
     justify-content: space-between;
     box-sizing: border-box;
   }
   .workspace-shell.is-collapsed .sidebar-header {
     height: 3rem;
     min-height: 3rem;
     margin: 0 -6px 10px -6px;
     padding: 0;
     border-bottom: 1px solid var(--color-rule);
     justify-content: center;
     box-sizing: border-box;
   }
   ```
3. **Purge Conflicting Cascade Overrides**:
   - Delete line 623 (`4.5rem`).
   - In `@media (max-width: 64rem)`, remove `.workspace-shell { grid-template-columns: 14rem minmax(0, 1fr); }`.
   - Ensure intermediate viewports (`min-width: 48.0625rem` and `max-width: 68rem`) use `3.5rem` rail consistently.

#### C. Responsive Breadcrumb Sizing
```css
@media (max-width: 68rem) {
  .breadcrumb-item a { max-width: 7rem; }
  .breadcrumb-item span[aria-current="page"] { max-width: 9rem; }
}
@media (max-width: 56rem) {
  .breadcrumb-item:not(:first-child):not(:last-child) { display: none; }
}
```

---

### 2.2 Universal Video Auto-Hide (Normal, Widescreen / Theater, Fullscreen)

#### A. CSS Focus Visibility with `:has(:focus-visible)`
Replace broken `:focus-within` and sibling selectors with valid `:has()` selectors:
```css
/* Maintain controls visibility ONLY during active keyboard tab navigation */
.custom-player-controls:has(:focus-visible),
.custom-video-player-container:has(:focus-visible) .custom-player-controls {
  opacity: 1 !important;
  pointer-events: auto !important;
  transform: translateY(0) !important;
}
```
Mouse clicks do NOT trigger `:focus-visible` in modern browsers, allowing auto-hide to proceed naturally.

#### B. JavaScript Inactivity Timer & State Guards
In `CustomPlayerController`:
```javascript
resetIdleTimer() {
  if (this.controls) this.controls.classList.remove("is-idle");
  if (this.container) this.container.classList.remove("is-idle-cursor");
  if (this.idleTimer) clearTimeout(this.idleTimer);
  try {
    if (youtubePlayer && youtubePlayer.getPlayerState() === 1) {
      this.idleTimer = setTimeout(() => {
        const isDragging = this.isDragging;
        const isMenuOpen = this.settingsMenu && !this.settingsMenu.classList.contains("is-hidden");
        const isKeyboardFocus = Boolean(this.container?.querySelector(":focus-visible"));

        if (!isDragging && !isMenuOpen && !isKeyboardFocus && !this.hasEnded) {
          this.controls?.classList.add("is-idle");
          this.container?.classList.add("is-idle-cursor");
        }
      }, 2500);
    }
  } catch {}
}
```
- **Never call `blur()` on button clicks**. Focus order is strictly preserved.
- When mouse moves anywhere over the container, `resetIdleTimer()` wakes controls.
- When mouse stays motionless for 2.5 seconds, controls and cursor fade out smoothly across Normal, Widescreen, and Fullscreen.

#### C. Theater Mode Bidirectional State Restoration
In the `[data-theater-toggle]` handler:
```javascript
const isTheater = workspace.classList.toggle("is-theater");
state.theaterMode = isTheater;
try { localStorage.setItem("courseit-theater-mode", String(isTheater)); } catch {}

const shell = document.getElementById("workspace-shell");
if (isTheater) {
  // If sidebar was expanded when entering theater mode, auto-collapse to rail for maximum width
  state.wasExpandedBeforeTheater = !state.sidebarCollapsed;
  if (!state.sidebarCollapsed && shell) {
    state.sidebarCollapsed = true;
    shell.classList.add("is-collapsed");
    shell.classList.remove("is-expanded");
  }
} else {
  // Restore prior expanded state if it was auto-collapsed by theater mode
  if (state.wasExpandedBeforeTheater && shell) {
    state.sidebarCollapsed = false;
    shell.classList.remove("is-collapsed");
    shell.classList.add("is-expanded");
    state.wasExpandedBeforeTheater = false;
  }
}
```

#### D. Fullscreen & Outside-Click Event Synchronization
1. Listen for `fullscreenchange` and `webkitfullscreenchange` on `document`:
   - Sync `#player-btn-fullscreen` icon (expand vs compress).
   - Call `this.resetIdleTimer()`.
2. In `outsideClickListener`: when settings flyout closes, call `this.resetIdleTimer()`.
3. In `is-pseudo-fullscreen`, apply safe-area insets (`env(safe-area-inset-bottom, 0px)`).

---

## 3. Concrete Implementation Steps

### Step 1: `public/styles.css`
1. Remove line 623: `.workspace-shell.is-collapsed { grid-template-columns: 4.5rem minmax(0, 1fr); }`.
2. Permanently set `.header-icon-button.sidebar-expand-toggle { display: none !important; }`.
3. In lines 918 & 1420: Remove `padding-top: 10px` from `.app-sidebar` (`padding: 0 10px 12px 10px;` and `padding: 0 6px 12px 6px;`).
4. In lines 940 & 1425: Set `.sidebar-header` to `height: 3rem; min-height: 3rem; margin: 0 -10px var(--space-3) -10px; padding: 0 10px; border-bottom: 1px solid var(--color-rule); box-sizing: border-box;` (and `-6px` for collapsed rail).
5. In lines 6176: Remove `.workspace-shell { grid-template-columns: 14rem minmax(0, 1fr); }`.
6. In lines 6634–6645: Replace `:focus-within` with `.custom-player-controls:has(:focus-visible), .custom-video-player-container:has(:focus-visible) .custom-player-controls`.
7. Add breadcrumb responsive max-width rules.

### Step 2: `public/app.js`
1. In `workspaceTopHeader()`: Remove `<button class="header-icon-button sidebar-expand-toggle">` markup entirely.
2. In `appSidebar()`: Add `aria-expanded="${!state.sidebarCollapsed}"` to `.sidebar-collapse`.
3. In `bindInteractions()`:
   - Handle mobile drawer closing in `data-sidebar-toggle` handler: if `window.innerWidth <= 768` or `.mobile-drawer-open`, close drawer instead of toggling rail.
   - Add `announceA11y()` to sidebar toggle.
   - Implement bidirectional theater mode state restoration.
4. In `CustomPlayerController`:
   - Update `resetIdleTimer()` to use `Boolean(this.container?.querySelector(":focus-visible"))` and remove `isHovered` / mouse `isFocused` blocks.
   - Add `fullscreenchange` listener on document.
   - Restart idle timer when settings outside-click listener closes the menu.

---

## 4. Verification & Testing Matrix

| Scenario | Viewport | Expected Result |
| :--- | :--- | :--- |
| **Desktop Normal** | 1280px | Exactly ONE toggle button (`.sidebar-collapse` in sidebar header); top bar has NO toggle button; continuous 48px horizontal border. |
| **Desktop Collapsed** | 1280px | Exactly ONE toggle button centered in 3.5rem rail; top bar has NO toggle button; continuous 48px horizontal border. |
| **Intermediate Viewport** | 1000px | 3.5rem compact rail default; video player is full width (single-column `.lesson-workspace`); breadcrumbs fit comfortably without collision. |
| **Mobile Viewport** | 450px | Hamburger button in top bar opens drawer; tapping `.sidebar-collapse` inside drawer closes drawer cleanly. |
| **Fullscreen Auto-Hide** | Any | Click fullscreen; controls and cursor fade out after 2.5s; moving mouse wakes controls; pressing `Esc` exits and updates icon. |
| **Widescreen Auto-Hide** | Any | Click theater mode; sidebar collapses to rail; controls auto-hide after 2.5s; moving mouse wakes controls; exiting theater mode restores sidebar. |
| **Keyboard Accessibility** | Any | Tabbing onto controls keeps controls visible; Space/Enter does NOT blur or lose focus. |
| **Automated Tests** | Node | `node scripts/test_runner.mjs` (31/31 passed), `node scripts/test_live_server.mjs` (100% passed). |
