# Design Specification: Redesign of the Community Commons Screen (`/community`)

**Status**: Resolved (Ready for Implementation)  
**Version**: 2.0.0  
**Target Files**: `public/app.js`, `public/styles.css`, `design.md`  

---

## 1. Executive Summary & Purpose

This specification details the comprehensive redesign of the **Community Commons Screen** (`/community`) for **CourseIt**, transforming it from a rudimentary catalog into an inspiring, collaborative **Alpine Learning Commons**.

The current `/community` screen features a plain text heading, a bare search input, and a simple 3-column card grid. It lacks visual sanctuary presence, category topic navigation, learner engagement signals, and the tactile warmth established in [`design.md`](../../design.md).

### Core Innovations:
1. **Alpine Commons Hero & Canopy**: A serene mountain horizon artwork canopy (`dashboardLandscapeSvg()`) atop a welcoming editorial header (*"The Commons · Learn what others are learning"*), with session-aware creation shortcuts.
2. **Sanctuary Topic Navigation**: Topic chips (*All*, *Python & AI*, *Backend & Systems*, *Web & Frontend*, *Foundations*) allowing rapid 1-click filtering with tokenized search matching.
3. **Redesigned Course & Roadmap Cards**:
   - **Community Course Card**: 16:9 thumbnail with duration badge and lesson count pill, editorial typography, channel creator attribution, tactile ticket-stub footer showing learner counts, and direct action buttons.
   - **Community Roadmap Card**: Multi-stage collage thumbnail, stage/course breakdown badges, learner count, and personal completion meter for enrolled roadmaps.
4. **Dual Audience Shell Support**: Flawlessly adapts whether the learner is authenticated (`appShell()`) or viewing publicly (`header() + content + footer()`).
5. **Alpine Empty State & Search Feedback**: Thoughtful feedback when no courses match search criteria with 1-click query reset spanning the full grid.

---

## 2. Review Resolution Matrix (Elephant-Goldfish)

| Finding ID | Reviewer | Severity | Description | Resolution in v2.0.0 |
|---|---|---|---|---|
| **FINDING-1** | `egm-implementation-readiness` & `egm-design` | **Blocker** | Omission of concrete HTML template strings for Course and Roadmap cards. | Provided complete, production-ready template functions for `communityCourseCard(course)` and `communityRoadmapCard(roadmap)` in Section 4. |
| **FINDING-2** | `egm-implementation-readiness` & `egm-design` | **Blocker** | Topic chip substring matching hazard (`card.dataset.searchText.includes(query)`) fails for queries like "Python & AI". | Implemented explicit `data-topic-query` attributes on chips and enhanced search filtering to use tokenized matching (`tokens.every(...)`). Topic strip hidden on roadmaps tab. |
| **FINDING-3** | `egm-implementation-readiness` | **Blocker** | Incomplete CSS declarations for search bar, card internals (badges, ticket stub, collage), and empty state grid collapse. | Added complete CSS in Section 6, including `.community-search`, badges, `.community-ticket-footer`, `.community-media-badges`, and `.empty-state.community-no-results { grid-column: 1 / -1; }`. |
| **FINDING-4** | `egm-implementation-readiness` | **Major** | Missing JS event contracts for Clear Search button, chip active states, and missing `id="main"` skip link. | Retained `id="main"` on `<main>` and specified clear event listeners in Section 5 for `[data-topic-chip]` and `[data-clear-community-search]`. |
| **FINDING-5** | `egm-implementation-readiness` & `egm-design` | **Major** | Unauthenticated users clicking hero buttons hit internal auth routes without callback; screen-edge bleed. | Hero action buttons now branch on `state.session`: authenticated shows `[＋ Share a Course]` and `[＋ New Roadmap]`; guest shows `[Sign in to Share]` and `[Sign In]` with callbacks. Container set to `width: min(100% - var(--space-8), var(--container))`. |
| **FINDING-6** | `egm-design` | **Major** | Hero card background was opaque white, hiding scenic mountain canopy. | Set hero background to `var(--color-glass)` with `backdrop-filter: blur(18px)` and `z-index: 2` to preserve mountain glow. |
| **FINDING-7** | `egm-implementation-readiness` & `egm-design` | **Nit** | Mobile canopy height adjustments, horizontal scroll for chips, reduced-motion reset, and stale course data on navigation. | Added mobile breakpoints in Section 6 for canopy height, chip scroll, and card columns. Added course refresh in `loadCurrentRoute()`. |

