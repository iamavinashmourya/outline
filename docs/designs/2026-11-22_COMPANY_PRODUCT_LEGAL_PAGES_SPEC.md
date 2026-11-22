# CourseIt — Company, Product, Contact & Legal Pages Architecture Specification

**Status**: PROPOSED  
**Author**: Creative Director & Lead Frontend Systems Architect  
**Date**: 2026-11-22  
**Target Route Scope**: `/about`, `/contact`, `/terms`, `/privacy`, `/security`, `/cookies`, `/acceptable-use`, `/faq`, `/changelog`

---

## 1. Executive Summary & Purpose

CourseIt transforms passive video watching into structured, active learning journeys with AI-assisted pacing, timestamped note-taking, and adaptive quizzes. 

To position CourseIt as a credible, production-grade software company and digital product, it requires a complete, beautifully crafted ecosystem of company, contact, trust, and legal pages. These pages must abandon placeholder bullet points and generic SaaS text in favor of substantive, transparent, and legally sound content wrapped in CourseIt’s signature warm-paper and burnt-orange visual identity.

---

## 2. Core Visual & Typographic System

All new pages will be native first-class citizens of the **CourseIt Studio** design system (`.ci.mx`):
- **Surfaces & Palettes**:
  - Warm Canvas: `#FAF8F2` (`--mx-canvas`)
  - Crisp Paper Card: `#FFFFFF` / `#FFFCF7` (`--mx-paper`)
  - Subtle Surface: `#F0EDE4` (`--mx-ivory`)
  - Ink Typography: Deep Charcoal `#24221F` (`--mx-ink`)
  - Muted Copy: `#716A60` (`--mx-muted`)
  - Brand Accent: Burnt Orange `#C03900` (`--mx-orange`) with hover `#9F350D`
  - Subtle Borders: `1px solid rgba(36, 34, 31, 0.08)`
  - Card Radii: `20px` (standard card), `12px` (sub-component), `9999px` (pills)
- **Typographic Hierarchy**:
  - Headings (`h1`, `h2`, `h3`, `h4`), metrics, badges, and button labels: `Space Grotesk`, sans-serif (weights 600, 700; tracking `-0.04em` to `-0.05em`).
  - Body copy, explanations, legal clauses, and descriptions: `DM Sans`, sans-serif (weights 400, 500; line-height 1.65).
  - Kicker / Overline tags: `Space Grotesk` uppercase, `11px`, tracking `0.12em`–`0.14em`, color `#C03900`.
- **Global Frame**:
  - Top navigation: Unified `.ci-header` with brand mark, primary nav, and CTA.
  - Outro & Footer: Unified `.ci-outro` (burn orange CTA card) and `.ci-footer` with multi-column links.

---

## 3. Comprehensive Page Inventory & Specifications

### 3.1. About Us (`/about`)
A dedicated, immersive company page establishing the mission, origin story, educational philosophy, and technical architecture.
- **Hero & Mission Statement**:
  - Kicker: `01 / ABOUT COURSEIT`
  - Headline: *"From endless watch-later feeds to active mastery."*
  - Thesis: Millions of learners hoard YouTube tutorials, yet watching is not understanding. CourseIt was created to give video learners an authentic workspace—turning passive streaming into active recall, daily habits, and durable memory.
- **The Core Problem vs. The CourseIt Solution**:
  - Interactive comparison cards:
    - *The Passive Trap*: Scrubbing 4-hour timelines, bookmarking videos never opened again, illusory feeling of comprehension while watching without testing.
    - *The CourseIt Method*: Automatic curriculum chunking, synchronized timestamp notes, adaptive checkpoint quizzes, and custom study pacing.
- **Our Three Guiding Principles**:
  1. *Respect the Creator Ecosystem*: We do not scrape, pirate, or re-host video streams. Every video plays through YouTube's official embedded player API, ensuring original creators receive 100% of views, watch-time, and monetization.
  2. *Active Recall Over Passive Consumption*: Testing memory at the moment of learning creates 3× retention compared to passive reviewing.
  3. *Data Sovereignty by Design*: Your learning history, notes, and quiz results remain stored in your local private database. No behavioral ad-tracking, no data harvesting.
- **Under the Hood / Technology Architecture**:
  - Transparent overview of the hybrid AI pipeline: NVIDIA Nemotron 70B & Google Gemini AI orchestration, transcript normalization, and local SQLite persistence.
- **Company Leadership & Open Source Heritage**:
  - Statement from the founding engineers, commitment to pedagogical craftsmanship, and community-driven learning paths.

### 3.2. Contact Us (`/contact`)
A dedicated communication hub providing transparent contact channels and an interactive feedback/support dispatch system.
- **Hero Section**:
  - Kicker: `02 / GET IN TOUCH`
  - Headline: *"We’re here to help you learn better."*
  - Direct promise: Human replies within 24 hours on all support inquiries.
