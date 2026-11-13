# CourseIt Responsive & Mobile UX Specification

**Document Version:** 1.0.0  
**Status:** Approved for Implementation  
**Audience:** Frontend Implementation (`@frontend-impl`), Design System (`@design-system`), QA / Visual Regression (`@qa-regression`), Final Verifier (`@final-verifier`), and Swarm Coordinator (`@coordinator`)  
**Target Viewports:**  
- **Desktop (Widescreen):** `1280px+`
- **Desktop / Laptop (Standard):** `1024px – 1279px`
- **Tablet (Portrait & Landscape):** `768px – 1023px`
- **Mobile Landscape / Phablet:** `480px – 767px`
- **Mobile Standard (Smartphones):** `375px – 479px`
- **Mobile Compact / Small (Base constraint):** `320px – 374px`

---

## 1. Executive Summary & Design Principles

CourseIt is an immersive, serene study sanctuary that transforms YouTube playlists and video lectures into structured daily study passes, personalized syllabi, AI study notes, and active recall quizzes. While desktop users enjoy wide dual-column workstations and panoramic landscapes, mobile and tablet learners must experience an equally exquisite, ergonomic, and distraction-free mobile web application.

### Core Objectives
1. **Zero Horizontal Scroll:** The application must strictly eliminate horizontal scrolling on all viewports down to `320px`. No element, grid column, fixed-width card, table, code snippet, or SVG illustration may expand past the viewport boundaries.
2. **Mobile Navigation Excellence:** Provide dedicated, accessible mobile navigation patterns for both the public marketing site and the authenticated workspace shell, transitioning from a static desktop sidebar into an ergonomic combination of a **Sticky Top Bar**, a **Fixed Bottom Navigation Bar (Thumb Zone)**, and a slide-over **Mobile App Drawer / Sheet**.
3. **Rigorous Touch Targets (>= 44x44px):** All interactive buttons, icon triggers, tabs, chips, form controls, and list rows must satisfy or exceed the WCAG 2.1 Success Criterion 2.5.5 (Target Size) requirement of **44 x 44 CSS pixels** on touchscreens.
4. **Ergonomic Learning Workspace:** Adapt the dense dual-column lesson player, video iframe, study notes, day syllabus outline, and quiz dialogs into a focused, swipeable, theater-grade mobile learning experience.

---

## 2. Responsive Breakpoint & Container Standard

### 2.1 Viewport Breakpoint Hierarchy

CourseIt utilizes a cohesive, tokenized rem-based breakpoint scale aligned with modern CSS architecture:

| Breakpoint Token | Min Width | Max Width | Target Devices / Form Factors | Primary Layout Paradigm |
|---|---|---|---|---|
| `--bp-sm` | `0` | `479px` (`29.9375rem`) | Compact & Standard Smartphones (iPhone SE, 13/14/15/16, Galaxy S-series, Pixel) | 1-column stacked flow, Bottom Nav + Mobile Drawer, 12-16px gutters, full-width cards |
| `--bp-md` | `480px` (`30rem`) | `767px` (`47.9375rem`) | Large Phones, Landscape Mobile, Foldables | 1-to-2 column adaptive flow, Bottom Nav + Drawer, 16-20px gutters |
| `--bp-lg` | `768px` (`48rem`) | `1023px` (`63.9375rem`) | Tablets (iPad Mini, iPad 10th Gen, Air), small portrait viewports | Collapsible Rail Sidebar (4.5rem) or Drawer, 2-column grids, 24px gutters |
| `--bp-xl` | `1024px` (`64rem`) | `1279px` (`79.9375rem`) | Small Laptops, iPad Pro landscape, browser half-screen | Standard Sidebar (14rem–16.5rem), 2-to-3 column grids, 32px gutters |
| `--bp-2xl` | `1280px` (`80rem`) | `∞` | Full Desktop monitors, High-DPI iMacs, Widescreens | Full Expanded Shell (16.5rem sidebar, 84rem max container, 72rem content) |

### 2.2 Container Padding & Gutter Standards

Container padding must scale proportionally to prevent "content squeezing" on narrow mobile viewports:

```css
/* Container & Workspace Page Standards */
:root {
  --page-gutter-mobile: var(--space-4);   /* 1rem / 16px */
  --page-gutter-compact: var(--space-3);  /* 0.75rem / 12px for <= 360px */
  --page-gutter-tablet: var(--space-6);   /* 1.5rem / 24px */
  --page-gutter-desktop: var(--space-8);  /* 2rem / 32px */
}

/* Base Mobile Container */
.container {
  width: calc(100% - (var(--page-gutter-mobile) * 2));
  max-width: var(--container);
  margin-inline: auto;
}

/* Workspace Inner Page */
.workspace-page {
  width: calc(100% - (var(--page-gutter-mobile) * 2));
  max-width: var(--content);
  margin-inline: auto;
  padding-block: var(--space-4) calc(var(--space-12) + env(safe-area-inset-bottom, 0px));
}

/* Ultra-compact screens (<= 360px) */
@media (max-width: 22.5rem) {
  .container,
  .workspace-page {
    width: calc(100% - (var(--page-gutter-compact) * 2));
  }
}

/* Tablet (768px+) */
@media (min-width: 48rem) {
  .container {
    width: min(calc(100% - (var(--page-gutter-tablet) * 2)), var(--container));
  }
  .workspace-page {
    width: min(calc(100% - (var(--page-gutter-tablet) * 2)), var(--content));
    padding-block: var(--space-6) var(--space-16);
  }
}

/* Desktop (1024px+) */
@media (min-width: 64rem) {
  .container {
    width: min(calc(100% - (var(--page-gutter-desktop) * 2)), var(--container));
  }
  .workspace-page {
    width: min(calc(100% - (var(--page-gutter-desktop) * 2)), var(--content));
    padding-block: var(--space-8) var(--space-16);
  }
}
```

### 2.3 Safe Area Inset Support

On modern mobile devices with edge-to-edge displays, home indicator bars, and camera cutouts (iPhone Dynamic Island / Notch, Android punch-holes), all fixed and sticky elements must declare safe area insets:

```css
/* Safe Area Variables */
:root {
  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
  --sal: env(safe-area-inset-left, 0px);
  --sar: env(safe-area-inset-right, 0px);
}

/* Body and Root protection */
body {
  padding-left: var(--sal);
  padding-right: var(--sar);
}
```

---

## 3. Elimination of Horizontal Scroll (Zero-Overflow Guarantee)

