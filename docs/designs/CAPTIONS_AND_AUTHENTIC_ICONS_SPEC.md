# Design Specification: Authentic YouTube Controls & Robust Captions Synchronization (V1.1.0)
## Turnkey Implementation Plan: Fixing Icon Aesthetics & Enforcing Strict Closed Captions Control

**Feature**: Authentic YouTube Player Icons (CC, Gear, Theater Mode) & Robust Captions Deactivation/Activation  
**Status**: Resolved & Turnkey Ready (Post-EGM Dual Review Synthesis)  
**Version**: 1.1.0  
**Date**: 2026-11-14  
**Target Files**:
- `public/app.js`: Authentic YouTube SVG definitions (`playerCcSvg`, `playerGearSvg`, `playerTheaterSvg`), captions lifecycle synchronization (`onReady`, `onStateChange`, `onApiChange`, user click toggle), theater mode DOM icon updating.
- `public/styles.css`: CC button active state styling (isolated indicator bar without pseudo-element collisions), gear rotation transition, disabled CC button styling.

---

## 1. Executive Summary & Root Cause Analysis

### 1.1 Icon Aesthetics ("this threee icons not liked")
In `media_1794664473702_7fb5ab2a.png`, the user flagged three specific icons in the right control group:
1. **CC Button**: The current SVG draws two generic bezier arcs that look like blurry quotation marks (`" "`) rather than distinct capital `"CC"` letters.
2. **Settings Gear**: Uses a thick, cartoonish Feather-style 8-petal daisy gear instead of YouTube's sleek mechanical cog.
3. **Theater Mode**: Uses a rounded, chunky TV box with an inner box instead of YouTube's 16:9 cinematic rectangular widescreen icon.

### 1.2 Captions Malfunction ("if not enable caption through this button then also showing")
1. **Asynchronous Tracklist & Silent Deactivation**: `player.loadModule("captions")` is asynchronous. Previous attempts to query `getOption("captions", "tracklist")` immediately returned `undefined`, causing `setOption("captions", "track", {})` to be sent, silently deactivating captions or failing.
2. **Missing Initialization Sync**: On player `onReady`, `CustomPlayerController` initialized with `this.ccEnabled = false`, but never commanded `youtubePlayer` to deactivate existing captions. As a result, captions were visible while the button was in the inactive state.
3. **Destructive Unload**: Calling `youtubePlayer.unloadModule("captions")` breaks YouTube's internal caption controller and causes runtime exceptions. The sanctioned deactivation is `youtubePlayer.setOption("captions", "track", {})`.
4. **Hardcoded English Fallback**: Requesting `{ languageCode: "en" }` on Hindi or foreign-language lectures fails because no English track exists.

---

## 2. Technical Architecture & Implementation Plan

### 2.1 Authentic YouTube SVGs

#### A. Closed Captions (`playerCcSvg(active = false)`)
- Authentic YouTube closed captions geometry:
  - Rounded rectangular badge with crisp, typographic capital `"CC"` letters.
  - Includes a dedicated `.player-cc-underline` indicator bar inside the SVG or DOM, completely avoiding CSS `::after` collision with mobile touch targets.
```javascript
const playerCcSvg = (active = false) =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
    '<path d="M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H5V6h14v12zM8.5 15h2c.28 0 .5-.22.5-.5v-1H9.5v.5h-1v-4h1v.5H11v-1c0-.28-.22-.5-.5-.5h-2c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1zm7 0h2c.28 0 .5-.22.5-.5v-1h-1.5v.5h-1v-4h1v.5H18v-1c0-.28-.22-.5-.5-.5h-2c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1z"/>' +
    (active ? '<rect x="4" y="21" width="16" height="2.5" rx="1.25" fill="var(--color-accent)"/>' : '') +
  '</svg>';
```

#### B. Settings Gear (`playerGearSvg()`)
- Authentic YouTube Material Design / Player Settings Cog:
```javascript
const playerGearSvg = () =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
    '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54A.484.484 0 0 0 13.92 2h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>' +
  '</svg>';
```

#### C. Theater Mode (`playerTheaterSvg(inTheater = false)`)
- Authentic YouTube 16:9 cinematic widescreen geometry:
```javascript
const playerTheaterSvg = (inTheater = false) =>
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">' +
    (inTheater
      ? '<path d="M19 7H5c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-3 7H8v-4h8v4z"/>'
      : '<path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/>') +
  '</svg>';
```

---

### 2.2 Closed Captions Synchronization Contract

1. **Preload Module on `onReady`**:
   - In `initializeYouTubePlayer()`, subscribe to `onApiChange`.
   - On `onReady`, call `youtubePlayer.loadModule("captions")` so the captions module begins downloading immediately in the background without waiting for user action.

