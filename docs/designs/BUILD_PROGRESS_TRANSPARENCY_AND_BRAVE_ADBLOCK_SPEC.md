# Architecture & Implementation Specification: Build Progress Transparency & Brave-Style YouTube Ad-Blocking

**Document Status**: Elephant Draft (Pending Goldfish Review)  
**Author**: Antigravity Assistant (Elephant Context)  
**Target Date**: 2026-11-15  

---

## 1. Executive Summary & Problem Formulation

### 1.1 Context & Observed User Friction
The user reported two critical issues:
1. **Build Progress Disconnect & False Perception of Stall**:
   - The user initiated a 9-video playlist generation (`Python Language Full Course (2026)`).
   - In the `/new` view, the stepper remained in state `"Generate lessons, notes and quizzes · In progress"` with generic copy (`"Synthesizing curriculum, notes, and interactive quizzes with AI..."`).
   - Simultaneously, under "RECENTS" in the sidebar, a previously generated single-video course (`"Python Tutorial for Beginners"`) was visible.
   - When opening `/my-courses` in a separate tab, the user saw that earlier Python course and assumed the active build had completed, but the creation tab was "still showing loading another what not showing".
   - The root cause is a complete lack of source course identification on the build progress card, combined with coarse-grained step progress updates that fail to report per-video or per-chunk synthesis progress.
2. **YouTube Video Ads on the Platform**:
   - The user explicitly requested an ad-blocker for course video playback on CourseIt using the same techniques Brave browser uses to block YouTube ads.
   - Video ads disrupt learner focus, violate the "study sanctuary" brand promise, and inject unsolicited audio/video interruptions into lectures.

---

## 2. Technical Architecture & Solution Design

### 2.1 Track 1: Build Progress Transparency & Continuous State Synchronization

#### A. Source Header & Granular Identification on the Build Status Card
Currently, `#build-status` renders only a generic heading `"Building your course"` and a sub-label. It omits:
- The YouTube source title.
- The source type (Single Video vs. Multi-Video Playlist).
- The total video count and cumulative duration.

**Specification**:
- In `src/course-pipeline.mjs`, when metadata is resolved (`source = await fetchYouTubeSource(...)`), update `job.sourceTitle = source.title`, `job.sourceVideosCount = source.videos.length`, and `job.totalDuration = source.totalSeconds`.
- In `public/app.js:buildCourseForm()`, introduce a dedicated `#build-target-banner`:
  ```html
  <div class="build-target-banner" id="build-target-banner" hidden>
    <div class="build-target-badge" id="build-target-kind">Playlist</div>
    <div class="build-target-info">
      <strong class="build-target-title" id="build-target-title">Loading source title...</strong>
      <span class="build-target-meta" id="build-target-meta">9 videos · 537 minutes</span>
    </div>
  </div>
  ```
- This permanently eliminates ambiguity between previously completed courses and the current build.

#### B. Fine-Grained Chunk & Video Progress Reporting
Currently, `setStep(job, "lessons", "running", ...)` only fires once before starting video 1, and then once after an entire video is synthesized. A 1-hour video with 5 chunks takes 3-4 minutes to process with NVIDIA Nemotron, leaving `job.steps[3].detail` frozen during that window.

**Specification**:
- In `src/course-pipeline.mjs` and `src/providers.mjs`:
  Pass an `onProgress` callback to `generateLessonsForVideo(video, transcript, startingNumber, onProgress)`.
  Before processing each transcript chunk, trigger:
  ```javascript
  setStep(job, "lessons", "running", 
    `Video ${videoIndex + 1} of ${videoTranscripts.length} ("${video.title.slice(0, 35)}...") · Section ${chunkIndex + 1}/${chunks.length} · ${allLessons.length} lessons generated`);
  ```
- This guarantees live visual feedback every 15–25 seconds.

#### C. Auto-Reattach to Running Builds on Navigation
When a user navigates to `/new` while a job is `queued` or `running`:
- Automatically query `/api/inbox` or check `sessionStorage.getItem("activeBuildJobId")`.
- If an active job exists, un-hide `#build-status`, disable the form submit button, and start polling `/api/generation-jobs/:id` immediately.
- When `job.status === "completed"`, navigate immediately to the course page `/courses/:slug?built=1`.

---

### 2.2 Track 2: Brave-Style YouTube Ad-Blocking Architecture

