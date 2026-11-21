# CourseIt Public Site Identity Redesign

**Status** — Approved for implementation.

## Hallmark preflight and request read

- **Request:** Replace the public-facing website design end to end, with a distinct identity, new colors, and a complete experience. Keep the signed-in dashboard and learning workspace out of scope. The pasted motion guide asks for purposeful, interruptible, reduced-motion-aware movement. StageShow may be used for a convincing product illustration; external 3D generation is optional.
- **Evidence:** `design.md:1` describes the current alpine/olive system. `public/tokens.css:1` declares its global theme. `public/app.js:770` and `:813` define the shared marketing header and footer. `public/app.js:1137`, `:1501`, `:1565`, and `:4699` render the home, pricing, sign-in, and legal pages. `public/app.js:1868` defines the separate signed-in workspace shell. `public/app.js:2702`, `:3914`, `:4804`, and `:4947` include visitor-accessible roadmap, community, course, and course-access views.
- **Preserve:** CourseIt name and existing real product capabilities; all working URLs, access rules, generation, enrollment/share controls, OAuth callbacks and configured policy links; current workspace visual system and behavior on signed-in routes.
- **Introduce:** An independently scoped visual identity and public shell for marketing, sign-in, legal, and signed-out discovery/preview routes. No dashboard token or workspace layout changes.
- **Material inventory:** Real product name, existing product behavior, publicly listed course/roadmap data, verified free-access limits and legal links. The StageShow product plate may use public community records only; never session-owned courses or learner progress. If no suitable public record exists, use a neutral schematic with no invented lesson names or times. No invented metrics, endorsements, partner marks, or community counts.

## Redesign scope

### In scope: public experience

- `/` marketing home and its header/footer.
- `/pricing`, `/login`, `/about`, `/privacy`, `/terms` and public not-found presentation.
- Visitor-facing `/community`, `/courses/:slug`, `/roadmaps/:slug`, and `/build/:slug` previews when rendered without a session. These views keep their existing public sharing, enrollment and sign-in behavior.
- Responsive behavior, keyboard/focus states, light/dark appearance, and public-site motion.

### Explicitly out of scope: signed-in workspace

- `/dashboard`, `/my-courses`, `/new`, `/roadmaps`, `/notes`, `/inbox`, `/settings`, `/profile` and signed-in community/roadmap/course pages.
- Lesson routes, signed-in course access gates, course generation and other application workflows beyond their visual surface when they are rendered inside the signed-in workspace. Protected-route redirects and callback destinations remain unchanged.
- Server, database, API, authentication, enrollment, progress and course-generation logic.

The existing routes sometimes share renderer functions. The implementation must put the visitor presentation behind a public-site wrapper/class and preserve the app-shell branch. The public stylesheet can load globally only if every rule and token is namespaced under that wrapper. Do not change global tokens, global body selectors, workspace classes, protected-route guards, or callback behavior to achieve the new identity.

## Hallmark · custom direction

### Directions considered

- **The edit bay:** A playhead carries a video source into a lesson sequence; the site’s structure follows that transformation. **Chosen:** it is specific to CourseIt and makes the product’s main job visible.
- **The learning field guide:** A browsable index of subjects and lesson specimens, styled like a research publication. Rejected because it puts discovery ahead of the core video-to-course transformation and risks echoing the existing roadmap/catalog layouts.
- **The cinema marquee:** Large source-video imagery and cinematic black panels throughout. Rejected because it overweights watching and underexplains the plan, placement test, notes, and daily pacing.

### Idea

**A video is raw footage; CourseIt edits it into a learning sequence.** The site behaves like a crisp editorial index built around the visible playhead: source video, useful moments, then a plan. Every section is a different view of this transformation.

### Look

- **Ground and ink:** mineral light `#EDF3F3`, clean surface `#FAFCFB`, marine ink `#17343B`, secondary ink `#4D656B`, and rules `#B7C9CB`.
- **Signals:** transmission red `#E94F3D` marks source/playhead actions; clear cyan `#197D89` marks resulting lesson structure; warm signal `#F2C15D` is reserved for focus/progress. Dark mode uses marine `#10272D`, raised surface `#19363D`, pale text `#EAF2F1`, red `#FF7160`, cyan `#63C2C6`, and warm signal `#F4CC73`. Verify contrast before locking. No olive/forest, terracotta primary, gradients, glass, mountain scenes, ticket cutouts, or generic purple-blue AI treatment.
- **Type:** `Barlow Condensed` for display, `DM Sans` for reading, and `IBM Plex Mono` only for actual timecodes. Avoid the current Newsreader/Jakarta pairing. Declare all public type/color/spacing values in public-only tokens; retain readable body sizing and strong contrast. Load the new font faces additively while preserving the existing font assets used by the workspace.
- **Shape and composition:** editorial timecode rules, hard rectangular media crops, oversized type, and a clear continuous timeline. Avoid pill navigation, rounded-card grids, centered heading + three-card layouts, nested cards, decorative uppercase tracking, and stock SaaS bento sections.
- **Brand:** retain the CourseIt wordmark. Redesign its public lockup and its behavior, not its name or product meaning.

### Header and footer

- A compact, flat masthead that belongs to the transmission/index idea; no floating glass capsule. Keep a small set of working destinations: How it works, Community, Pricing, and one clear account/course action. On mobile, provide a keyboard-operable, labeled menu that preserves the same destinations.
- A closing index rather than a large marketing pitch: CourseIt identity, a short accurate description, and working links to legal pages, community, pricing, and support when configured. No invented operational claims, decorative system telemetry, or fake shortcuts.