Horizontal scrolling on mobile breaks usability, confuses gestures, and degrades perceived quality. The following systematic rules are mandatory:

### 3.1 Structural Root Rules
1. **No Viewport Width Units on Full-Bleed Containers:** Never use `width: 100vw;`. On desktop and Android browsers with overlay scrollbars, `100vw` includes the scrollbar gutter, creating an artificial 15–17px horizontal overflow. Always use `width: 100%;` or `max-width: 100%;`.
2. **Global Overflow Containment:**
   ```css
   html, body {
     overflow-x: hidden;
     width: 100%;
     max-width: 100%;
     position: relative;
   }
   ```
3. **Mandatory `min-width: 0` on Grid and Flex Children:**
   In CSS Flexbox and Grid, the default `min-width` is `auto`. If a child element contains a long string, URL, or image, the flex/grid item will not shrink below the content size, blowing out the parent container.
   ```css
   /* Universal Flex/Grid Overflow Defense */
   .workspace-shell,
   .workspace-main,
   .tour-showcase-grid,
   .feature-grid,
   .course-grid,
   .community-grid,
   .lesson-workspace,
   .lesson-main-column,
   .inbox-card,
   .placement-result-grid,
   .roadmap-detail-grid {
     min-width: 0;
   }

   .workspace-main > *,
   .lesson-main-column > *,
   .course-card-body,
   .inbox-card > * {
     min-width: 0;
   }
   ```

### 3.2 Typography & Long String Wrapping
- All headings (`h1`, `h2`, `h3`, `h4`), paragraphs, captions, and links must specify:
  ```css
  overflow-wrap: anywhere;
  word-break: break-word;
  hyphens: auto;
  ```
- Unbroken URLs (such as YouTube playlist links, video URLs, and account IDs) must never force container expansion:
  ```css
  .url-text,
  .course-byline,
  .hero-preview-url,
  .sidebar-recent-title,
  .lesson-summary,
  .inbox-card-url {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }
  ```

### 3.3 Code Blocks and Markdown Preformatted Text
Code snippets in AI study notes or debug steps (`<pre><code>`) are a primary cause of horizontal page blowout:
```css
/* Markdown & Study Notes Code Containment */
.lesson-study-notes pre,
.markdown pre,
.inbox-step-details pre {
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  white-space: pre;
  word-wrap: normal;
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--text-xs);
  line-height: 1.5;
}

.lesson-study-notes code,
.markdown code {
  overflow-wrap: break-word;
  word-break: break-word;
}
```

### 3.4 Media, Video Iframe, and SVG Panorama Scaling
1. **Responsive Video Player:**
   The YouTube iframe player must maintain a strict 16:9 aspect ratio and never exceed the viewport:
   ```css
   .lesson-player {
     position: relative;
     width: 100%;
     aspect-ratio: 16 / 9;
     border-radius: var(--radius-xl);
     overflow: hidden;
     background: var(--color-ink);
   }

   .lesson-player iframe {
     position: absolute;
     inset: 0;
     width: 100%;
     height: 100%;
     border: 0;
   }

   /* Full-bleed theater mode on mobile (< 480px) */
   @media (max-width: 29.9375rem) {
     .lesson-player {
       border-radius: 0;
       margin-inline: calc(var(--page-gutter-mobile) * -1);
       width: calc(100% + (var(--page-gutter-mobile) * 2));
     }
   }
   ```
2. **Bespoke Alpine Landscape SVGs:**
   Illustrations in the Hero, Dashboard, Community, and Studio must scale smoothly and clip gracefully:
   ```css
   .hero-landscape-wrap,
   .community-landscape-wrap,
   .studio-landscape-wrap,
   .dashboard-banner-art {
     width: 100%;
     max-width: 100%;
     overflow: hidden;
     position: relative;
   }

   .hero-landscape-svg,
   .dashboard-banner-svg,
   .community-landscape-wrap svg,
   .studio-landscape-wrap svg {
     width: 100%;
     height: 100%;
     max-width: 100%;
     object-fit: cover;
     display: block;
   }

   @media (max-width: 48rem) {
     .hero-landscape-wrap { max-height: 14rem; }
     .community-landscape-wrap { height: 6rem; margin-bottom: -2rem; }
     .studio-landscape-wrap { height: 6.5rem; }
   }
   ```

### 3.5 Horizontal Scrolling Strips (Controlled & Intentional)
When horizontal scrolling is intentionally used (e.g. topic chips, day selector tabs, metric filters), it must be contained strictly to the component without expanding the page:
```css
.community-topic-strip,
.inbox-filter-bar,
.lesson-day-tabs,
.day-tabs,
.studio-inspiration-chips {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scroll-snap-type: x proximity;
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
  padding-bottom: var(--space-2);
  margin-inline: calc(var(--page-gutter-mobile) * -0.5);
  padding-inline: calc(var(--page-gutter-mobile) * 0.5);
}

.community-topic-strip::-webkit-scrollbar,
.inbox-filter-bar::-webkit-scrollbar,
.lesson-day-tabs::-webkit-scrollbar,
.day-tabs::-webkit-scrollbar,
.studio-inspiration-chips::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
```

---

## 4. Mobile Navigation & Drawer Architecture

The desktop application uses a 16.5rem left sidebar (`.app-sidebar`) and the public site uses a floating pill header (`.site-header.floating-pill-header`). On screens below `768px` (`48rem`), this desktop layout breaks. We define two coordinated mobile navigation subsystems:

```
┌──────────────────────────────────────────────────────────┐
│  CourseIt Mobile Navigation Architecture (< 768px)       │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  [Top Mobile Header]                                     │
│  ├── Brand Logo (CourseIt)                               │
│  ├── Action / Theme Switcher                             │
│  └── Hamburger / Avatar Menu Trigger (Drawer Opener)     │
│                                                          │
│  [View Content Area]                                     │
│  └── Active Page (Scrollable, full width, min-width: 0)  │
│                                                          │
│  [Fixed Mobile Bottom Navigation Bar] (Thumb Zone)       │
│  ├── 📅 Today (/dashboard)                               │
│  ├── 📚 Courses (/my-courses)                            │
│  ├── ➕ New (+ Course Build modal trigger)               │
│  ├── 🗺️ Roadmaps (/roadmaps)                             │
│  └── 📬 Inbox (/inbox)                                   │
│                                                          │
│  [Slide-Over Mobile App Drawer] (On Menu Trigger)        │
│  ├── User Profile & Plan Status                          │
│  ├── Recents List with Progress %                        │
│  ├── Hours Capacity Meter                                │
│  ├── Explore: Community (/community)                     │
│  ├── Settings (/settings)                                │
│  └── Sign Out                                            │
└──────────────────────────────────────────────────────────┘
```

