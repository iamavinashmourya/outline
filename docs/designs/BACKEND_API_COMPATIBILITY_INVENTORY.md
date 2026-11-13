# CourseIt — Backend & API Compatibility Inventory

This document defines the complete backend, API, data model, session, and business logic contract for CourseIt. All frontend redesigns must strictly follow these contracts to ensure zero regressions in application functionality.

---

## 1. Authentication & Session Contracts

### 1.1 Session Storage & Cookie Specifications
- **Cookie Name**: `courseit_session`
- **Cookie Attributes**:
  - `Path=/`
  - `HttpOnly` (inaccessible to JavaScript `document.cookie`)
  - `SameSite=Lax`
  - `Max-Age=<SESSION_DAYS * 86400>` (default 30 days)
  - `Secure` (enabled when `SECURE_COOKIES=true` or in production)
- **Token Format**: 32 cryptographically random bytes generated via `randomBytes(32).toString("base64url")`.
- **Database Storage**: The raw token is NEVER stored in SQLite. Instead, `hashToken(token) = createHmac("sha256", config.sessionSecret).update(token).digest("hex")` is stored as the primary key in the `sessions` table.
- **Cleared Cookie**: `Set-Cookie: courseit_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`

### 1.2 Frontend Session State (`state.session`)
When authenticated via `GET /api/session`, the client initializes `state.session` with the `user` object:
```ts
interface Account {
  id: string;               // e.g. "local-demo-learner" or UUID
  displayName: string;      // e.g. "Local Learner"
  email: string;            // normalized user email, or empty if .invalid
  emailVerified: boolean;   // boolean
  avatarUrl: string | null; // URL string or null
  authMode: "local-demo" | "oauth";
  dailyMinutes: number;     // 5..480 (default 30)
  emailAnnouncements: boolean;
  createdAt: string;        // ISO 8601 string
}
```
If unauthenticated, `state.session = null`.

### 1.3 Security & Origin Policy
- **Credentials Policy**: All API requests from the frontend MUST use `fetch(url, { credentials: "same-origin" })`.
- **CSRF / Origin Check**: On unsafe HTTP methods (`POST`, `PUT`, `DELETE`), if the request includes an `Origin` header, it is checked against `config.appBaseUrl`. If mismatched, server rejects with `403 Forbidden` (`{ error: "Cross-origin request denied." }`).
- **Body Size Limit**: Maximum body size is `config.maxBodyBytes` (1,048,576 bytes / 1MB default). Exceeding this returns `413 Request body is too large.`.
- **Content Security Policy**: Frame-ancestors denied, YouTube player domains (`https://www.youtube.com`, `https://www.youtube-nocookie.com`) allowlisted, Google/GitHub/X OAuth form actions allowlisted.

### 1.4 Protected Routes & Server Redirects
The server evaluates `isProtectedRoute(pathname)`:
- Static protected paths: `/new`, `/dashboard`, `/my-courses`, `/roadmaps`, `/notes`, `/inbox`, `/settings`
- Dynamic protected patterns: `/build/[^/]+`, `/build/[^/]+/test`, `/courses/[^/]+/\d+` (lesson player)
- If unauthenticated, the server issues a `302 Found` redirect to:
  `/login?callbackUrl=` + `encodeURIComponent(pathname + search)`

---

## 2. API Endpoint Inventory

### System & Discovery Endpoints

#### `GET /api/health`
- **Auth**: Public
- **Request Body**: None
- **Response**: `200 OK`
```json
{
  "ok": true,
  "storage": "SQLite",
  "auth": "OAuth",
  "mode": "development" | "production"
}
```

#### `GET /api/integrations`
- **Auth**: Public
- **Request Body**: None
- **Response**: `200 OK`
```json
{
  "mode": "env-configured",
  "integrations": [
    {
      "id": "youtube" | "supadata" | "nvidia" | "tavily" | "google-oauth" | "github-oauth" | "x-oauth" | "resend",
      "name": string,
      "configured": boolean,
      "required": boolean,
      "sourceStatus": string,
      "localStatus": "configured" | "missing server environment values"
    }
  ]
}
```

