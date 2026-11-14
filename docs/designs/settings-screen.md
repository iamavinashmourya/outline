# EGM Specification: CourseIT Settings Screen Redesign (Resolved & Implementation-Ready)

## 1. Executive Summary & Design Vision

The **Settings screen (`/settings`)** is the operational control center of the CourseIT application. It governs:
1. **Daily learning cadence & schedule propagation**: Setting the global target study duration (minutes/day) which drives dynamic lesson pacing, daily learning targets, and roadmap scheduling across all enrolled courses.
2. **Studio Fair-Use & Telemetry Quotas**: Tracking monthly AI synthesis builds and ingested video hours against fair-use quotas (defaults: 5 builds, 30 video hours in a rolling 30-day window).
3. **Operator & Provider Diagnostics**: Real-time status of external AI providers (NVIDIA Nemotron), transcript providers (YouTube, Supadata), search APIs (Tavily), and authentication brokers.
4. **Communication & Privacy**: Email announcement toggles, email verification status, resend actions, and data sovereignty export.
5. **Account Lifecycle & Security**: Session identity, sign-out, and destructive account offboarding.

### Core Problems Solved in this Redesign
- **Eliminated Fragmented Vertical Silos**: Replaced the narrow, monotonous 44rem vertical stack with a balanced 12-column Stageshow Bento Grid (`max-width: 76rem`, matching Dashboard and Roadmaps).
- **Fully Styled Tactile Switch**: Added complete, accessible CSS definitions for `.setting-switch`, `.setting-switch-track`, and `.setting-switch-thumb` with keyboard focus rings.
- **Unified Telemetry & Plan System**: Reused CourseIT's established visual quota system (`.usage-progress-bar`, `.usage-progress-fill`, `.usage-build-pips`, `.usage-build-pip.is-used`) with dynamic pip rendering and null-safe fallbacks.
- **Consolidated Billing History**: Integrated billing into the "100% Free Access Guarantee" bento card, clarifying zero credit cards and zero paywalls without wasting vertical space.
- **Structured Service Diagnostics Matrix**: Transformed `#integration-list` into a categorized 4-column matrix (AI Synthesis, Transcripts, Search, Auth/Email) with WCAG 1.4.1 text labels alongside status indicator dots.
- **Reactive Weekly Cadence Calculator**: Live client-side recalculation of weekly study hours (`(minutes * 7 / 60).toFixed(1) hrs/wk`) and velocity tier indicators on choice toggles and number inputs.

---

## 2. Information Architecture & Bento Layout Schema

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Settings Header: "Account & Preferences." · "Personalize your learning pace & inspect services"   │
│ Quick Anchor Navigation: [ ⏱ Study Cadence ] [ 📊 Quota & Plan ] [ 🔔 Notifications ] [ 🛡 Account ] [ 🔌 Diagnostics ] │
├────────────────────────────────────────────────────────┬─────────────────────────────────────────┤
│ TIER 1: CORE LEARNING & FAIR-USE QUOTA (Span 7 / Span 5)                                         │
│                                                        │                                         │
│ ┌────────────────────────────────────────────────────┐ │ ┌─────────────────────────────────────┐ │
│ │ ⏱ DAILY LEARNING TIME & CADENCE (Span 7)          │ │ │ 📊 STUDIO QUOTA & FREE PLAN (Span 5) │ │
│ │ - Segmented choice chips (15, 30, 45, 60, 90 min)  │ │ │ - Dual visual meter tracks          │ │
│ │ - Custom stepper input (5 - 480 min)               │ │ │ - Dynamic build pips [● ○ ○ ○ ○]    │ │
│ │ - Live Weekly Cadence Calculator:                 │ │ │ - Video hours track (0.2h / 30h)    │ │
│ │   "45 min/day = 5.3 hrs/week • Steady Momentum"    │ │ │ - 100% Free Access & Zero Billing   │ │
│ │ - Tactile [ Save changes ] button                  │ │ └─────────────────────────────────────┘ │
│ └────────────────────────────────────────────────────┘ │                                         │
├────────────────────────────────────────────────────────┴─────────────────────────────────────────┤
│ TIER 2: PREFERENCES & SECURITY (Span 6 / Span 6)                                                 │
│                                                        │                                         │
│ ┌────────────────────────────────────────────────────┐ │ ┌─────────────────────────────────────┐ │
│ │ 🔔 NOTIFICATIONS & COMMUNICATION (Span 6)          │ │ │ 🛡 ACCOUNT PROFILE & SECURITY (Span 6)│ │
│ │ - Product updates tactile switch                   │ │ │ - Monogram avatar + provider badge  │ │
│ │ - Email verification pill + [Resend] action        │ │ │ - [ Download my data ] (JSON)       │ │
│ │ - Flash notices (?email=verified / ?email=expired) │ │ │ - [ Sign out ] action               │ │
│ └────────────────────────────────────────────────────┘ │ │ - Danger Zone: [ Delete account... ]│ │
│                                                        │ └─────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ TIER 3: OPERATOR & SERVICE DIAGNOSTICS (Span 12 - Full Width Matrix)                             │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ 🔌 OPERATOR & SERVICE DIAGNOSTICS HUB                                                        │ │
│ │ Category 1: AI Engine      Category 2: Transcripts    Category 3: Search    Category 4: Auth │ │
│ │ - NVIDIA Nemotron          - YouTube Data API         - Tavily Search       - Google OAuth   │ │
│ │   (● Configured)             (● Configured)             (○ Optional)        - GitHub / X     │ │
│ │                            - Supadata Transcripts                           - Resend Email   │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Component Contracts & DOM Specifications

