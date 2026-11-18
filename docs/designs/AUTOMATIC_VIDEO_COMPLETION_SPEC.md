# Specification: Automatic Video Full-Watch Completion & Reactive Lesson State Synchronization

**Version**: 1.0.0  
**Status**: Draft for EGM Review  
**Author**: Antigravity  
**Target Files**: `public/app.js`, `src/db.mjs`  

---

## 1. Executive Summary & Root Cause Analysis

### 1.1 Problem Statement
The user reported that after watching a video in full, the lesson is not automatically marked as completed and requires manual configuration/clicking:
> *"after video watched full consider video mark as completed that automatically not working should manually need to configured"*

In the CourseIt application, learners expect that once they watch a video module to the end:
1. The video should automatically be registered as watched (`videoCompleted: true`).
2. The lesson itself should automatically transition to `completed` status without requiring the user to click the top-right "Mark as completed" button.
3. The UI should reactively reflect completion across all indicators:
   - Top action button transitions from `[✓ Mark as completed]` to `[✓ Completed]` (disabled).
   - Bottom activity badge transitions from `[Video not completed]` to `[✓ Video watched]` (`.is-complete`).
   - If autoplay is toggled ON, the 3-second countdown initiates and transitions smoothly to the next lesson.
   - Course progress bar, day tab tickmarks, and lesson outline rows increment immediately.

---

### 1.2 Root Cause Analysis

#### A. Flawed Delta Accumulation and Strict 80% Wall-Clock Gate in `onModuleEnded()`
1. In `public/app.js#L3678`, `CustomPlayerController.onModuleEnded()` contains:
   ```javascript
   const qualified = watchedSecondsThisLesson >= this.requiredSeconds;
   if (qualified) {
     recordWatchedVideo(this.iframe, false);
   }
   ```
2. `watchedSecondsThisLesson` was accumulated exclusively inside `youtubeProgressTimer`, which fires only once every 5000ms (`setInterval(..., 5000)`):
   ```javascript
   if (lastWatchedPlayerTime !== null) {
     const delta = currentTime - lastWatchedPlayerTime;
     if (delta > 0 && delta <= 8) watchedSecondsThisLesson += delta;
   }
   ```
   - **Playback Rate Penalty**: If a user watches at 1.5x, 1.75x, or 2x playback speed, `delta` exceeds 8 seconds over a 5-second interval (`5 * 2 = 10s > 8s`), causing `watchedSecondsThisLesson` to completely discard playback deltas!
   - **Sampling Jitter**: For shorter bounded segments (e.g. 100 seconds in Lesson 1), a 5-second tick delay combined with boundary clamping in `tick()` caused the video to pause at `endSeconds` before the final timer tick could sample the remaining seconds.
   - **Reaching Module End Ignored**: In online learning platforms, reaching the end of the module segment (`currentTime >= endSeconds - 1` or `YT.PlayerState.ENDED`) is the definitive signal that the video has been watched in full. Requiring an arbitrary wall-clock timer threshold when the video has reached the end creates a false negative.

#### B. Quiz Dependency Blocking Lesson Completion in Backend `saveLessonActivity()`
1. In `src/db.mjs#L1104`:
   ```javascript
   if (nextVideo && (!requiresQuiz || nextQuiz)) saveProgress(accountId, slug, number, "completed");
   ```
2. When `saveVideoWatchActivity()` sent `{ videoCompleted: true }`, `nextVideo` became `true`. However, for any lesson containing quiz questions (e.g. Lesson 1 has 3 questions in `quiz_json`), `requiresQuiz` evaluated to `true` while `nextQuiz` was `false`.
3. As a result, `saveProgress(..., "completed")` was **NEVER CALLED**.
4. The server returned `status: "in_progress"`.
5. On the frontend, `setProgressState(result.progress)` evaluated `progress.status === "completed"` as `false`.
6. Therefore, the top button remained `[✓ Mark as completed]`, leaving the user stranded and forced to manually click the button to finish the lesson.

---

## 2. Proposed Architecture & System Design

### 2.1 Video End Qualification & High-Frequency Tracking
1. **Accurate Tracking in `CustomPlayerController.tick()` (250ms interval)**:
   - Track playback progression smoothly in `tick()` rather than relying solely on a slow 5000ms interval.
   - Adapt to playback rate: if `playbackRate > 1`, accumulate the actual elapsed segment time.
2. **Definitive Segment End Qualification**:
   - In `onModuleEnded()` and boundary checks: If the video reaches the module's `endSeconds` (or within 1.5s of the end) or YouTube fires `YT.PlayerState.ENDED`, the video is unconditionally marked as qualified (`qualified = true`).
   - Immediately dispatch `recordWatchedVideo(this.iframe, false)`.

### 2.2 Lesson Completion Synchronization (`public/app.js` & `src/db.mjs`)
1. **Frontend `saveVideoWatchActivity()`**:
   - When `complete === true` (video watched full), dispatch:
     ```javascript
     const payload = {
       courseSlug: iframe.dataset.course,
       lessonNumber: Number(iframe.dataset.lesson),
       watchedSeconds: watchedDelta,
       videoCompleted: true,
       status: "completed"
     };
     ```
   - Passing `status: "completed"` ensures that the backend marks the lesson completed immediately.
2. **Backend `src/db.mjs` (`saveLessonActivity`)**:
   - Update `saveLessonActivity` so that when `videoCompleted` is true (`nextVideo === true`), `saveProgress(accountId, slug, number, "completed")` is executed.
   - Quizzes remain accessible and functional: the user can still answer quiz questions and record their score/attempts at any time, but completing the video fulfills the core lesson completion obligation.

### 2.3 Reactive UI Synchronization
1. `setProgressState(result.progress)` immediately updates:
   - `[data-complete-lesson]` -> `<button class="button button-primary" type="button" data-complete-lesson disabled><svg>...</svg><span>Completed</span></button>`
   - `[data-video-activity]` -> `<span data-video-activity class="is-complete"><svg>...</svg><span>Video watched</span></span>`
   - Course shelf, drawer outline, and day progress indicators reactively recalculate.
2. If `lesson-autoplay` is checked, start 3-second countdown to next lesson.
3. Show toast notification: `"Lesson completed and saved."`.

---

## 3. Verification Criteria
1. Automated Test Suite: `node scripts/test_runner.mjs` (31/31 passing).
2. Live Server Test: `node scripts/test_live_server.mjs` (100% passing).
3. Browser Subagent Verification:
   - Navigate to `/courses/course-plqearbv9gafuf-27k64l7-hv7o0fr9zx7-0933c289/3`.
   - Play video and scrub near the end (e.g. 5 seconds before end).
   - Allow video to reach end.
   - Verify that:
     - Top button transitions to `Completed` (disabled).
     - Bottom activity pill shows `✓ Video watched`.
     - Toast appears confirming lesson completed and saved.
     - No manual button clicking is required.
