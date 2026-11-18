# Design Specification: Transparent Video Navigation, Uncropped Viewport & Stageshow Player Component (V1.0.0)
## Zero-Crop Video Viewport, Translucent Floating Controls, Zero YouTube Branding & Stageshow Interactive Showcase

**Feature**: Transparent Video Navigation, Uncropped Viewport, YouTube Branding Suppression & Stageshow Showcase  
**Status**: Draft for EGM Dual Review  
**Version**: 1.0.0  
**Date**: 2026-11-16  
**Target Files**:
- `.agents/skills/stageshow/examples/courseit-player/index.tsx`: Stageshow scene showing uncropped VS Code lecture, translucent floating navigation bar, auto-hide cursor cycle, and seamless transition to the "Module Completed" modal card.
- `.agents/skills/stageshow/examples/courseit-player/player.css`: Stage styling, translucent scrims, typography tokens, completed card badge glow, and responsive compact layout (358px).
- `.agents/skills/stageshow/playground/catalog.ts`: Register `courseit-player` under Curated Scenes.
- `public/styles.css`: Video player uncropping (`transform: none`, removal of bottom scrim, transparent floating gradient with backdrop-filter blur and drop shadows, auto-hide transitions).
- `public/app.js`: Video completion overlay timing and clean iframe parameters.

---

## 1. Executive Summary & Problem Analysis

### 1.1 The Problems
1. **Video Cropping / Clipping (Chopped Terminals & Line Numbers)**:
   - In `public/styles.css:2564`, `.custom-video-frame-wrapper iframe` was styled with `transform: scale(1.035)`. In an `overflow: hidden` container, this 3.5% scale chops off ~19px from the top and bottom, and ~34px from the left and right.
   - For programming courses (such as the Python and JavaScript series), instructor IDEs have terminal panels, line numbers, and status bars docked at the perimeter. This scaling chopped off tabs (`DEBUG CONSOLE PROBLEMS OUTPUT TERMINAL > Pyt`) as shown in user screenshot `media_1794812376653_0c72303c.png`.
   - In `public/styles.css:2569-2578`, `.custom-player-bottom-scrim` drew a solid black `#080c08` rectangle of height `48px` (and `56px` in fullscreen) over the bottom of the video, permanently blinding the learner to any code or terminal output at the bottom.
2. **Opaque Solid Navigation Bar**:
   - In `public/styles.css:2825-2839`, `.custom-player-controls` used a heavy opaque gradient (`#050805 0% to 45%`, `0.96 at 70%`), creating an impenetrable black wall across the lower third of the video whenever controls were visible.
3. **YouTube Branding & End-Screen Leakage**:
   - The user requires "without youtube show branding". YouTube's default embed can show watermarks, channel titles, or "More..." recommendation tiles on pause or completion.
   - Rather than crudely cropping the video, branding suppression must be achieved via:
     - Embedding with `controls=0&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0&playsinline=1`.
     - Keeping `pointer-events: none` on the iframe so YouTube never receives cursor events that trigger hover cards.
     - Using `#player-click-overlay` for custom playback handling.
     - Promptly displaying our custom, branded "Module Completed" modal card upon video end or lesson completion, preventing YouTube's post-play recommendation grid from ever appearing.
4. **Stageshow Interactive Demonstration**:
   - The user requested "design this using stage show skill", referencing the "Module Completed" card (`media_1794812345556_3cb38e3c.png`), the transparent player controls (`media_1794812366443_e1d7148e.png`), and the uncut terminal view (`media_1794812376653_0c72303c.png`).
   - A dedicated Stageshow example (`courseit-player`) must be built, showcasing the uncropped video, the translucent floating control bar, auto-hide behavior, and the transition to the completed module card.

---

## 2. Architecture & Implementation Specifications

### 2.1 Component A: Stageshow Scene (`examples/courseit-player/`)

#### 2.1.1 Visual Hierarchy & Tokens
- **Stage Size**: `720 × 520` (standard widescreen player aspect ratio) with compact mode at `358 × 520`.
- **Ground / Window**: `Window` with `chrome="glass"` and title `CourseIt — Writing and Running Your First Python Program`.
- **Lecture Viewport (Uncropped)**:
  - Realistic VS Code code editor simulation: dark theme (`#181a1b`), sidebar explorer, active Python script (`main.py`), and bottom integrated terminal (`TERMINAL > Python 3.12.2`) clearly visible from bottom edge to top breadcrumbs without clipping.
  - Video instructor avatar/PIP thumbnail in top-right corner.
- **Translucent Floating Player Controls**:
  - Floating bottom bar with subtle dark gradient: `linear-gradient(to top, rgba(0, 0, 0, 0.78) 0%, rgba(0, 0, 0, 0.28) 65%, transparent 100%)`.
  - Frosted glass blur: `backdrop-filter: blur(8px)`.
  - Drop shadow on icons and timer: `drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8))`.
  - Authentic icons: Play/Pause, Rewind 10s, Forward 10s, Volume with level bar, Timestamp (`2:55 / 6:09`), CC badge, Settings gear, Miniplayer icon, Fullscreen icon.
  - Thin terracotta/orange scrubber progress bar (`#ea580c`).
