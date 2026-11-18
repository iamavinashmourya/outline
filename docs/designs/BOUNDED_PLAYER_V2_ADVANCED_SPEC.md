# Design Specification: Advanced Bounded Video Player (V2.3.0)
## Complete YouTube Parity: Ambient Mode, Stable Volume, Audio Track, Adjustable Quality & Zero-Bleed Masking

**Feature**: Advanced Bounded Video Player with Complete YouTube Options & Zero Native Chrome Bleed  
**Status**: Resolved & Turnkey Ready (Post-EGM Dual Review Synthesis)  
**Version**: 2.3.0  
**Date**: 2026-11-14  
**Target Files**:
- `public/app.js`: Authentic YouTube SVG icons, Ambient mode stage engine, Stable volume perceptual controller, Audio track selector, Adjustable quality switcher, Zero-leakage opaque masking, Multi-panel settings navigation, Complete lifecycle teardown.
- `public/styles.css`: Alpine Sanctuary player styling, ambient stage bloom glow, opaque zero-bleed controls bar, top vignette scrim, settings submenus, WAI-ARIA toggle switches, 44px mobile touch targets, reduced-motion degradation.

---

## 1. Executive Summary & Problem Resolution

### 1.1 Problems Addressed
1. **Button Icons Aesthetic & Alignment**:
   - Replace generic chevron glyphs with authentic, crisp YouTube-style icons:
     - **Rewind 10s**: Counter-clockwise 270° circular arc with arrowhead and bold "10" centered within the circle.
     - **Forward 10s**: Clockwise 270° circular arc with arrowhead and bold "10" centered within the circle.
     - Normalized `viewBox="0 0 24 24"`, 1.8px stroke geometry for Play/Pause, Volume, CC, Settings Gear, Theater, and Fullscreen.
2. **Native YouTube Chrome Bleeding Behind Custom Controls**:
   - In `media_1794662312518_ecddb856.png`, YouTube's native bottom chrome ("More videos", YouTube logo, share button) was visible through the semi-transparent gradient.
   - *Review finding*: An aggressive 12% asymmetric crop destroys code lectures by clipping line numbers, terminal status lines, and top IDE breadcrumbs.
   - *Resolution*: Non-destructive masking architecture:
     - Keep true 16:9 uncropped video (`width: 100%; height: 100%`).
     - Set `.custom-player-controls` to an **opaque high-density Alpine Sanctuary backdrop** (`background: rgba(14, 18, 14, 0.98); backdrop-filter: blur(16px); border-top: 1px solid rgba(255, 255, 255, 0.08); z-index: 25;`), covering the bottom 52px where YouTube docks its chrome.
     - Top subtle vignette scrim (`.custom-player-top-scrim`, height 36px, `linear-gradient(to bottom, rgba(14, 18, 14, 0.8), transparent)`) to obscure YouTube's top overlay on pause.
     - Strict `pointer-events: none !important;` on the iframe with `#player-click-overlay` covering the active viewport so YouTube never receives hover/pointer events.
3. **Adjustable Quality Setting**:
   - Interactive **Quality Submenu** in Settings mapping to YouTube's exact API tokens:
     - `auto` -> `Auto (recommended)`
     - `hd1080` -> `1080p (HD)`
     - `hd720` -> `720p (HD)`
     - `large` -> `480p`
     - `medium` -> `360p`
     - `small` -> `240p`
     - `tiny` -> `144p`
   - Dynamically calls `youtubePlayer.setPlaybackQuality(q)` and `setPlaybackQualityRange(q, q)`, listens to `onPlaybackQualityChange` event to update radio checkmarks, and remembers selection in `localStorage.setItem('courseit-player-quality', q)`.
4. **Ambient Mode (Adjustable)**:
   - External stage wrapper architecture (`.custom-player-stage` wrapping `.player-ambient-glow` and `.custom-video-player-container`) to avoid `overflow: hidden` clipping.
   - Procedural Alpine Sanctuary Color Harmony Engine cycling through ambient forest spruce (`#2e7d32`), deep pine (`#152217`), and warm ember tones (avoids cross-origin canvas `getImageData()` security exceptions).
   - Automatically disabled on `:fullscreen`, `.is-pseudo-fullscreen`, `@media (prefers-reduced-motion: reduce)`, and mobile viewports (`max-width: 768px`) to conserve battery and eliminate GPU overhead.
   - Interactive toggle switch (`On` / `Off`) with WAI-ARIA `role="switch"` and `localStorage.setItem('courseit-player-ambient', bool)` persistence.
5. **Stable Volume (Adjustable)**:
   - Perceptual Loudness Equalization Curve via `youtubePlayer.setVolume()`: soft logarithmic curve mapping the 0–100 slider to an 80% peak volume ceiling to prevent sudden sound bursts while enhancing vocal intelligibility in the 20–60% range.
   - Interactive toggle switch (`On` / `Off`) with WAI-ARIA `role="switch"` and `localStorage.setItem('courseit-player-stable-volume', bool)` persistence.