Brave Browser uses a multi-layered defense to neutralize YouTube ads:
1. **Network-level domain filtering** (blocking DoubleClick and Google Ads telemetry/bidding endpoints).
2. **Privacy-Enhanced Embed Mode** (`youtube-nocookie.com` to eliminate advertising cookies and behavioral profiling).
3. **Embed Parameter Hardening** (disabling third-party related videos, annotations, and branding).
4. **Active Player Scriptlet** (detecting in-stream ads, instantly muting audio, fast-forwarding at 16x speed, auto-clicking skip buttons, or seeking past ad slots).

#### A. Network & Privacy Sanitization (`youtube-nocookie.com` + CSP)
- In `public/app.js:renderCustomVideoPlayer()`:
  Replace `https://www.youtube.com/embed/...` with:
  ```javascript
  const embedSrc = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) +
    '?enablejsapi=1&origin=' + encodeURIComponent(location.origin) +
    '&widget_referrer=' + encodeURIComponent(location.origin) +
    '&controls=0&disablekb=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&playsinline=1' +
    '&start=' + start + (end > start ? '&end=' + end : '');
  ```
  - `youtube-nocookie.com` strips third-party ad targeting cookies.
  - `widget_referrer` asserts local origin context.
  - `iv_load_policy=3` strips interactive ad overlays and annotations.
  - `rel=0` restricts end-screen suggestions to the same channel.
- In `server.mjs`:
  Content-Security-Policy already enforces `frame-src https://www.youtube-nocookie.com https://www.youtube.com;`. We ensure no connect/script access is granted to `googleads.g.doubleclick.net` or `pagead2.googlesyndication.com`.

#### B. Brave-Style Ad Detection & Auto-Skipper Engine in `CustomPlayerController`
In `CustomPlayerController` (which runs a 250ms watchdog interval via `tick()`):
```javascript
adBlockWatchdog() {
  if (!youtubePlayer || !youtubePlayerReady) return;
  try {
    let isAd = false;
    // 1. YouTube Iframe API native ad state indicators
    if (typeof youtubePlayer.getAdState === "function" && youtubePlayer.getAdState() > 0) {
      isAd = true;
    }
    if (typeof youtubePlayer.isAdPlaying === "function" && youtubePlayer.isAdPlaying()) {
      isAd = true;
    }
    // 2. Duration / timeline anomaly (pre-roll ad duration vs lesson duration)
    const curDuration = youtubePlayer.getDuration?.() || 0;
    const curTime = youtubePlayer.getCurrentTime?.() || 0;
    if (curDuration > 0 && curDuration < 60 && this.moduleDuration > 120 && curTime < curDuration) {
      isAd = true;
    }

    if (isAd) {
      // Step 1: Instantly mute so the user hears zero ad audio
      if (!this.adBypassActive) {
        this.adBypassActive = true;
        this.savedUserRate = youtubePlayer.getPlaybackRate?.() || 1;
        this.savedMuteState = youtubePlayer.isMuted?.() || false;
        youtubePlayer.mute?.();
        // Step 2: Set speed to 16x (maximum browser rate) to fast-forward in milliseconds
        youtubePlayer.setPlaybackRate?.(16);
      }
      // Step 3: Fast-forward / jump past the ad slot directly to lesson content
      youtubePlayer.seekTo?.(this.startSeconds, true);
      return;
    } else if (this.adBypassActive) {
      // Content has resumed: restore user settings
      this.adBypassActive = false;
      youtubePlayer.setPlaybackRate?.(this.savedUserRate || this.currentSpeed || 1);
      if (!this.savedMuteState && youtubePlayer.isMuted?.()) {
        youtubePlayer.unMute?.();
      }
    }
  } catch {}
}
```

#### C. Ad-Shield Visual UI Pill
In the player top-bar or scrubber controls, render a subtle indicator:
```html
<div class="player-ad-shield-badge" title="Brave-style ad shield active: Ad-free sanctuary enabled">
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
  <span>Ad-Free</span>
</div>
```

---

## 3. Verification & Acceptance Criteria
1. **Multi-Video Course Build Feedback**:
   - `/new` displays source banner with target playlist title, total videos, and total minutes.
   - Live stepper shows video index and section chunk count.
   - Completed builds auto-navigate to `/courses/:slug?built=1`.
2. **Brave-Style Ad Suppression**:
   - Player embeds use `youtube-nocookie.com`.
   - Watchdog detects ad states and triggers zero-latency mute + 16x speed + jump to lesson start.
   - Ad-shield badge renders cleanly in player chrome without layout disruption.
3. **Regression Tests**:
   - `scripts/test_runner.mjs` passes 31/31.
   - `scripts/test_live_server.mjs` passes 100%.
   - `graphify update .` runs cleanly.
