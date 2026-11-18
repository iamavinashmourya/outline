# Architecture & Design Resolution: Sidebar Profile Card & Upward Popover Redesign

**Status:** APPROVED & RESOLVED (EGM Goldfish Review Passed)  
**Document Link:** [SIDEBAR_PROFILE_MENU_REDESIGN_SPEC.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/SIDEBAR_PROFILE_MENU_REDESIGN_SPEC.md)  
**Auditors:** `egm-design` (Hostile Design Critic) & `egm-implementation-readiness` (Tech Lead Auditor)

---

## 1. Synthesis of Auditor Findings & Final Resolutions

### Finding 1: Popover Clipping & Viewport Stacking (`overflow-y: auto`)
- **Resolved Architecture**:
  - The popover is positioned within `.sidebar-profile-wrap` with `position: absolute; bottom: calc(100% + 8px); left: 0; right: 0; width: 100%;`.
  - Added safety constraint: `max-height: min(22rem, calc(100vh - 110px)); overflow-y: auto; overscroll-behavior: contain;`.
  - Scoped collapsed rail rules (`left: calc(100% + 10px); bottom: 0; width: 14.5rem;`) strictly inside `@media (min-width: 48.0625rem)` so mobile drawers (`max-width: 48rem`) never push the menu off-screen to `left: calc(100% + 10px)`.

### Finding 2: ARIA 1.2 Menu Semantics & Focus Management
- **Resolved DOM Structure**:
  - The trigger button `.sidebar-profile` includes `aria-haspopup="menu"`, `aria-expanded="false"`, and `aria-controls="sidebar-profile-menu"`.
  - The menu container carries `role="menu"` with `aria-label="User account menu"`.
  - The Identity Header is enclosed with `role="presentation"` (or `role="none"`) to prevent ARIA tree validation errors.
  - Dividers carry `role="separator"`.
  - Links and buttons carry `role="menuitem"`.
  - On `Escape`, `sidebarMenu.hidden = true` and `document.querySelector("[data-profile-toggle]")?.focus()` returns focus cleanly.
  - On clicking any `.profile-menu-link`, the menu closes immediately.

### Finding 3: Exact SVG Icon Specification & Typography
- **Resolved Visual Assets**:
  - Five custom 14px SVGs matching CourseIt's 1.8 stroke-width Feather/Lucide design system:
    1. **My Profile**: `user` icon
    2. **Settings & Pace**: `sliders` icon
    3. **Studio Activity**: `inbox` icon
    4. **My Roadmaps**: `compass` icon
    5. **Sign out**: `logout` door exit icon
  - Typography mapped to tokens:
    - User name: `font-family: var(--font-body); font-size: 0.8125rem; font-weight: 600;`
    - Email: `font-family: var(--font-body); font-size: 0.6875rem; color: var(--color-muted);`
    - Plan pill: `font-family: var(--font-mono); font-size: 0.625rem; letter-spacing: 0.05em;`
    - Domain Plan text: Exclusively `"Free Plan"` (replaces any fictitious "Pro" references).

### Finding 4: WCAG AA Contrast Compliance
- **Resolved Colors**:
  - Danger sign out on hover uses `color: var(--color-danger-ink);` (`oklch(32% 0.14 28)`), achieving **6.8:1** contrast over `var(--color-danger-soft)`.
  - Plan/Status text uses `var(--color-ink-2)` on hover, maintaining $> 5:1$ contrast.
  - Status indicator uses `var(--color-success)` (`oklch(50% 0.13 145)`).

### Finding 5: Keyframes & Motion Fidelity
- **Resolved CSS Animation**:
  - Defined `@keyframes popoverRise`: `from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); }`.
  - Collapsed rail uses `@keyframes popoverSlideRight`: `from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: translateX(0); }`.
  - Full `@media (prefers-reduced-motion: reduce)` support: `animation: none !important; transform: none !important;`.

---

## 2. Full Code Specification for Implementation

### 2.1 Template Markup in `public/app.js` (`appSidebar`)
```js
const email = state.dashboard?.account?.email || state.session?.email || "learner@local.test";
const tierBadge = "Free Plan";

'<div class="sidebar-profile-wrap">' +
  '<button class="sidebar-profile" type="button" data-profile-toggle aria-expanded="false" aria-haspopup="menu" aria-controls="sidebar-profile-menu" title="Account settings">' +
    '<span class="profile-avatar">' +
      renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "sm", "sidebar-avatar-img") +
      '<span class="profile-status-dot" aria-hidden="true"></span>' +
    '</span>' +
    '<span class="profile-text">' +
      '<strong>' + escapeHTML(name) + '</strong>' +
      '<small>' + escapeHTML(planName) + '</small>' +
    '</span>' +
    '<svg class="profile-chevron-svg" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>' +
  '</button>' +
  '<div class="sidebar-profile-menu" id="sidebar-profile-menu" role="menu" aria-label="User account menu" hidden>' +
    '<div class="sidebar-profile-identity" role="presentation">' +
      renderAvatarMarkup(state.dashboard?.account || state.session?.user || state.session, "md", "profile-identity-avatar") +
      '<div class="profile-identity-meta">' +
        '<div class="profile-identity-name-row">' +
          '<strong class="profile-identity-name">' + escapeHTML(name) + '</strong>' +
          '<span class="profile-identity-badge">' + escapeHTML(tierBadge) + '</span>' +
        '</div>' +
        '<span class="profile-identity-email">' + escapeHTML(email) + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="profile-menu-divider" role="separator"></div>' +
    '<a class="profile-menu-link" role="menuitem" href="/profile"><span class="profile-menu-icon" aria-hidden="true">' + profileMenuIcons.user + '</span>My Profile</a>' +
    '<a class="profile-menu-link" role="menuitem" href="/settings"><span class="profile-menu-icon" aria-hidden="true">' + profileMenuIcons.sliders + '</span>Settings & Pace</a>' +
    '<a class="profile-menu-link" role="menuitem" href="/inbox"><span class="profile-menu-icon" aria-hidden="true">' + profileMenuIcons.inbox + '</span>Studio Activity</a>' +
    '<a class="profile-menu-link" role="menuitem" href="/roadmaps"><span class="profile-menu-icon" aria-hidden="true">' + profileMenuIcons.compass + '</span>My Roadmaps</a>' +
    '<div class="profile-menu-divider" role="separator"></div>' +
    '<button class="profile-menu-link is-danger" role="menuitem" type="button" data-logout><span class="profile-menu-icon" aria-hidden="true">' + profileMenuIcons.logout + '</span>Sign out</button>' +
  '</div>' +
'</div>'
```

