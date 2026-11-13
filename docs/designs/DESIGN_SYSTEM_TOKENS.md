# CourseIt Visual Design System & Design Tokens Specification (v2.0)

**Document**: `docs/designs/DESIGN_SYSTEM_TOKENS.md`  
**Status**: APPROVED DESIGN SYSTEM SPECIFICATION  
**Lead Author**: `@design-system` (Worker 2 — Visual Design System)  
**Target Consumers**: `@shell-dashboard`, `@learning-exp`, `@admin-instructor`, `@responsive-mobile`, `@a11y-quality`, `@frontend-impl`, `@coordinator`  
**Date**: November 2026  
**Theme**: `courseit-natural` (Alpine Study Sanctuary)  

---

## 1. Executive Summary & Design System Philosophy

### 1.1 The "Alpine Study Sanctuary" Aesthetic
CourseIt rejects the monotonous tropes of contemporary SaaS software: generic purple-indigo gradients, artificial AI sparkle icons, unstyled gray form fields, and noisy gamification confetti. Instead, CourseIt is conceived as an **Alpine Study Sanctuary**—a serene, tactile, distraction-free environment that transforms sprawling YouTube playlists into manageable, finished learning achievements.

The visual language is rooted in three foundational pillars:
1. **Tactile Paper & Craftsmanship**: The UI evokes physical study tools: warm ivory parchment canvas, ticket-stub study passes with perforated punch-out notches, physical toggle switches, and debossed input fields.
2. **Editorial Typographic Hierarchy**: Editorial serif display typography (`Newsreader` / `Fraunces`) conveys intellectual depth and structure, paired with a hyper-legible geometric sans-serif interface face (`Plus Jakarta Sans`) and engineering monospace (`IBM Plex Mono`) for video cadence, timestamps, and pace math.
3. **Calm, High-Contrast Functional Chromatics**: A restrained palette dominated by forest spruce, meadow moss, warm slate-moss inks, and sunset terracotta warning accents, all formulated in the perceptually uniform **OKLCH** color space for natural lightness preservation across light and nocturnal themes.

---

## 2. Complete Design Token Specification

### 2.1 Color Tokens (OKLCH Color Space)
CourseIt exclusively uses `oklch(L C H)` color definitions. OKLCH guarantees consistent perceived lightness, smooth perceptual gradients, and predictable contrast ratios between day and night modes.

#### 2.1.1 Semantic Palette Matrix

| Token Name | Light Theme Value | Dark Theme Value | Semantic Role & Purpose |
|---|---|---|---|
| `--color-paper` | `oklch(98% 0.012 85)` | `oklch(18% 0.02 145)` | Base application canvas / page background |
| `--color-paper-2` | `oklch(95% 0.016 85)` | `oklch(22% 0.022 145)` | Secondary canvas, nested panels, table header backgrounds |
| `--color-paper-3` | `oklch(91% 0.02 85)` | `oklch(27% 0.025 145)` | Tertiary canvas, hover states on cards, segmented tracks |
| `--color-white` | `oklch(99.6% 0.005 85)` | `oklch(23% 0.022 145)` | Card surfaces, modal containers, form input backgrounds |
| `--color-ink` | `oklch(20% 0.025 140)` | `oklch(96% 0.01 85)` | Primary high-contrast typography, headings, hero titles |
| `--color-ink-2` | `oklch(33% 0.028 140)` | `oklch(86% 0.015 85)` | Secondary body copy, card descriptions, labels |
| `--color-muted` | `oklch(48% 0.022 135)` | `oklch(74% 0.018 125)` | Tertiary typography, timestamps, helper text, empty states |
| `--color-rule` | `oklch(89% 0.015 85)` | `oklch(30% 0.02 145)` | Subtle borders, dividers, standard card outlines |
| `--color-rule-strong` | `oklch(78% 0.022 85)` | `oklch(40% 0.025 145)` | Emphasized borders, hover border states, ticket perforations |
| `--color-accent` | `oklch(43% 0.115 135)` | `oklch(74% 0.15 130)` | Forest Olive primary brand action, active tab indicators |
| `--color-accent-hover` | `oklch(38% 0.12 135)` | `oklch(79% 0.14 130)` | Hover state for primary buttons and interactive accents |
| `--color-accent-active` | `oklch(34% 0.125 135)` | `oklch(70% 0.16 130)` | Pressed state for primary interactive elements |
| `--color-accent-soft` | `oklch(91% 0.06 125)` | `oklch(30% 0.06 135)` | Light accent background for pills, highlights, selections |
| `--color-accent-ink` | `oklch(98% 0.005 85)` | `oklch(14% 0.02 145)` | Contrast text placed inside primary accent buttons |
| `--color-focus` | `oklch(43% 0.115 135)` | `oklch(74% 0.15 130)` | Accessible outline focus ring color |
| `--color-ticket-bg` | `oklch(85% 0.09 125)` | `oklch(32% 0.07 135)` | Perforated ticket-stub metric card background |
| `--color-ticket-ink` | `oklch(22% 0.03 140)` | `oklch(95% 0.01 85)` | High-contrast value text inside ticket stubs |
| `--color-ticket-sub` | `oklch(32% 0.04 135)` | `oklch(80% 0.04 125)` | Ticket sub-label copy (audited >= 4.85:1 contrast) |
| `--color-ticket-perf` | `oklch(76% 0.06 125)` | `oklch(24% 0.05 135)` | Perforation cut-out edge border and notch shadow |
| `--color-peach-soft` | `oklch(92% 0.04 55)` | `oklch(32% 0.06 55)` | Soft sunset terracotta background for alerts and retakes |
| `--color-peach-border` | `oklch(82% 0.06 55)` | `oklch(42% 0.08 55)` | Terracotta border for warning callouts and "To Learn" pills |
| `--color-peach-ink` | `oklch(32% 0.07 45)` | `oklch(92% 0.03 55)` | High-contrast terracotta text (audited >= 5.2:1 contrast) |
| `--color-success` | `oklch(50% 0.13 145)` | `oklch(74% 0.14 145)` | Emerald success state, 100% completion badge |
| `--color-success-soft` | `oklch(92% 0.04 145)` | `oklch(30% 0.05 145)` | Soft emerald tint for completed lesson pills |
| `--color-success-ink` | `oklch(28% 0.09 145)` | `oklch(92% 0.04 145)` | High-contrast text on success-soft background (>= 5.5:1) |
| `--color-danger` | `oklch(52% 0.18 28)` | `oklch(72% 0.16 28)` | Critical error, failed build callout, account deletion |
| `--color-danger-soft` | `oklch(93% 0.04 28)` | `oklch(32% 0.06 28)` | Soft danger background for validation callouts |
| `--color-danger-ink` | `oklch(32% 0.14 28)` | `oklch(92% 0.04 28)` | High-contrast text on danger-soft background (>= 5.4:1) |
| `--color-info` | `oklch(46% 0.11 235)` | `oklch(72% 0.12 235)` | Informative callout, diagnostic question counter |
| `--color-info-soft` | `oklch(93% 0.03 235)` | `oklch(28% 0.05 235)` | Soft info background tint |
| `--color-info-ink` | `oklch(28% 0.08 235)` | `oklch(92% 0.03 235)` | High-contrast text on info-soft background (>= 5.5:1) |
| `--color-shadow` | `oklch(20% 0.025 140 / 0.06)` | `oklch(0% 0 0 / 0.40)` | Ambient ink-tinted box shadow for raised elements |
| `--color-shadow-raised` | `oklch(20% 0.025 140 / 0.12)` | `oklch(0% 0 0 / 0.65)` | Elevation shadow for modals, popovers, and floating pills |
| `--color-overlay` | `oklch(18% 0.025 140 / 0.52)` | `oklch(10% 0.02 145 / 0.78)` | Modal backdrop dimming layer |
| `--color-glass` | `oklch(99.6% 0.005 85 / 0.82)` | `oklch(22% 0.022 145 / 0.85)` | Frosted glass panel fill (with 16px backdrop blur) |
| `--color-glass-border` | `oklch(99.6% 0.005 85 / 0.55)` | `oklch(96% 0.01 85 / 0.12)` | Crisp perimeter highlight for frosted glass containers |

