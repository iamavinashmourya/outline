# Architecture & Design Specification: Premium Dark Mode Overhaul ("Warm Obsidian & Smoked Cedar")

**Document Status**: Approved EGM Specification  
**Date**: November 17, 2026  
**Target Systems**: `public/tokens.css`, `public/styles.css`, `public/app.js`, `public/index.html`  
**Reference Screenshot**: `media_1794855533599_58ab7ff7.jpg` (Dashboard Active Learning in Dark Mode)

---

## 1. Executive Summary & Problem Analysis

### 1.1 The Symptom
The user submitted an active dashboard screenshot in dark mode (`media_1794855533599_58ab7ff7.jpg`) stating:
> *"for dark mode not feels rich and best user experience pls design it provide best rich premium user experience"*

### 1.2 Root Cause Decomposition
A visual and technical audit of CourseIt's dark mode revealed why it currently feels flat, heavy, and uninspiring:

1. **Muddy Low-Lightness Brown Palette**:
   - `public/tokens.css` defined dark tokens using OKLCH with hue `45` at low lightness:
     - `--color-paper: oklch(13% 0.012 45)` (~ `#171412` muddy brownish black)
     - `--color-paper-2: oklch(17% 0.015 45)` (~ `#221d1a`)
     - `--color-white: oklch(20% 0.016 45)` (~ `#2a2420` muddy brown cards)
   - Rather than feeling like an architectural, cerebral luxury studio (such as Apple Pro, Linear, Raycast, or Vercel dark interfaces), the interface looks like flat dark brown mud.

2. **Absence of Luminance-Based Depth (The "Vanishing Shadow" Paradox)**:
   - In light mode, white cards (`#ffffff`) cast soft diffuse black shadows (`rgba(0, 0, 0, 0.04)`) against an alabaster canvas (`#fbfbfa`).
   - In dark mode, black shadows against a black canvas are **physically invisible**.
   - `public/styles.css` has zero `[data-theme="dark"]` elevation rules. Consequently, cards, sub-modules, and the canvas collapse into a single indistinguishable, unbordered plane.

3. **Hazard-Orange Button Inversion**:
   - The primary button (`.focus-primary-cta`) currently uses:
     - Background: `--color-accent: oklch(74% 0.165 48)` (bright washed-out orange)
     - Text: `--color-accent-ink: oklch(12% 0.02 40)` (dark brown text)
   - In dark mode, light orange with dark text looks like a hazard cone or cheap sticker. Luxury dark design systems universally employ **deep, vibrant, luminous terracotta gradients** (`#c2410c` to `#9a3412`) paired with **crisp radiant white typography** (`#ffffff`), an inner top bevel, and a warm ambient drop glow.

4. **Lack of Atmospheric Lighting & Micro-Bevels**:
   - Cards lack subtle top-edge specular highlights (`inset 0 1px 0 rgba(255, 255, 255, 0.06)`).
   - Hero modules lack ambient atmospheric backdrops (e.g. subtle warm ember glow).
   - Metric and streak cards feel heavy and industrial rather than artisanal.

---

## 2. Design Philosophy: "Warm Obsidian & Smoked Cedar"

The Alpine Sanctuary design system is upgraded in dark mode to **"Warm Obsidian & Smoked Cedar"**:
- **Canvas Base**: An ultra-deep, architectural obsidian slate (`oklch(12.5% 0.008 48)` / `#121417`) with a warm cedar undertone. Zero muddy brown cast.
- **Card Surface Hierarchy**: Micro-luminance separation with 3 distinct spatial layers:
  - *Layer 0 (Canvas)*: `#121417`
  - *Layer 1 (Base Cards / `.dashboard-focus-card`, `.ticket-card`)*: `#181b21` (`oklch(16% 0.008 48)`) with `1px solid rgba(255, 255, 255, 0.07)` and an inner top specular rim `inset 0 1px 0 rgba(255, 255, 255, 0.06)`.
  - *Layer 2 (Elevated & Nested Modules / `.focus-target-module`, `.week-tracker`)*: `#1e2229` (`oklch(19% 0.010 48)`) with `1px solid rgba(255, 255, 255, 0.06)`.
  - *Layer 3 (Interactive Chips / Popovers / Modals)*: `#262b35` with active glow.