#### `GET /api/config`
- **Auth**: Public
- **Request Body**: None
- **Response**: `200 OK`
```json
{
  "allowDemoAuth": boolean,
  "oauth": {
    "google": boolean,
    "github": boolean,
    "x": boolean
  },
  "freeAccess": true,
  "freeLimits": {
    "builds": number,         // default 5
    "monthlyHours": number,   // default 30
    "courseHours": number     // default 10
  },
  "email": boolean,
  "supportEmail": string,
  "legalPolicies": {
    "privacy": string,
    "terms": string
  }
}
```

---

### Authentication & Account Endpoints

#### `GET /api/session`
- **Auth**: Public (inspects session cookie)
- **Response**: `200 OK`
```json
{
  "authenticated": boolean,
  "user": Account | null
}
```

#### `POST /api/auth/demo`
- **Auth**: Public (disabled in production or if `allowDemoAuth: false`)
- **Request Body**: `{}`
- **Response**: `200 OK` + `Set-Cookie: courseit_session=...`
```json
{
  "authenticated": true,
  "user": Account
}
```
- **Errors**: `404 Not Found` if demo auth disabled.

#### `POST /api/auth/logout`
- **Auth**: Optional / Reads session cookie
- **Request Body**: `{}`
- **Response**: `200 OK` + `Set-Cookie: courseit_session=; Max-Age=0`
```json
{
  "authenticated": false
}
```

#### `PUT /api/account/preferences`
- **Auth**: Required (`401` if unauthenticated)
- **Request Body**:
```json
{
  "dailyMinutes"?: number,       // integer 5..480
  "emailAnnouncements"?: boolean
}
```
*(At least one field must be provided)*
- **Response**: `200 OK`
```json
{
  "account": Account
}
```
- **Errors**: `400 Bad Request` if invalid integer or missing fields.

#### `POST /api/account/email`
- **Auth**: Required (`401`)
- **Rate Limit**: 3 verification requests per hour per account
- **Prerequisite**: Resend API key & from-email configured (returns `503` if missing)
- **Request Body**:
```json
{
  "email": string // valid email regex, length <= 254
}
```
- **Response**: `202 Accepted`
```json
{
  "verificationSent": true
}
```
- **Errors**: `409 Conflict` if email already linked to another account; `429 Too Many Requests`.

#### `GET /api/account/export`
- **Auth**: Required (`401`)
- **Headers Sent**: `Content-Disposition: attachment; filename=courseit-account-data.json`
- **Response**: `200 OK` Full JSON dump of user profile, identities, enrollments, courses, progress, placement tests, notes, learning events, roadmaps, and build jobs.

#### `DELETE /api/account`
- **Auth**: Required (`401`)
- **Precondition**: `hasActiveBuilds(account.id) === false` (cannot delete if jobs are queued or running)
- **Request Body**:
```json
{
  "reasonCode": "not_using" | "found_alternative" | "technical_issues" | "privacy" | "too_many_emails" | "other"
}
```
- **Response**: `200 OK` + cleared session cookie
```json
{
  "deleted": true
}
```
- **Errors**: `409 Conflict` if active builds are running; `400 Bad Request` if reasonCode invalid.

---

### Course Endpoints

#### `GET /api/courses`
- **Auth**: Public / Personalized if authenticated
- **Response**: `200 OK`
```json
{
  "courses": Course[]
}
```

#### `GET /api/courses/:slug`
- **Auth**: Public / Personalized if authenticated
- **Response**: `200 OK` `{ "course": Course }` or `404 Not Found`

#### `POST /api/courses` (Generate / Build Course)
- **Auth**: Required (`401`)
- **Rate Limit**: 3 builds per hour per account (`allowRequest("build:" + account.id, 3, 3600000)`)
- **Prerequisites**: Server must have `YOUTUBE_API_KEY` and `NVIDIA_API_KEY` configured (`503 Service Unavailable` if missing).
- **Request Body**:
```json
{
  "url": string,                // YouTube video or playlist URL (<= 2048 chars)
  "title"?: string,             // Optional title override (<= 160 chars)
  "creator"?: string,           // Optional creator override (<= 100 chars)
  "minutesPerDay"?: number,     // Integer 5..480 (defaults to account.dailyMinutes or 30)
  "takePlacementTest"?: boolean // Optional
}
```
- **Response**: `202 Accepted`
```json
{
  "jobId": string,
  "status": "queued",
  "providerMode": "configured-providers"
}
```
- **Errors**: `400 Bad Request` if invalid URL or minutes out of range; `429 Too Many Requests`.

