# EGM Resolution: Build Progress Transparency & Brave-Style YouTube Ad-Blocking

**Document Status**: Resolved & Approved  
**Reviews Evaluated**:
1. Hostile Design Critic (`egm-design`) - [Adversarial Critique](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/BUILD_PROGRESS_TRANSPARENCY_AND_BRAVE_ADBLOCK_SPEC.md)
2. Implementation Readiness Auditor (`egm-implementation-readiness`) - [Audit Report](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/BUILD_PROGRESS_TRANSPARENCY_AND_BRAVE_ADBLOCK_SPEC.md)

---

## 1. Resolution of Track 2 (Ad-Blocking / Sanctuary Player)

### Review Findings Evaluated:
- **Design Critic Finding 1 & Readiness Finding 6**: Web apps running in a browser cannot cross the Same-Origin boundary into YouTube's iframe (`youtube-nocookie.com`). They cannot manipulate internal skip buttons or intercept network requests.
- **Design Critic Finding 2 & Readiness Finding 2**: The official `YT.Player` API does not expose `getAdState()` or `isAdPlaying()`. Passing `16` to `setPlaybackRate()` is rejected over postMessage; rates are clamped to `[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]`. Calling `seekTo()` during an ad in a 250ms loop causes an infinite seek trap, video stutter, and YouTube iframe crashes.
- **Design Critic Finding 4**: Prominently labeling the player "Ad-Free" when embedded video ads can still be served by Google is deceptive and violates user trust.

### Agreed Resolution:
1. **Full Migration to Privacy-Enhanced `youtube-nocookie.com`**:
   - Update all iframe embed URLs in `renderCustomVideoPlayer()` AND `seekYouTube()` from `https://www.youtube.com/embed/` to `https://www.youtube-nocookie.com/embed/`.
   - Apply privacy and sanitization flags:
     `?enablejsapi=1&origin=${origin}&widget_referrer=${origin}&controls=0&disablekb=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&playsinline=1`
   - This prevents YouTube from using ad-tracking cookies, disables personalized ads, strips promotional annotations, and blocks third-party video recommendations.
2. **Safe, Non-Destructive Ad Suppression & Boundary Clamping**:
   - In `CustomPlayerController.tick()`:
     - Check if `tGlobal < this.startSeconds` during playback (a pre-roll ad). Perform a **debounced single seek** to `this.startSeconds` once on detection (never in a continuous loop).
     - If the player is in buffering or ad transition, mute audio until content playback begins.
     - When setting speed, clamp to the player's supported maximum (`Math.max(...(youtubePlayer.getAvailablePlaybackRates?.() || [1, 2]))`).
3. **Honest, High-Value "Distraction-Free Sanctuary" Branding**:
   - Label the feature as **"Distraction-Free Sanctuary"** (privacy-enhanced no-cookie embed, stripped overlays, zero tracking cookies).
   - Add an educational note/tooltip: *"For 100% network-level blocking of YouTube embedded media, Brave Browser or uBlock Origin is fully supported."*

---

## 2. Resolution of Track 1 (Build Progress Transparency & Multi-Tab State)

### Review Findings Evaluated:
- **Readiness Finding 1**: Job source metadata (`sourceTitle`, `sourceVideosCount`, etc.) was not persisted in SQLite or returned by `/api/generation-jobs/:id`, leaving `#build-target-banner` empty.
- **Readiness Finding 5**: The `onProgress` signature was undefined between `course-pipeline.mjs` and `providers.mjs`.
- **Design Critic Finding 6**: Visual progress bar stalled at 50% because `calculateProgress` only counted completed stages.
- **Design Critic Finding 7**: Sidebar Recents did not indicate an active build, causing users to mistake previously finished courses for the active build.
- **Readiness Finding 3 & 4**: Un-guarded `sessionStorage` crashes tests; unmanaged polling loops cause memory leaks and disruptive navigations across tabs.

### Agreed Resolution:
1. **Source Metadata Persistence**:
   - In `src/db.mjs`, store `source_meta_json` (or incorporate into `steps_json` / return in `getJob` and `listJobs`).
   - `getJob` returns `sourceTitle`, `sourceKind`, `videosCount`, `totalSeconds`, and `wasTruncated`.
2. **Target Banner on `/new`**:
   - In `public/app.js`, `#build-target-banner` displays:
     - Title of the exact course/playlist being built.
     - Badge (`Playlist · 9 videos` or `Single Video · 10h 25m`).
     - Duration and capacity status (`Adapted to fair-use capacity` if truncated).
3. **Smooth Interpolated Progress**:
   - Update `calculateProgress(job)` to parse `job.steps[3].detail` or use progress indices:
     $$\text{Percent} = 40 + \text{Math.round}\left( \frac{\text{completedVideos} + \frac{\text{chunkIndex}}{\text{chunks}}}{\text{totalVideos}} \times 40 \right)$$
   - The visual progress bar smoothly advances from 40% to 80% during lesson generation.
4. **Fine-Grained `onProgress` Contract**:
   - `generateLessonsForVideo(video, transcript, startingNumber = 0, onProgress = null)` invokes:
     `onProgress?.({ chunkIndex, totalChunks: chunks.length, generatedSoFar: generated.length })`.
   - `course-pipeline.mjs` updates `setStep`:
     `Video ${vIdx + 1} of ${totalVideos} ("${video.title.slice(0, 30)}...") · Part ${chunkIndex + 1}/${totalChunks} · ${allLessons.length} lessons generated`.
5. **Sidebar Active Build Indicator**:
   - In `public/app.js:appShell()`, if `activeBuildJob` is running:
     Render an animated "Active Build" card above "RECENTS" with a link back to `/new`.
6. **Robust Cross-Tab Re-attachment**:
   - Use `typeof localStorage !== "undefined"` and `typeof sessionStorage !== "undefined"`.
   - Clean up `window.activeBuildPollTimer` on view transition; only auto-navigate to `/courses/:slug` if `location.pathname === "/new"` and `!document.hidden`.

---

## 3. Implementation Order
1. `src/db.mjs`: Support source metadata in `generation_jobs`.
2. `src/providers.mjs`: Add `onProgress` callback to `generateLessonsForVideo`.
3. `src/course-pipeline.mjs`: Pass `onProgress` and persist source metadata.
4. `public/app.js`:
   - Update embed URLs to `youtube-nocookie.com`.
   - Refactor `CustomPlayerController` watchdog for safe pre-roll suppression.
   - Add `#build-target-banner` to `/new`.
   - Add active build card to the sidebar.
   - Update `calculateProgress()` for smooth percentage interpolation.
5. `public/styles.css`: Add styles for target banner, active build sidebar card, and sanctuary shield.
6. Verify test suites (`test_runner.mjs`, `test_live_server.mjs`) and update `graphify`.