6. **Audio Track (Adjustable)**:
   - Interactive **Audio Track Submenu** in Settings querying available multi-language tracks via `youtubePlayer.getAvailableAudioTracks?.()`, with safe fallback to `Original (Default)` for standard single-track streams.

---

## 2. Technical Architecture & DOM Structure

### 2.1 Stage Wrapper Hierarchy (`renderCustomVideoPlayer`)

```html
<div class="custom-player-stage" id="custom-player-stage">
  <!-- Ambient Mode Glow Backdrop -->
  <div class="player-ambient-glow is-hidden" id="player-ambient-glow" aria-hidden="true"></div>

  <!-- Video Player Container -->
  <div class="lesson-player custom-video-player-container" id="custom-player-container" tabindex="0" role="region" aria-label="Video lesson player">
    <!-- Top Vignette Scrim (Masks YouTube title/share on pause) -->
    <div class="custom-player-top-scrim" aria-hidden="true"></div>

    <div class="custom-video-frame-wrapper">
      <iframe id="lesson-youtube-player"
              data-video-id="..."
              data-course="..."
              data-lesson="..."
              data-start-seconds="0"
              data-end-seconds="100"
              data-watch-seconds="100"
              data-next-href="/courses/.../2"
              src="https://www.youtube.com/embed/VIDEO_ID?enablejsapi=1&origin=...&controls=0&disablekb=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&start=0&end=100"
              title="Lesson Title"
              loading="lazy"
              referrerpolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              tabindex="-1">
      </iframe>
      <div class="custom-video-click-overlay" id="player-click-overlay" title="Click to play / pause, double-click for fullscreen"></div>
    </div>

    <!-- Center Action Ripple & Spinner -->
    <div class="custom-player-center-action is-hidden" id="player-center-action" aria-hidden="true">
      <div class="center-play-icon" id="center-play-icon">▶</div>
    </div>
    <div class="custom-player-buffering-spinner is-hidden" id="player-buffering-spinner" aria-hidden="true">
      <div class="spinner-ring"></div>
    </div>

    <!-- Module Ended Celebration Overlay -->
    <div class="custom-player-ended-overlay is-hidden" id="player-ended-overlay">
      <div class="ended-card">
        <div class="ended-badge">✓ Module Completed</div>
        <h3 class="ended-title">...</h3>
        <p class="ended-summary">You have finished this module’s video lecture.</p>
        <div class="ended-actions">
          <button class="button button-quiet" type="button" id="btn-replay-module">↺ Replay module</button>
          <a class="button button-primary" href="..." id="btn-next-lesson">Next lesson →</a>
        </div>
        <div class="ended-autoplay-countdown" id="ended-autoplay-timer">Autoplaying next lesson in 3s...</div>
      </div>
    </div>

    <!-- Custom Controls Bottom Bar -->
    <div class="custom-player-controls" id="custom-player-controls">
      <!-- Bounded Scrubber Track -->
      <div class="player-scrubber-track" id="player-scrubber" role="slider" aria-label="Module timeline" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
        <div class="scrubber-buffer-bar" id="scrubber-buffer"></div>
        <div class="scrubber-play-bar" id="scrubber-play"></div>
        <div class="scrubber-thumb" id="scrubber-thumb"></div>
        <div class="scrubber-hover-preview is-hidden" id="scrubber-tooltip">0:00</div>
      </div>

      <!-- Controls Row -->
      <div class="player-controls-row">
        <div class="controls-group-left">
          <button class="player-btn" type="button" id="player-btn-play" aria-label="Play (Space)">[Play SVG]</button>
          <button class="player-btn" type="button" id="player-btn-rewind" aria-label="Rewind 10 seconds (J or Left Arrow)">[Rewind 10s SVG]</button>
          <button class="player-btn" type="button" id="player-btn-forward" aria-label="Forward 10 seconds (L or Right Arrow)">[Forward 10s SVG]</button>
          <div class="player-volume-group">
            <button class="player-btn" type="button" id="player-btn-mute" aria-label="Mute (M)">[Volume SVG]</button>
            <div class="player-volume-slider-wrapper">
              <input type="range" class="player-volume-slider" id="player-volume-slider" min="0" max="100" value="100" aria-label="Volume">
            </div>
          </div>
          <div class="player-time-display" id="player-time-display">
            <span id="player-time-current">0:00</span> / <span id="player-time-duration">1:40</span>
          </div>
        </div>

        <div class="controls-group-right">
          <button class="player-btn" type="button" id="player-btn-cc" aria-label="Subtitles (C)" aria-pressed="false">[CC SVG]</button>
          
          <!-- Settings Flyout Menu -->
          <div class="player-settings-wrapper">
            <button class="player-btn" type="button" id="player-btn-settings" aria-label="Settings" aria-expanded="false" aria-haspopup="true">[Gear SVG]</button>
            <div class="player-settings-menu is-hidden" id="player-settings-menu" role="menu">
              <!-- Main Settings Panel -->
              <div id="settings-panel-main" class="settings-panel">
                <div class="settings-menu-header">Playback Settings</div>
                <button type="button" class="settings-menu-item" data-open-panel="speed">
                  <span>Playback speed</span><span class="settings-value" id="current-speed-label">1x</span>
                </button>
                <button type="button" class="settings-menu-item" data-open-panel="quality">
                  <span>Quality</span><span class="settings-value" id="current-quality-label">Auto</span>
                </button>
                <button type="button" class="settings-menu-item" data-open-panel="audio">
                  <span>Audio track</span><span class="settings-value" id="current-audio-label">Original</span>
                </button>
                <div class="settings-menu-item settings-toggle-row" id="player-toggle-ambient" role="switch" aria-checked="true" tabindex="0">
                  <span>Ambient mode</span>
                  <span class="settings-switch" aria-hidden="true"><span class="settings-switch-thumb"></span></span>
                </div>
                <div class="settings-menu-item settings-toggle-row" id="player-toggle-stable-volume" role="switch" aria-checked="true" tabindex="0">
                  <span>Stable volume</span>
                  <span class="settings-switch" aria-hidden="true"><span class="settings-switch-thumb"></span></span>
                </div>
              </div>

              <!-- Speed Submenu -->
              <div id="settings-panel-speed" class="settings-panel is-hidden">
                <button type="button" class="submenu-back" data-back-panel="main">← Playback speed</button>
                <div class="submenu-options">
                  <button type="button" class="submenu-item" data-speed="0.5">0.5x</button>
                  <button type="button" class="submenu-item" data-speed="0.75">0.75x</button>
                  <button type="button" class="submenu-item is-selected" data-speed="1">Normal (1x)</button>
                  <button type="button" class="submenu-item" data-speed="1.25">1.25x</button>
                  <button type="button" class="submenu-item" data-speed="1.5">1.5x</button>
                  <button type="button" class="submenu-item" data-speed="1.75">1.75x</button>
                  <button type="button" class="submenu-item" data-speed="2">2x</button>
                </div>
              </div>

              <!-- Quality Submenu -->
              <div id="settings-panel-quality" class="settings-panel is-hidden">
                <button type="button" class="submenu-back" data-back-panel="main">← Quality</button>
                <div class="submenu-options" id="quality-options-list">
                  <button type="button" class="submenu-item is-selected" data-quality="auto">Auto (recommended)</button>
                  <button type="button" class="submenu-item" data-quality="hd1080">1080p (HD)</button>
                  <button type="button" class="submenu-item" data-quality="hd720">720p (HD)</button>
                  <button type="button" class="submenu-item" data-quality="large">480p</button>
                  <button type="button" class="submenu-item" data-quality="medium">360p</button>
                  <button type="button" class="submenu-item" data-quality="small">240p</button>
                  <button type="button" class="submenu-item" data-quality="tiny">144p</button>
                </div>
              </div>

              <!-- Audio Track Submenu -->
              <div id="settings-panel-audio" class="settings-panel is-hidden">
                <button type="button" class="submenu-back" data-back-panel="main">← Audio track</button>
                <div class="submenu-options" id="audio-options-list">
                  <button type="button" class="submenu-item is-selected" data-audio-track="default">Original (Default)</button>
                </div>
              </div>
            </div>
          </div>

          <button class="player-btn" type="button" id="player-btn-theater" aria-label="Theater mode (T)">[Theater SVG]</button>
          <button class="player-btn" type="button" id="player-btn-fullscreen" aria-label="Fullscreen (F)">[Fullscreen SVG]</button>
        </div>
      </div>
    </div>
  </div>
</div>
```