### 4.1 Public / Marketing Navigation Header (< 768px)

On the public landing page and marketing routes (`/`, `/pricing`, `/about`):
1. **Floating Pill Adaptation:**
   - Width expands to `calc(100% - var(--space-4))`.
   - Top margin reduces to `var(--space-2)`.
   - Padding adjusts to `0.4rem var(--space-3)`.
2. **Mobile Hamburger Menu Button:**
   - When screen width is `< 768px`, desktop `.main-nav` is hidden (`display: none`).
   - A dedicated mobile menu toggle button is displayed:
     ```html
     <button class="mobile-nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav-drawer" aria-label="Open navigation menu">
       <svg class="hamburger-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
         <line x1="3" y1="6" x2="21" y2="6"/>
         <line x1="3" y1="12" x2="21" y2="12"/>
         <line x1="3" y1="18" x2="21" y2="18"/>
       </svg>
     </button>
     ```
3. **Marketing Mobile Drawer / Dropdown Sheet:**
   - Opens smoothly with `transform: translateY(0)` and `opacity: 1` over an overlay backdrop (`backdrop-filter: blur(8px)`).
   - Contains all navigation links: **Features**, **Courses**, **How it works**, **Pricing**, **About**, and primary CTA ("Start learning").
   - Touch targets for each link: `min-height: 3rem; font-size: var(--text-md); display: flex; align-items: center;`.
   - Accessible keyboard trap: `Escape` key closes the menu; backdrop click closes; focus returns to the hamburger trigger.

### 4.2 Authenticated Workspace Navigation (< 768px)

In authenticated states (`/dashboard`, `/courses/:slug`, `/new`, `/inbox`, `/community`, `/roadmaps`, `/settings`):

#### 4.2.1 Sticky Top Mobile Bar
```css
.mobile-top-bar {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  height: 3.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-4);
  background: var(--color-glass);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--color-rule);
}
```
- **Left:** Brand logo and mark (`CourseIt`).
- **Right:** Quick theme switcher (`.theme-toggle`), active notification beacon (`/inbox` count), and User Profile trigger avatar button.

#### 4.2.2 Fixed Mobile Bottom Navigation Bar (Primary Destinations)
The bottom bar sits in the user's natural mobile thumb zone for one-handed operation:
```css
.mobile-bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: var(--z-sticky);
  height: calc(3.75rem + var(--sab));
  padding-bottom: var(--sab);
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  background: var(--color-glass);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-top: 1px solid var(--color-rule);
  box-shadow: 0 -2px 12px var(--color-shadow);
}

.mobile-bottom-nav-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  height: 100%;
  color: var(--color-muted);
  text-decoration: none;
  font-size: 0.65rem;
  font-weight: 600;
  transition: color var(--dur-micro) var(--ease-out);
}

.mobile-bottom-nav-link svg {
  width: 1.35rem;
  height: 1.35rem;
}

.mobile-bottom-nav-link.is-active {
  color: var(--color-accent);
}

/* Center Action Pill (+ New Course) */
.mobile-bottom-nav-new {
  display: flex;
  align-items: center;
  justify-content: center;
}
.mobile-bottom-nav-new-btn {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  background: var(--color-accent);
  color: var(--color-accent-ink);
  display: grid;
  place-items: center;
  font-size: 1.5rem;
  box-shadow: 0 4px 12px var(--color-shadow);
  border: 0;
  margin-bottom: 0.5rem;
}
```

#### 4.2.3 Slide-Over Mobile Drawer
When the user taps their profile avatar or menu button on the top bar:
```css
.mobile-drawer {
  position: fixed;
  inset: 0 auto 0 0;
  width: min(85vw, 20rem);
  height: 100%;
  z-index: var(--z-modal);
  background: var(--color-paper);
  border-right: 1px solid var(--color-rule);
  box-shadow: 4px 0 24px var(--color-shadow-raised);
  transform: translateX(-100%);
  transition: transform var(--dur-short) var(--ease-out);
  display: flex;
  flex-direction: column;
  padding: var(--space-5) var(--space-4) calc(var(--space-6) + var(--sab));
  overflow-y: auto;
}

.mobile-drawer.is-open {
  transform: translateX(0);
}

.mobile-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: calc(var(--z-modal) - 1);
  background: var(--color-overlay);
  backdrop-filter: blur(4px);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--dur-short) var(--ease-out);
}

.mobile-drawer-backdrop.is-open {
  opacity: 1;
  pointer-events: auto;
}
```
**Drawer Content Elements:**
1. **User Identity Header:** Avatar initial, user name, account tier ("Free Plan"), and quick close `×` button.
2. **Hours Capacity Card:** Re-houses `.sidebar-hours-card` (e.g. "5h / 5h left", capacity progress track, renewal date).
3. **Recents Section:** List of enrolled/active courses with thumbnail and % complete badge.
4. **Secondary Destinations:** Notes (`/notes`), Community (`/community`), Settings & Profile (`/settings`).
5. **Sign Out Action:** Accessible full-width logout button.

#### 4.2.4 Tablet (768px – 1023px) Collapsed Rail Mode
On tablet viewports, the bottom navigation bar is hidden. Instead, `.workspace-shell.is-collapsed` activates by default:
- Sidebar width: `4.5rem` (`72px`).
- Collapsed icons for Today, Courses, Roadmaps, Notes, Inbox, and Community.
- Profile avatar menu at the bottom opens upward popover.
- Provides wide, unobstructed canvas for course syllabus and lesson workstation.

---

## 5. Touch Targets & Ergonomic Standards (>= 44x44px)

In compliance with WCAG 2.1 Success Criterion 2.5.5 (Target Size) and Apple/Android Human Interface Guidelines, all interactive components on touch viewports (`<= 1024px`) must meet or exceed **44 x 44 CSS pixels** of tappable area.

