# Resolution: Company, Product, Contact & Legal Pages Architecture

**Document Resolved**: [`docs/designs/2026-11-22_COMPANY_PRODUCT_LEGAL_PAGES_SPEC.md`](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/2026-11-22_COMPANY_PRODUCT_LEGAL_PAGES_SPEC.md)  
**Reviewers**: `egm-implementation-readiness` (Pragmatic Tech Lead), `egm-design` (Hostile Design Critic)  
**Resolution Author**: Elephant Coordinator & Systems Architect  
**Status**: APPROVED & ACTIONABLE FOR IMPLEMENTATION UPON USER CONFIRMATION  
**Date**: 2026-11-22

---

## 1. Resolution of Core Architectural Debates

### 1.1. Route Consolidation: 6 High-Density Pages vs. 9 Fractured Pages
- **Finding (Design Critic)**: Standalone pages for `/cookies` (which has only 1 cookie) and `/acceptable-use` (which has 2 paragraphs) represent SaaS route bloat.
- **Resolution**:
  - Consolidate the public information architecture into **6 authoritative, rich pages**:
    1. `/about`: Mission, learning science, creator-first philosophy, hybrid AI architecture, team.
    2. `/contact`: Interactive support form, category dispatch, direct contact channels, FAQ bridge.
    3. `/faq`: Searchable, categorized knowledge base with deep anchors and dynamic quota interpolation.
    4. `/changelog`: Interactive release notes, feature highlights, and capability milestones.
    5. `/terms`: Comprehensive Terms of Service, YouTube API compliance, AI disclaimers, and Acceptable Use.
    6. `/privacy`: Comprehensive Privacy Policy, Data Sovereignty, Cookies & Storage Table, Security Disclosures.
  - **Graceful Aliasing / Backward Compatibility**:
    Configure `/cookies`, `/security`, and `/acceptable-use` to seamlessly anchor to their canonical sections (`/privacy#cookies`, `/privacy#security`, `/terms#acceptable-use`) so existing bookmarks or references never break.

### 1.2. Client-Side Routing Interception in `public/app.js`
- **Finding (Tech Lead Blocker 1.1)**: `sectionAliases` in `public/app.js` still maps `'/about': '#ci-about'`, which intercepts client-side navigation and rewrites the URL to an anchor on the homepage before reaching any page renderer.
- **Resolution**:
  - Remove `'/about': '#ci-about'` from `sectionAliases` in `public/app.js`.
  - Remove `'/about': '#ci-about'` from `marketingSections` in `server.mjs`.
  - Allow `/about` to render the full standalone About Us experience.

### 1.3. Contact API Endpoint Hardening & Persistence
- **Finding (Tech Lead Blocker 1.2 & Design Critic Finding 1)**: `POST /api/contact` had no rate limiting, no validation schema, and discarded inquiries to `console.log`.
- **Resolution**:
  - Implement rate limiting: `allowRequest("contact:" + clientAddress(request), 5, 15 * 60 * 1000)` (5 submissions per 15 minutes per IP), returning HTTP 429 when exceeded.
  - Implement strict input validation in `server.mjs`:
    - `name`: 1–100 chars, stripped of control characters.
    - `email`: valid email format, max 254 chars.
    - `category`: whitelist (`general`, `creator`, `bug`, `classroom`, `security`).
    - `message`: 10–5,000 chars.
  - Persistence:
    - Create a persistent table in SQLite `support_messages`:
      ```sql
      CREATE TABLE IF NOT EXISTS support_messages (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        category TEXT NOT NULL,
        message TEXT NOT NULL,
        user_id TEXT,
        created_at TEXT NOT NULL
      );
      ```
    - Persist all valid inquiries to `support_messages`.
    - If Resend email (`config.email.apiKey`) is configured and `config.publicSupportEmail` is present, asynchronously dispatch an alert email.

### 1.4. Dispatch Architecture & Code Organization
- **Finding (Tech Lead Blocker 1.3 & Major 2.6)**: Ambiguity between `renderStudioPage` in `pages.js` and `render()` / `legalPage()` in `app.js`.
- **Resolution**:
  - Centralize all public Studio pages inside `public/courseit-studio/pages.js`:
    - Extend `renderStudioPage(path, { session, config, ... })` to handle `/about`, `/contact`, `/faq`, `/changelog`, `/terms`, `/privacy`.
  - Deprecate old `legalContent` and `legalPage()` in `public/app.js`.
  - In `public/app.js:render()`, delegate cleanly:
    ```javascript
    else if (["/about", "/contact", "/terms", "/privacy", "/faq", "/changelog"].includes(pathname)) {
      markup = renderStudioPage(pathname, { session: state.session, config: state.config });
    }
    ```
  - If `state.config?.legalPolicies?.[kind]` is configured by the operator, render a prominent external-policy notice at the top of `/terms` or `/privacy` linking out to the operator's official corporate policy.

### 1.5. Interactive Behaviors & Event Binding Safety
- **Finding (Tech Lead Major 2.1, 2.5 & Design Critic Finding 3)**: Event listeners attached in `bindInteractions()` can multiply on each navigation, causing duplicate submissions. FAQ accordions should not use complex custom JS when native `<details>` is cleaner.
- **Resolution**:
  - Use native `<details class="mx-faq-item"><summary><span>Question</span><span class="faq-icon">+</span></summary><div class="faq-answer"><p>Answer...</p></div></details>` for all FAQ items.
  - Add real-time FAQ search filtering in `mountStudioPages()`: idempotent search input handler that filters `<details>` items by search tokens.
  - Contact Form Lifecycle in `mountStudioPages()`:
    - Idempotent event attachment: `if (form.dataset.bound) return; form.dataset.bound = "true";`.
    - Session prefill: if `state.session` exists, prefill `name` and `email`.
    - Error handling: retain all user inputs on failure, display inline alert.
    - Success handling: reset form, show green success banner with "Send another message" toggle.