---

## 3. Data Contracts & Route Handling

### 3.1 Course & Roadmap Data Structures
1. **Public Courses**:
   ```typescript
   interface CommunityCourse {
     slug: string;
     title: string;
     creator?: string;
     sharedBy?: string;
     thumbnailUrl?: string;
     videoId?: string;
     duration?: string;
     lessonCount?: number;
     learnerCount?: number;
     isEnrolled?: boolean;
     isOwner?: boolean;
   }
   ```
2. **Public Roadmaps**:
   ```typescript
   interface CommunityRoadmap {
     id: string;
     name: string;
     description?: string;
     ownerName?: string;
     stages: Array<any>;
     courses: Array<any>;
     learnerCount: number;
     isEnrolled?: boolean;
   }
   ```

### 3.2 Route Pre-fetching (`public/app.js: loadCurrentRoute`)
```javascript
if (location.pathname === "/community") {
  try {
    const [coursesRes, roadmapsRes] = await Promise.all([
      api("/api/courses"),
      api("/api/community/roadmaps")
    ]);
    if (coursesRes && Array.isArray(coursesRes.courses)) courses = coursesRes.courses;
    state.communityRoadmaps = roadmapsRes.roadmaps || [];
  } catch (error) {
    state.communityRoadmaps = [];
  }
}
```

---

## 4. Component Structure & DOM Architecture

### 4.1 Page DOM Template: `communityPage()`
```javascript
function communityPage() {
  const tab = new URLSearchParams(location.search).get('tab') === 'roadmaps' ? 'roadmaps' : 'courses';
  const publicCoursesBySource = new Map();
  for (const course of courses.filter(item => item.visibility === 'public' && item.isGenerated && item.inCommunity)) {
    let identity = '';
    try {
      if (course.playlistId) identity = 'pl:' + course.playlistId;
      else if (course.videoId) identity = 'yt:' + course.videoId;
      else if (course.sourceUrl) {
        const url = new URL(course.sourceUrl);
        identity = 'url:' + url.origin + url.pathname;
      }
    } catch {}
    if (!identity) identity = 'slug:' + course.slug;
    if (!publicCoursesBySource.has(identity)) publicCoursesBySource.set(identity, course);
  }
  const publicCourses = [...publicCoursesBySource.values()];
  const publicRoadmaps = state.communityRoadmaps || [];

  const courseTab = '<a class="community-tab' + (tab === 'courses' ? ' is-active' : '') + '" href="/community">Courses <span>' + publicCourses.length + '</span></a>';
  const roadmapTab = '<a class="community-tab' + (tab === 'roadmaps' ? ' is-active' : '') + '" href="/community?tab=roadmaps">Roadmaps <span>' + publicRoadmaps.length + '</span></a>';

  const cards = tab === 'courses'
    ? publicCourses.map(communityCourseCard).join('')
    : publicRoadmaps.map(communityRoadmapCard).join('');

  const emptyText = tab === 'courses' ? 'No public courses have been shared yet.' : 'No public roadmaps have been shared yet.';
  const grid = '<div class="community-grid" data-community-grid>' + (cards || '<p class="empty-state community-no-results">' + emptyText + '</p>') + '</div>';

  const heroActions = state.session
    ? '<a class="button button-primary" href="/new">＋ Share a Course</a><a class="button button-quiet" href="/roadmaps">＋ New Roadmap</a>'
    : '<a class="button button-primary" href="/login?callbackUrl=/new">Sign in to Share</a><a class="button button-quiet" href="/login?callbackUrl=/community">Sign In</a>';

  const topicStrip = tab === 'courses' ? '<div class="community-topic-strip" role="group" aria-label="Filter courses by topic">' +
    '<button type="button" class="community-topic-chip is-active" data-topic-chip data-topic-query="">All</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="python">⚡ Python & AI</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="backend">⚡ Backend & Systems</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="web">⚡ Web & Frontend</button>' +
    '<button type="button" class="community-topic-chip" data-topic-chip data-topic-query="foundation">⚡ Foundations</button>' +
  '</div>' : '';

  const tools = '<div class="community-toolbar-card">' +
    '<div class="community-tabs" role="tablist" aria-label="Community content">' + courseTab + roadmapTab + '</div>' +
    '<div class="community-search-wrap">' +
      '<label class="community-search">' +
        '<span aria-hidden="true">⌕</span>' +
        '<span class="visually-hidden">Search ' + tab + '</span>' +
        '<input type="search" data-community-search placeholder="Search ' + tab + ' or creators…" autocomplete="off">' +
      '</label>' +
    '</div>' +
  '</div>';

  const content = '<main id="main" class="workspace-page community-page">' +
    '<div class="community-landscape-wrap" aria-hidden="true">' + dashboardLandscapeSvg() + '</div>' +
    '<div class="community-hero-card">' +
      '<div class="community-hero-content">' +
        '<span class="welcome-pill">The Commons</span>' +
        '<h1>Learn what others are <em>learning.</em></h1>' +
        '<p>Explore public video courses, verified syllabi, and modular roadmaps shared by self-directed learners worldwide.</p>' +
      '</div>' +
      '<div class="community-hero-actions">' + heroActions + '</div>' +
    '</div>' +
    tools +
    topicStrip +
    grid +
  '</main>';

  return state.session ? appShell(content, "/community") : header() + content + footer();
}
```