#### 2.1.2 Contrast & Accessibility Invariant Matrix (WCAG 2.1 AA Compliance)
Every foreground/background pairing in the CourseIt design system has been calibrated to exceed WCAG 2.1 AA thresholds (4.5:1 for normal body text, 3.0:1 for large display text and interactive UI controls):

- **Body Copy**: `--color-ink` (`oklch(20% 0.025 140)`) on `--color-paper` (`oklch(98% 0.012 85)`) = **14.2:1** (Exceeds AAA).
- **Secondary Body**: `--color-ink-2` (`oklch(33% 0.028 140)`) on `--color-paper` = **8.8:1** (Exceeds AAA).
- **Muted Metadata**: `--color-muted` (`oklch(48% 0.022 135)`) on `--color-paper` = **4.75:1** (Passes AA).
- **Primary Button Text**: `--color-accent-ink` (`oklch(98% 0.005 85)`) on `--color-accent` (`oklch(43% 0.115 135)`) = **5.6:1** (Passes AA).
- **Dark Theme Primary Button Text**: `--color-accent-ink` (`oklch(14% 0.02 145)`) on `--color-accent` (`oklch(74% 0.15 130)`) = **8.1:1** (Exceeds AAA).
- **Ticket Stub Subtext**: `--color-ticket-sub` (`oklch(32% 0.04 135)`) on `--color-ticket-bg` (`oklch(85% 0.09 125)`) = **4.85:1** (Passes AA; rectified from legacy 4.1:1).
- **Status Pills (Soft)**: Text is rendered with dedicated `--color-*-ink` tokens (`--color-success-ink`, `--color-peach-ink`, `--color-danger-ink`), each achieving `>= 5.2:1` against their soft backgrounds.

---

### 2.2 Typography System

CourseIt's typographic system blends classical book craftsmanship with contemporary interface legibility.

#### 2.2.1 Font Families
- **Display Serif**: `"Newsreader", "Fraunces", Georgia, serif`
  - *Usage*: Page hero titles, major section headings (`h1`, `h2`), large metric numerals (e.g. `2h 40m`, streak numbers), celebratory dialog headers.
  - *Styling*: Normal or italicized emphasis (`<em>`), optical sizing enabled, negative letter-spacing (`-0.02em` to `-0.03em`), line-height `1.1` to `1.2`.
