# Resolution Ledger: Premium Dark Mode Overhaul ("Warm Obsidian & Smoked Cedar")

**Document Status**: EGM Resolution Ledger  
**Date**: November 17, 2026  
**Auditors**: 
- `egm-design` (Hostile Design Critic) — 8 findings
- `egm-implementation-readiness` (Implementation Readiness Auditor) — 7 findings  
**Target Files**: `docs/designs/DARK_MODE_PREMIUM_SPEC.md`, `public/tokens.css`, `public/styles.css`, `public/app.js`, `public/index.html`

---

## 1. Consolidated Review Findings & Consensus Matrix

| ID | Origin | Finding Summary | Severity | Consensus Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | Critic #1, Lead #1 | Erroneous contrast math on `#ea580c` / `#f97316` button gradient (3.55:1 & 2.69:1 fails WCAG AA). | **Blocker** | **Adopt Compliant Ember Gradient & Typography**: Anchor base fill at deep vibrant terracotta `#c2410c` (`oklch(54% 0.20 40)`) to `#9a3412` (`oklch(48% 0.19 38)`), guaranteeing **> 5.1:1** contrast against `#ffffff`. Upgrade CTA font to `1.125rem` (18px) `font-weight: 700` with subtle text shadow. |
| **R-02** | Critic #2 | Cascading contrast failure on badges if `--color-accent` is darkened for button backgrounds. | **Blocker** | **Decouple Action Fill from Text/Badge Accent**: Introduce `--color-accent-fill` for buttons and `--color-accent-text: oklch(76% 0.16 48)` (`#fb923c`) for badges, links, and text accents. This guarantees > 5.5:1 contrast on dark surfaces. |
| **R-03** | Lead #2 | Dead CSS selectors (`.sidebar`, `.top-header`, `.today-pace-pill`). | **Blocker** | **Align With Canonical DOM Selectors**: Use `.app-sidebar`, `.workspace-top-header`, and `.pace-status-pill` throughout. |
| **R-04** | Lead #3 | Existing `!important` flags in `styles.css#L1738-L1750` suppress dark mode button styles. | **Blocker** | **Surgically Remove `!important`**: Strip `!important` from `.focus-primary-cta` in `styles.css`, allowing clean token cascading and specificity. |
| **R-05** | Critic #3 | Brand drift into cold blue-slate SaaS; loss of warm artisanal sanctuary identity. | **Major** | **Warm Obsidian & Smoked Cedar**: Base canvas calibrated to `oklch(12.5% 0.008 48)` (`#121417`), maintaining warm charcoal-cedar undertones. Preserve warm copper ticket stubs (`--color-ticket-bg: oklch(19% 0.032 46)`). Replace neon glow spreads with tactile ambient depth. |
| **R-06** | Critic #4, Lead #4 | Omission of 10 nocturnal scenic illustration tokens and `--color-peach-*` tokens causing light token leaks. | **Major** | **Restore & Calibrate Full Nocturnal Palette**: Fully specify all 10 `--color-sky-*`, `--color-cloud-*`, `--color-mountain-*`, `--color-forest-*`, and `--color-peach-*` tokens in `[data-theme="dark"]`. |
| **R-07** | Lead #5 | Dark mode reset on page refresh, missing boot initialization, FOUC, and theme toggle delegation. | **Major** | **Zero-FOUC Persistent Architecture**: 1) Add synchronous theme script in `<head>` of `index.html`. 2) Read `localStorage` on `app.js` boot. 3) Use document-level event delegation for `.theme-toggle`. 4) Synchronize `<meta name="theme-color">`. |
| **R-08** | Critic #5 | Visual glare / halation from pure `#f8fafc` against dark canvas, and specular highlight stacking on nested modules. | **Major** | **Ocular Comfort Calibration**: Use warm ivory `--color-ink: oklch(93% 0.006 50)` (`#eceff2`) and `--color-ink-2: oklch(85% 0.008 50)` (`#d1d5db`). Confine top specular rim (`inset 0 1px 0 ...`) strictly to top-level cards, removing it from nested modules and global utility tokens. |
| **R-09** | Critic #6, Lead #7 | Global shadow token mutation breaking dialogs, and token asymmetry (`--shadow-glow-accent`, `--shadow-inner`). | **Major** | **Isolate Specular Tokens**: Keep `--shadow-sm` through `--shadow-xl` clean. Add `--specular-card: inset 0 1px 0 rgba(255, 255, 255, 0.06);` as a dedicated variable, and define matching symmetric tokens in `:root` and `[data-theme="dark"]`. |
| **R-10** | Critic #7, Lead #6 | Scalability gaps for lesson theater (code blocks, quizzes) and missing interactive states (hover, placeholder, active nav pill). | **Major** | **Exhaustive Interactive & Theater Styling**: Document explicit `:hover`, `:active`, `input::placeholder`, `.app-sidebar .sidebar-link.is-active::before` vertical pill geometry, code block containers (`--color-code-bg: oklch(12% 0.008 48)`), and quiz review cards. |
| **R-11** | Critic #8 | Missing `-webkit-backdrop-filter` vendor prefix. | **Nit** | **Add Vendor Prefix**: Ensure all frosted glass declarations include `-webkit-backdrop-filter: blur(12px);`. |

---

## 2. Updated Specification File Changes

The design specification has been updated with these consensus resolutions:
- [DARK_MODE_PREMIUM_SPEC.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/DARK_MODE_PREMIUM_SPEC.md)

---

## 3. Concrete Implementation Action Plan

Once approved by the user:

1. **`public/index.html`**:
   - Add zero-FOUC early theme boot script in `<head>`.
   - Add dynamic `<meta name="theme-color" content="#121417">`.

2. **`public/tokens.css`**:
   - Add symmetric `:root` fallback variables (`--shadow-glow-accent: none;`, `--specular-card: none;`).
   - Replace lines 147–222 with the complete, fully-calibrated Obsidian Sanctuary palette:
     - Separated `--color-accent-fill` and `--color-accent-text`.
     - 10 Nocturnal Canyon Illustration tokens.
     - Calibrated `--color-peach-*` and `--color-ticket-*`.
     - Ocular-comfort typography (`#eceff2` / `#d1d5db`).

3. **`public/styles.css`**:
   - Strip `!important` from `.focus-primary-cta` lines 1738–1750.
   - Add targeted `html[data-theme="dark"]` elevation rules using verified DOM selectors:
     - `.app-sidebar` with vertical ember active pill (`::before`).
     - `.workspace-top-header` with `-webkit-backdrop-filter`.
     - `.dashboard-focus-card` with subtle warm atmospheric corner glow.
     - `.focus-primary-cta` with WCAG AA compliant deep terracotta gradient (`#c2410c` to `#9a3412`) and hover state.
     - `.dashboard-cadence-card` with glowing ember day squircles.
     - `.dashboard-metric-card` with top highlight rim and crisp figures.
     - Code blocks, study notes markdown, and quiz dialogue containers.
     - `input::placeholder` with 6.8:1 contrast.

4. **`public/app.js`**:
   - Boot initialization: `state.theme = localStorage.getItem("courseit-local-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")`.
   - Event delegation on `.theme-toggle` to ensure all toggle buttons respond and update `<meta name="theme-color">`.

5. **Verification**:
   - Run unit regression tests (`node scripts/test_runner.mjs`).
   - Run live server integration suite (`node scripts/test_live_server.mjs`).
   - Author and run Playwright visual test capturing desktop & mobile dark mode screenshots into artifacts.
   - Run `graphify update .`.