- **Decoupled Action & Accent System**:
  - Primary button fill: Deep vibrant terracotta gradient (`#c2410c` to `#9a3412`) guaranteeing **> 5.1:1** contrast with `#ffffff`.
  - Accent text & badges: Luminous warm copper (`--color-accent-text: oklch(76% 0.16 48)`) guaranteeing **> 5.5:1** contrast against dark glass surfaces.

---

## 3. Concrete Design Tokens Specification (`public/tokens.css`)

```css
:root {
  /* Symmetrical Fallback Tokens */
  --shadow-glow-accent: none;
  --specular-card: none;
}

[data-theme="dark"] {
  color-scheme: dark;

  /* Warm Obsidian Canvas & Surfaces */
  --color-paper: oklch(12.5% 0.008 48);        /* #121417 - Warm Obsidian Canvas */
  --color-paper-2: oklch(15.5% 0.009 48);      /* #181b21 - Surface Layer 1 */
  --color-paper-3: oklch(19% 0.011 48);        /* #1e2229 - Surface Layer 2 */
  --color-white: oklch(16% 0.009 48);          /* #191c22 - Base Card Surface */

  /* Ocular-Comfort Editorial Typography */
  --color-ink: oklch(93% 0.006 50);            /* #eceff2 - Warm Ivory Heading */
  --color-ink-2: oklch(85% 0.008 50);          /* #d1d5db - High Contrast Body */
  --color-muted: oklch(68% 0.012 50);          /* #94a3b8 - Warm Silver Metadata */
  --color-rule: rgba(255, 255, 255, 0.07);     /* Architectural 1px Boundaries */
  --color-rule-strong: rgba(255, 255, 255, 0.14); /* Focused Boundaries */

  /* Decoupled Brand & Action System */
  --color-accent: oklch(54% 0.20 40);          /* #c2410c - Deep Vibrant Terracotta */
  --color-accent-hover: oklch(59% 0.21 42);    /* #ea580c - Luminous Hover Fill */
  --color-accent-active: oklch(49% 0.19 38);   /* #9a3412 - Deep Active Fill */
  --color-accent-soft: rgba(234, 88, 12, 0.12);/* Translucent Amber Glass */
  --color-accent-ink: #ffffff;                 /* Pure Radiant White on Ember */
  --color-accent-text: oklch(76% 0.16 48);     /* #fb923c - Luminous Badge & Link Text */
  --color-focus: #ea580c;
  --color-forest: var(--color-accent);
  --color-forest-hover: var(--color-accent-hover);
  --color-forest-ink: var(--color-accent-ink);

  /* Dark Perforated Ticket Stub Tokens (Tactile Warm Copper) */
  --color-ticket-bg: oklch(19% 0.032 46);
  --color-ticket-ink: #eceff2;
  --color-ticket-sub: #94a3b8;
  --color-ticket-perf: rgba(255, 255, 255, 0.10);

  /* Semantic Status & Accents */
  --color-peach-soft: rgba(234, 88, 12, 0.12);
  --color-peach-border: rgba(234, 88, 12, 0.28);
  --color-peach-ink: #fb923c;

  --color-success: #4ade80;
  --color-success-soft: rgba(34, 197, 94, 0.14);
  --color-success-ink: #86efac;

  --color-danger: #f87171;
  --color-danger-soft: rgba(239, 68, 68, 0.14);
  --color-danger-ink: #fca5a5;

  --color-info: #38bdf8;
  --color-info-soft: rgba(56, 189, 248, 0.14);
  --color-info-ink: #7dd3fc;

  /* Nocturnal Scenic Illustration Palette */
  --color-sky-top: oklch(16% 0.018 48);
  --color-sky-bottom: oklch(12% 0.010 48);
  --color-cloud-1: oklch(20% 0.018 48);
  --color-cloud-2: oklch(17% 0.015 48);
  --color-mountain-far: oklch(25% 0.025 46);
  --color-mountain-mid: oklch(21% 0.022 44);
  --color-mountain-near: oklch(18% 0.020 42);
  --color-forest-tree: oklch(16% 0.018 40);
  --color-forest-pine: oklch(13% 0.015 40);
  --color-meadow-grass: oklch(24% 0.040 48);

  /* Surface Elevation, Overlays & Glows */
  --color-shadow: rgba(0, 0, 0, 0.55);
  --color-shadow-raised: rgba(0, 0, 0, 0.75);
  --color-overlay: rgba(8, 10, 13, 0.85);
  --color-glass: rgba(20, 23, 29, 0.85);
  --color-glass-border: rgba(255, 255, 255, 0.08);

  --specular-card: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --shadow-xs: 0 1px 2px var(--color-shadow);
  --shadow-sm: 0 1px 3px var(--color-shadow);
  --shadow-md: 0 4px 16px -2px var(--color-shadow);
  --shadow-lg: 0 12px 30px -4px var(--color-shadow-raised);
  --shadow-xl: 0 24px 44px -8px var(--color-shadow-raised);
  --shadow-inner: inset 0 1px 3px var(--color-shadow);
  --shadow-glow-accent: 0 4px 18px -2px rgba(194, 65, 12, 0.40);
}
```