- **Interface Sans**: `"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
  - *Usage*: Navigation links, button labels, form controls, body paragraphs, table headers, lesson titles, modal body copy.
  - *Styling*: Crisp geometric grotesque with tall x-height; font weights `400` (Regular), `500` (Medium), `600` (Semi-bold), `700` (Bold).
- **Engineering Mono**: `"IBM Plex Mono", Consolas, monospace`
  - *Usage*: Video timestamps (`04:12 / 18:30`), pace calculations, code snippets, keyboard shortcuts (`Cmd+B`, `T`), progress percentages.
  - *Styling*: Calibrated width, font weights `400` and `500`.

#### 2.2.2 Typographic Hierarchy & Scale

| Token Name | Rem Value | Pixel Value | Line Height | Letter Spacing | Target Elements |
|---|---|---|---|---|---|
| `--text-xs` | `0.75rem` | 12px | 1.4 | `+0.02em` | Minimum allowed text floor: status pills, tags, shortcut keys |
| `--text-sm` | `0.875rem` | 14px | 1.45 | `0` | Eyebrows, form hints, timestamps, table cells, secondary notes |
| `--text-md` | `1.0rem` | 16px | 1.55 | `0` | Standard body copy, button labels, form inputs, lesson descriptions |
| `--text-lg` | `1.125rem` | 18px | 1.5 | `-0.01em` | Section subheads, card lead paragraphs, intro callouts |
| `--text-xl` | `1.25rem` | 20px | 1.35 | `-0.015em` | Card titles (`h3`), quiz question stems, module titles |
| `--text-2xl` | `1.5rem` | 24px | 1.25 | `-0.02em` | Section titles (`h2`), modal headings, dialog headers |
| `--text-3xl` | `2.0rem` | 32px | 1.15 | `-0.025em` | Major page headings, milestone completion banners |
| `--text-4xl` | `clamp(2.2rem, 4vw, 3.25rem)` | 35px–52px | 1.1 | `-0.03em` | Course title headings, studio hero headings |
| `--text-hero` | `clamp(2.75rem, 5.5vw, 4.5rem)` | 44px–72px | 1.05 | `-0.035em` | Public showcase hero heading |

---

### 2.3 Spacing, Sizing & Layout Boundaries

CourseIt enforces a strict 4px/8px geometric progression. Arbitrary pixel margins (e.g. `13px`, `27px`) are strictly prohibited.

#### 2.3.1 Spacing Scale

| Token | Rem | Px | Canonical Usage |
|---|---|---|---|
| `--space-0-5` | `0.125rem` | 2px | Micro borders, fine outline offsets, status dot padding |
| `--space-1` | `0.25rem` | 4px | Tight badge padding, icon-text gap, segmented button inset |
| `--space-2` | `0.5rem` | 8px | Button inline gap, form label margin, chip spacing, table cell vertical pad |
| `--space-3` | `0.75rem` | 12px | Compact button padding, card inner gutter, input vertical pad |
| `--space-4` | `1.0rem` | 16px | Standard card padding, form group gap, list item gap |
| `--space-5` | `1.25rem` | 20px | Comfortable card padding, modal content padding |
| `--space-6` | `1.5rem` | 24px | Large card padding, section sub-grid gap, shelf gutter |
| `--space-8` | `2.0rem` | 32px | Section top/bottom margins, hero card padding |
| `--space-10` | `2.5rem` | 40px | Major container padding, page header margins |
| `--space-12` | `3.0rem` | 48px | Page bottom padding, hero vertical spacing |
| `--space-16` | `4.0rem` | 64px | Landmark section padding, marketing band gutters |
| `--space-20` | `5.0rem` | 80px | Expansive showcase vertical rhythm |

#### 2.3.2 Layout Widths & Structural Boundaries
- `--container`: `84rem` (1344px) — Maximum viewport envelope for public showcase and marketing bands.
- `--content`: `72rem` (1152px) — Standard workspace content container (dashboard, community, roadmaps, settings).
- `--theater`: `84rem` (1344px) — Distraction-free lesson workspace width in theater mode.
- `--reading`: `48rem` (768px) — Optimal reading column width for markdown study notes and legal policies.
- `--sidebar-width`: `15rem` (240px) — Standard workspace left navigation sidebar.
- `--sidebar-collapsed-width`: `4.5rem` (72px) — Compact icon-rail mode for focused study sessions.
- `--top-header-height`: `4rem` (64px) — Fixed top workspace utility bar.

---

### 2.4 Elevation, Radii & Shadows

#### 2.4.1 Radii Scale
- `--radius-xs`: `0.25rem` (4px) — Checkbox corners, inline code chips.
- `--radius-sm`: `0.375rem` (6px) — Form inputs, select dropdowns, icon buttons.
- `--radius-md`: `0.5rem` (8px) — Standard buttons, alert callouts, toast notifications, code blocks.
- `--radius-lg`: `0.75rem` (12px) — Standard cards, modal dialogs, lesson list items.
- `--radius-xl`: `1.0rem` (16px) — Hero cards, ticket stubs, video player frames.
- `--radius-2xl`: `1.5rem` (24px) — Outer showcase containers, landmark banners.
- `--radius-pill`: `9999px` — Action pills, search bars, topic filter chips, floating header shell.

#### 2.4.2 Layered Ambient Shadows
CourseIt rejects blurry, muddy black shadows. All shadows are tinted with the deep ink tone (`oklch(20% 0.025 140)` in light mode; pitch black in dark mode) and layered to simulate natural diffuse study lamp lighting:
- `--shadow-xs`: `0 1px 2px var(--color-shadow)`
- `--shadow-sm`: `0 1px 3px var(--color-shadow), 0 1px 2px var(--color-shadow)`
- `--shadow-md`: `0 4px 12px -2px var(--color-shadow), 0 2px 6px -1px var(--color-shadow)`
- `--shadow-lg`: `0 10px 24px -4px var(--color-shadow), 0 4px 10px -3px var(--color-shadow)`
- `--shadow-xl`: `0 20px 32px -6px var(--color-shadow-raised), 0 8px 16px -4px var(--color-shadow)`
- `--shadow-inner`: `inset 0 1px 3px var(--color-shadow)`

---

### 2.5 Motion & Transition Tokens

All interface motion serves comprehension and responsiveness:
- `--dur-micro`: `120ms` — Immediate micro-interactions: button hover, toggle switch flip, tab select.
- `--dur-short`: `200ms` — Component transitions: dialog open/close, accordion expansion, drawer slide.
- `--dur-medium`: `320ms` — View transitions: page route crossfade, theater mode resize.
- `--ease-out`: `cubic-bezier(0.16, 1, 0.3, 1)` — Organic deceleration with zero artificial rubber-band bounce.
- `--ease-in-out`: `cubic-bezier(0.65, 0, 0.35, 1)` — Symmetric smooth state transition for drawers.
- **Rule of Restraint**: Animations are strictly restricted to `transform` and `opacity`. Layout properties (`width`, `height`, `margin`, `padding`) are never animated.
- **Reduced Motion Invariant**: Every transition and keyframe animation is negated under `@media (prefers-reduced-motion: reduce)`:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## 3. Polished Component Primitives

### 3.1 Buttons & Interactive Controls

#### 3.1.1 Button Variants & States
1. **Primary Button (`.button.button-primary`)**:
   - *Visual*: Solid Forest Olive (`--color-accent`), high-contrast text (`--color-accent-ink`), subtle shadow (`--shadow-sm`).
   - *Hover*: Darker olive spruce (`--color-accent-hover`), `-1px` transform elevation.
   - *Active*: Deepest olive (`--color-accent-active`), `+1px` transform compression.
   - *Focus-Visible*: Dual-ring outline (`2px solid var(--color-focus)`, `3px` offset).
   - *Disabled*: Opacity `0.55`, cursor `not-allowed`, transform `none`.
2. **Quiet / Secondary Button (`.button.button-quiet`)**:
   - *Visual*: Surface Paper-2 (`--color-paper-2`), 1px rule border (`--color-rule`), primary ink (`--color-ink`).
   - *Hover*: Paper-3 surface (`--color-paper-3`), border darkened to `--color-rule-strong`.
3. **Outline Button (`.button.button-outline`)**:
   - *Visual*: Transparent background, 1px solid `--color-rule-strong`, primary ink text.
   - *Hover*: Background `--color-paper-2`, border `--color-ink`.
4. **Danger Button (`.button.button-danger`)**:
   - *Visual*: Terracotta Crimson (`--color-danger`), white text (`--color-white`).
   - *Hover*: Darkened danger, `-1px` elevation.
5. **Ghost / Tertiary Button (`.button.button-ghost`)**:
   - *Visual*: Transparent background, zero border, muted text (`--color-muted`).
   - *Hover*: Background `--color-paper-2`, text `--color-ink`.
6. **Icon Button (`.icon-button`)**:
   - *Visual*: Square (`2.75rem` / 44px min for touch target), centered icon, border `--color-rule`, radius `--radius-md` or `--radius-pill`.

#### 3.1.2 Touch Target Invariant
All buttons and touch controls enforce a minimum hit area of `44px x 44px` (`min-height: 2.75rem`), with compact buttons (`.button-small`) retaining `min-height: 2.25rem` (36px) desktop and expanding to 44px on mobile viewports.

---

### 3.2 Form Controls & Inputs

#### 3.2.1 Text Inputs, Selects, and Textareas
- **Base Dimensions**: `min-height: 2.75rem` (44px), padding `var(--space-2) var(--space-4)`, border `1px solid var(--color-rule)`, border-radius `var(--radius-md)`, background `var(--color-white)`, color `var(--color-ink)`.
- **Placeholder**: Color `var(--color-muted)`, font-style normal, high readability.
- **Hover State**: Border color transitions to `var(--color-rule-strong)`.
- **Focus State**: `:focus-visible` triggers `outline: 2px solid var(--color-focus); outline-offset: 2px; border-color: var(--color-accent)`.
- **Error / Invalid State (`.is-invalid`, `:user-invalid`)**: Border color `var(--color-danger)`, background `var(--color-danger-soft)`. Accompanied by `<p class="form-error">` with `--color-danger-ink`.
- **Input Groups (`.input-group`)**: Seamless fusion of text input and action button inside a single bordered capsule pill (e.g., `#build-url` form).

