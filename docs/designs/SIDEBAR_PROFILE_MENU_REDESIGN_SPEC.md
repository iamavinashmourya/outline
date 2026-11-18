# Design Specification: Sidebar Profile Card & Upward Popover Redesign

## 1. Context & Problem Statement
In `appSidebar`, the user profile card and its contextual menu currently suffer from severe UI bugs and aesthetic shortcomings:
1. **Vertical Direction & Clashing**: The menu renders with `position: static` (or opens downward), jamming directly under the profile card at the bottom of the sidebar. This pushes against the bottom window edge, triggers awkward scrollbars, or gets clipped.
2. **Lack of Visual Identity**: The menu is a bare white box with unstyled text links and zero iconography. "My Profile" renders with an abrupt, stark rectangular hover highlight.
3. **Cramped Touch/Click Target**: The trigger button is only 36px high (`2.25rem`) with a tiny 22px avatar and squished typography.
4. **Missing Account Context**: The popup lacks account context (email, plan badge, user identity banner).
5. **No Visual State Feedback**: When the menu is active, the trigger card has no active highlight, and the chevron arrow remains static instead of smoothly rotating 180 degrees.

## 2. Proposed Architecture & UI Design

### 2.1 The Account Card Trigger (`.sidebar-profile`)
- **Height & Padding**: Increased to a comfortable `2.75rem` (44px) with `padding: 0 10px`.
- **Avatar Geometry**: Upgraded to 28px diameter with a subtle 1px border (`var(--color-rule)`) and smooth circular clip.
- **Typography**:
  - Name: `font-size: 0.8125rem` (13px), `font-weight: 600`, `color: var(--color-ink)`.
  - Plan / Status: `font-size: 0.6875rem` (11px), `color: var(--color-muted)`, with an active emerald dot for online status.
- **State Feedback**:
  - Hover: `background: var(--color-paper-2); border-color: var(--color-rule);`
  - Active (`aria-expanded="true"`): `background: var(--color-paper-2); border-color: var(--color-accent);`
  - Chevron: Smooth CSS transition `transform: rotate(180deg)` when open.

### 2.2 Upward Popover Menu (`.sidebar-profile-menu`)
- **Positioning**:
  - Expanded Sidebar: `position: absolute; bottom: calc(100% + 8px); left: 0; right: 0; width: 100%;` (opens UPWARD, floating elegantly over the footer).
  - Collapsed Rail: `position: absolute; left: calc(100% + 10px); bottom: 0; width: 14.5rem;`
- **Surface & Elevation**:
  - Light mode: `background: var(--color-paper); border: 1px solid var(--color-rule); box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.06); border-radius: var(--radius-xl);`
  - Dark mode: `background: rgba(22, 25, 30, 0.96); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.08); box-shadow: 0 -12px 36px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05);`
- **Identity Header**:
  - Displays user avatar, bold display name, email address, and a pill badge (`Free Tier` or `Pro`).
  - Subtle divider line separating identity from navigation.
- **Action Items with SVG Icons**:
  - **My Profile**: User icon (`user`) $\rightarrow$ `/profile`
  - **Settings & Pace**: Sliders icon (`sliders`) $\rightarrow$ `/settings`
  - **Studio Activity**: Activity ledger icon (`inbox`) $\rightarrow$ `/inbox`
  - **My Roadmaps**: Roadmap compass icon (`compass`) $\rightarrow$ `/roadmaps`
  - Subtle divider line
  - **Sign out**: Exit door icon (`log-out`), danger styling (`var(--color-danger)` with `var(--color-danger-soft)` hover).
- **Micro-interactions & Accessibility**:
  - `role="menu"` and `role="menuitem"` attributes.
  - Hover background transition (`var(--dur-micro) var(--ease-out)`).
  - Keyboard navigation (Escape key dismissal, click outside).
  - Smooth popover fade-and-rise entrance animation (`animation: popoverRise 150ms cubic-bezier(0.16, 1, 0.3, 1)`).

## 3. Trade-offs & Verifications
- **Overflow Considerations**: Anchoring `bottom: calc(100% + 8px)` inside `.sidebar-profile-wrap` ensures it opens cleanly above the button within the sidebar's padding boundary.
- **Mobile Responsive Drawer**: In mobile drawer mode (`max-width: 48rem`), the drawer height is 100vh; opening upward stays safely within the visible drawer viewport.
