# Design Specification: Bounded Module Video Player & YouTube Feature Parity

**Feature**: Bounded Module Video Player with Full YouTube Feature Parity  
**Status**: Resolved & Turnkey Ready (Post-EGM Review Revision)  
**Version**: 2.0.0  
**Date**: 2026-11-14  
**Target Files**:
- `public/app.js` (Custom bounded player controller, DOM generator, lifecycle teardown, time translation layer, keyboard shortcuts)
- `public/styles.css` (Alpine Sanctuary player styling, scrubber, bottom bar, settings menu, pseudo-fullscreen, mobile optimizations)
- `docs/designs/BOUNDED_VIDEO_PLAYER_SPEC.md`

---

## 1. Executive Summary & Problem Resolution

### 1.1 The Problem
In CourseIt courses generated from YouTube videos or playlists, multi-part lessons frequently originate from single long videos (e.g. a 49-minute lecture split into 10 lessons).
Currently, CourseIt embeds standard YouTube iframes (`controls=1`):
1. **Scrubber Bleed**: The native YouTube scrubber displays the **entire 49-minute timeline**, allowing learners to scrub forward into subsequent lessons, defeating the focused, bite-sized module structure.
2. **Navigation Leakage**: YouTube's native UI surfaces ("More videos", YouTube logo, title link, channel avatar) leak navigation outside the study sanctuary.
3. **Dual Bar Cognitive Friction**: The presence of both YouTube's native 49-minute bar and CourseIt's separate `.lesson-telemetry-bar` below the player confuses learners.

### 1.2 The Solution: Custom Bounded Video Player
Replace native YouTube controls with a custom, zero-leakage, Alpine Sanctuary-styled video player shell built on the YouTube IFrame Player API (`YT.Player`):
1. **Strict Module Boundary Isolation**:
   - The timeline scrubber represents **only this module** (`0:00` to `durationSeconds`).
   - Timestamps show relative module time (e.g., `0:15 / 1:40`), NOT global video time (`0:15 / 49:02`).
   - Seeks are hard-clamped to `[startSeconds, endSeconds]`. Scrubbing outside this module is physically impossible.
   - When playback reaches `endSeconds`, the video immediately pauses, locks to `endSeconds`, and displays a "Module Completed" celebration overlay with options to Replay Module or advance to Next Lesson.
2. **Complete YouTube Feature Parity**:
   - **Play / Pause**: Center animated ripple icon + bottom bar button + Spacebar / click on video surface.
   - **Seek & Scrubber**: Custom interactive range scrubber with pointer capture (`setPointerCapture`), buffered track, played track, dragging thumb, and hover timestamp tooltip.
   - **Quick Skips**: Backward 10s (`j` / `←`) and Forward 10s (`l` / `→`), strictly clamped within module boundaries.
   - **Volume & Mute**: Dynamic volume icon (high, low, mute) with interactive volume slider + 1-click mute toggle (`m`).
   - **Closed Captions (CC)**: Toggle closed captions via `cc_load_policy=1` and YouTube player API.
   - **Playback Rate (Speed)**: Settings popup with speed options: `0.5x`, `0.75x`, `1x (Normal)`, `1.25x`, `1.5x`, `1.75x`, `2x` via `setPlaybackRate()`.
   - **Advisory Quality Display**: Dynamic quality badge (`Auto`, `1080p`, `720p`, etc.) reflecting current adaptive stream quality.
   - **Theater Mode**: Toggle wide-screen focus mode (`t`).
   - **Fullscreen with iOS Fallback**: Native Fullscreen API with `.is-pseudo-fullscreen` fallback for iOS Safari.
   - **Comprehensive Keyboard Shortcuts**: Space/K (play/pause), Left/Right (seek), Up/Down (volume), M (mute), F (fullscreen), T (theater), C (captions).
3. **Zero YouTube Leakage**:
   - Embed parameters: `controls=0&disablekb=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&start=${startSeconds}&end=${endSeconds}`.
   - Remove redundant `.lesson-telemetry-bar` in favor of the integrated player scrubber.

---

## 2. Technical Architecture & Component Design

### 2.1 DOM Structure (`renderCustomVideoPlayer`)