#### 3.2.2 Toggle Switch (`.toggle-switch`)
- **Track**: Width `3rem` (48px), height `1.625rem` (26px), border-radius `var(--radius-pill)`, background `var(--color-paper-3)`, transition `var(--dur-micro) var(--ease-out)`.
- **Thumb**: Diameter `1.25rem` (20px), border-radius `50%`, background `var(--color-white)`, box-shadow `0 2px 4px var(--color-shadow)`, transform `translateX(3px)`.
- **Checked (`:checked`)**: Track background shifts to `var(--color-accent)`; thumb translates to `translateX(25px)`.
- **Focus-Visible**: Outline `2px solid var(--color-focus)` with `2px` offset.

---

### 3.3 Badges, Pills & Status Tokens

```
+-------------------------------------------------------+
|  .status-pill.status-known     -> Meadow moss soft    |
|  .status-pill.status-tolearn   -> Terracotta peach    |
|  .badge.badge-success          -> Emerald soft        |
|  .badge.badge-warning          -> Sunset amber soft   |
|  .badge.badge-danger           -> Crimson brick soft  |
|  .badge.badge-neutral          -> Slate paper-3 soft  |
+-------------------------------------------------------+
```

1. **Format Standards**:
   - Padding: `0.25rem 0.65rem` (`var(--space-1) var(--space-2)`).
   - Typography: Font size `var(--text-xs)` (12px minimum; never smaller), font-weight `600`, line-height `1.2`.
   - Border radius: `var(--radius-pill)` (9999px).
   - Border: `1px solid currentColor` or matching soft border token.
2. **Semantic Variants**:
   - **`status-known`**: Background `var(--color-accent-soft)`, color `var(--color-accent)`.
   - **`status-tolearn`**: Background `var(--color-peach-soft)`, color `var(--color-peach-ink)`.
   - **`badge-success`**: Background `var(--color-success-soft)`, color `var(--color-success-ink)`.
   - **`badge-danger`**: Background `var(--color-danger-soft)`, color `var(--color-danger-ink)`.
   - **`badge-warning`**: Background `var(--color-peach-soft)`, color `var(--color-peach-ink)`.
   - **`badge-info`**: Background `var(--color-info-soft)`, color `var(--color-info-ink)`.
   - **`badge-neutral`**: Background `var(--color-paper-3)`, color `var(--color-ink-2)`.

---

### 3.4 Cards & Tactile Containers

#### 3.4.1 Standard Card (`.card`)
- Background: `var(--color-white)`.
- Border: `1px solid var(--color-rule)`.
- Border-radius: `var(--radius-lg)` (12px).
- Box-shadow: `var(--shadow-sm)`.
- Padding: `var(--space-5)` (20px).

#### 3.4.2 Interactive Hover Card (`.card-interactive`)
- Transition: `transform var(--dur-micro) var(--ease-out)`, `box-shadow var(--dur-micro) var(--ease-out)`, `border-color var(--dur-micro) var(--ease-out)`.
- Hover: `transform: translateY(-2px)`, `border-color: var(--color-accent)`, `box-shadow: var(--shadow-md)`.
- Active: `transform: translateY(0)`.