```
┌────────────────────────────────────────────────────────┐
│  Touch Target Standard: Minimum 44 x 44 CSS Pixels     │
│                                                        │
│   ┌──────────────────────────────────────────────┐     │
│   │           Visual Component (e.g. 36px)       │     │
│   │   ┌──────────────────────────────────────┐   │     │
│   │   │     Button / Chip / Icon Content     │   │     │
│   │   └──────────────────────────────────────┘   │     │
│   │                                              │     │
│   └──────────────────────────────────────────────┘     │
│   ▲                                                    │
│   └── Touch Hit Area (Expanded via padding / ::before) │
│       >= 44px Height & >= 44px Width                   │
└────────────────────────────────────────────────────────┘
```

### 5.1 Component Touch Target Audit & Specifications

| Component Class | Desktop Visual Size | Mobile Hit Area Rule | CSS Implementation Standard |
|---|---|---|---|
| **Primary/Secondary Buttons** (`.button`) | `min-height: 2.75rem` (44px) | `min-height: 2.75rem` (44px) | Sized natively at 44px. Padding: `.55rem 1.25rem`. |
| **Compact Buttons** (`.button-small`) | `min-height: 2.25rem` (36px) | `min-height: 2.75rem` (44px) | `@media (max-width: 48rem) { .button-small { min-height: 2.75rem; padding: .5rem 1rem; } }` |
| **Icon Buttons** (`.icon-button`) | `2.75rem x 2.75rem` (44px) | `min-width: 2.75rem; min-height: 2.75rem;` | Natively 44x44px. |
| **Theme Toggle** (`.theme-toggle`) | `2.5rem x 2.5rem` (40px) | `min-width: 2.75rem; min-height: 2.75rem;` (44px) | `.theme-toggle { width: 2.75rem; height: 2.75rem; }` |
| **Roadmap Controls** (`.roadmap-icon-button`, `.roadmap-remove-course`) | `1.75rem – 2rem` (28–32px) **[CRITICAL FIX]** | `min-width: 2.75rem; min-height: 2.75rem;` (44px) | On touch: Increase button container to 44x44px or expand hit area with `::before` pseudo-element. |
| **Lesson Step Navigation** (`.lesson-step-nav a/span`) | `2.25rem x 2.25rem` (36px) **[CRITICAL FIX]** | `2.75rem x 2.75rem` (44x44px) | `.lesson-step-nav a, .lesson-step-nav span { width: 2.75rem; height: 2.75rem; }` |
| **Modal / Dialog Close** (`.quiz-close`) | `2.25rem x 2.25rem` (36px) | `2.75rem x 2.75rem` (44x44px) | `.quiz-close { width: 2.75rem; height: 2.75rem; }` |
| **Sidebar Collapse Trigger** (`.sidebar-collapse`) | `2rem x 2rem` (32px) | `2.75rem x 2.75rem` (44x44px) | `.sidebar-collapse { width: 2.75rem; height: 2.75rem; }` |
| **Pace Control Buttons** (`.pace-button`) | `min-height: 2.25rem; min-width: 2.5rem;` | `min-height: 2.75rem; min-width: 2.75rem;` (44x44px) | `.pace-button { min-height: 2.75rem; min-width: 2.75rem; padding: .5rem .85rem; }` |
| **Segmented Switch Tabs** (`.segment`) | `min-height: 2.25rem` (36px) | `min-height: 2.75rem` (44px) | `.segment { min-height: 2.75rem; padding: .5rem 1rem; }` |
| **Topic & Inspiration Chips** (`.community-topic-chip`, `.inspiration-chip`) | `padding: .35rem .75rem` (~26px height) **[CRITICAL FIX]** | `min-height: 2.75rem` (44px) or expanded touch margins | `padding: .55rem 1rem; min-height: 2.75rem; display: inline-flex; align-items: center;` |
| **Day Tabs** (`.day-tab`, `.lesson-day-tab`) | `min-height: 2.25rem` (36px) | `min-height: 2.75rem` (44px) | `.day-tab, .lesson-day-tab { min-height: 2.75rem; padding: .45rem 1rem; }` |
| **Toggle Switches** (`.autoplay-control`, `.placement-toggle-switch`) | Visual switch 2.25rem x 1.25rem | Wrapper `min-height: 2.75rem` (44px) | Full parent label is clickable with `min-height: 2.75rem; display: flex; align-items: center;` |
| **Quiz Radio Options** (`.quiz-option`) | Single-line flex row | `min-height: 3.25rem` (52px) | Padding `.85rem 1.15rem; gap: var(--space-3);` |
| **Placement Diagnostic Options** (`.placement-answer`) | `padding: .7rem 1rem` | `min-height: 3.5rem` (56px) | Full-width tap card, large letter badge, comfortable thumb spacing. |
| **Form Inputs & Selects** (`input`, `select`, `textarea`) | `padding: .55rem` | `min-height: 2.75rem` (44px) | Minimum 16px (`1rem`) font size to prevent iOS Safari auto-zoom! |

### 5.2 iOS Auto-Zoom Prevention Standard
On iOS devices, if any form input has a computed font size less than `16px` (`1rem`), Mobile Safari will automatically zoom the viewport on focus, breaking responsive alignment and causing horizontal overflow.
**Mandatory Rule:**
```css
@media (max-width: 48rem) {
  input[type="text"],
  input[type="url"],
  input[type="number"],
  input[type="email"],
  input[type="search"],
  select,
  textarea {
    font-size: 1rem !important; /* Minimum 16px to prevent iOS auto-zoom */
    min-height: 2.75rem;
  }
}
```

---

## 6. Screen-by-Screen Mobile Adaptations

### 6.1 Landing Page (`/`)

#### Desktop (1280px+)
- Translucent floating pill header centered at 64rem.
- Grand hero with 28rem mountain panorama and floating browser preview frame.
- 2-column Tour Showcase grid (Strike-time card vs Video mock + Quiz snippet).
- 3-column Course Catalog grid.
- 3-column Feature steps.
- 4-column footer.

#### Tablet (768px – 1023px)
- Hero landscape height adjusts to 18rem.
- Tour Showcase collapses into single-column vertical flow.
- Course Catalog transitions to 2-column grid (`repeat(2, minmax(0, 1fr))`).
- Footer condenses to 2-column grid.

#### Mobile (320px – 479px)
- **Header:** Sticky full-width floating bar (`width: calc(100% - var(--space-4))`), hamburger button opens mobile sheet.
- **Hero:**
  - Headline uses fluid typography: `font-size: clamp(2rem, 7.5vw, 2.75rem);`.
  - Action buttons (`Start learning` / `Paste a link`) stack vertically with `width: 100%`.
  - Mountain illustration height scales to `10rem`. The browser preview chip is simplified to a single line badge without overlapping preview frames.