### 4.2 Card DOM Template: `communityCourseCard(course)`
```javascript
function communityCourseCard(course) {
  const thumbnail = course.thumbnailUrl || (course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : '');
  const image = thumbnail
    ? '<img src="' + escapeHTML(thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer">'
    : '<span class="community-card-placeholder">' + escapeHTML((course.title || 'C').slice(0, 1).toUpperCase()) + '</span>';
  const creator = course.sharedBy || (course.isGenerated ? course.creator : 'CourseIt');
  const durationBadge = course.duration ? '<span class="community-badge-duration">' + escapeHTML(course.duration) + '</span>' : '';
  const lessonsBadge = course.lessonCount ? '<span class="community-badge-lessons">' + course.lessonCount + ' lessons</span>' : '';
  const action = course.isEnrolled
    ? '<a class="button button-primary button-small community-card-btn" href="/courses/' + encodeURIComponent(course.slug) + '">' + (course.isOwner ? 'Your course' : 'Continue learning') + '</a>'
    : '<a class="button button-secondary button-small community-card-btn" href="/courses/' + encodeURIComponent(course.slug) + '">Preview course</a>';
  const learnerCount = Number(course.learnerCount ?? course.learners ?? 0);

  return '<article class="community-course-card' + (course.isEnrolled ? ' is-enrolled' : '') + '" data-community-card data-search-text="' + escapeHTML([course.title, creator, course.creator].join(' ').toLowerCase()) + '">' +
    '<a class="community-course-media" href="/courses/' + encodeURIComponent(course.slug) + '">' +
      '<div class="community-course-image">' + image + '</div>' +
      '<div class="community-media-badges">' + durationBadge + lessonsBadge + '</div>' +
    '</a>' +
    '<div class="community-course-body">' +
      '<div class="community-course-header">' +
        '<a class="community-course-title-link" href="/courses/' + encodeURIComponent(course.slug) + '">' +
          '<h3>' + escapeHTML(course.title) + '</h3>' +
        '</a>' +
        '<p class="community-course-creator">by ' + escapeHTML(course.creator || 'Video creator') + '</p>' +
      '</div>' +
      '<div class="community-ticket-footer">' +
        '<span class="community-ticket-kicker">Added by ' + escapeHTML(creator) + '</span>' +
        '<span class="community-ticket-learners">' + learnerCount + (learnerCount === 1 ? ' learner' : ' learners') + '</span>' +
      '</div>' +
      '<div class="community-card-action">' + action + '</div>' +
    '</div>' +
  '</article>';
}
```