#### `POST /api/courses/:slug/enroll`
- **Auth**: Required (`401`)
- **Request Body**: `{}`
- **Response**: `200 OK` (if already enrolled) or `201 Created` (if newly enrolled)
```json
{
  "courseSlug": string,
  "enrolledAt": string,
  "alreadyEnrolled": boolean,
  "course": Course
}
```

#### `PUT /api/courses/:slug/plan`
- **Auth**: Required (`401`)
- **Request Body**:
```json
{
  "minutesPerDay": number // integer 5..480
}
```
- **Response**: `200 OK`
```json
{
  "plan": {
    "courseSlug": string,
    "minutesPerDay": number,
    "planDays": number
  }
}
```

#### `POST /api/courses/:slug/visibility`
- **Auth**: Required (`401`) — Owner only & course origin must be `local-generated`
- **Request Body**:
```json
{
  "visibility": "public" | "private",
  "inCommunity"?: boolean
}
```
- **Response**: `200 OK` `{ "course": Course }`

#### `POST /api/courses/:slug/community`
- **Auth**: Required (`401`) — Owner only & course origin must be `local-generated`
- **Request Body**:
```json
{
  "inCommunity": boolean
}
```
- **Response**: `200 OK` `{ "course": Course }`

---

### Lesson & Learning Activity Endpoints

#### `GET /api/courses/:slug/lessons/:lessonNumber`
- **Auth**: Required (`401`) — User must be owner or enrolled in the public course
- **Response**: `200 OK`
```json
{
  "lesson": Lesson,
  "progress": ProgressItem | null
}
```

#### `POST /api/progress`
- **Auth**: Required (`401`)
- **Request Body**:
```json
{
  "courseSlug": string,
  "lessonNumber": number,             // integer 1..10000
  "status"?: "completed" | "skipped",
  "score"?: number | null,           // 0..100
  "videoCompleted"?: boolean,
  "quizCompleted"?: boolean,
  "watchedSeconds"?: number          // 0..21600
}
```
- **Behavior**:
  - Automatically updates `lesson_activity`.
  - If `videoCompleted` is true and either no quiz is required or `quizCompleted` is true, status is automatically transitioned to `"completed"`.
  - Records `learning_events` for watch time, quiz completion, and lesson completion.
- **Response**: `200 OK` `{ "progress": ProgressItem }`

#### `POST /api/courses/:slug/lessons/:lessonNumber/quiz-attempts`
- **Auth**: Required (`401`)
- **Request Body**:
```json
{
  "answers": (number | string)[],     // array of selected answer indices
  "questionIndex"?: number           // optional 0..9 for single question submission
}
```
- **Response**: `201 Created`
```json
{
  "attempt": {
    "id": string,
    "correct": boolean,
    "score": number,                  // 0..100
    "correctCount": number,
    "total": number,
    "feedback": string,               // "Perfect score." or "X of Y correct."
    "questions": [
      {
        "correct": boolean,
        "correctAnswer": number | null,
        "explanation": string,
        "replaySeconds": number
      }
    ],
    "progress": ProgressItem,
    "createdAt": string
  }
}
```

#### `GET /api/courses/:slug/lessons/:lessonNumber/notes`
- **Auth**: Required (`401`)
- **Response**: `200 OK` `{ "notes": Note[] }`

#### `POST /api/courses/:slug/lessons/:lessonNumber/notes`
- **Auth**: Required (`401`)
- **Request Body**:
```json
{
  "body": string,          // 1..2000 characters
  "videoSecond"?: number   // 0..86400
}
```
- **Response**: `201 Created` `{ "note": Note }`

#### `GET /api/notes`
- **Auth**: Required (`401`)
- **Response**: `200 OK` `{ "notes": NoteWithCourse[] }`

#### `DELETE /api/notes/:noteId`
- **Auth**: Required (`401`)
- **Request Body**: `{}`
- **Response**: `200 OK` `{ "deleted": true }`

---

### Placement Test Endpoints

#### `GET /api/courses/:slug/placement-tests/latest`
- **Auth**: Required (`401`) — User must be enrolled
- **Response**: `200 OK`
```json
{
  "attempt": {
    "id": string,
    "courseSlug": string,
    "status": "in_progress" | "completed" | "skipped" | "applied",
    "score": string,
    "knownLessonCount": number
  } | null
}
```

