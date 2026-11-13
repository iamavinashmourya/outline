# CourseIt learning app recreation

This is an independent recreation of the publicly observable CourseIt interface. Learner features are free to use; the app has no paid plans, checkout, subscriptions or payment collection. The app operator configures identity, video, transcript, AI and email providers, which may charge the operator separately. This project does not use CourseIt's private API, database, credentials or source code.

## Run locally

Requires Node.js 22.5 or newer. Node's built-in node:sqlite is used, so there are no npm packages to install.

~~~powershell
Copy-Item .env.example .env
npm run dev
~~~

Open http://127.0.0.1:4174. The first run creates data/courseit.sqlite and seeds the six public sample courses included in this recreation. Demo sign-in is available only in development. npm start runs without watch mode.

To use another port, set PORT and keep APP_BASE_URL in sync. OAuth callbacks and email links use APP_BASE_URL.

## Configure providers

Copy .env.example to .env and add provider credentials on the server. Never put secrets in public/ or commit .env.

| Provider | Environment variables | Purpose |
|---|---|---|
| YouTube Data API v3 | YOUTUBE_API_KEY | Read public video and playlist metadata, order, durations, thumbnails and creator names. |
| Supadata | SUPADATA_API_KEY, optional SUPADATA_TRANSCRIPT_MODE | Get timestamped transcripts. auto may generate a transcript and consume provider credits. |
| NVIDIA Nemotron | NVIDIA_API_KEY, optional NVIDIA_MODEL, NVIDIA_API_BASE_URL | Generate lessons, teaching notes and quizzes, and analyze public YouTube videos when transcripts are unavailable. |
| Tavily | TAVILY_API_KEY | Find optional further-reading links. |
| Google OAuth | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | Sign in with Google. |
| GitHub OAuth | GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET | Sign in with GitHub, including a verified primary email when available. |
| X OAuth | X_CLIENT_ID, X_CLIENT_SECRET | Sign in with X using authorization code and PKCE. |
| Resend | RESEND_API_KEY, RESEND_FROM_EMAIL, optional SUPPORT_EMAIL | Email verification and course-ready notifications. |