### 4.3 Card DOM Template: `communityRoadmapCard(roadmap)`
```javascript
function communityRoadmapCard(roadmap) {
  const coursesInRoadmap = roadmap.courses || [];
  const thumbs = coursesInRoadmap.slice(0, 4).map(course => {
    const source = course.thumbnailUrl || (course.videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(course.videoId) + '/hqdefault.jpg' : '');
    return source ? '<img src="' + escapeHTML(source) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span>' + escapeHTML((course.title || 'C').slice(0, 1)) + '</span>';
  }).join('');
  const completed = coursesInRoadmap.filter(course => (course.progressPercent || 0) >= 100).length;
  const progress = roadmap.isEnrolled ? Math.round(completed / Math.max(1, coursesInRoadmap.length) * 100) : 0;
  const learnerCount = Number(roadmap.learnerCount || 0);

  return '<article class="community-roadmap-card' + (roadmap.isEnrolled ? ' is-enrolled' : '') + '" data-community-card data-search-text="' + escapeHTML([roadmap.name, roadmap.ownerName, ...coursesInRoadmap.map(course => course.title)].join(' ').toLowerCase()) + '">' +
    '<a class="community-roadmap-media" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' +
      '<div class="community-roadmap-collage">' + (thumbs || '<span class="community-roadmap-empty">▱</span>') + '</div>' +
      '<div class="community-media-badges">' +
        '<span class="community-badge-lessons">' + roadmap.stages.length + (roadmap.stages.length === 1 ? ' stage' : ' stages') + '</span>' +
        '<span class="community-badge-duration">' + coursesInRoadmap.length + (coursesInRoadmap.length === 1 ? ' course' : ' courses') + '</span>' +
      '</div>' +
    '</a>' +
    '<div class="community-roadmap-body">' +
      '<div class="community-roadmap-header">' +
        '<a class="community-roadmap-title-link" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' +
          '<h3>' + escapeHTML(roadmap.name) + '</h3>' +
        '</a>' +
        '<p class="community-roadmap-creator">Curated by ' + escapeHTML(roadmap.ownerName || 'CourseIt learner') + '</p>' +
      '</div>' +
      (roadmap.isEnrolled ? '<div class="community-roadmap-progress"><span>Your Progress</span><strong>' + progress + '%</strong><i><span style="width:' + progress + '%"></span></i></div>' : '') +
      '<div class="community-ticket-footer">' +
        '<span class="community-ticket-kicker">' + learnerCount + (learnerCount === 1 ? ' learner following' : ' learners following') + '</span>' +
        '<a class="button button-quiet button-small" href="/roadmaps/' + encodeURIComponent(roadmap.id) + '">' + (roadmap.isEnrolled ? 'Continue →' : 'Explore →') + '</a>' +
      '</div>' +
    '</div>' +
  '</article>';
}
```

---

## 5. Interaction & Behavioral Contracts (`bindInteractions`)

### 5.1 Tokenized Search & Empty State Handling
```javascript
const searchInput = document.querySelector("[data-community-search]");
if (searchInput) {
  searchInput.addEventListener("input", event => {
    const raw = event.currentTarget.value.trim().toLowerCase();
    const tokens = raw.split(/\s+/).filter(Boolean);
    let visible = 0;
    document.querySelectorAll("[data-community-card]").forEach(card => {
      const text = card.dataset.searchText || "";
      const match = tokens.length === 0 || tokens.every(token => text.includes(token));
      card.hidden = !match;
      if (match) visible += 1;
    });

    const grid = document.querySelector("[data-community-grid]");
    let empty = grid?.querySelector(".community-no-results");
    if (visible === 0 && raw) {
      if (!empty) {
        empty = document.createElement("div");
        empty.className = "empty-state community-no-results";
        grid?.append(empty);
      }
      empty.innerHTML = '<p>No community results match "<strong>' + escapeHTML(raw) + '</strong>".</p>' +
        '<button type="button" class="button button-quiet button-small" data-clear-community-search>Clear search</button>';
      empty.querySelector("[data-clear-community-search]")?.addEventListener("click", () => {
        searchInput.value = "";
        document.querySelectorAll("[data-topic-chip]").forEach(chip => {
          chip.classList.toggle("is-active", chip.dataset.topicQuery === "");
        });
        searchInput.dispatchEvent(new Event("input"));
      });
    } else {
      empty?.remove();
    }
  });
}
```