#### `POST /api/courses/:slug/placement-tests`
- **Auth**: Required (`401`) — User must be enrolled
- **Rate Limit**: 10 attempts per hour per account
- **Behavior**: If an attempt already exists, returns it with `{ reused: true }`. Otherwise invokes AI generation of 10 diagnostic questions with in-flight request deduplication.
- **Response**: `201 Created` (or `200 OK`) `{ "attempt": PlacementAttempt, "reused"?: boolean }`

#### `GET /api/placement-tests/:attemptId`
- **Auth**: Required (`401`)
- **Response**: `200 OK` `{ "attempt": PlacementAttempt }`

#### `POST /api/placement-tests/:attemptId/answer`
- **Auth**: Required (`401`)
- **Request Body**:
```json
{
  "questionIndex": number,      // 0..9 (must match attempt.currentIndex)
  "answerIndex": number | null  // 0..3 or null to skip
}
```
- **Response**: `200 OK` `{ "attempt": PlacementAttempt }`
- **Errors**: `409 Conflict` if question is no longer active.

#### `POST /api/placement-tests/:attemptId/retake`
- **Auth**: Required (`401`)
- **Rate Limit**: 10 per hour per account
- **Precondition**: Current attempt must NOT be in status `"in_progress"` (returns `409` if active).
- **Response**: `201 Created` `{ "attempt": PlacementAttempt }`

#### `POST /api/placement-tests/:attemptId/apply`
- **Auth**: Required (`401`)
- **Precondition**: Attempt status must be `"completed"`, `"skipped"`, or `"applied"`.
- **Request Body**:
```json
{
  "includedLessonNumbers": number[], // Array of valid lesson numbers
  "minutesPerDay"?: number | null    // 5..480
}
```
- **Behavior**:
  - Un-included lessons are marked `status='skipped'` in `progress`.
  - Included lessons have their skipped status cleared.
  - Updates study plan if `minutesPerDay` is provided.
  - Sets attempt status to `"applied"`.
- **Response**: `200 OK`
```json
{
  "attempt": PlacementAttempt,
  "firstLessonNumber": number | null
}
```

---

### Roadmap Endpoints

#### `GET /api/roadmaps`
- **Auth**: Required (`401`)
- **Response**: `200 OK`
```json
{
  "roadmaps": Roadmap[],           // Owned by user
  "enrolledRoadmaps": Roadmap[]    // Public roadmaps user has enrolled in
}
```

#### `GET /api/community/roadmaps`
- **Auth**: Public / Personalized
- **Response**: `200 OK` `{ "roadmaps": Roadmap[] }` (all public roadmaps)

#### `GET /api/roadmaps/:id`
- **Auth**: Public if public roadmap, or Owner only if private
- **Response**: `200 OK` `{ "roadmap": Roadmap }`

#### `POST /api/roadmaps`
- **Auth**: Required (`401`)
- **Request Body**: `{ "name": string }` (1..100 characters)
- **Response**: `201 Created` `{ "roadmap": Roadmap }`

#### `PUT /api/roadmaps/:id`
- **Auth**: Required (`401`) — Owner only
- **Request Body**: `{ "name": string }` (1..100 characters)
- **Response**: `200 OK` `{ "roadmap": Roadmap }`

#### `PUT /api/roadmaps/:id/courses` (Reorder / Assign stages & courses)
- **Auth**: Required (`401`) — Owner only
- **Request Body**:
```json
{
  "stages": [
    {
      "title": string,             // 1..100 characters
      "courseSlugs": string[]      // ordered array of course slugs
    }
  ]
}
```
*(Accepts up to 20 stages and up to 100 unique courses total. Automatically enrolls roadmap owner in all added courses).*
- **Response**: `200 OK` `{ "roadmap": Roadmap }`

#### `POST /api/roadmaps/:id/enroll`
- **Auth**: Required (`401`) — Public roadmaps only
- **Request Body**: `{}`
- **Behavior**: Adds user to `roadmap_enrollments` and cascades enrollment into all public courses within the roadmap.
- **Response**: `200 OK` / `201 Created` `{ "roadmap": Roadmap, "alreadyEnrolled": boolean }`

