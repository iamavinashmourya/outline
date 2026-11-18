# Design & Architectural Specification: Course Studio Build Experience & Robust AI Generation Pipeline

**Status**: Resolved & Approved for Implementation  
**Version**: 2.0.0 (Post-EGM Review Revision)  
**Date**: 2026-11-14  
**Target Files**:
- `src/config.mjs` (Provider timeout extension for reasoning models)
- `src/providers.mjs` (Token budget, decoupled transcript chunking, resilient JSON parsing & recovery)
- `src/course-pipeline.mjs` (Two-phase pipeline: transcription then synthesis, error isolation, DB guards)
- `public/app.js` (Active build state machine, progress calculation, WCAG announcer discipline, retry/reset actions)
- `public/styles.css` (Alpine Sanctuary stepper tokens, progress bar, semantic dark/light mode error cards)

---

## 1. Executive Summary & Problem Resolution

This specification resolves two interconnected issues:
1. **Root AI Failure ("NVIDIA Nemotron: model response was not valid JSON")**:
   - Resolved token budget starvation caused by reasoning tokens consuming the 7,000 token ceiling.
   - Decoupled transcript chunking to manageable 12,000–14,000 character windows.
   - Built a balanced-brace AST/scanner in `parseJsonFromModel` capable of extracting all complete lesson objects even if an LLM stream encounters partial truncation.
2. **Build Stepper & UX Redesign**:
   - Replaced misleading cascading failures with strict error isolation: only the failing step is marked `failed`; subsequent steps are marked `cancelled` ("Not started").
   - Decoupled Step 3 (Transcription) from Step 4 (AI Synthesis) in `course-pipeline.mjs`.
   - Replaced the light green `.notice` error box with a semantic, accessible `.build-error-card` with user-friendly explanations, collapsible technical diagnostics, and 1-click retry.
   - Added live progress tracking (smooth percentage progress bar, active stage label, adaptive polling).

---

## 2. Technical Architecture & Component Details

### 2.1 Backend Pipeline & AI Robustness (`src/config.mjs` & `src/providers.mjs`)

1. **Timeout & Token Configuration**:
   - In `src/config.mjs`, update default `PROVIDER_TIMEOUT_MS` from `90_000` to `180_000` (3 minutes) to accommodate reasoning token generation on large videos.
   - In `src/providers.mjs`, set `maxTokens = 16384` in both `requestNvidiaChat` and `generateLessonsForVideo`.
2. **Chunking & Prompt Calibration**:
   - In `src/providers.mjs`, calibrate `transcriptChunks(segments, maxCharacters = 14_000)`.
   - Calibrate prompt to request 2–3 high-yield lessons with 3 questions per lesson.
3. **Resilient JSON Parser & Truncation Recovery (`parseJsonFromModel`)**:
   - Clean markdown code fences and `<think>...</think>` tags.
   - Execute primary `JSON.parse`.
   - If primary parse throws, search for outermost `{` and `}`.
   - If still invalid, execute balanced-bracket scanner to extract every fully closed `{ ... }` lesson object within `lessons: [ ... ]`.
   - If 1 or more complete lessons are recovered, cleanly construct `{ lessons: recoveredLessons }`.
   - If 0 lessons are recovered and finish_reason is length, retry or throw actionable ProviderError.

### 2.2 Pipeline Phase Decoupling & Error Isolation (`src/course-pipeline.mjs`)

1. **Two-Phase Decoupled Pipeline**:
   - **Phase 1: Step 3 (`captions`)**:
     - `setStep(job, "captions", "running", "Transcribing video speech and educational chapters...");`
     - Iterate through `source.videos` and retrieve transcripts (Supadata or Nemotron outline).
     - Update incremental progress: `"Transcribed 1 of 3 videos (405 segments)..."`
     - Mark Step 3 `completed`: `"Transcripts extracted (405 total segments)."`
   - **Phase 2: Step 4 (`lessons`)**:
     - `setStep(job, "lessons", "running", "Synthesizing curriculum, notes, and interactive quizzes with AI...");`
     - Iterate through transcripts and generate lessons via `generateLessonsForVideo`.
     - Update incremental progress: `"Generated 3 lessons with quizzes so far..."`
     - Mark Step 4 `completed`: `"${allLessons.length} lessons with structured notes and quizzes created."`
   - **Phase 3: Step 5 (`reading`)**: Tavily reference discovery (or `skipped` if unconfigured).
   - **Phase 4: Step 6 (`save`)**: SQLite persistence & course activation.
2. **Error Isolation & Database Fallback**:
   ```javascript
   } catch (error) {
     job.status = "failed";
     job.error = error?.message || "Course generation failed.";
     let failureMarked = false;
     for (const step of job.steps) {
       if (step.status === "running") {
         step.status = "failed";
         step.detail = job.error;
         failureMarked = true;
       } else if (step.status === "queued") {
         if (!failureMarked) {
           step.status = "failed";
           step.detail = job.error;
           failureMarked = true;
         } else {
           step.status = "cancelled";
           step.detail = "Not started — stopped due to previous step.";
         }
       }
     }
     try { updateJob(job); } catch { markJobFailed(job.id, job.error); }
   }
   ```

### 2.3 Frontend Build Stepper & Error Card (`public/app.js` & `public/styles.css`)

1. **Progress Calculation & Dynamic Header**:
   - Calculate weighted progress:
     - Step 1 (Validate): 10%
     - Step 2 (Metadata): 20%
     - Step 3 (Captions): 40%
     - Step 4 (Lessons): 80%
     - Step 5 (Reading): 90%
     - Step 6 (Save): 100%
   - Update `#build-progress-bar` width and `aria-valuenow`.
   - Update `#build-status-percent` and `#build-status-stage` text.
2. **WCAG-Compliant Announcement**:
   - Remove `aria-live="polite"` from the parent stepper to prevent 1-second interval screen reader spam.
   - Use `#a11y-status-announcer` live region only when the active step *index* changes.
   - Give `#build-error-card` `role="alert"`.
3. **Resilient Client Polling**:
   - Up to 1,200 poll iterations (20 minutes).
   - Tolerate up to 3 consecutive network fetch errors before aborting.
4. **Interactive Error Recovery**:
   - **"Retry build"** (`#build-retry-btn`): Re-submits form immediately with the existing URL.
   - **"Try another URL"** (`#build-reset-btn`): Resets stepper, clears input, focuses `#build-url`.
5. **Alpine Sanctuary Design Tokens**:
   - Semantic error tokens: `var(--color-danger-soft)`, `var(--color-danger)`, and `var(--color-ink)`.
   - Dark mode compliant contrast (minimum 4.5:1).
   - Stepper status classes: `.job-step.completed`, `.job-step.done`, `.job-step.running`, `.job-step.queued`, `.job-step.failed`, `.job-step.cancelled`, `.job-step.skipped`.
