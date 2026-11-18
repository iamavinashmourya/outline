# EGM Resolution Document: Transparent Video Navigation, Uncropped Viewport & Stageshow Player Component (V1.1.0)
## Formal Resolution of Dual Goldfish Audits (Hostile Design Critic + Implementation Readiness Lead)

**Feature**: Transparent Video Navigation, Uncropped Viewport, YouTube Branding Suppression & Stageshow Showcase  
**Status**: APPROVED & RESOLVED (Post-EGM Dual Review Synthesis)  
**Version**: 1.1.0  
**Date**: 2026-11-16  

---

## 1. Resolution Matrix

| ID | Finding | Source | Resolution | Status |
|---|---|---|---|---|
| **R1** | Selector typo: `.player-ctrl-btn` doesn't exist | Both | Corrected to `.player-btn, .player-time-display`. | **Resolved** |
| **R2** | Fullscreen overrides still have solid `#000000` | Both | Explicitly refactored `:fullscreen .custom-player-controls` and `.is-pseudo-fullscreen` with matching translucent glass tokens. | **Resolved** |
| **R3** | Backdrop-filter hard rectangular edge artifact | Readiness | Added feathered `-webkit-mask-image` and `mask-image` to smoothly fade blur at top of controls. | **Resolved** |
| **R4** | Paused state permanently blurs terminal output | Design | Refactored `resetIdleTimer()` to auto-hide after 3.5s when paused and on `mouseleave` so paused terminal code is 100% visible and unblurred. | **Resolved** |
| **R5** | Scrubber contrast failure over white slides/code | Design | Added high-contrast dark drop-shadow & inset border to `.player-scrubber-track` plus deepened baseline gradient to guarantee WCAG AA 4.5:1. | **Resolved** |
| **R6** | Top vignette scrim darkening code tabs | Both | Added `.is-idle-cursor .custom-player-top-scrim { opacity: 0; }` so top tabs and breadcrumbs are completely unmasked during playback. | **Resolved** |
| **R7** | YouTube recommendation grid flash at video end | Readiness | In `CustomPlayerController.prototype.tick()`, resolve effective duration and trigger module ended at `effectiveEnd - 0.35s` before native YouTube end screen renders. | **Resolved** |
| **R8** | Focus-within trap under `:not(.is-idle)` | Design | Updated CSS so `.custom-player-controls:focus-within` unconditionally forces `opacity: 1 !important; transform: translateY(0) !important;`. | **Resolved** |
| **R9** | Stageshow aspect ratio & 358px compact overflow | Design | Stage calibrated to `720 × 440` (16:9 view) with compact 358px mode hiding secondary controls (miniplayer, 10s skip) and expanding choreography to 12s with 2.8s hold on completed card. | **Resolved** |
| **R10** | Stageshow kit primitives & types | Both | Used kit components (`Window`, `Card`, `Badge`, `Button`, `Toast`), defined `initial` and `poster` states, added `data-target` tags for `--gate` verification. | **Resolved** |

---

## 2. Target File Implementation Plan

### 2.1 File 1: `.agents/skills/stageshow/examples/courseit-player/index.tsx` & `player.css`
- Render 16:9 uncropped lecture viewport with VS Code dark editor, sidebar explorer, terminal panel showing full output, and instructor thumbnail.
- Translucent floating player controls bar with play/pause, 10s skip, volume slider, time `2:55 / 6:09`, CC badge, settings gear, miniplayer, and fullscreen.
- Choreography (12s total):
  - Beat 1 (0-1.2s): Active playback, controls visible.
  - Beat 2 (1.2-3.2s): Inactivity auto-hide. Controls smoothly fade out, revealing 100% uncropped code and terminal.
  - Beat 3 (3.2-5.0s): Cursor moves into player, controls smoothly wake up with translucent frosted glass.
  - Beat 4 (5.0-7.2s): Video ends (`progress: 100`, `6:09 / 6:09`), player smoothly transitions to "Module Completed" modal card.
  - Beat 5 (7.2-12.0s): Cursor hovers and clicks `Next lesson →`, active pulse state, hold payoff for 2.8s.
- Responsive compact mode (`358px`): clean 4-icon layout without overflow.

### 2.2 File 2: `.agents/skills/stageshow/playground/catalog.ts`
- Register `courseit-player` under Curated Scenes.

### 2.3 File 3: `public/styles.css`
- Remove iframe scale: `transform: none !important; width: 100%; height: 100%; object-fit: contain;`.
- Hide bottom scrim: `.custom-player-bottom-scrim { display: none !important; }`.
- Update `.custom-player-controls`, `:fullscreen .custom-player-controls`, and `.is-pseudo-fullscreen .custom-player-controls` with translucent floating gradient, feathered backdrop blur mask, and WCAG AA contrast shadows.
- Add `.is-idle-cursor .custom-player-top-scrim { opacity: 0; }`.
- Fix `.player-btn, .player-time-display { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.85)); }`.
- High-contrast scrubber track styling: `box-shadow: 0 1px 3px rgba(0, 0, 0, 0.75), inset 0 0 0 1px rgba(0, 0, 0, 0.4);`.
- Keyboard focus override: `.custom-player-controls:focus-within { opacity: 1 !important; transform: translateY(0) !important; pointer-events: auto !important; }`.

### 2.4 File 4: `public/app.js`
- Paused idle timer: allow idle timer to run on 3.5s inactivity when paused or on `mouseleave`.
- Watchdog boundary: clamp video end at `effectiveEnd - 0.35s` to display Module Completed card before YouTube recommendations render.