- **Tour Showcase Section:**
  - 1-column stack. Strike time (`6h 02m`) and fast personalized time (`2h 40m`) stack cleanly without line breaks.
  - Video and Quiz showcase cards take 100% width with 16px internal padding.
  - Pace control selector (`30 / 60 / 90 / 120` min/day) becomes a horizontal segmented pill group with 44px tap targets.
- **Curated Catalog:**
  - 1-column course cards. Thumbnails maintain 16:9 aspect ratio (`aspect-ratio: 16 / 9`).
  - Card title, lesson count, duration, and creator metadata align comfortably without text clipping.
- **How It Works Steps:**
  - 1-column card stack with clear `01`, `02`, `03` step numbers.
- **Footer:**
  - 1-column accordion or vertically stacked link columns. All legal and product links maintain `min-height: 2.75rem` tap targets.

---

### 6.2 Application Dashboard (`/dashboard`)

```
┌────────────────────────────────────────────────────────┐
│  Dashboard Mobile Layout (< 480px)                     │
├────────────────────────────────────────────────────────┤
│  [Sticky Mobile Top Bar]                               │
│                                                        │
│  [Scenic Alpine Hero Banner]                           │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Frosted Glass Active Course Card                │  │
│  │  • Date & Greeting                               │  │
│  │  • "Continue Lesson 3" (44px Primary CTA)        │  │
│  │  • Course Title (Ellipsis truncated)             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  [Ticket Stat Strip: 2x2 Grid or Swipe Carousel]       │
│  ┌───────────────────────┬──────────────────────────┐  │
│  │  🔥 5 DAYS (Streak)   │  ⚡ 12 LESSONS (Week)    │  │
│  ├───────────────────────┼──────────────────────────┤  │
│  │  🎯 94% (Quiz Score)  │  ⏱️ 3h 20m (Watched)     │  │
│  └───────────────────────┴──────────────────────────┘  │
│                                                        │
│  [Quick Build URL Form]                                │
│  ┌──────────────────────────────────────────────────┐  │
│  │  [Input: YouTube URL..........................]  │  │
│  │  [Button: Build My Course (100% Width)]          │  │
│  │  [v Optional Course Setup Accordion]             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  [Enrolled Courses Shelf (1-Column Cards)]             │
│  ┌──────────────────────────────────────────────────┐  │
│  │  [16:9 Image] Course Title                       │  │
│  │  [████████░░░░] 60% Complete                     │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  [Fixed Mobile Bottom Navigation Bar]                  │
└────────────────────────────────────────────────────────┘
```

#### Detailed Dashboard Adaptations:
1. **Frosted Glass Hero Banner:**
   - Desktop uses fixed `min-height: 18rem` with absolute positioning.
   - On mobile, hero banner height becomes `auto` with `min-height: 14rem`.
   - The frosted glass card (`.dashboard-active-glass`) expands to `width: 100%` with `padding: var(--space-4); margin: var(--space-2);`.
   - Direct resume button ("Resume Lesson 3") is prominent and spans full width or auto-flex with minimum 44px height.
2. **Perforated Ticket Stat Strip (Refined Mobile Strategy):**
   - *Current bug:* Stacking 4 tickets vertically eats `40rem` (640px) of vertical space!
   - *Mobile Standard:* Display as an ultra-compact **2x2 Grid** on screens `>= 360px`, or a **Horizontal Swipe Carousel with CSS Scroll Snap** on screens `< 360px`:
     ```css
     @media (max-width: 48rem) {
       .ticket-stat-strip {
         display: grid;
         grid-template-columns: repeat(2, minmax(0, 1fr));
         gap: var(--space-2);
         margin-top: var(--space-4);
       }
       .ticket-card {
         min-height: 7.5rem;
         padding: var(--space-3) var(--space-4);
       }
       .ticket-card strong {
         font-size: clamp(1.8rem, 5vw, 2.4rem);
       }
     }
     ```
3. **URL Input & Fast Course Builder Form:**
   - Desktop wraps `<input>` and `<button>` into a single pill capsule (`.build-input-wrap`).
   - On mobile (`< 480px`), this capsule breaks:
     ```css
     @media (max-width: 29.9375rem) {
       .build-input-wrap {
         flex-direction: column;
         border-radius: var(--radius-xl);
         padding: var(--space-2);
         background: var(--color-white);
       }
       .build-input-wrap input {
         width: 100%;
         min-height: 2.75rem;
         padding: var(--space-2) var(--space-3);
       }
       .build-input-wrap .button {
         width: 100%;
         min-height: 2.75rem;
         margin-top: var(--space-2);
       }
     }
     ```
   - Optional course setup fields (`#build-title`, `#build-creator`, `#build-pace`, `#build-placement`) stack into a single column.
4. **My Courses Shelf:**
   - Course cards display in a clean 1-column stack.
   - Progress bar, completed lesson count (`3 of 10 lessons completed`), and percentage badge display prominently.

---

### 6.3 Course Overview & Syllabus Page (`/courses/:slug`)

#### Header & Hero Information:
- On desktop, `.course-heading` uses a 3-column layout (`14rem minmax(0, 1fr) auto`).
- On mobile (`< 768px`):
  - Collapses into a clean 1-column vertical stack.
  - Course Cover Art: Full-width container with maximum width of `18rem`, maintaining 16:9 ratio.
  - Course Title: Scales using `font-size: clamp(1.6rem, 5vw, 2.2rem);`.
  - Creator byline and meta chips (Duration, Lesson count, Visibility badge) wrap cleanly with `gap: var(--space-2)`.
  - Primary CTA ("Start Day 1" or "Resume Course") becomes a sticky full-width button.
  - 3-dots course actions menu popover aligns to the right side of the screen with `max-width: calc(100vw - 2rem)`.

#### Placement Test Banner Card:
- On desktop: horizontal banner card.
- On mobile: stacks text on top, action button on bottom (`flex-direction: column; align-items: stretch; gap: var(--space-3);`).

#### Curriculum Syllabus List & Lesson Rows:
- Day Tabs: Horizontally scrollable strip (`overflow-x: auto; -webkit-overflow-scrolling: touch;`). Active day pill is highlighted in forest olive.
- Lesson Row (`.lesson-row`):
  - On desktop: `grid-template-columns: 2.75rem minmax(0, 1fr) auto 2.5rem;`
  - On mobile (`< 480px`):
    - Simplify to: `grid-template-columns: 2.25rem minmax(0, 1fr) auto;`
    - Lesson number badge: `2.25rem` circle.
    - Title & Summary: Stacked in center column with `overflow-wrap: anywhere`.
    - Meta & Duration: Pinned on right.
    - Hide secondary ornamental play button (`.lesson-play { display: none; }`); the entire row is a clickable `<a>` link with a minimum height of `4rem` (64px).