- **Module Completed Card**:
  - Dark floating card (`#121612`, border `1px solid rgba(255, 255, 255, 0.12)`, `border-radius: 18px`, `box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6)`).
  - Eyebrow badge: `✔ MODULE COMPLETED` with terracotta border and soft glow (`rgba(234, 88, 12, 0.15)`).
  - Title: Editorial serif (`Fraunces`, `Georgia`, serif), `Writing and Running Your First Python Program`.
  - Subtitle: `You've mastered this section. Keep your study momentum going strong.`
  - Actions:
    - `↺ Replay module`: Dark pill button with border (`border: 1px solid rgba(255, 255, 255, 0.2)`).
    - `Next lesson →`: Vibrant terracotta filled pill button (`background: #c2410c`, text `#ffffff`).
  - Toast chip below: `Lesson complete.` with subtle border.

#### 2.1.2 Stageshow Script Choreography
```typescript
interface PlayerState {
  playing: boolean
  progress: number // 0 to 100
  timeText: string
  controlsVisible: boolean
  moduleCompleted: boolean
  nextClicked: boolean
}
```
- **Beat 1 (0ms - 1000ms)**: Video is actively playing (`playing: true, progress: 48, timeText: '2:55 / 6:09'`). Controls are visible.
- **Beat 2 (1000ms - 2200ms)**: Inactivity timeout triggers auto-hide. Cursor idles off-center. Controls smoothly fade to `opacity: 0` (`controlsVisible: false`). The full uncropped code lecture and terminal are 100% visible.
- **Beat 3 (2200ms - 3400ms)**: Cursor moves into the player area. Controls instantly wake up (`controlsVisible: true`), revealing the translucent glass bar.
- **Beat 4 (3400ms - 4600ms)**: Video reaches end of duration (`progress: 100, timeText: '6:09 / 6:09'`). Player transitions: controls fade, and the "Module Completed" modal card smoothly scales into view with backdrop vignette.
- **Beat 5 (4600ms - 6000ms)**: Cursor moves to `Next lesson →` button, clicks (`a.click('next-btn')`), button pulses with active state, and payoff holds for evaluation.

---

### 2.2 Component B: CourseIt Application Engine Fixes

#### 2.2.1 Uncropped Video Frame (`public/styles.css`)
```css
/* Ensure iframe is 100% uncropped and unscaled */
.custom-video-frame-wrapper iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  pointer-events: none;
  transform: none !important; /* Zero crop: lines and terminals remain 100% visible */
  object-fit: contain;
}

/* Eliminate bottom black blocking scrim completely */
.custom-player-bottom-scrim {
  display: none !important;
}

:fullscreen .custom-player-bottom-scrim,
.is-pseudo-fullscreen .custom-player-bottom-scrim {
  display: none !important;
}
```

#### 2.2.2 Transparent Floating Player Controls (`public/styles.css`)
```css
/* Translucent Floating Controls */
.custom-player-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 25;
  padding: var(--space-4) var(--space-4) var(--space-3);
  background: linear-gradient(to top, 
    rgba(8, 12, 8, 0.78) 0%, 
    rgba(8, 12, 8, 0.45) 50%, 
    rgba(8, 12, 8, 0.15) 80%, 
    transparent 100%
  ) !important;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: auto;
}

/* Ensure contrast on all backgrounds with crisp text/icon drop-shadows */
.player-ctrl-btn,
.player-time-display {
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.85));
}
```

#### 2.2.3 Zero-Branding YouTube Confinement & Completion Transition (`public/app.js`)
- Ensure iframe URL always uses `controls=0&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0&playsinline=1`.
- Ensure `#player-ended-overlay` triggers cleanly on video end or when time >= endSeconds, instantly displaying the branded Module Completed card so YouTube end-screen video recommendations are never visible.

---

## 3. Verification & Acceptance Criteria
1. **Stageshow Rehearsal**:
   - `node scripts/film.mjs "http://localhost:4174/?capture=courseit-player" --still --out stageshow_player_rehearsal.png` completes with zero visual defects.
   - Contact sheet verified across wide (720px) and compact (358px).
2. **Video Uncropped**:
   - `transform: none` verified on iframe.
   - `.custom-player-bottom-scrim` verified hidden.
   - Terminal status lines and line numbers visible right up to the video boundary.
3. **Transparent Navigation**:
   - Floating translucent gradient verified with `backdrop-filter: blur(8px)`.
   - Controls auto-hide completely when idle after 2.5s.
4. **All Regression Tests Pass**:
   - `scripts/test_runner.mjs` passes 31/31.
   - `scripts/test_live_server.mjs` passes 100%.