- **Interactive Contact Form**:
  - Form Fields:
    - Full Name (`name`, required)
    - Email Address (`email`, type `email`, required)
    - Inquiry Category (`category`: General Support, Creator Partnerships, Bug Report, Enterprise / Classroom, Security / Vulnerability)
    - Message (`message`, textarea, required, min 10 chars)
  - Client Feedback & Submission:
    - Communicates directly with `POST /api/contact`
    - Real-time validation, disabled submit state with spinner, success banner, and clean error handling.
- **Direct Channels & Department Routing**:
  - Grid of actionable cards:
    - *Learner Support*: Direct email `support@courseit.local` (configurable via `config.supportEmail`)
    - *Creator Program*: How educators can curate and verify course roadmaps
    - *Bug Bounty & Security*: Direct disclosure route to `security@courseit.local`
    - *GitHub & Community*: Links to open-source discussions, issue trackers, and release notes
- **Quick Self-Serve FAQs**:
  - Instant answers to the 3 most common questions (video support, usage limits, account management) with a direct link to `/faq`.

### 3.3. Legal Suite

#### 3.3.1. Terms of Service (`/terms`)
A complete, enforceable SaaS agreement replacing the current 3-paragraph stub.
1. **Acceptance of Terms**: Legal agreement binding users to these Terms when accessing or utilizing CourseIt.
2. **Eligibility & Account Responsibilities**: Age requirements, account credential protection, single-user access, and responsibility for activities under local and synced accounts.
3. **Platform License & Intellectual Property**: CourseIt grants a personal, revocable, non-exclusive license. CourseIt brand marks, software architecture, UI code, and algorithmic pipelines are protected by copyright and trade dress.
4. **Third-Party Content & YouTube API Services Compliance**:
   - CourseIt utilizes YouTube API Services and embedded player technologies.
   - Learners agree to be bound by the YouTube Terms of Service (https://www.youtube.com/t/terms) and Google Privacy Policy (https://policies.google.com/privacy).
   - CourseIt does not download, rip, or re-distribute video files. All playback metrics accrue directly to the copyright owners.
5. **AI Synthesis & Instructional Disclaimers**:
   - AI-generated lesson summaries, notes, quizzes, and placement tests are synthetic educational aids.
   - While CourseIt utilizes frontier models (Nemotron 70B / Gemini), AI outputs can contain hallucinations, errors, or outdated code syntax. Users must cross-reference critical knowledge with primary documentation.
6. **Acceptable Use & Fair-Use Limits**:
   - Prohibitions on automated abuse, reverse-engineering server APIs, and generating courses from harmful or prohibited media.
   - Fair-use rolling generation limits protect shared deployment infrastructure.
7. **Disclaimer of Warranties & Limitation of Liability**:
   - Platform provided "AS IS" and "AS AVAILABLE".
   - Limitation of liability capped to amount paid (if any) or \$50.00.
8. **Termination & Account Deletion**: Right of users to terminate at any time via Settings data wipe; right of operators to suspend abusive actors.
9. **Governing Law & Disputes**: Jurisdiction and dispute resolution procedures.

#### 3.3.2. Privacy Policy (`/privacy`)
A transparent, GDPR- and CCPA-compliant privacy architecture document.
1. **Privacy Philosophy**: Zero ad tracking, zero data brokers, zero third-party behavioral pixels.
2. **Data Collected & Stored**:
   - *Account Identity*: Provider ID, avatar preference, display name.
   - *Learning Artifacts*: Generated curriculums, lesson completion states, quiz answer history, study notes, roadmaps.
   - *Local Storage*: Private SQLite database hosted on operator instance or local device.
3. **Processing & Third-Party LLM Disclosures**:
   - When generating a course, public video URLs and transcripts are processed via configured AI providers (NVIDIA NIM / Gemini). No private learner notes or identities are used to train third-party frontier models.
4. **YouTube API & Google Disclosures**:
   - Explain how YouTube Embedded Player handles video streaming cookies in compliance with YouTube API Developer Policies.
5. **Cookies & Storage Transparency**:
   - Explicit inventory of cookies: `courseit_session` (HTTP-only, SameSite strict session token).
   - LocalStorage items: Theme state, recent courses cache, consistency range.
6. **User Rights (Access, Portability, Deletion)**:
   - Full JSON data export accessible in `/settings`.
   - Single-click instantaneous account and data deletion purging all SQLite records.
7. **Children's Privacy (COPPA / GDPR-K)**: CourseIt does not knowingly collect personally identifiable information from children under 13.
8. **Contact & Data Protection Officer**: Email address for data inquiries.

#### 3.3.3. Security Architecture & Data Sovereignty (`/security`)
A technical security disclosure outlining system hardening and learner protection.
- **Architecture Overview**: Decoupled architecture where server credentials (API keys, OAuth client secrets) never leak to client JavaScript.
- **Local SQLite Data Sovereignty**: All learner progress is persisted in local database files with filesystem permissions restricted to the host process.
- **Network Boundaries & CSP**: Strict Content Security Policy (`default-src 'self'`), script whitelisting (`youtube.com`), frame restrictions (`youtube-nocookie.com`), and cross-origin protection.
- **Responsible Vulnerability Disclosure**: Guidelines for security researchers to report findings with safe-harbor terms.

#### 3.3.4. Cookie & Local Storage Policy (`/cookies`)
A standalone, plain-English breakdown of all browser storage utilized by CourseIt.
- Transparent table of all cookies (Name, Purpose, Duration, Type).
- Transparent table of all `localStorage` keys.
- Clear confirmation that no third-party marketing, retargeting, or advertising cookies exist anywhere in the application.

#### 3.3.5. Acceptable Use Policy (`/acceptable-use`)
Clear standards governing course generation, public roadmap publishing, and community interactions.
- Prohibited content: copyright infringement, malware/phishing tutorials, hate speech, non-educational spam.
- Takedown and content removal workflows for community roadmaps.

### 3.4. Product & Knowledge Base Pages

#### 3.4.1. FAQ & Help Center (`/faq`)
A comprehensive, categorized accordion knowledge base answering frequent learner and creator questions:
- **Category 1: Getting Started & Course Generation**: Supported YouTube formats, playlist limits, single video limits.
- **Category 2: Study Pacing & Habits**: How daily study passes work, adjusting minutes-per-day, handling catch-up days.
- **Category 3: Interactive Notes & Quizzes**: Syncing timestamped notes to video moments, quiz generation mechanics, reviewing incorrect answers.
- **Category 4: Adaptive Placement Tests**: How the placement test diagnoses prior knowledge, skipping known lessons safely.
- **Category 5: Roadmaps & The Commons**: How multi-course roadmaps work, creating personal milestones, sharing public roadmaps.
- **Category 6: Data, Privacy & Accounts**: Exporting notes as Markdown/JSON, offline persistence, deleting accounts.

#### 3.4.2. Changelog & Release Notes (`/changelog`)
A chronological product history demonstrating continuous software craftsmanship:
- **v2.4 (Current)**: Unified CourseIt Studio Design System, Clean Typography (`Space Grotesk` + `DM Sans`), Warm Paper Visual Architecture, Performance Overhaul.
- **v2.3**: Adaptive Placement Testing Engine, diagnostic assessment before starting multi-hour courses.
- **v2.2**: Multi-Stage Community Roadmaps, linking connected courses into structured career and skills paths.
- **v2.1**: Timestamp-Synchronized Study Notes and active recall quiz checkpoints.
- **v2.0**: Autonomous Curriculum Synthesis from YouTube transcripts with Nemotron 70B & Gemini.

---

## 4. Technical Implementation & Routing Architecture

### 4.1. Routing Changes in `server.mjs`
1. Update `marketingSections` dictionary:
   - Remove `/about: '#ci-about'` so that `/about` loads as a full dedicated page.
2. Update `routeExists(pathname)`:
   - Add `/contact`, `/security`, `/cookies`, `/acceptable-use`, `/faq`, `/changelog` to the allowed SPA routes array so the server returns `index.html` with HTTP 200.
3. Add API endpoint `POST /api/contact`:
   - Validates incoming `{ name, email, category, message }`.
   - Logs message and returns `{ success: true, message: "Thank you for reaching out. We will get back to you shortly." }`.

### 4.2. Client-Side Routing in `public/app.js`
1. Update `renderStudioPage(pathname, options)` dispatcher or route conditions:
   - `/about` -> `renderStudioAbout(state.session)`
   - `/contact` -> `renderStudioContact(state.session)`
   - `/terms` -> `renderStudioTerms(state.session)`
   - `/privacy` -> `renderStudioPrivacy(state.session)`
   - `/security` -> `renderStudioSecurity(state.session)`
   - `/cookies` -> `renderStudioCookies(state.session)`
   - `/acceptable-use` -> `renderStudioAcceptableUse(state.session)`
   - `/faq` -> `renderStudioFaq(state.session)`
   - `/changelog` -> `renderStudioChangelog(state.session)`
2. Bind interactive page interactions in `bindInteractions()`:
   - Accordion expansion in `/faq`
   - Form submission handler for `#contact-form` with feedback state in `/contact`
   - Category filtering in `/changelog`

### 4.3. Navigation & Footer Synchronization
Update `bottom(session)` in `public/courseit-studio/pages.js` to render an organized, balanced 3-column footer:
- **Product**: Features, How It Works, Placement Test, Community, FAQ, Changelog
- **Company**: About Us, Contact, Careers / Open Positions, Learning Philosophy
- **Legal & Trust**: Terms of Service, Privacy Policy, Security Architecture, Cookie Policy, Acceptable Use

---

## 5. Verification & Quality Gates

1. **Rendering & Aesthetics**: Viewport testing at 1440px desktop, 768px tablet, and 390px mobile via Playwright.
2. **Interactive Proof**: Verify contact form submission, FAQ accordion toggling, and back-to-top navigation.
3. **No Console Errors**: Zero JavaScript exceptions, clean resource loading, and validated internal routing.
4. **AST Knowledge Graph**: Execute `graphify update .` post-implementation.