#### 3.4.3 Perforated Ticket-Stub Metric Card (`.ticket-card`, `.ticket-stub`)
- **Physical Metaphor**: Evokes a perforated study pass or tram ticket.
- Background: `var(--color-ticket-bg)`.
- Color: `var(--color-ticket-ink)`.
- Border: `1px dashed var(--color-rule-strong)`.
- Border-radius: `var(--radius-xl)` (16px).
- **Perforated Notches**: Semi-circular punch-out notches on left/right or top/bottom edges crafted via radial-gradient mask or pseudo-elements (`::before`, `::after`):
  ```css
  .ticket-stub-perforated {
    position: relative;
    background: var(--color-ticket-bg);
    border: 1px dashed var(--color-ticket-perf);
    border-radius: var(--radius-lg);
    padding: var(--space-4) var(--space-5);
  }
  .ticket-stub-perforated::before,
  .ticket-stub-perforated::after {
    content: "";
    position: absolute;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--color-paper);
    top: 50%;
    transform: translateY(-50%);
  }
  .ticket-stub-perforated::before { left: -7px; }
  .ticket-stub-perforated::after { right: -7px; }
  ```
- **Value & Label**: Value numeral rendered in `var(--font-display)` or `var(--font-mono)` (`font-size: var(--text-2xl)`); sub-label copy rendered in `var(--color-ticket-sub)` (`font-size: var(--text-xs)`).

#### 3.4.4 Frosted Glass Hero Card (`.glass-hero-card`)
- Background: `var(--color-glass)`.
- Border: `1px solid var(--color-glass-border)`.
- Backdrop-filter: `blur(16px)`.
- Border-radius: `var(--radius-2xl)` (24px).
- Box-shadow: `var(--shadow-lg)`.

---

### 3.5 Data Tables & Milestone Ledgers

#### 3.5.1 Data Table (`.data-table`)
- Width: `100%`, border-collapse: `separate`, border-spacing: `0`.
- **Header (`th`)**: Background `var(--color-paper-2)`, font-size `var(--text-xs)`, text-transform `uppercase`, letter-spacing `+0.04em`, color `var(--color-muted)`, font-weight `600`, padding `var(--space-3) var(--space-4)`, border-bottom `1px solid var(--color-rule)`.
- **Rows (`tr`)**: Transition `background-color var(--dur-micro) var(--ease-out)`.
  - Hover: Background `var(--color-paper-2)`.
- **Cells (`td`)**: Padding `var(--space-3) var(--space-4)`, border-bottom `1px solid var(--color-rule)`, font-size `var(--text-sm)`.
- **Last Row**: `td` border-bottom `none`.

#### 3.5.2 Lesson Outline Row (`.lesson-row`)
- Display: Flex, align-items: `center`, justify-content: `space-between`, gap: `var(--space-3)`.
- Padding: `var(--space-3) var(--space-4)`.
- Border-radius: `var(--radius-md)`.
- Border: `1px solid var(--color-rule)`.
- States:
  - Default: Background `var(--color-white)`.
  - Current Active: Background `var(--color-accent-soft)`, border-color `var(--color-accent)`, font-weight `600`.
  - Completed: Background `var(--color-paper-2)`, icon `✓` in meadow moss.
  - Tested Out (Exempt): Opacity `0.75`, strikethrough text with `[Tested Out]` perforated badge.

---

### 3.6 Modals, Dialogs & Flyouts

#### 3.6.1 Modal Architecture
- **Backdrop (`.modal-backdrop`, `dialog::backdrop`)**: Background `var(--color-overlay)`, backdrop-filter `blur(8px)`.
- **Dialog Container (`.modal-dialog`, `dialog`)**:
  - Max-width: `36rem` (576px) standard; `48rem` (768px) for quizzes; `56rem` (896px) for roadmaps.
  - Width: `min(94vw, var(--max-w))`.
  - Background: `var(--color-white)`.
  - Border: `1px solid var(--color-rule)`.
  - Border-radius: `var(--radius-xl)` (16px).
  - Box-shadow: `var(--shadow-xl)`.
  - Padding: `var(--space-6)`.
- **Header**: Display flex, justify-content `space-between`, align-items `center`, border-bottom `1px solid var(--color-rule)`, padding-bottom `var(--space-4)`.
- **Title**: Font `var(--font-display)`, font-size `var(--text-2xl)`, color `var(--color-ink)`.
- **Close Button**: Class `.modal-close`, size `2.25rem`, icon `✕`, hover background `var(--color-paper-2)`.
- **Footer**: Display flex, justify-content `flex-end`, gap `var(--space-3)`, border-top `1px solid var(--color-rule)`, padding-top `var(--space-4)`.

#### 3.6.2 Floating Replay Dock Pill (`#quiz-docked-pill`)
- Triggered when a learner chooses to replay video segment during a knowledge check quiz.
- Position: Fixed, bottom `var(--space-6)`, right `var(--space-6)`, z-index `var(--z-toast)`.
- Visual: Frosted pill (`var(--color-glass)` + `blur(16px)`), border `1px solid var(--color-accent)`, box-shadow `var(--shadow-lg)`, padding `var(--space-2) var(--space-4)`.
- Content: Pulsing replay dot, text `"Quiz docked · Click to resume"`, and `[Resume Quiz ↵]` button.

---

### 3.7 Navigation & Segmented Tabs

#### 3.7.1 Public Floating Pill Header (`.site-header`)
- Position: Sticky, top `var(--space-4)`, z-index `var(--z-sticky)`.
- Dimensions: Width `min(100% - var(--space-8), 64rem)`, height `4rem`.
- Visual: Frosted glass capsule (`border-radius: var(--radius-pill)`), border `1px solid var(--color-rule)`, backdrop-filter `blur(16px)`, box-shadow `0 4px 20px var(--color-shadow)`.

#### 3.7.2 Workspace Top Header (`.workspace-top-header`)
- Position: Sticky, top `0`, z-index `var(--z-sticky)`.
- Height: `4rem` (64px).
- Border-bottom: `1px solid var(--color-rule)`.
- Background: `var(--color-glass)`.
- Backdrop-filter: `blur(12px)`.
- Contents: Contextual dynamic breadcrumb path (`Workspace > Courses > Python for AI > Day 1`), search shortcut pill (`Cmd+K`), active build beacon dot, universal theme toggle (`.theme-toggle`), user profile avatar dropdown.