#### `POST /api/roadmaps/:id/visibility`
- **Auth**: Required (`401`) — Owner only
- **Request Body**: `{ "visibility": "public" | "private" }`
- **Response**: `200 OK` `{ "roadmap": Roadmap }`

#### `DELETE /api/roadmaps/:id`
- **Auth**: Required (`401`) — Owner only
- **Request Body**: `{}`
- **Response**: `200 OK` `{ "deleted": true }`

---

### Dashboard, Inbox & Job Polling

#### `GET /api/dashboard`
- **Auth**: Required (`401`)
- **Response**: `200 OK`
```json
{
  "account": Account,
  "courses": Course[],
  "enrolledCourses": Course[],
  "roadmaps": Roadmap[],
  "enrolledRoadmaps": Roadmap[],
  "progress": ProgressItem[],
  "stats": {
    "streakDays": number,
    "activeToday": boolean,
    "lessonsThisWeek": number,
    "quizScore": number | null,
    "quizAttempts": number,
    "watchedSecondsThisWeek": number
  },
  "completedLessons": number,
  "noteCount": number,
  "buildUsage": {
    "buildsUsed": number,
    "buildsLimit": number,
    "videoHoursUsed": number,
    "videoHoursLimit": number,
    "perCourseHoursLimit": number,
    "period": "rolling-30-days"
  }
}
```

#### `GET /api/inbox`
- **Auth**: Required (`401`)
- **Response**: `200 OK`
```json
{
  "items": [
    {
      "id": string,
      "sourceUrl": string,
      "status": "queued" | "running" | "completed" | "failed",
      "providerMode": "configured-providers",
      "steps": StepItem[],
      "error": string | null,
      "course": {
        "slug": string,
        "title": string,
        "lessonCount": number,
        "duration": string
      } | null,
      "createdAt": string,
      "updatedAt": string
    }
  ]
}
```

#### `GET /api/generation-jobs/:jobId`
- **Auth**: Required (`401`) — Owner only
- **Response**: `200 OK`
```json
{
  "job": {
    "id": string,
    "status": "queued" | "running" | "completed" | "failed",
    "sourceUrl": string,
    "providerMode": "configured-providers",
    "steps": [
      {
        "id": "validate" | "metadata" | "captions" | "lessons" | "reading" | "save",
        "label": string,
        "status": "queued" | "running" | "completed" | "failed" | "skipped",
        "detail": string
      }
    ],
    "error": string | null,
    "course": Course | null,
    "createdAt": string,
    "updatedAt": string
  }
}
```

---

## 3. Data Model Schema Definitions

### Course Object
```ts
interface Course {
  slug: string;
  title: string;
  creator: string;
  duration: string;             // e.g. "10h 54m"
  lessonCount: number;
  activeLessonCount: number;    // Excludes skipped lessons for user
  activeDurationSeconds: number;
  planDays: number;
  minutesPerDay: number;
  firstDayCount: number;
  firstDayDuration: string;
  learners: number;
  learnerCount: number;
  sharedBy: string | null;      // Owner display name if custom course
  isEnrolled: boolean;
  isOwner: boolean;
  videoId: string | null;
  sourceKind: "video" | "playlist";
  sourceUrl: string | null;
  description: string;
  thumbnailUrl: string | null;
  furtherReading: Array<{
    title: string;
    url: string;
    snippet: string;
    lessonNumber?: number;
  }>;
  videos: Array<{
    id: string;
    title: string;
    creator: string;
    durationSeconds: number;
    sourceUrl: string;
    thumbnailUrl: string | null;
    position: number;
  }>;
  isLocalPreview: boolean;
  isGenerated: boolean;
  visibility: "public" | "private";
  inCommunity: boolean;
  lessonsByDay: Record<string, Lesson[]>; // Keyed by day number string ("1", "2")
}
```

### Lesson Object
```ts
interface Lesson {
  id: string;                   // "slug:number" or UUID
  number: number;               // 1-based index
  dayNumber: number;
  title: string;
  summary: string;
  duration: string;             // e.g. "10m"
  durationSeconds: number;
  videoId: string;
  startSeconds: number;
  endSeconds: number;
  contentMarkdown?: string;
  quiz?: {
    questions?: Array<{
      question: string;
      options: string[];
      explanation?: string;     // Hidden until quiz submitted
      replaySeconds?: number;
    }>;
  };
  courseSlug?: string;
  courseTitle?: string;
  generatedPlaceholder: boolean;
}
```