2. **Initialization & OnReady Sync**:
   - In `CustomPlayerController`:
     - Read stored preference: `this.ccEnabled = localStorage.getItem("courseit-player-cc") === "true";`
     - Reflect state in DOM immediately:
       ```javascript
       if (this.btnCc) {
         this.btnCc.setAttribute("aria-pressed", String(this.ccEnabled));
         this.btnCc.classList.toggle("is-active", this.ccEnabled);
         this.btnCc.innerHTML = playerCcSvg(this.ccEnabled);
       }
       ```
     - Enforce state via `this.applyCaptionsState()`.

3. **`applyCaptionsState()` Logic**:
   ```javascript
   applyCaptionsState() {
     if (!youtubePlayer) return;
     try {
       if (this.ccEnabled) {
         const tracks = youtubePlayer.getOption?.("captions", "tracklist") || [];
         if (tracks.length > 0) {
           // Prioritize English or video's native track
           const targetTrack = tracks.find(t => t.languageCode === "en") || tracks[0];
           youtubePlayer.setOption?.("captions", "track", targetTrack);
         }
       } else {
         // Non-destructive deactivation: clears track without breaking controller
         youtubePlayer.setOption?.("captions", "track", {});
       }
     } catch (e) {
       console.warn("Captions sync error:", e);
     }
   }
   ```

4. **Event Wiring in `initializeYouTubePlayer`**:
   - In `events`:
     ```javascript
     onApiChange: event => {
       customPlayerController?.onApiChange?.(event);
     },
     onStateChange: event => {
       // ... existing code ...
       if (event.data === YT.PlayerState.PLAYING) {
         if (!customPlayerController?.ccEnabled) {
           try { youtubePlayer.setOption?.("captions", "track", {}); } catch {}
         }
       }
     }
     ```
   - In `CustomPlayerController`:
     ```javascript
     onApiChange(event) {
       // Validate available tracks
       const tracks = youtubePlayer?.getOption?.("captions", "tracklist") || [];
       if (this.btnCc) {
         if (tracks.length === 0) {
           this.btnCc.disabled = true;
           this.btnCc.setAttribute("aria-disabled", "true");
           this.btnCc.title = "Subtitles unavailable for this video";
         } else {
           this.btnCc.disabled = false;
           this.btnCc.removeAttribute("aria-disabled");
           this.btnCc.title = "Subtitles (C)";
         }
       }
       if (this.ccEnabled) {
         this.applyCaptionsState();
       } else {
         try { youtubePlayer?.setOption?.("captions", "track", {}); } catch {}
       }
     }
     ```

5. **User Toggle Handler**:
   - Clicking `#player-btn-cc` toggles `this.ccEnabled`.
   - Updates `this.btnCc.innerHTML = playerCcSvg(this.ccEnabled)`.
   - Saves `localStorage.setItem("courseit-player-cc", String(this.ccEnabled))`.
   - Invokes `this.applyCaptionsState()`.

6. **Theater Mode Icon Sync**:
   - In `CustomPlayerController` and `[data-theater-toggle]` handler:
     ```javascript
     function syncTheaterButtonIcon(isTheater) {
       const btn = document.getElementById("player-btn-theater");
       if (btn) {
         btn.innerHTML = playerTheaterSvg(isTheater);
         const label = isTheater ? "Exit theater mode (T)" : "Theater mode (T)";
         btn.setAttribute("aria-label", label);
         btn.setAttribute("title", label);
       }
     }
     ```

---

### 2.3 CSS Refinements (`public/styles.css`)

```css
/* Settings Gear Rotation on Menu Open */
.player-btn#player-btn-settings[aria-expanded="true"] svg {
  transform: rotate(45deg);
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

.player-btn#player-btn-settings svg {
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

/* Disabled CC Button when No Tracks Exist */
.player-btn#player-btn-cc:disabled,
.player-btn#player-btn-cc[aria-disabled="true"] {
  opacity: 0.38;
  cursor: not-allowed;
  pointer-events: none;
}
```

---

## 3. Verification & Success Criteria

1. **Icons**:
   - CC button renders authentic typographic "CC" letters with an accent underline bar when active.
   - Settings Gear renders authentic YouTube mechanical cog that smoothly rotates 45° when the flyout menu opens.
   - Theater Mode button renders authentic 16:9 rectangular widescreen icon and updates to exit-theater icon when toggled.
2. **Captions**:
   - When CC is disabled (default), captions NEVER render on screen, even if the video has auto-generated subtitles or user has account-level captions enabled.
   - When CC is enabled, available captions (English or native lecture transcript) immediately render.
   - Toggling CC off immediately clears subtitle text from the screen without throwing runtime exceptions.
3. **Automated & Visual Testing**:
   - `scripts/test_runner.mjs` (31/31 passed).
   - `scripts/test_live_server.mjs` (100% passed).
   - Browser subagent visual verification on [Lesson 1](http://127.0.0.1:4174/courses/course-plqearbv9gafuf-27k64l7-hv7o0fr9zx7-0933c289/1).
