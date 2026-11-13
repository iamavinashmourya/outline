# CourseIt visual system

A custom learning-workspace identity inspired by CourseIt's organic alpine study sanctuary aesthetic, crafted to look distinctly hand-designed, tactile, and intentional—completely free of generic AI-coded tropes, stock gradient buttons, or cookie-cutter templates.

## Idea

Turn video playlists into an immersive, navigable study sanctuary. Every learning journey is structured as tangible study passes, with clear timeline progress, personalized pace recalculations, and serene focus.

## Look

- **Color Harmony:**
  - **Canvas & Paper:** Natural warm ivory parchment (`oklch(98% 0.012 85)` in light; deep obsidian pine `oklch(18% 0.02 145)` in nocturnal mode).
  - **Primary Action & Brand:** Rich forest olive spruce (`oklch(43% 0.115 135)` in light; luminous meadow moss `oklch(74% 0.15 130)` in dark).
  - **Study Tickets & Stats:** Perforated warm moss lichen cards (`oklch(85% 0.09 125)` in light; deep olive bark in dark) with physical ticket punch-out notches.
  - **Status Accents:** Soft sunset peach/terracotta (`oklch(92% 0.04 55)`) for study alerts, retakes, and pending syllabus topics.
  - **Ink:** Deep pine charcoal (`oklch(20% 0.025 140)`) with warm slate-moss secondary copy.
- **Typography:**
  - **Display:** `Newsreader` / `Fraunces` — elegant, optical-size editorial serif with warm human letterforms for titles and emphatic moments.
  - **Interface & Reading:** `Plus Jakarta Sans` — refined, crisp, human-centered grotesque with generous counters and excellent legibility.
  - **Cadence & Timestamps:** `IBM Plex Mono` — calibrated monospace for video timestamps, duration math, and metrics.
- **Visual Signatures:**
  - **Floating Pill Navigation Bar:** Translucent frosted pill with CourseIt insignia, navigation links, theme switcher, and forest olive action button.
  - **Panoramic Mountain Landscape Art:** Bespoke vector landscape illustrations depicting layered mountain peaks with snowy crests, sunset clouds, soaring bird silhouettes, and evergreen pine forests.
  - **Frosted Glass Dashboard Hero:** Overlaid translucent banner card displaying current date, personal greeting, remaining daily lesson count, and direct resume action.
  - **Perforated Ticket-Stub Metric Strip:** Tactile connected study tickets with circular side punch-out perforations for Streak, Lessons this week, Quiz score, and Watched time.
  - **Two-Column Syllabus Showcase:** Strikethrough playlist time (6h 02m) transitioning to personalized study time (2h 40m), syllabus status pills (Known vs To learn), distraction-free player mock, and interactive quiz replay snippet.

## Motion Brief

- **Purpose:** Explain state changes, confirm user input (hover, active press, focus), preserve spatial continuity on popovers and drawers, and eliminate jarring transitions without adding ornamental latency.
- **Frequency:**
  - Frequent interactions (nav links, buttons, form inputs): Brisk micro-transitions (`120ms`) with subtle `1px` press elevation.
  - Occasional state changes (menus, dialogs, course tabs): Concise functional transitions (`200ms`) with responsive deceleration.
  - Decorative loops / autoplay: None.
- **Properties:** Transitions are strictly restricted to `transform` and `opacity`. No layout properties (`width`, `height`, `top`, `left`) are animated.
- **Origin & Direction:** Menus and popovers originate from their triggers using `scale(0.98)` to `scale(1)` with deceleration easing. Rapidly reversed actions continue cleanly from current CSS state.
- **Personality:** Brisk, grounded, organic, responsive deceleration; zero rubber-band bounce.
- **Reduced Motion:** Full `@media (prefers-reduced-motion: reduce)` support that removes all travel and scaling while preserving immediate color, opacity, and state feedback.
- **Risk:** Zero frame-by-frame script loops or heavy filter transitions.

## Motion Tokens

- `--dur-micro: 120ms`, `--dur-short: 200ms`, `--dur-medium: 320ms`
- `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`
- `--ease-in: cubic-bezier(0.7, 0, 0.84, 0)`
- `--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)`