### 5.2 Topic Chip Filtering
```javascript
document.querySelectorAll("[data-topic-chip]").forEach(chip => {
  chip.addEventListener("click", () => {
    document.querySelectorAll("[data-topic-chip]").forEach(c => c.classList.remove("is-active"));
    chip.classList.add("is-active");
    const query = chip.dataset.topicQuery || "";
    const searchInput = document.querySelector("[data-community-search]");
    if (searchInput) {
      searchInput.value = query;
      searchInput.dispatchEvent(new Event("input"));
    }
  });
});
```

---

## 6. Complete CSS Declarations (`public/styles.css`)

```css
/* ==========================================================================
   COMMUNITY COMMONS (/community)
   ========================================================================== */
.community-page {
  width: min(100% - var(--space-8), var(--container));
  margin-inline: auto;
  padding-top: var(--space-4);
}

/* Landscape Canopy */
.community-landscape-wrap {
  position: relative;
  height: 9rem;
  border-radius: var(--radius-2xl) var(--radius-2xl) 0 0;
  overflow: hidden;
  margin-bottom: -3.5rem;
  mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
}
.community-landscape-wrap svg {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Hero Card */
.community-hero-card {
  position: relative;
  z-index: 2;
  padding: var(--space-6) var(--space-8);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-2xl);
  background: var(--color-glass);
  box-shadow: 0 8px 32px var(--color-shadow);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-5);
  margin-bottom: var(--space-6);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.community-hero-content h1 {
  font-family: var(--font-display);
  font-size: clamp(1.85rem, 3.5vw, 2.5rem);
  font-weight: 600;
  margin-block: var(--space-2) var(--space-1);
}
.community-hero-content p {
  color: var(--color-muted);
  font-size: var(--text-sm);
  max-width: 38rem;
  line-height: 1.5;
}
.community-hero-actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}

/* Toolbar Card */
.community-toolbar-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}
.community-tabs {
  display: inline-flex;
  padding: var(--space-1);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-pill);
  background: var(--color-paper-2);
}
.community-tab {
  min-height: 2.25rem;
  padding: 0.35rem var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  transition: all var(--dur-micro) var(--ease-out);
}
.community-tab.is-active {
  background: var(--color-white);
  color: var(--color-ink);
  box-shadow: 0 1px 3px var(--color-shadow);
  font-weight: 600;
}
.community-tab span {
  font-size: var(--text-xs);
  opacity: 0.8;
}
.community-search-wrap {
  width: min(100%, 22rem);
}
.community-search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0.5rem var(--space-4);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-pill);
  background: var(--color-white);
  width: 100%;
}
.community-search input {
  border: 0;
  background: transparent;
  outline: none;
  width: 100%;
  font-size: var(--text-sm);
  font-family: var(--font-body);
}

/* Topic Strip */
.community-topic-strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-6);
}
.community-topic-chip {
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-pill);
  background: var(--color-paper);
  color: var(--color-ink-2);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition: all var(--dur-micro) var(--ease-out);
}
.community-topic-chip:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
  transform: translateY(-1px);
}
.community-topic-chip.is-active {
  background: var(--color-accent-soft);
  color: var(--color-accent);
  border-color: var(--color-rule);
  font-weight: 600;
}

/* Cards & Grid */
.community-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
}
.community-course-card, .community-roadmap-card {
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-xl);
  background: var(--color-white);
  color: var(--color-ink);
  overflow: hidden;
  box-shadow: 0 2px 10px var(--color-shadow);
  display: flex;
  flex-direction: column;
  transition: border-color var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out);
}
.community-course-card:hover, .community-roadmap-card:hover {
  border-color: var(--color-accent);
  transform: translateY(-2px);
}
.community-course-card.is-enrolled, .community-roadmap-card.is-enrolled {
  border-color: var(--color-accent);
}

/* Card Media */
.community-course-media, .community-roadmap-media {
  position: relative;
  display: block;
  text-decoration: none;
  overflow: hidden;
}
.community-course-image, .community-roadmap-collage {
  aspect-ratio: 16 / 9;
  background: var(--color-paper-3);
  overflow: hidden;
}
.community-course-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.community-roadmap-collage {
  display: flex;
  align-items: center;
  justify-content: center;
}
.community-roadmap-collage img {
  width: 50%;
  height: 100%;
  object-fit: cover;
}
.community-roadmap-empty {
  font-size: 2rem;
  color: var(--color-rule-strong);
}
.community-card-placeholder {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  background: var(--color-paper-2);
  color: var(--color-muted);
  font-size: var(--text-xl);
}
.community-media-badges {
  position: absolute;
  bottom: var(--space-2);
  right: var(--space-2);
  display: flex;
  gap: 0.35rem;
}
.community-badge-duration, .community-badge-lessons {
  padding: 0.2rem 0.5rem;
  border-radius: var(--radius-pill);
  background: rgba(0, 0, 0, 0.75);
  color: #fff;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 500;
  backdrop-filter: blur(4px);
}

/* Card Body */
.community-course-body, .community-roadmap-body {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
}
.community-course-title-link, .community-roadmap-title-link {
  text-decoration: none;
  color: inherit;
}
.community-course-header h3, .community-roadmap-header h3 {
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: 1.3;
  margin-bottom: var(--space-1);
}
.community-course-title-link:hover h3, .community-roadmap-title-link:hover h3 {
  color: var(--color-accent);
}
.community-course-creator, .community-roadmap-creator {
  color: var(--color-muted);
  font-size: var(--text-xs);
  line-height: 1.4;
  margin-bottom: var(--space-3);
}

/* Ticket Stub Footer */
.community-ticket-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px dashed var(--color-rule);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-muted);
}
.community-card-action {
  margin-top: var(--space-3);
}
.community-card-btn {
  width: 100%;
  justify-content: center;
}

/* Roadmap Progress */
.community-roadmap-progress {
  margin-block: var(--space-2) var(--space-3);
  font: var(--text-xs)/1 var(--font-mono);
  color: var(--color-muted);
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.community-roadmap-progress i {
  display: block;
  height: 4px;
  background: var(--color-paper-3);
  border-radius: var(--radius-pill);
  overflow: hidden;
}
.community-roadmap-progress i span {
  display: block;
  height: 100%;
  background: var(--color-accent);
  border-radius: var(--radius-pill);
}

/* Empty State */
.empty-state.community-no-results {
  grid-column: 1 / -1;
  text-align: center;
  padding: var(--space-8) var(--space-4);
  background: var(--color-paper);
  border: 1px dashed var(--color-rule);
  border-radius: var(--radius-xl);
}

/* Responsive & Accessibility */
@media (max-width: 48rem) {
  .community-landscape-wrap {
    height: 6.5rem;
    margin-bottom: -2.25rem;
  }
  .community-hero-card {
    padding: var(--space-5) var(--space-4);
    flex-direction: column;
    align-items: stretch;
  }
  .community-hero-actions {
    flex-direction: column;
  }
  .community-hero-actions .button {
    width: 100%;
  }
  .community-topic-strip {
    overflow-x: auto;
    flex-wrap: nowrap;
    -webkit-overflow-scrolling: touch;
    padding-bottom: var(--space-2);
  }
  .community-topic-chip {
    white-space: nowrap;
  }
  .community-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .community-topic-chip:hover,
  .community-course-card:hover,
  .community-roadmap-card:hover {
    transform: none !important;
  }
}
```

---

## 7. Verification & Implementation Plan

Upon explicit user approval:
1. **Update `public/app.js`**:
   - Replace `communityCourseCard(course)` and `communityRoadmapCard(roadmap)`.
   - Update `communityPage()` with hero landscape canopy, session-branched CTAs, and topic strip.
   - Update `bindInteractions()` for tokenized search filtering and topic chip toggling.
   - Update `loadCurrentRoute()` to refresh public courses on `/community`.
2. **Update `public/styles.css`**:
   - Replace `/community` styles with the comprehensive Alpine design rules.
3. **Automated Verification**:
   - `node -c public/app.js` to verify JavaScript syntax.
   - `graphify update .` to update the AST graph.
   - Append verification results to `docs/designs/2026-11-13_DRIFT_REPORT.md`.