Course generation needs the YouTube Data API and NVIDIA Nemotron. Supadata is optional and provides timestamped transcripts when available; Nemotron analyzes public video URLs without transcripts and generates lessons and quizzes from transcript text. The default model is `nvidia/nemotron-3.5-super-vl-120b-a12b` using NVIDIA's OpenAI-compatible chat completions API. NVIDIA currently lists a free hosted endpoint, but API Catalog access is a limited trial for testing and evaluation, not production use. Availability, limits, and terms can change. NVIDIA's trial terms allow user inputs and generated outputs to be used to improve its products and services; do not send confidential or personal information to the trial endpoint. For production, use an endpoint and subscription whose terms permit production use, and set `NVIDIA_API_BASE_URL` and `NVIDIA_MODEL` accordingly. Learners are not charged by this app. [Nemotron model and endpoint](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b) · [Nemotron API reference](https://docs.api.nvidia.com/nim/reference/nvidia-nemotron-3_5-super-vl-120b-a12b-infer) · [NVIDIA API Trial Terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf)

For local setup, create an API key from the Nemotron model page, put it in `.env` as `NVIDIA_API_KEY=your-key`, save the file, then restart the server. Keep the key server-side; the browser never needs it. The integration status reports whether a key is present, while a course build is the actual API check.

Register OAuth callback URLs for the origin in APP_BASE_URL:

~~~text
http://127.0.0.1:4174/auth/google/callback
http://127.0.0.1:4174/auth/github/callback
http://127.0.0.1:4174/auth/x/callback
~~~

Use matching HTTPS URLs in production. The app requests only sign-in identity and email scopes. X may not return an email; users can add and verify one in Settings if email is needed.

## Free access and fair use

All learner features are available at no charge, with server-side limits to protect provider quota and prevent abuse:

| Allowance | Default |
|---|---:|
| Course builds | 5 per rolling 30 days |
| Source video hours | 30 per rolling 30 days |
| Maximum source length | 10 hours |

Configure FREE_MONTHLY_COURSE_LIMIT, FREE_MONTHLY_VIDEO_HOURS and FREE_COURSE_HOURS. MAX_COURSE_HOURS caps the largest source accepted by the YouTube metadata adapter. Failed builds do not count toward the rolling build or hour allowance. Requests are also throttled to three build starts per account per hour.

## Production

Set these values before deployment:

~~~dotenv
NODE_ENV=production
APP_BASE_URL=https://your-domain.example
HOST=0.0.0.0
ALLOW_DEMO_AUTH=false
SECURE_COOKIES=true
SESSION_SECRET=<at-least-32-random-characters>
DATABASE_PATH=data/courseit.sqlite
~~~

Production startup requires a strong session secret, HTTPS origin, secure cookies, demo auth disabled, YouTube and AI provider credentials, at least one OAuth provider, a support email, and operator-owned Privacy and Terms URLs. Set PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL and SUPPORT_EMAIL to values for your service. Generate a secret with:

~~~sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
~~~

Docker deployment is included. Copy .env.example to .env, configure production values, then run:

~~~sh
docker compose up --build -d
~~~

The Compose volume persists SQLite under data/. This setup is designed for one app instance with persistent storage. Do not mount the same SQLite file into multiple app replicas; horizontal scaling requires shared storage and job-processing services.

## What works

- Public landing page and starter catalog, plus the screenshot-inspired learner workspace, dashboard, course shelf, roadmaps, notes, inbox, settings and free-access page.
- Google, GitHub and X OAuth when configured; state validation, X PKCE, verified identity linking, opaque server-side sessions, logout and optional email verification.
- Private, resumable YouTube video and playlist builds with provider-backed metadata, optional transcripts, Nemotron video analysis, lesson and quiz generation, optional Tavily links and optional completion email.
- YouTube playback, current-time notes and seek controls, course enrollment, study pace, quiz attempts, progress and placement self-assessment persisted in SQLite.
- Owner-controlled public/private sharing for generated courses; private lessons and quizzes require owner access.
- Configurable free fair-use limits and integration status endpoints that never return secrets.

The six captured public course records are sample starter content, not a live feed from CourseIt. Generated courses start private. All provider calls use server-side environment settings.

## API routes

| Method | Path | Purpose |
|---|---|---|
| GET | /api/health, /api/config, /api/integrations | Runtime and safe configuration status |
| GET | /api/session | Current account |
| POST | /api/auth/logout | End the current session |
| POST | /api/auth/demo | Development-only demo session |
| GET | /api/courses | Public catalog and the signed-in user's private courses |
| POST | /api/courses | Queue a quota-checked course build |
| GET | /api/generation-jobs/:id | Read a build job owned by the current account |
| GET | /api/dashboard | Learning data and free build usage |
| POST | /api/courses/:slug/enroll | Enroll in a public or owned course |
| POST | /api/courses/:slug/visibility | Change generated course visibility as its owner |
| PUT | /api/courses/:slug/plan | Save daily study pace |
| GET/POST | /api/courses/:slug/lessons/:number/notes | Read or create lesson notes |
| POST | /api/courses/:slug/lessons/:number/quiz-attempts | Save and score a quiz attempt |
| POST | /api/progress, /api/placement | Save completion or placement skips |
| GET/POST | /api/roadmaps | List or create a roadmap |
| PUT | /api/roadmaps/:id/courses | Order roadmap courses |
| DELETE | /api/roadmaps/:id | Delete a roadmap |
| GET | /api/notes | List saved notes |
| DELETE | /api/notes/:id | Delete a note |
| POST | /api/account/email | Request an email verification message |
| GET | /api/account/export | Download the signed-in account's learning data |
| DELETE | /api/account | Delete local account data after active course builds finish |

OAuth paths are /auth/{google|github|x} and /auth/{google|github|x}/callback. Email verification uses /auth/verify-email.

## Data model and operational limits

Schema and startup migrations are in src/db.mjs. The local database contains accounts, OAuth identities, sessions, email verification requests, courses, source videos, lessons, generation jobs, enrollments, study plans, progress, notes, quiz attempts and roadmaps. Private build content and account data are isolated by account ownership checks.

The original site's private API, internal database and authenticated behavior were not accessible during the public reconstruction. This SQLite schema and backend behavior are new implementation choices, not claims about CourseIt's internals. The evidence dossier is in ../docs/courseit-reverse-engineering/.

## Before opening sign-up to real users

- Configure OAuth, video/AI providers and email delivery if needed.
- Publish operator-owned Terms and Privacy policies for this deployment.
- The settings page lets a user export or delete local account data. Provider accounts may retain their own records under their policies.
- Set a real support email and sender domain, HTTPS origin, secure cookies, session secret, backups and provider usage alerts.
- Test login, email verification, provider failures, quota boundaries, course builds and database restore with the actual provider accounts before launch.