### 3.1 Daily Learning Pace Card (`#daily-pace-form`)
- **Container**: `form#daily-pace-form.daily-pace-card` with `data-current-minutes="<minutes>"`.
- **Choices**:
  - Segmented radio buttons inside `.pace-choice` labels with `input[name="minutesPerDay"][value="<val>"]`.
  - Values: `15`, `30`, `45`, `60`, `90`, `custom`.
  - Class `.is-selected` dynamically toggled on the active label.
- **Custom Input**:
  - `.custom-pace-field` with label and `#custom-daily-minutes[name="customMinutes"][type="number"][min="5"][max="480"]`.
- **Dynamic Weekly Projection Box**:
  - Element `.cadence-weekly-projection`:
    - Shows weekly hours: `((minutes * 7) / 60).toFixed(1) + " hrs / week"`.
    - Velocity tier indicator:
      - `< 30 min`: `Gentle Pace` (~3–5 lessons/wk)
      - `30–45 min`: `Steady Momentum` (~7–10 lessons/wk)
      - `46–75 min`: `Accelerated Track` (~12–15 lessons/wk)
      - `> 75 min`: `Intense Sprint` (~18+ lessons/wk)
- **Client Interaction Contract**:
  - A function `updateCadenceProjection(minutes)` updates the text inside `.cadence-weekly-projection` and is called whenever:
    1. `#daily-pace-form` fires `change`.
    2. `#custom-daily-minutes` fires `input`.
- **Submit Button**:
  - `button#save-daily-pace.button.button-primary[type="submit"][disabled]`
  - Enables on value change; submits `PUT /api/account/preferences` with `{ dailyMinutes }`.

### 3.2 Plan & Quota Tile (`.settings-plan-card`)
- **Quota Metrics & Null Safety**:
  - Reads `state.dashboard?.buildUsage`.
  - If `buildUsage` is null/undefined, render fallback message: `"Usage meters will appear after your first course build."`
  - Builds Progress:
    - Limit derived from `usage.buildsLimit || 5`. Used derived from `usage.buildsUsed || 0`.
    - Render pips: loop from `1` to `buildsLimit` (capped at 10 pips): `<span class="usage-build-pip' + (i <= buildsUsed ? ' is-used' : '') + '"></span>`.
  - Video Hours Meter:
    - Display `usage.videoHoursUsed || 0` / `usage.videoHoursLimit || 30` hrs.
    - Track element with accessibility attributes: `<div class="usage-progress-bar" role="progressbar" aria-valuenow="<used>" aria-valuemin="0" aria-valuemax="<limit>" aria-label="Video hours quota">`.
    - Bar fill percentage: `Math.min(100, Math.round((videoHoursUsed / videoHoursLimit) * 100))%`.
  - Course Length Limit: `usage.perCourseHoursLimit || 10` hours per course badge.
  - Reset window: `Rolling 30-day fair-use window`.
- **Consolidated Billing & Free Access Guarantee**:
  - Replaces old separate billing card with:
    `"CourseIt is 100% free and open. No subscription, credit card, or invoices required."`

### 3.3 Email & Notifications (`.settings-email-card`)
- **Tactile Switch Control**:
  - `<label class="setting-switch" for="email-announcements">`
  - Screen reader text: `<span class="visually-hidden">Receive announcements and product news</span>`
  - Input: `<input id="email-announcements" type="checkbox" role="switch" aria-checked="<true/false>">`
  - Track & Thumb: `<span class="setting-switch-track"><span class="setting-switch-thumb"></span></span>`
- **Email Verification & Flash Notices**:
  - Mount container for flash notices from `location.search`:
    - `?email=verified`: `<div class="notice notice-success">Email verified. Account messages can now reach you.</div>`
    - `?email=expired`: `<div class="notice notice-warning">Verification link expired. Request a new one below.</div>`
  - Status badge:
    - If `account.emailVerified`: `<span class="badge badge-success">● Verified</span>`
    - If `!account.emailVerified && account.email`: `<span class="badge badge-warning">○ Unverified</span>` + `<button class="button button-quiet button-sm" type="button" data-resend-verification>Resend verification link</button>`.