---

## 3. Exact SVG Definitions (Authentic YouTube Parity)

```javascript
// Authentic YouTube-style Rewind 10s (counter-clockwise arc with '10')
const playerRewind10Svg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 5V1L7 5l5 4V6a6 6 0 1 1-6 6" />' +
    '<text x="12" y="14.5" font-size="7" font-weight="700" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle" fill="currentColor" stroke="none">10</text>' +
  '</svg>';

// Authentic YouTube-style Forward 10s (clockwise arc with '10')
const playerForward10Svg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 5V1l5 4-5 4V6a6 6 0 1 0 6 6" />' +
    '<text x="12" y="14.5" font-size="7" font-weight="700" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle" fill="currentColor" stroke="none">10</text>' +
  '</svg>';
```

---

## 4. Procedural Ambient Color & Stable Volume Implementation

### 4.1 Procedural Ambient Color Harmony
```javascript
updateAmbientGlow(timeSec) {
  if (!this.ambientEnabled || !this.ambientGlow) return;
  const baseHue = 135; // Alpine spruce green base
  const shift = Math.floor((timeSec * 2) % 60);
  const h1 = (baseHue + shift) % 360;
  const h2 = (baseHue - 25 + (shift / 2)) % 360;
  this.ambientGlow.style.background =
    `radial-gradient(circle at 50% 60%, hsla(${h1}, 45%, 35%, 0.75) 0%, hsla(${h2}, 50%, 20%, 0.45) 50%, transparent 80%)`;
}
```