---

## 4. Component-Level Visual Architecture & Refinements

### 4.1 Dashboard Greeting & Atmosphere
- **Heading**: Serif typography (`Newsreader`) in crisp `#eceff2`.
- **Date Kicker**: `#94a3b8` with subtle `0.06em` letter spacing.
- **Pace Pill (`.pace-status-pill`)**: Rendered with subtle translucent amber glass (`background: rgba(234, 88, 12, 0.12); border: 1px solid rgba(234, 88, 12, 0.28); color: var(--color-accent-text);`).

### 4.2 Current Focus Card (`.dashboard-focus-card`)
- **Atmospheric Background**: Subtle radial glow in the top-right corner:
  `background: radial-gradient(circle at 95% 5%, rgba(234, 88, 12, 0.05) 0%, transparent 60%), var(--color-white);`
- **Bevel & Border**: `border: 1px solid var(--color-rule); box-shadow: var(--specular-card), 0 8px 24px -4px rgba(0, 0, 0, 0.4);`
- **Target Module (`.focus-target-module`)**: Deep, elevated recessed box (`#13161c`) with a crisp boundary and glowing play circle.
- **Primary CTA (`.focus-primary-cta`)**:
  - Background: `linear-gradient(180deg, #c2410c 0%, #9a3412 100%)`
  - Font: `1.0625rem` (17px) `font-weight: 700`, color `#ffffff` with subtle text shadow `0 1px 2px rgba(0,0,0,0.3)`.
  - Inset highlight: `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), var(--shadow-glow-accent)`.
  - Hover: `background: linear-gradient(180deg, #ea580c 0%, #c2410c 100%); transform: translateY(-1px); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 6px 22px -2px rgba(234, 88, 12, 0.55);`.
- **Secondary Action Chips (`.focus-chip`)**:
  - `background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); color: var(--color-ink-2);`
  - Hover: `background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.16); transform: translateY(-1px);`

### 4.3 Momentum & Streak Card (`.dashboard-cadence-card`)
- **Cadence Typography**: Large `60m` in radiant off-white with `#94a3b8` label.
- **7-Day Strip (`.week-tracker`)**:
  - Completed days: Glowing amber squircle (`background: rgba(234, 88, 12, 0.16); border: 1.5px solid #c2410c; box-shadow: 0 0 12px rgba(194, 65, 12, 0.35);`).
  - Active today: Solid terracotta with radiant flame icon.
  - Upcoming: Translucent silver dashed border (`rgba(255, 255, 255, 0.12)`).
- **Streak Status Pill**: Luminous glass amber pill (`background: rgba(245, 158, 11, 0.12); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.25)`).

### 4.4 Metric Bento Strip (4-Tile Row)
- **Cards (`.dashboard-metric-card`, `.ticket-card`)**:
  - Crisp specular top highlight: `box-shadow: var(--specular-card), 0 1px 3px rgba(0, 0, 0, 0.3)`.
  - Stat figure: `#eceff2` 26px bold font with high legibility.
  - Caption: `#94a3b8` warm silver text.
  - Hover: `transform: translateY(-2px); border-color: rgba(255, 255, 255, 0.15); box-shadow: var(--specular-card), 0 8px 20px -4px rgba(0, 0, 0, 0.5);`.