### 1.6. Route Metadata & Accessibility
- **Finding (Tech Lead Major 2.4 & Design Critic Finding 2)**: Missing `<title>` and live region announcements in `updatePageMetaAndFocus()`.
- **Resolution**:
  Add exact title and a11y announcer mappings in `updatePageMetaAndFocus()`:
  - `/about`: `"About Us · CourseIt"`, `"Navigated to about page"`
  - `/contact`: `"Contact Support · CourseIt"`, `"Navigated to contact page"`
  - `/faq`: `"Help & Frequently Asked Questions · CourseIt"`, `"Navigated to FAQ page"`
  - `/changelog`: `"Changelog & Releases · CourseIt"`, `"Navigated to changelog"`
  - `/terms`: `"Terms of Service · CourseIt"`, `"Navigated to terms of service"`
  - `/privacy`: `"Privacy Policy · CourseIt"`, `"Navigated to privacy policy"`

### 1.7. Design Tokens & Card Consistency
- **Finding (Design Critic Vector 4)**: Card radii should not diverge to arbitrary 20px; footer must not have ghost links like "Careers".
- **Resolution**:
  - Standardize cards to `14px` border-radius with subtle `1px solid rgba(36, 34, 31, 0.08)` borders to match the rest of `pages.css`.
  - Remove ghost links from the footer. Structure the footer into 3 credible columns:
    - **Product**: Features, How It Works, Placement Test, Community, Roadmaps, Changelog
    - **Company**: About CourseIt, Contact Us, Help & FAQ, Learning Philosophy
    - **Legal & Trust**: Terms of Service, Privacy Policy, Data Sovereignty & Security, Cookies

---

## 2. Definitive Content & Data Inventory

### 2.1. Cookie & Storage Inventory for `/privacy`
| Name | Type | Duration | Purpose |
|---|---|---|---|
| `courseit_session` | HTTP Cookie | 30 Days | Secure, SameSite=Strict authenticated session token |
| `courseit-local-theme` | LocalStorage | Persistent | User UI theme preference (`light` / `dark`) |
| `courseit-universal-pace` | LocalStorage | Persistent | Default study target pacing (minutes/day) |
| `courseit-user-avatar` | LocalStorage | Persistent | Cached learner avatar archetype selection |
| `courseit-local-sidebar-collapsed` | LocalStorage | Persistent | Workspace sidebar toggle state |
| `courseit_recent_courses` | LocalStorage | Persistent | Recently visited course slugs for quick resumption |

### 2.2. FAQ Knowledge Base Categories & Copy
1. **Getting Started**:
   - *Can I use any YouTube video or playlist?* (Yes, public videos and playlists with accessible transcripts).
   - *How does CourseIt organize a course?* (Analyzes chapters, speech transcripts, and content flow into daily study passes).
2. **Pacing & Daily Habits**:
   - *What does study pacing mean?* (Choose how many minutes per day you want to learn; CourseIt slices the material to fit).
   - *What if I miss a day?* (Plans are flexible; catch up without penalties or progress resets).
3. **Notes, Quizzes & Testing**:
   - *How do timestamped notes work?* (Notes link directly to seconds in the video player for instant review).
   - *How are quizzes created?* (AI active-recall questions generated from lesson content).
   - *What is the placement test?* (A diagnostic check to skip topics you already understand).
4. **Data, Privacy & Fair Use**:
   - *Is my learning history private?* (Yes, stored in your SQLite database instance).
   - *What are the generation limits?* (Interpolated dynamically from `state.config.freeLimits`: rolling 30-day build count and source hour caps).

### 2.3. Changelog Milestones
- **v2.4 — CourseIt Studio Overhaul (Current)**: Unified visual architecture, warm paper aesthetic (`#FAF8F2`), Space Grotesk typography, instant responsive design.
- **v2.3 — Adaptive Placement Engine**: Pre-course diagnostic tests to skip familiar material.
- **v2.2 — Multi-Stage Learning Roadmaps**: Connect multiple related courses into cohesive career learning paths.
- **v2.1 — Timestamped Note Studio & Quizzes**: Active recall checkpoint quizzes and synchronized markdown notes.
- **v2.0 — Autonomous Curriculum Engine**: Real-time video transcription decomposition via Nemotron 70B & Gemini.

---

## 3. Implementation Steps Checklist

- [ ] **Step 1: Database Migration**: Add `support_messages` table in `src/db.mjs`.
- [ ] **Step 2: Server Routing & API**: Add `POST /api/contact` with rate limiting, validation, and persistence; update `routeExists()` in `server.mjs`.
- [ ] **Step 3: Route Aliases Cleanup**: Remove `/about` from `marketingSections` in `server.mjs` and `sectionAliases` in `public/app.js`.
- [ ] **Step 4: Page Renderers in `pages.js`**: Implement `/about`, `/contact`, `/faq`, `/changelog`, `/terms`, `/privacy` with rich copy and design tokens.
- [ ] **Step 5: Client Routing & Metadata**: Wire `render()` and `updatePageMetaAndFocus()` in `public/app.js`.
- [ ] **Step 6: Interactive Handlers**: Add contact form submission and FAQ search filtering in `mountStudioPages()`.
- [ ] **Step 7: Verification**: Playwright test across 1440px desktop, 768px tablet, 390px mobile, contact submission test, zero console errors, and `graphify update .`.