## Page architecture

1. **Home:** First screen carries the complete proposition, one short sentence, and a working YouTube video/playlist input. Compose it as a typographic broadcast board, with the source-to-study transformation visibly continuing through a timecode line into lesson rows. Avoid generic feature-count metrics and marketing claims that are not supported by the product.
2. **Product demonstration:** A StageShow-quality, real-product illustration near 900–1100 × 420 px on desktop and deliberately redesigned at 358 px on mobile. It shows one useful action: a long source sequence becoming a lesson plan. Use only public records or a neutral schematic; never expose session-owned content or progress. Keep real CourseIt controls and content recognizable, reduce peripheral copy, and make the result the poster state. Do not draw browser chrome or add a second motion library/dependency.
3. **Learning tools:** Show placement test, lesson notes/quiz, and daily pacing as one connected sequence. Explain only behavior currently supported by the app; link to the relevant page/entry action. Do not invent features or imply an unsupported guarantee such as a fixed percentage saved.
4. **Community:** Use actual public course/roadmap records and existing links/enrollment rules. If no public items are available, show a useful empty state. Never fabricate counts or creator endorsements.
5. **Access and FAQ:** Explain the current free-access model and verified configured limits. If configuration is unavailable, show a restrained “limits unavailable” state instead of unverified numbers. Link to pricing details. Keep answers accurate and restrained.
6. **Pricing:** One clear free-access explanation, verified configured limits (or documented server defaults), and an FAQ. If neither is available, show a restrained unavailable state. No fake subscription tiers or checkout.
7. **Sign-in:** Keep configured OAuth provider states, disabled provider explanations, errors, callback return target, demo access when enabled, and legal links. Give the form a purpose-built public presentation rather than the current workspace styling.
8. **Legal and visitor previews:** Preserve all existing policy text/URLs, course and roadmap data, visibility/enrollment state, and accessible controls; restyle only the visitor-facing composition.

Keep page copy rooted in product facts. Marketing headings should describe what CourseIt actually does. Do not add testimonials, logo walls, unsupported statistics, or fabricated sample records.

## Motion brief

- **Purpose:** Make the product’s core change understandable: raw video becomes a sequenced study plan. Functional motion also confirms selection, menu state, and form success/error.
- **Frequency:** The transformation is an occasional, user-triggered demonstration. Navigation, links, and form input remain instant or use only brief state feedback. No decorative loops, autoplay, scroll hijacking, or scroll-linked parallax.
- **Properties and direction:** Use opacity and transforms only. Source media advances along a horizontal playhead into lesson rows; rows settle into the plan in reading order. Popovers emerge from their trigger. Entries and exits use the same spatial relationship.
- **Replay and interruption:** A single explicit play/replay control owns the demo. It can be reversed or restarted without resetting unrelated content; state transitions remain interruptible.
- **Timing and feel:** Direct, measured, and editorial. Short UI feedback finishes in roughly 120–200 ms; the demonstration uses a small number of paced beats and pauses on the completed plan. No bounce.
- **Accessibility and performance:** Reduced motion skips travel and scale and immediately presents the finished plan; keep all key content visible without animation. Support keyboard and touch. Do not add a motion dependency, animate layout, or run frame-by-frame application state.

## Implementation file plan after approval

- **Edit:** `public/app.js` for public-only wrappers, redesigned public page markup, and necessary public interactions while retaining IDs/handlers and the signed-in app-shell paths.
- **Create:** `public/site.css` for namespaced public-only styles and tokens; `docs/designs/2026-11-19_PUBLIC_SITE_IDENTITY.md` as the locked public visual system.
- **Edit:** `public/index.html` only to load the public style/font assets and align document-level public metadata without changing workspace visual tokens.
- Keep existing global font links for workspace pages; add public font faces rather than replacing them. Set the browser theme color to the active public palette only while rendering a public site view; retain current workspace metadata elsewhere.
- **Do not edit:** `public/tokens.css`, dashboard/workspace page templates, backend/API files, or authentication/business logic unless code inspection proves a minimal routing distinction is required. Any such change must be documented and still keep signed-in rendering unchanged.
- **Delete:** none.

## Acceptance criteria

- Public pages have a clearly different silhouette, color system, typography, and navigation/footer from the current CourseIt public design.
- The signed-in dashboard, lesson player, workspace sidebar, and workspace routes retain their current appearance and behavior.
- Home input still starts course creation; all public navigation, course/roadmap links, auth callback behavior, access checks, configured legal links, and enrollment/sign-in actions still work.
- All generated public copy and visualized data are supported by the existing app/configuration.
- Pricing never presents hardcoded usage limits as live configuration when the server settings are unavailable.
- The StageShow demonstration is understandable as a still, responds to its explicit control, has a compact mobile composition, and respects reduced motion.
- No horizontal overflow, invisible focus state, or public-site CSS leakage into the workspace.

## Review / resolution record

- **Goldfish review:** Passed with no blocking findings. Four changes requested: preserve workspace font assets; clarify that signed-out course/build previews are public while protected lesson and signed-in access states remain in the app shell; make pricing limits configuration-aware with an unavailable fallback; restrict StageShow content to public community records or a neutral, non-fabricated schematic. Reviewer also noted the browser theme color as a possible legacy mismatch.
- **Resolution:** All four changes are reflected above. Public font assets are additive; the public demo cannot use private courses/progress; signed-in access and protected routes stay unchanged; verified limits or an unavailable state are required. Browser theme color will follow the public palette only on public-site views, and return to the workspace value elsewhere.
- The user approved implementation of the reviewed public-site design.