### Progress Item Object
```ts
interface ProgressItem {
  courseSlug: string;
  lessonNumber: number;
  title: string;
  status: "completed" | "skipped" | "in_progress";
  score: number | null;
  videoCompleted: boolean;
  quizCompleted: boolean;
  quizRequired: boolean;
  updatedAt: string;
}
```

### Roadmap Object
```ts
interface Roadmap {
  id: string;
  name: string;
  visibility: "public" | "private";
  isOwner: boolean;
  isEnrolled: boolean;
  ownerName: string;
  learnerCount: number;
  learners: Array<{
    id: string;
    displayName: string;
    avatarUrl: string | null;
    enrolledAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
  stages: Array<{
    number: number;
    title: string;
    courses: RoadmapCourse[];
  }>;
  courses: RoadmapCourse[];
}

interface RoadmapCourse {
  slug: string;
  title: string;
  creator: string;
  duration: string;
  lessonCount: number;
  videoId: string;
  thumbnailUrl: string | null;
  visibility: "public" | "private";
  stageNumber: number;
  completedLessons: number;
  progressPercent: number;      // 0..100
  isOwner: boolean;
  canView: boolean;
}
```

---

## 4. Frontend Redesign Guardrails

To ensure zero regressions across CourseIt, frontend redesign implementers must strictly adhere to the following 10 rules:

1. **Exact API Route Matching**:
   The backend uses simple path segment splitting (`url.pathname.split("/")`). Do NOT add unexpected trailing slashes, nested prefixes, or alternate casing. Follow the documented endpoints verbatim.
2. **Mandatory Same-Origin Credentials**:
   Every `fetch` call must include `{ credentials: "same-origin" }`. If omitted, the browser will not send the session cookie and all private actions will fail with 401.
3. **Strict Parameter Validation Bounds**:
   - `minutesPerDay`: Integer between `5` and `480`.
   - `videoSecond`: Integer between `0` and `86400`.
   - `note.body`: String between `1` and `2000` characters.
   - `roadmap.name`: String between `1` and `100` characters.
   - `quiz.answers`: Array of integers or numeric strings, maximum 10 items.
4. **Account Deletion Safety Check**:
   The UI must inspect whether the user has active builds running before offering account deletion, as the backend will reject with `409 Conflict` (`hasActiveBuilds(account.id)`).
5. **Two-Stage Lesson Completion Contract**:
   A lesson is completed either when:
   - Both `videoCompleted` and `quizCompleted` are fulfilled, OR
   - Video is completed and the lesson has no quiz (`quizRequired === false`), OR
   - Explicitly marked completed via `POST /api/progress`.
   Keep this business logic synchronized in UI state updates.
6. **Placement Test In-Flight State & Question Progression**:
   - Placement tests must step through `questionIndex` sequentially (0 to 9). Sending an out-of-order index returns `409 Conflict`.
   - Answers can be an integer `0..3` or `null` to skip.
   - Retakes are rejected with `409` if the current attempt is still `in_progress`.
7. **Rate Limits & User Feedback**:
   - Course creation is rate limited to 3/hour.
   - Placement test generation/retakes are rate limited to 10/hour.
   - Email verification is rate limited to 3/hour.
   UI must handle HTTP 429 gracefully with clear inline notices.
8. **Generation Job Polling**:
   Job polling must query `GET /api/generation-jobs/:jobId` until `status === 'completed'` or `status === 'failed'`. Step list updates should reflect `step.status` (`queued`, `running`, `completed`, `failed`, `skipped`).
9. **Roadmap Multi-Stage Enrollment Cascade**:
   Creating a roadmap or enrolling in a public roadmap mutates enrollments across multiple underlying courses. After these mutations, both `dashboard` and `courses` collections must be refreshed in the client state.
10. **Theme & Storage Separation**:
    User preferences (`dailyMinutes`, `emailAnnouncements`) persist in the SQLite database via `PUT /api/account/preferences`. Local device preferences (`theme`, `recentCourses`) persist in `localStorage`. Do not conflate these channels.