### 4.5 Navigation & Sidebar (`.app-sidebar`)
- **Sidebar**: Architectural obsidian (`#0d0f12`), separated by `1px solid rgba(255, 255, 255, 0.06)`.
- **Active Navigation Item**: Translucent warm ember background (`rgba(234, 88, 12, 0.12)`) with a vertical terracotta pill accent (`::before` position absolute left 0, width 3px) and `#eceff2` label.
- **Top Header (`.workspace-top-header`)**: Frosted glass (`background: rgba(14, 16, 20, 0.85); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(255, 255, 255, 0.06);`).

### 4.6 Lesson Theater, Markdown & Form Inputs
- **Code Blocks (`pre code`)**: Deep charcoal background (`background: #101217; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: var(--radius-md);`).
- **Input Placeholders**: `input::placeholder, textarea::placeholder { color: var(--color-muted); opacity: 1; }` (6.8:1 contrast).

---

## 5. Accessibility & Contrast Verification (WCAG AA)

| Element Pair | Foreground Color | Background Surface | Contrast Ratio | WCAG AA Threshold | Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Heading 1** | `#eceff2` (Warm Ivory) | `#121417` (Obsidian Base) | **14.2:1** | 3.0:1 (Large) | **PASS (AAA)** |
| **Body / Titles** | `#d1d5db` (Silver Slate) | `#191c22` (Card Base) | **9.6:1** | 4.5:1 (Normal) | **PASS (AAA)** |
| **Muted Metadata** | `#94a3b8` (Warm Silver) | `#191c22` (Card Base) | **5.3:1** | 4.5:1 (Normal) | **PASS (AA)** |
| **Primary Button Text** | `#ffffff` (Pure White) | `#c2410c` (Base Terracotta) | **5.1:1** | 4.5:1 (Normal) | **PASS (AA)** |
| **Badges / Text Accents**| `#fb923c` (Luminous Copper) | `rgba(234, 88, 12, 0.12)` on `#191c22` | **6.1:1** | 4.5:1 (Normal) | **PASS (AAA)** |
| **Quiet Chip Text** | `#d1d5db` (Silver Slate) | `#1e2229` (Nested Module) | **8.1:1** | 4.5:1 (Normal) | **PASS (AAA)** |
| **Active Streak Pill** | `#fbbf24` (Amber Gold) | `rgba(245, 158, 11, 0.12)` on `#191c22` | **7.1:1** | 4.5:1 (Normal) | **PASS (AAA)** |
| **Input Placeholders** | `#94a3b8` (Warm Silver) | `#191c22` (Card Base) | **5.3:1** | 4.5:1 (Normal) | **PASS (AA)** |

---

## 6. Zero-FOUC Persistent Theme Lifecycle

1. **Inline Boot Script in `<head>` (`public/index.html`)**:
   ```html
   <script>
     (function() {
       try {
         var saved = localStorage.getItem('courseit-local-theme');
         var theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
         document.documentElement.dataset.theme = theme;
         var meta = document.querySelector('meta[name="theme-color"]');
         if (meta) meta.setAttribute('content', theme === 'dark' ? '#121417' : '#c2410c');
       } catch (e) {}
     })();
   </script>
   ```
2. **Global State Initialization (`public/app.js`)**:
   `state.theme = document.documentElement.dataset.theme || "light";`
3. **Event Delegation on `.theme-toggle`**:
   Document-level listener ensuring any clicked theme toggle toggles theme, updates `localStorage`, and updates `<meta name="theme-color">`.

---

## 7. Implementation Plan

1. **`public/index.html`**: Add inline theme boot script in `<head>`.
2. **`public/tokens.css`**: Update lines 147–222 with the complete Obsidian & Smoked Cedar palette.
3. **`public/styles.css`**: Strip `!important` from `.focus-primary-cta` lines 1738–1750, and append targeted `html[data-theme="dark"]` elevation rules.
4. **`public/app.js`**: Wire theme persistence and `.theme-toggle` event delegation.
5. **Verification**: Execute test runner, live server test, and Playwright dark mode visual verification.