### 3.4 Operator & Service Diagnostics Hub (`#integration-list`)
- **API Contract**: Fetches from `GET /api/integrations`.
- **Actual Providers (Strict Backend Alignment)**:
  1. **AI Synthesis Engine**: `nvidia` (NVIDIA Nemotron course generation)
  2. **Transcripts & Video**: `youtube` (YouTube Data API), `supadata` (Supadata transcripts)
  3. **Search & Enrichments**: `tavily` (Tavily further reading)
  4. **Authentication & Delivery**: `google-oauth`, `github-oauth`, `x-oauth`, `resend` (Resend email delivery)
- **Status Indicator Tokens (WCAG 1.4.1 Compliant)**:
  - If `item.configured`:
    `<span class="integration-status is-active"><span class="status-dot is-active"></span> Configured</span>`
  - If `!item.configured && item.required`:
    `<span class="integration-status is-missing"><span class="status-dot is-missing"></span> Required</span>`
  - If `!item.configured && !item.required`:
    `<span class="integration-status is-optional"><span class="status-dot is-optional"></span> Optional</span>`
- **Dynamic Hydration**:
  - In `settingsPage()`, `#integration-list` renders a skeleton or calls `api("/api/integrations")` which categorizes and populates the 4 columns.

### 3.5 Account Profile & Security Card (`.settings-account-card`)
- **User Identity**:
  - Avatar monogram initial: `(account.displayName || account.email || "Learner").trim().charAt(0).toUpperCase()`.
  - Display name and email with verification tag.
  - Sign-in provider badge: `escapeHTML(account.authMode || "OAuth")`.
- **Actions Row**:
  - Data Export: `<a class="button button-quiet" href="/api/account/export">Download my data</a>`
  - Sign Out: `<button class="button button-quiet" type="button" data-logout>Sign out</button>`
  - Danger Zone: `<button class="button button-quiet button-danger-quiet" type="button" data-delete-account>Delete my account</button>`

### 3.6 Accessible Deletion Dialog (`#delete-account-dialog`)
- **Element**: `<dialog id="delete-account-dialog" class="settings-delete-dialog">`
- **Form**: `form#delete-account-form`
- **Controls**:
  - Reason code: `select#delete-reason[name="reasonCode"][required]`
  - Confirmation checkbox: `input[name="confirmDelete"][type="checkbox"][required]`
  - Actions: Cancel (`[data-close-delete]`) and Confirm (`button.button-danger[type="submit"]`).

---

## 4. CSS Token Specifications

```css
/* Bento Grid Layout */
.settings-bento-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--space-6);
  width: min(100% - var(--space-8), 76rem);
  margin-inline: auto;
  padding-block: var(--space-4) var(--space-8);
}
.settings-span-7 { grid-column: span 7; }
.settings-span-5 { grid-column: span 5; }
.settings-span-6 { grid-column: span 6; }
.settings-span-12 { grid-column: span 12; }

/* Switch Control */
.setting-switch {
  display: inline-flex;
  align-items: center;
  position: relative;
  cursor: pointer;
  user-select: none;
}
.setting-switch input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}
.setting-switch-track {
  display: inline-block;
  width: 2.75rem;
  height: 1.5rem;
  border-radius: var(--radius-pill);
  background: var(--color-paper-3);
  border: 1px solid var(--color-rule-strong);
  position: relative;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out);
}
.setting-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 1.15rem;
  height: 1.15rem;
  border-radius: 50%;
  background: var(--color-white);
  box-shadow: 0 1px 3px var(--color-shadow);
  transition: transform var(--dur-micro) var(--ease-out);
}
.setting-switch input:checked + .setting-switch-track {
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.setting-switch input:checked + .setting-switch-track .setting-switch-thumb {
  transform: translateX(1.25rem);
}
.setting-switch:has(:focus-visible) .setting-switch-track {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* Mobile (< 640px) */
@media (max-width: 640px) {
  .settings-bento-grid {
    grid-template-columns: 1fr;
    gap: var(--space-4);
    width: 100%;
    padding-inline: var(--space-3);
  }
  .settings-span-7, .settings-span-5, .settings-span-6, .settings-span-12 {
    grid-column: span 1;
  }
  .pace-choice-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }
  .integration-grid {
    grid-template-columns: 1fr;
  }
}
```

---

## 5. Form Regression Immunity Checklist
- [x] `#daily-pace-form` with `data-current-minutes`
- [x] `input[name="minutesPerDay"]` (values `15`, `30`, `45`, `60`, `90`, `custom`)
- [x] `.custom-pace-field` & `#custom-daily-minutes`
- [x] `#save-daily-pace` button
- [x] `#email-announcements` checkbox
- [x] `#integration-list` container
- [x] `[data-delete-account]` & `[data-close-delete]`
- [x] `#delete-account-dialog` & `#delete-account-form`
- [x] `select[name="reasonCode"]` & `input[name="confirmDelete"]`
- [x] `[data-logout]` button