```html
<div class="lesson-player custom-video-player-container" id="custom-player-container" tabindex="0" role="region" aria-label="Video lesson player">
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
    <div class="custom-video-click-overlay" id="player-click-overlay"></div>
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
      <h3 class="ended-title">Lesson Title</h3>
      <p class="ended-summary">You have finished this module’s video lecture.</p>
      <div class="ended-actions">
        <button class="button button-quiet" type="button" id="btn-replay-module">↺ Replay module</button>
        <a class="button button-primary" href="/courses/.../2" id="btn-next-lesson">Next lesson →</a>
      </div>
      <div class="ended-autoplay-countdown" id="ended-autoplay-timer">Autoplaying next lesson in 3s...</div>
    </div>
  </div>

  <!-- Bottom Control Bar -->
  <div class="custom-player-controls" id="custom-player-controls">
    <!-- Bounded Timeline Scrubber -->
    <div class="player-scrubber-track" id="player-scrubber" role="slider" aria-label="Module timeline" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
      <div class="scrubber-buffer-bar" id="scrubber-buffer"></div>
      <div class="scrubber-play-bar" id="scrubber-play"></div>
      <div class="scrubber-thumb" id="scrubber-thumb"></div>
      <div class="scrubber-hover-preview is-hidden" id="scrubber-tooltip">0:00</div>
    </div>

    <!-- Controls Row -->
    <div class="player-controls-row">
      <!-- Left Controls -->
      <div class="controls-group-left">
        <button class="player-btn" type="button" id="player-btn-play" aria-label="Play (Space)">[Play SVG]</button>
        <button class="player-btn" type="button" id="player-btn-rewind" aria-label="Rewind 10 seconds (J or Left Arrow)">[-10s SVG]</button>
        <button class="player-btn" type="button" id="player-btn-forward" aria-label="Forward 10 seconds (L or Right Arrow)">[+10s SVG]</button>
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

      <!-- Right Controls -->
      <div class="controls-group-right">
        <button class="player-btn" type="button" id="player-btn-cc" aria-label="Subtitles (C)" aria-pressed="false">[CC SVG]</button>
        <div class="player-settings-wrapper">
          <button class="player-btn" type="button" id="player-btn-settings" aria-label="Settings" aria-expanded="false" aria-haspopup="true">[Gear SVG]</button>
          <div class="player-settings-menu is-hidden" id="player-settings-menu" role="menu">
            <div id="settings-main-panel">
              <div class="settings-menu-header">Playback Settings</div>
              <button type="button" class="settings-menu-item" data-action="open-speed">
                <span>Playback speed</span><span class="settings-value" id="current-speed-label">1x</span>
              </button>
              <div class="settings-menu-item is-static">
                <span>Quality</span><span class="settings-value" id="current-quality-label">Auto</span>
              </div>
            </div>
            <div class="settings-submenu is-hidden" id="settings-speed-submenu">
              <button type="button" class="submenu-back" data-action="back-settings">← Back to settings</button>
              <div class="submenu-options">
                <!-- 0.5x, 0.75x, 1x, 1.25x, 1.5x, 1.75x, 2x -->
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
```

---

### 2.2 Mathematical Model & Time Translation Layer

Let:
- $T_{\text{start}} = \text{lesson.startSeconds}$
- $T_{\text{end}} = \text{lesson.endSeconds} > T_{\text{start}} \ ? \ \text{lesson.endSeconds} : \text{videoDuration}$
- $D_{\text{module}} = \max(1, T_{\text{end}} - T_{\text{start}})$
- $t_{\text{global}} = \text{youtubePlayer.getCurrentTime()}$

1. **Relative Module Time**:
   $$t_{\text{relative}} = \text{clamp}(t_{\text{global}} - T_{\text{start}}, \ 0, \ D_{\text{module}})$$
2. **Relative Seek**:
   $$t_{\text{seek}} = T_{\text{start}} + (r \times D_{\text{module}}), \quad r \in [0, 1]$$
3. **Dual Translation Method**:
   - `seekRelative(seconds)`: Clamps $s \in [0, D_{\text{module}}]$ and seeks to $T_{\text{start}} + s$.
   - `seekGlobal(seconds)`: Clamps $s \in [T_{\text{start}}, T_{\text{end}}]$ and seeks to $s$. (Used by notes and quiz review loops).
4. **Notes Time Sync**:
   - Clicking "Use current time" inserts relative seconds into the form field for intuitive learner feedback, while storing the global second for backwards database compatibility.

---

### 2.3 Boundary Watchdog & Completion Invariant

Every 250ms during playback:
1. Ensure video duration has handshaked (`getDuration() > 0`) and state is `PLAYING` (1).
2. If $t_{\text{global}} < T_{\text{start}}$: clamp to $T_{\text{start}}$.
3. If $t_{\text{global}} \ge T_{\text{end}}$:
   - Check one-shot latch (`!this.hasEnded`).
   - Pause playback and seek to $T_{\text{end}}$.
   - Show `.custom-player-ended-overlay`.
   - If $\text{watchedSecondsThisLesson} \ge \min(D_{\text{module}}, \max(5, D_{\text{module}} \times 0.8))$, trigger `recordWatchedVideo(iframe, false)`.
   - If Autoplay is enabled and lesson is qualified, start 3s countdown advance.

---

### 2.4 Lifecycle Teardown

`destroyCustomPlayer()`:
- Clears `watchdogTimer` (250ms).
- Clears `idleTimer` (auto-hide).
- Clears `autoplayCountdownInterval`.
- Unbinds document keyboard and click listeners.
- Invoked automatically at the top of `render()` and `navigateTo()`.