---

### 6.4 Lesson Learning Workspace (`/courses/:slug/:lessonNum`)

The lesson study workspace is the core learning surface of CourseIt. It must be exceptionally refined on mobile:

```
┌────────────────────────────────────────────────────────┐
│  Mobile Lesson Player Workspace (< 480px)              │
├────────────────────────────────────────────────────────┤
│  [Sticky Lesson Top Bar: Back | Prev/Next | Done ✓]    │
│                                                        │
│  [16:9 Video Player (Full-Bleed Theater Mode)]         │
│  ┌──────────────────────────────────────────────────┐  │
│  │                                                  │  │
│  │                YouTube Embed                     │  │
│  │                                                  │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  [Autoplay Switch: Auto-advance to Next Lesson]        │
│                                                        │
│  [Lesson Meta: Lesson 3 · 12:45 · Title]               │
│  [Activity Badges: Video Watched ✓ | Quiz Ready 🎯]     │
│                                                        │
│  [Workspace Segmented View Tabs]                       │
│  ┌──────────────┬──────────────┬──────────┬─────────┐  │
│  │  Study Notes │   My Notes   │ Syllabus │  Quiz   │  │
│  └──────────────┴──────────────┴──────────┴─────────┘  │
│                                                        │
│  [Active Tab Content Panel]                            │
│  • When "Study Notes": Nemotron AI Markdown content    │
│  • When "My Notes": Timestamped notes list & composer  │
│  • When "Syllabus": Full day curriculum outline        │
│  • When "Quiz": Launch modal or inline quiz questions  │
│                                                        │
│  [Fixed Mobile Bottom Navigation Bar]                  │
└────────────────────────────────────────────────────────┘
```

#### Detailed Workspace Adaptations:
1. **Top Bar:**
   - Sticky header with back link to course overview (`← Course Title` truncated with ellipsis).
   - Right side: Quick "Mark as Completed" button (compact tick pill) and previous/next chevron buttons (`2.75rem x 2.75rem` / 44x44px hit targets).
2. **Video Player Theater Mode:**
   - Negative margin breakout (`margin-inline: -1rem; width: calc(100% + 2rem);`) allows the video to span edge-to-edge on mobile phones, maximizing video viewing real estate.
   - Preserves 16:9 aspect ratio.
3. **Autoplay Next Lesson Toggle:**
   - Full-width touch-friendly pill control with clear label and smooth animated toggle switch.
4. **Mobile Workspace Navigation Tabs:**
   - *Crucial UX Solution:* On desktop, syllabus and study tools are fixed in a right sidebar (`.lesson-course-sidebar`). On mobile, simply stacking the sidebar below the video and below long study notes buries the syllabus and quiz under 5 screens of scrolling!
   - *Solution:* Provide a 4-tab mobile switcher directly below the lesson metadata:
     1. 📝 **Study Notes** (Nemotron AI notes)
     2. ✏️ **My Notes** (Personal timestamped notes + composer)
     3. 📋 **Syllabus** (Full day outline with instant lesson switching)
     4. 🎯 **Quiz & Tools** (Interactive knowledge check & flashcards)
   - Learners can seamlessly jump between taking notes, checking the syllabus, and running the quiz without losing their video position!
5. **My Notes Composer on Mobile:**
   - Note timestamp input and "Use current time" button stack or sit in an inline flex group.
   - Textarea expands with `min-height: 5rem; font-size: 1rem;` to prevent zoom.
   - Save note button: Full width, 44px height.
   - Saved notes list: Delete button has `2.75rem x 2.75rem` hit area.
6. **Quiz Dialog Mobile Behavior:**
   - On screens `< 640px`, `.lesson-quiz-dialog` transforms from a floating centered modal into an accessible **Full-Screen / Bottom-Sheet Modal**:
     ```css
     @media (max-width: 40rem) {
       .lesson-quiz-dialog {
         width: 100%;
         max-width: 100vw;
         height: 100%;
         max-height: 100vh;
         border-radius: 0;
         padding: var(--space-4) var(--space-4) calc(var(--space-8) + var(--sab));
         margin: 0;
       }
       .quiz-option {
         min-height: 3.5rem;
         padding: var(--space-3) var(--space-4);
       }
       .quiz-submit-btn {
         width: 100%;
         min-height: 3rem;
         position: sticky;
         bottom: 0;
         z-index: 2;
         box-shadow: 0 -4px 16px var(--color-shadow-raised);
       }
     }
     ```

---

### 6.5 Course Generation Studio (`/new`)

1. **Landscape Canopy:**
   - Scales from `10rem` desktop down to `5rem` mobile.
2. **Hero Card:**
   - Padding reduces from `var(--space-8)` to `var(--space-4)`.
   - Title: `font-size: clamp(1.75rem, 5vw, 2.4rem);`.
3. **URL Input & Options:**
   - Input field and "Build my course" button stack vertically.
   - Inspiration Chips: Single-row horizontal scroll with edge fade effect. Each chip has `min-height: 2.75rem` (44px) tap target.
4. **Three Pillars Grid (`.studio-pillars-grid`):**
   - 3-column desktop grid collapses to 1-column stack.
   - Each pillar card features clear icon, title, and concise explanation.
5. **Trust Strip (`.studio-trust-strip`):**
   - Stacks vertically into 3 clean credential pills.
6. **Build Steps Live Ledger:**
   - Displays real-time progress steps (`1/4 Analyzing playlist`, `2/4 Fetching transcripts`, etc.) in a mobile-optimized card with animated spinner and retry actions.

---

### 6.6 Build Activity Ledger (`/inbox`)

1. **Metric Strip (`.inbox-metric-strip`):**
   - On desktop: flex row of metric pills.
   - On mobile: horizontal scrollable strip or 2x2 grid (`Active: 1`, `Completed: 8`, `Failed: 0`, `Total: 9`).
2. **Filter Tabs (`.inbox-filter-bar`):**
   - Single-row horizontal scrollable strip (`All`, `Active`, `Completed`, `Failed`). Active tab has forest olive indicator.