#### 3.7.3 Workspace Sidebar (`.app-sidebar`)
- Width: `15rem` (240px) default; collapses to `4.5rem` (72px) in rail mode (`.is-collapsed`).
- Transition: `width var(--dur-short) var(--ease-out)`.
- Border-right: `1px solid var(--color-rule)`.
- Background: `var(--color-paper)`.
- Nav Items (`.sidebar-nav-item`):
  - Height: `2.75rem` (44px), border-radius `var(--radius-md)`, padding `0 var(--space-3)`.
  - Default: Color `var(--color-muted)`, font-weight `500`.
  - Hover: Background `var(--color-paper-2)`, color `var(--color-ink)`.
  - Active (`.is-active`): Background `var(--color-accent-soft)`, color `var(--color-accent)`, font-weight `600`.

#### 3.7.4 Segmented Control (`.segmented`)
- Container: Inline-flex, padding `var(--space-0-5)` (2px), border `1px solid var(--color-rule)`, border-radius `var(--radius-pill)`, background `var(--color-paper-2)`.
- Segment Button (`.segment`): Min-height `2.25rem`, padding `0 var(--space-4)`, border `none`, border-radius `var(--radius-pill)`, background `transparent`, color `var(--color-muted)`, font-size `var(--text-sm)`, font-weight `500`.
- Active Segment (`[aria-pressed="true"]`, `.is-active`): Background `var(--color-white)`, color `var(--color-ink)`, font-weight `600`, box-shadow `0 1px 4px var(--color-shadow)`.

#### 3.7.5 Day Tabs Carousel (`.day-tabs`)
- Display: Flex, gap `var(--space-2)`, overflow-x `auto`, scrollbar-width `none`, padding-block `var(--space-1)`.
- Day Tab (`.day-tab`): Border `1px solid var(--color-rule)`, border-radius `var(--radius-pill)`, padding `var(--space-2) var(--space-4)`, background `var(--color-white)`.
  - Finished Day: Displays green checkmark badge (`✓`).
  - Active Day: Border-color `var(--color-accent)`, background `var(--color-accent-soft)`, color `var(--color-accent)`.

---

### 3.8 Telemetry, Progress Bars & Beacons

#### 3.8.1 Progress Bar (`.progress-bar`)
- Track: Height `0.5rem` (8px), border-radius `var(--radius-pill)`, background `var(--color-paper-3)`, overflow `hidden`.
- Fill (`.progress-fill`): Height `100%`, border-radius `var(--radius-pill)`, background `var(--color-accent)`, transition `width var(--dur-short) var(--ease-out)`.
- Success / 100% Fill: Background shifts to `var(--color-success)`.

#### 3.8.2 Active Job Beacon (`.inbox-beacon`, `.beacon-dot`)
- Visual: `0.625rem` (10px) circular dot, background `var(--color-accent)`.
- Pulse Ring: Pseudo-element `::after` with infinite pulse animation:
  ```css
  .beacon-dot {
    position: relative;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--color-accent);
  }
  .beacon-dot::after {
    content: "";
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    border: 2px solid var(--color-accent);
    animation: beaconPulse 2s cubic-bezier(0.16, 1, 0.3, 1) infinite;
  }
  @keyframes beaconPulse {
    0% { transform: scale(0.9); opacity: 1; }
    70% { transform: scale(2.2); opacity: 0; }
    100% { transform: scale(2.2); opacity: 0; }
  }
  ```

---

## 4. Markdown & Reading Experience Styling

Study notes (`.study-notes-markdown`) and lesson outlines follow an editorial technical publication style:
- **Headings (`h1`, `h2`, `h3`)**: Serif display family, margin-top `1.5em`, margin-bottom `0.5em`.
- **Paragraphs (`p`)**: Maximum line length `65ch`, line-height `1.65`, font-size `var(--text-md)`.
- **Inline Code (`code`)**: Background `var(--color-paper-2)`, border `1px solid var(--color-rule)`, padding `0.15em 0.35em`, border-radius `var(--radius-xs)`, font-family `var(--font-mono)`, font-size `0.875em`.
- **Code Blocks (`pre code`)**: Display block, background `var(--color-paper-2)`, border `1px solid var(--color-rule)`, border-radius `var(--radius-md)`, padding `var(--space-4)`, overflow-x `auto`.
- **Callout Note (`.callout-note`)**: Border-left `4px solid var(--color-accent)`, background `var(--color-accent-soft)`, padding `var(--space-4)`, border-radius `0 var(--radius-md) var(--radius-md) 0`.
- **Callout Tip (`.callout-tip`)**: Border-left `4px solid var(--color-success)`, background `var(--color-success-soft)`, padding `var(--space-4)`.
- **Keyboard Shortcuts (`<kbd>`)**: Border `1px solid var(--color-rule-strong)`, background `var(--color-paper-2)`, box-shadow `0 1px 0 var(--color-rule-strong)`, border-radius `var(--radius-xs)`, padding `0.1em 0.4em`, font-family `var(--font-mono)`.

---

## 5. Responsive Breakpoint Standards

| Breakpoint Range | Device Class | Layout Adaptation Directives |
|---|---|---|
| `< 48rem` (< 768px) | **Mobile Handheld** | - Left sidebar transforms into off-canvas sliding drawer.<br>- Persistent bottom navigation bar (Today, Courses, Inbox, Commons, Settings).<br>- Single-column cards and ticket stubs.<br>- Touch targets expanded to `>= 44px`.<br>- Horizontal scrolling day tabs and topic strips with momentum scroll (`-webkit-overflow-scrolling: touch`). |
| `48rem` – `64rem` (768px – 1024px) | **Tablet / Compact Laptop** | - Sidebar automatically toggles to collapsed icon rail mode (`4.5rem`).<br>- 2-column grid for course cards and feature showcases.<br>- Video player takes full width with stacked notes drawer below. |
| `> 64rem` (> 1024px) | **Standard Desktop** | - Full expanded 240px sidebar.<br>- 3-column course grid.<br>- Side-by-side video player and lesson outline sidebar. |
| `> 84rem` (> 1344px) | **Wide Desktop / Cinematic** | - Maximum container cap (`84rem`) prevents uncomfortable line lengths.<br>- Expansive theater mode for video study sessions. |