### 4.2 Stable Volume Normalization
```javascript
applyNormalizedVolume(sliderVal) {
  if (!this.stableVolumeEnabled) {
    youtubePlayer?.setVolume(sliderVal);
    return;
  }
  // Soft logarithmic curve: maps 100% input down to comfortable 80% ceiling
  const normalized = sliderVal <= 60
    ? sliderVal * 1.05
    : Math.round(63 + (sliderVal - 60) * 0.425);
  youtubePlayer?.setVolume(Math.min(80, Math.round(normalized)));
}
```

---

## 5. CSS & Design System (`public/styles.css`)

```css
/* Stage & Ambient Glow */
.custom-player-stage {
  position: relative;
  width: 100%;
}

.player-ambient-glow {
  position: absolute;
  inset: -24px;
  z-index: 0;
  filter: blur(48px) saturate(200%);
  opacity: 0;
  pointer-events: none;
  border-radius: var(--radius-2xl);
  transition: opacity 0.4s var(--ease-out), background 0.8s ease;
  transform: translateZ(0);
  will-change: opacity;
}

.player-ambient-glow.is-active {
  opacity: 0.65;
}

/* Disable ambient glow in fullscreen, reduced-motion, and mobile */
:fullscreen .player-ambient-glow,
.custom-video-player-container.is-pseudo-fullscreen .player-ambient-glow,
@media (prefers-reduced-motion: reduce) {
  .player-ambient-glow {
    display: none !important;
  }
}

@media (max-width: 768px) {
  .player-ambient-glow {
    display: none !important;
  }
}

.custom-video-player-container {
  position: relative;
  z-index: 1;
  width: 100%;
  aspect-ratio: 16 / 9;
  background-color: #0b0f0b;
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: 0 10px 30px -10px var(--color-shadow);
  user-select: none;
  outline: none;
}

/* Top Vignette Scrim (Hides YouTube top title bar on pause) */
.custom-player-top-scrim {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 36px;
  z-index: 15;
  background: linear-gradient(to bottom, rgba(14, 18, 14, 0.85) 0%, transparent 100%);
  pointer-events: none;
}

/* Opaque Zero-Bleed Controls Bar */
.custom-player-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 25;
  padding: 0 var(--space-4) var(--space-3);
  background: rgba(14, 18, 14, 0.98); /* Opaque Alpine Sanctuary dark */
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  transition: opacity 0.25s var(--ease-out), transform 0.25s var(--ease-out);
}

/* Settings Toggle Switches */
.settings-toggle-row {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.settings-switch {
  width: 32px;
  height: 18px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.25);
  position: relative;
  transition: background-color 0.2s ease;
  display: inline-block;
  flex-shrink: 0;
}

.settings-switch-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #ffffff;
  position: absolute;
  top: 2px;
  left: 2px;
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.settings-toggle-row[aria-checked="true"] .settings-switch {
  background: var(--color-accent);
}

.settings-toggle-row[aria-checked="true"] .settings-switch-thumb {
  transform: translateX(14px);
}

/* Mobile Touch Target Expansion (WCAG AA 44px) */
@media (max-width: 640px) {
  .player-btn {
    width: 36px;
    height: 36px;
    position: relative;
  }
  .player-btn::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
  .custom-player-controls {
    padding: 0 var(--space-3) var(--space-2);
  }
}
```

---

## 6. Teardown Contract (`destroyCustomPlayer`)

```javascript
destroy() {
  if (this.watchdogTimer) clearInterval(this.watchdogTimer);
  if (this.idleTimer) clearTimeout(this.idleTimer);
  if (this.autoplayCountdownInterval) clearInterval(this.autoplayCountdownInterval);
  if (this.ambientTimer) clearInterval(this.ambientTimer);
  this.watchdogTimer = null;
  this.idleTimer = null;
  this.autoplayCountdownInterval = null;
  this.ambientTimer = null;
  this.isDragging = false;
  if (this.outsideClickListener) {
    document.removeEventListener("click", this.outsideClickListener);
    this.outsideClickListener = null;
  }
}
```