3. **Build Cards (`.inbox-card`):**
   - Top row wraps cleanly: Course title on left, status beacon and badge on right.
   - Progress bar: Full width, 8px track with smooth transition.
   - Step Details Accordion: Expands inline; logs and error messages are wrapped in `<pre>` with `overflow-x: auto;`.
   - Card Actions: Action buttons ("Open course", "Retry build", "Delete") stack vertically or display as a 2-button grid with 44px tap targets.

---

### 6.7 Community Catalog & Roadmaps (`/community`)

1. **Search & Filter Toolbar:**
   - Search input takes 100% width.
   - Sort dropdown and filter selectors stack cleanly below the search bar.
2. **Topic Strip Chips:**
   - Single-row horizontal scroll with `-webkit-overflow-scrolling: touch;`.
   - Each topic chip has 44px hit target area and smooth pill active state.
3. **Community Cards Grid:**
   - Desktop (3-column) → Tablet (2-column) → Mobile (1-column).
   - Card Ticket Stub Footer (physical punch notches, creator name, lesson count, "Enroll" button): The button expands to full width on narrow screens (< 360px).

---

### 6.8 Roadmap Index & Stage Editor (`/roadmaps`, `/roadmaps/:id`)

1. **Roadmap Creation Form:**
   - Input and "Create Roadmap" button stack vertically on screens `< 480px`.
2. **Roadmap Cards List:**
   - Card header, stage counts, and enrollment status badge stack cleanly.
3. **Stage Editor & Learning Journey Timeline:**
   - Stages display in a vertical connected timeline.
   - Course items within each stage have full-width tap area.
   - Delete/Remove icon button (`.roadmap-remove-course`) is upgraded to a minimum 44x44px touch target.
   - Drag-and-drop handles on mobile are accompanied by accessible "Move Up" / "Move Down" tap buttons.

---

### 6.9 Settings & Account Management (`/settings`)

1. **Daily Pace Preferences:**
   - Pace buttons (`30`, `60`, `90`, `120` min/day) display as a 2x2 grid of prominent 48px buttons.
2. **Account Information Card:**
   - Display name, email, plan tier, and data export buttons stack cleanly.
3. **Danger Zone & Account Deletion:**
   - Full-width destructive button with confirmation modal. Modal is optimized for mobile bottom-sheet dismissal.

---

### 6.10 Placement Diagnostic Test (`/build/:slug/test`)

1. **Top Bar & Progress:**
   - Topbar displays current question counter (`Question 3 of 8`), course title truncated, and "Skip test" button (44px target).
   - Segmented progress bar spans 100% width with 4px height.
2. **Question Card (`.placement-question-wrap`):**
   - Padding adjusts to `var(--space-4)`.
   - Question text: `font-size: clamp(1.25rem, 4.5vw, 1.6rem);`.
3. **Answer Option Cards (`.placement-answer`):**
   - Full-width cards with minimum 52px height.
   - Left circle with letter (`A`, `B`, `C`, `D`) is `2.25rem` circle with crisp contrast.
   - Selected state: Forest olive border, light olive background, clear tick mark.
4. **Footer Actions:**
   - "Next question" / "Complete test" button: 100% width button, pinned to the bottom on mobile for effortless thumb reach.

---

### 6.11 Authentication (`/login`)

1. **Stage & Centering:**
   - Stage padding reduces to `var(--space-4)`.
   - Auth card takes `width: 100%; max-width: 26rem; padding: var(--space-6) var(--space-4);`.
2. **Provider Buttons:**
   - Google, GitHub, and X sign-in buttons: `min-height: 3rem` (48px) each, full width.
   - Demo account button: Full width, 48px height.
3. **Legal Disclaimer:**
   - Terms and Privacy links wrap comfortably with generous tap padding.

---

## 7. Modal, Dialog, Popover, & Toast Responsive Standards

### 7.1 Dialogs & Modals (`<dialog>`)
- **Desktop (640px+):** Centered floating dialogs (`width: min(100% - var(--space-8), 35rem); border-radius: var(--radius-2xl);`).
- **Mobile (< 640px):**
  - Transform into **Bottom Sheets** or **Full-Screen Views**:
    ```css
    @media (max-width: 40rem) {
      dialog {
        width: 100% !important;
        max-width: 100vw !important;
        margin-bottom: 0 !important;
        border-radius: var(--radius-2xl) var(--radius-2xl) 0 0 !important;
        padding: var(--space-5) var(--space-4) calc(var(--space-6) + var(--sab)) !important;
        position: fixed !important;
        bottom: 0 !important;
        top: auto !important;
        max-height: 90vh !important;
        overflow-y: auto !important;
      }
    }
    ```
  - Background overlay: `backdrop-filter: blur(8px); background: var(--color-overlay);`.
  - Body scroll locking: Set `document.body.style.overflow = 'hidden'` when open to eliminate double scrollbars.

### 7.2 Popovers & Dropdown Menus
- On desktop, `.menu-popover` and `.sidebar-profile-menu` use absolute positioning.
- On mobile:
  - Menu popovers must check bounding rects to prevent overflowing the right or bottom edge:
    ```css
    @media (max-width: 48rem) {
      .menu-popover {
        right: 0;
        left: auto;
        min-width: 12rem;
        max-width: calc(100vw - 2rem);
      }
    }
    ```

### 7.3 Toast Notifications
- On desktop: Positioned fixed at bottom-right (`bottom: var(--space-6); right: var(--space-6);`).
- On mobile: Positioned fixed at bottom-center or top-center:
  ```css
  @media (max-width: 48rem) {
    .toast {
      bottom: calc(4.5rem + var(--sab)); /* Clear the bottom navigation bar */
      left: var(--space-4);
      right: var(--space-4);
      margin-inline: auto;
      text-align: center;
      max-width: 24rem;
      border-radius: var(--radius-pill);
    }
  }
  ```

---

## 8. Implementation Code Architecture for `@frontend-impl`

To enable clean, rapid implementation by `@frontend-impl`, the responsive rules are grouped into explicit CSS extensions and media query blocks:

### 8.1 Token Additions (`public/tokens.css`)

```css
/* Responsive Viewport & Touch Tokens */
:root {
  --touch-target-min: 2.75rem; /* 44px */
  --touch-target-dense: 2.5rem; /* 40px */
  --header-height-mobile: 3.5rem;
  --bottom-nav-height: 3.75rem;

  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
  --sal: env(safe-area-inset-left, 0px);
  --sar: env(safe-area-inset-right, 0px);
}
```