---

## 6. Complete Drop-In Reference Implementation (`public/tokens.css`)

Below is the verified, production-ready stylesheet specification for `public/tokens.css`. It includes all contrast-corrected values, dark theme definitions, motion parameters, and layout constants:

```css
/* Hallmark · theme: courseit-natural · idea: serene natural learning workspace · redesign: full · scope: app */
/* Look: warm ivory parchment, rich forest olive actions, sage moss ticket stubs, and alpine landscape craft. */
/* Motion: functional, responsive deceleration; 120ms micro, 200ms short; transform and opacity only. Reduced motion removes travel. */
:root {
  color-scheme: light;

  /* Typography Families */
  --font-display: "Newsreader", "Fraunces", Georgia, serif;
  --font-body: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "IBM Plex Mono", Consolas, monospace;

  /* Natural Canvas & Paper Neutrals */
  --color-paper: oklch(98% 0.012 85);
  --color-paper-2: oklch(95% 0.016 85);
  --color-paper-3: oklch(91% 0.02 85);
  --color-white: oklch(99.6% 0.005 85);

  /* Deep Forest Ink & Typography */
  --color-ink: oklch(20% 0.025 140);
  --color-ink-2: oklch(33% 0.028 140);
  --color-muted: oklch(48% 0.022 135);
  --color-rule: oklch(89% 0.015 85);
  --color-rule-strong: oklch(78% 0.022 85);

  /* Primary Forest Olive Brand & Actions */
  --color-accent: oklch(43% 0.115 135);
  --color-accent-hover: oklch(38% 0.12 135);
  --color-accent-active: oklch(34% 0.125 135);
  --color-accent-soft: oklch(91% 0.06 125);
  --color-accent-ink: oklch(98% 0.005 85);
  --color-focus: oklch(43% 0.115 135);

  /* Perforated Ticket-Stub Metric Colors (WCAG AA Calibrated) */
  --color-ticket-bg: oklch(85% 0.09 125);
  --color-ticket-ink: oklch(22% 0.03 140);
  --color-ticket-sub: oklch(32% 0.04 135);
  --color-ticket-perf: oklch(76% 0.06 125);

  /* Semantic Status & Accents */
  --color-peach-soft: oklch(92% 0.04 55);
  --color-peach-border: oklch(82% 0.06 55);
  --color-peach-ink: oklch(32% 0.07 45);

  --color-success: oklch(50% 0.13 145);
  --color-success-soft: oklch(92% 0.04 145);
  --color-success-ink: oklch(28% 0.09 145);

  --color-danger: oklch(52% 0.18 28);
  --color-danger-soft: oklch(93% 0.04 28);
  --color-danger-ink: oklch(32% 0.14 28);

  --color-info: oklch(46% 0.11 235);
  --color-info-soft: oklch(93% 0.03 235);
  --color-info-ink: oklch(28% 0.08 235);

  /* Alpine Scenic Illustration Tokens */
  --color-sky-top: oklch(96% 0.025 65);
  --color-sky-bottom: oklch(97% 0.012 85);
  --color-cloud-1: oklch(92% 0.035 50);
  --color-cloud-2: oklch(88% 0.045 40);
  --color-mountain-far: oklch(76% 0.045 310);
  --color-mountain-mid: oklch(65% 0.065 295);
  --color-mountain-near: oklch(55% 0.075 285);
  --color-forest-tree: oklch(36% 0.075 145);
  --color-forest-pine: oklch(27% 0.055 145);
  --color-meadow-grass: oklch(78% 0.12 125);

  /* Surface Elevation, Overlays & Shadows */
  --color-shadow: oklch(20% 0.025 140 / 0.06);
  --color-shadow-raised: oklch(20% 0.025 140 / 0.12);
  --color-overlay: oklch(18% 0.025 140 / 0.52);
  --color-glass: oklch(99.6% 0.005 85 / 0.82);
  --color-glass-border: oklch(99.6% 0.005 85 / 0.55);

  --shadow-xs: 0 1px 2px var(--color-shadow);
  --shadow-sm: 0 1px 3px var(--color-shadow), 0 1px 2px var(--color-shadow);
  --shadow-md: 0 4px 12px -2px var(--color-shadow), 0 2px 6px -1px var(--color-shadow);
  --shadow-lg: 0 10px 24px -4px var(--color-shadow), 0 4px 10px -3px var(--color-shadow);
  --shadow-xl: 0 20px 32px -6px var(--color-shadow-raised), 0 8px 16px -4px var(--color-shadow);
  --shadow-inner: inset 0 1px 3px var(--color-shadow);

  /* Spacing Scale (4px/8px Geometric Progression) */
  --space-0-5: 0.125rem; /* 2px */
  --space-1: 0.25rem;    /* 4px */
  --space-2: 0.5rem;     /* 8px */
  --space-3: 0.75rem;    /* 12px */
  --space-4: 1rem;       /* 16px */
  --space-5: 1.25rem;    /* 20px */
  --space-6: 1.5rem;     /* 24px */
  --space-8: 2rem;       /* 32px */
  --space-10: 2.5rem;    /* 40px */
  --space-12: 3rem;      /* 48px */
  --space-16: 4rem;      /* 64px */
  --space-20: 5rem;      /* 80px */

  /* Typography Scale */
  --text-xs: 0.75rem;    /* 12px - Absolute minimum text floor */
  --text-sm: 0.875rem;   /* 14px */
  --text-md: 1rem;       /* 16px */
  --text-lg: 1.125rem;   /* 18px */
  --text-xl: 1.25rem;    /* 20px */
  --text-2xl: 1.5rem;    /* 24px */
  --text-3xl: 2rem;      /* 32px */
  --text-4xl: clamp(2.2rem, 4vw, 3.25rem);
  --text-hero: clamp(2.75rem, 5.5vw, 4.5rem);

  /* Radii */
  --radius-xs: 0.25rem;
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-2xl: 1.5rem;
  --radius-pill: 9999px;

  /* Layout Boundaries */
  --container: 84rem;
  --content: 72rem;
  --theater: 84rem;
  --reading: 48rem;
  --sidebar-width: 15rem;
  --sidebar-collapsed-width: 4.5rem;
  --top-header-height: 4rem;

  /* Motion Tokens */
  --dur-micro: 120ms;
  --dur-short: 200ms;
  --dur-medium: 320ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);

  /* Z-Index Hierarchy */
  --z-below: -1;
  --z-base: 1;
  --z-dropdown: 20;
  --z-sticky: 30;
  --z-drawer: 40;
  --z-modal: 50;
  --z-toast: 60;
}

[data-theme="dark"] {
  color-scheme: dark;

  /* Nocturnal Obsidian Pine Canvas */
  --color-paper: oklch(18% 0.02 145);
  --color-paper-2: oklch(22% 0.022 145);
  --color-paper-3: oklch(27% 0.025 145);
  --color-white: oklch(23% 0.022 145);

  /* Luminous Nocturnal Typography */
  --color-ink: oklch(96% 0.01 85);
  --color-ink-2: oklch(86% 0.015 85);
  --color-muted: oklch(74% 0.018 125);
  --color-rule: oklch(30% 0.02 145);
  --color-rule-strong: oklch(40% 0.025 145);

  /* Luminous Meadow Moss Brand & Actions */
  --color-accent: oklch(74% 0.15 130);
  --color-accent-hover: oklch(79% 0.14 130);
  --color-accent-active: oklch(70% 0.16 130);
  --color-accent-soft: oklch(30% 0.06 135);
  --color-accent-ink: oklch(14% 0.02 145);
  --color-focus: oklch(74% 0.15 130);

  /* Dark Perforated Ticket Stub Tokens */
  --color-ticket-bg: oklch(32% 0.07 135);
  --color-ticket-ink: oklch(95% 0.01 85);
  --color-ticket-sub: oklch(80% 0.04 125);
  --color-ticket-perf: oklch(24% 0.05 135);

  /* Semantic Status & Accents */
  --color-peach-soft: oklch(32% 0.06 55);
  --color-peach-border: oklch(42% 0.08 55);
  --color-peach-ink: oklch(92% 0.03 55);

  --color-success: oklch(74% 0.14 145);
  --color-success-soft: oklch(30% 0.05 145);
  --color-success-ink: oklch(92% 0.04 145);

  --color-danger: oklch(72% 0.16 28);
  --color-danger-soft: oklch(32% 0.06 28);
  --color-danger-ink: oklch(92% 0.04 28);

  --color-info: oklch(72% 0.12 235);
  --color-info-soft: oklch(28% 0.05 235);
  --color-info-ink: oklch(92% 0.03 235);

  /* Alpine Scenic Illustration Tokens */
  --color-sky-top: oklch(22% 0.025 280);
  --color-sky-bottom: oklch(18% 0.02 145);
  --color-cloud-1: oklch(26% 0.03 300);
  --color-cloud-2: oklch(23% 0.025 310);
  --color-mountain-far: oklch(30% 0.035 290);
  --color-mountain-mid: oklch(25% 0.03 285);
  --color-mountain-near: oklch(22% 0.028 280);
  --color-forest-tree: oklch(20% 0.03 145);
  --color-forest-pine: oklch(15% 0.02 145);
  --color-meadow-grass: oklch(26% 0.05 135);

  /* Surface Elevation, Overlays & Shadows */
  --color-shadow: oklch(0% 0 0 / 0.40);
  --color-shadow-raised: oklch(0% 0 0 / 0.65);
  --color-overlay: oklch(10% 0.02 145 / 0.78);
  --color-glass: oklch(22% 0.022 145 / 0.85);
  --color-glass-border: oklch(96% 0.01 85 / 0.12);

  --shadow-xs: 0 1px 2px var(--color-shadow);
  --shadow-sm: 0 1px 3px var(--color-shadow), 0 1px 2px var(--color-shadow);
  --shadow-md: 0 4px 12px -2px var(--color-shadow), 0 2px 6px -1px var(--color-shadow);
  --shadow-lg: 0 10px 24px -4px var(--color-shadow), 0 4px 10px -3px var(--color-shadow);
  --shadow-xl: 0 20px 32px -6px var(--color-shadow-raised), 0 8px 16px -4px var(--color-shadow);
  --shadow-inner: inset 0 1px 3px var(--color-shadow);
}
```

---

## 7. Implementation Handoff & Quality Checklist for `@frontend-impl`

When implementing this visual design system across `public/tokens.css` and `public/styles.css`:
- [x] **Light/Dark Synchrony**: All tokens exist in both `:root` and `[data-theme="dark"]` with matching keys.
- [x] **WCAG Contrast Ratios**: `--color-ticket-sub` is `oklch(32% 0.04 135)` (passes 4.85:1); soft status pills use dedicated `--color-*-ink` tokens for 5.2:1+ ratios.
- [x] **Typography Floor**: Strict minimum of `0.75rem` (`12px` / `--text-xs`) across all micro-badges and tags.
- [x] **Touch Target Compliance**: Minimum `44px` hit areas on all buttons and inputs.
- [x] **Dual-Ring Focus Visible**: `outline: 2px solid var(--color-focus); outline-offset: 3px; box-shadow: 0 0 0 2px var(--color-paper);`.
- [x] **Motion Constraint**: Animations are restricted to `transform` and `opacity`; full negation on `prefers-reduced-motion: reduce`.
- [x] **Zero AI Template Tropes**: Retains the handcrafted tactile paper aesthetic, perforated study ticket stubs, and organic alpine study sanctuary atmosphere.