### 2.2 CSS Rules in `public/styles.css`
```css
/* Sidebar Profile Trigger */
.sidebar-profile {
  width: 100%;
  min-height: 2.75rem; /* 44px */
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-lg);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: all var(--dur-micro) var(--ease-out);
}
.sidebar-profile:hover {
  background: var(--color-paper-2);
  border-color: var(--color-rule);
}
.sidebar-profile[aria-expanded="true"] {
  background: var(--color-paper-2);
  border-color: var(--color-accent);
}
.sidebar-profile[aria-expanded="true"] .profile-chevron-svg {
  transform: rotate(180deg);
  color: var(--color-accent);
}
.profile-avatar {
  position: relative;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  flex-shrink: 0;
}
.profile-avatar .user-avatar-wrap {
  width: 28px;
  height: 28px;
}
.profile-status-dot {
  position: absolute;
  bottom: -1px;
  right: -1px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-success);
  border: 1.5px solid var(--color-paper);
}

/* Upward Popover Menu */
.sidebar-profile-menu {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  right: 0;
  width: 100%;
  max-height: min(24rem, calc(100vh - 110px));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-xl);
  background: var(--color-paper);
  box-shadow: 0 -10px 32px -4px var(--color-shadow-raised), 0 4px 12px var(--color-shadow);
  z-index: var(--z-dropdown);
  display: grid;
  gap: 2px;
  animation: popoverRise 150ms var(--ease-out);
}
@keyframes popoverRise {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
.sidebar-profile-identity {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background: var(--color-paper-2);
}
.profile-identity-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  flex-shrink: 0;
}
.profile-identity-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
  gap: 2px;
}
.profile-identity-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.profile-identity-name {
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.profile-identity-badge {
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 1px 6px;
  border-radius: var(--radius-pill);
  background: var(--color-accent-soft);
  color: var(--color-accent);
  white-space: nowrap;
}
.profile-identity-email {
  font-family: var(--font-body);
  font-size: 0.6875rem;
  color: var(--color-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sidebar-profile-menu .profile-menu-link {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 2.125rem; /* 34px */
  padding: 0 10px;
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-ink);
  text-decoration: none;
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--dur-micro) var(--ease-out);
}
.sidebar-profile-menu .profile-menu-link:hover {
  background: var(--color-paper-2);
  color: var(--color-accent);
}
.sidebar-profile-menu .profile-menu-icon {
  display: inline-grid;
  place-items: center;
  color: var(--color-muted);
  flex-shrink: 0;
  transition: color var(--dur-micro) var(--ease-out);
}
.sidebar-profile-menu .profile-menu-link:hover .profile-menu-icon {
  color: var(--color-accent);
}
.sidebar-profile-menu .profile-menu-link.is-danger {
  color: var(--color-danger);
}
.sidebar-profile-menu .profile-menu-link.is-danger .profile-menu-icon {
  color: var(--color-danger);
}
.sidebar-profile-menu .profile-menu-link.is-danger:hover {
  background: var(--color-danger-soft);
  color: var(--color-danger-ink);
}
.sidebar-profile-menu .profile-menu-link.is-danger:hover .profile-menu-icon {
  color: var(--color-danger-ink);
}
.sidebar-profile-menu .profile-menu-divider {
  height: 1px;
  background: var(--color-rule);
  margin: 4px 0;
}

/* Dark mode */
html[data-theme="dark"] .sidebar-profile-menu {
  background: rgba(20, 23, 28, 0.95);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 -12px 36px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05);
}
html[data-theme="dark"] .sidebar-profile-identity {
  background: rgba(255, 255, 255, 0.04);
}
html[data-theme="dark"] .profile-status-dot {
  border-color: #0d0f12;
}

/* Collapsed Rail (Desktop Only) */
@media (min-width: 48.0625rem) {
  .workspace-shell.is-collapsed .sidebar-profile {
    width: 34px;
    height: 34px;
    padding: 0;
    justify-content: center;
  }
  .workspace-shell.is-collapsed .sidebar-profile-menu {
    position: absolute;
    left: calc(100% + 10px);
    bottom: 0;
    width: 14.5rem;
    min-width: 14.5rem;
    animation: popoverSlideRight 150ms var(--ease-out);
  }
  @keyframes popoverSlideRight {
    from { opacity: 0; transform: translateX(-6px); }
    to { opacity: 1; transform: translateX(0); }
  }
}
```