### 8.2 Global Reset & Hygiene (`public/styles.css`)

```css
/* Universal Responsive Defenses */
html, body {
  overflow-x: hidden;
  width: 100%;
  max-width: 100%;
  -webkit-text-size-adjust: 100%;
}

*, *::before, *::after {
  box-sizing: border-box;
}

img, svg, video, iframe {
  max-width: 100%;
  height: auto;
}

/* Touch Expansion Utility */
.touch-target {
  position: relative;
  min-height: var(--touch-target-min);
  min-width: var(--touch-target-min);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
```

### 8.3 Mobile Breakpoint Ruleset (`@media (max-width: 48rem)`)

```css
@media (max-width: 48rem) {
  /* Layout Shell */
  .workspace-shell,
  .workspace-shell.is-collapsed {
    display: block;
    min-height: 100vh;
  }

  /* Desktop sidebar turns into hidden drawer base */
  .app-sidebar {
    display: none; /* Managed by mobile-drawer component */
  }

  /* Page container padding adjustments */
  .workspace-page {
    width: calc(100% - var(--space-6));
    padding-block: var(--space-4) calc(var(--bottom-nav-height) + var(--space-8) + var(--sab));
  }

  /* Universal input zoom fix */
  input, select, textarea {
    font-size: 1rem !important;
    min-height: var(--touch-target-min);
  }

  /* Button touch target normalization */
  .button-small {
    min-height: var(--touch-target-min);
    padding: var(--space-2) var(--space-4);
  }

  .icon-button,
  .theme-toggle,
  .sidebar-collapse,
  .quiz-close,
  .roadmap-icon-button {
    min-width: var(--touch-target-min);
    min-height: var(--touch-target-min);
  }

  /* Card and grid reflow */
  .tour-showcase-grid,
  .placement-result-grid,
  .build-ready-grid,
  .roadmap-detail-grid,
  .lesson-workspace {
    grid-template-columns: minmax(0, 1fr) !important;
  }

  .feature-grid,
  .steps-list,
  .course-grid,
  .community-grid {
    grid-template-columns: minmax(0, 1fr) !important;
  }

  /* Ticket cards 2x2 grid */
  .ticket-stat-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: var(--space-2);
  }

  /* Dialogs as bottom sheets */
  dialog {
    width: 100% !important;
    max-width: 100vw !important;
    border-radius: var(--radius-2xl) var(--radius-2xl) 0 0 !important;
    bottom: 0 !important;
    top: auto !important;
    margin: 0 !important;
  }
}
```

### 8.4 Ultra-Compact Phone Ruleset (`@media (max-width: 29.9375rem)`)

```css
@media (max-width: 29.9375rem) {
  .workspace-page {
    width: calc(100% - var(--space-4));
  }

  /* Hero adjustments */
  .hero {
    padding: var(--space-6) var(--space-3) 0;
    border-radius: var(--radius-xl);
  }
  .hero h1 {
    font-size: clamp(1.85rem, 8vw, 2.5rem);
  }

  /* Stacking form inputs */
  .build-input-wrap,
  .roadmap-form,
  .roadmap-add-course-form {
    flex-direction: column;
    align-items: stretch;
    border-radius: var(--radius-xl);
  }

  .build-input-wrap .button,
  .roadmap-form button,
  .roadmap-add-course-form button {
    width: 100%;
    min-height: var(--touch-target-min);
  }

  /* Full-bleed theater video player */
  .lesson-player {
    border-radius: 0;
    margin-inline: -0.5rem;
    width: calc(100% + 1rem);
  }

  /* Lesson Outline Rows */
  .lesson-outline-row {
    grid-template-columns: 1.5rem 3.5rem minmax(0, 1fr) 1.5rem;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-1);
  }
}
```

---

## 9. QA & Device Verification Matrix

Before shipping, the implementation must pass verification against this matrix across Chrome DevTools responsive emulation and physical devices:

| Device Profile | Viewport Width x Height | Primary Verification Targets | Acceptance Criteria |
|---|---|---|---|
| **iPhone SE (1st / 2nd gen)** | `320px x 568px` / `375px x 667px` | Base constraint testing, zero horizontal overflow, input wrap stacking, 44px tap targets | Zero horizontal scroll bar, all text wraps, form submit button reachable without side-scroll |
| **iPhone 14 / 15 / 16 Pro** | `393px x 852px` | Dynamic Island / Notch safe area insets, bottom nav padding, fixed top header blur | No content occluded by home bar or top notch, smooth 60fps blur transitions |
| **Google Pixel 7 / 8 / 9** | `412px x 915px` | Standard Android mobile view, font size scaling, 2x2 ticket cards, YouTube iframe playback | Clean typography scaling, video iframe loads 16:9, ticket numbers fit without overflow |
| **iPad Mini / 10th Gen (Portrait)** | `768px x 1024px` | Tablet collapsed rail sidebar, 2-column course catalog, 2-column community grid | Sidebar collapses cleanly to 4.5rem icon rail, content fills remaining space with 24px gutters |
| **iPad Pro 11" / 12.9" (Landscape)** | `1194px x 834px` / `1366px x 1024px` | Desktop expanded shell, 2-column lesson workstation, 3-column catalog | Dual-column lesson player and outline sidebar fit side-by-side without squishing |
| **Full Desktop Monitor** | `1440px x 900px` / `1920px x 1080px` | Max container bounds (`84rem`), centered layout, crisp serif typography | Content centers cleanly with margin bounds, no over-stretched text lines |

### Final Quality Checklist for Verifiers:
- [ ] No horizontal scroll bar exists on any page (`/`, `/dashboard`, `/courses/:slug`, `/courses/:slug/:num`, `/new`, `/inbox`, `/community`, `/roadmaps`, `/settings`, `/login`, `/build/:slug/test`).
- [ ] Tapping any button, icon, link, chip, or tab registers reliably with at least 44x44px touch area.
- [ ] Inputs never cause iOS auto-zoom (`font-size >= 16px`).
- [ ] Bottom navigation bar on mobile stays accessible above device home indicators (`env(safe-area-inset-bottom)`).
- [ ] Lesson workspace on mobile offers tabbed access to Study Notes, My Notes, Syllabus, and Quizzes without excessive vertical scrolling.
- [ ] Quiz dialog and Share dialog adapt into clean bottom sheets on mobile.
- [ ] All SVG illustrations scale responsively without clipping or distorting.
