# Graph Report - .  (2026-11-18)

## Corpus Check
- 35 files · ~208,601 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 396 nodes · 1105 edges · 25 communities detected
- Extraction: 75% EXTRACTED · 25% INFERRED · 0% AMBIGUOUS · INFERRED: 280 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]

## God Nodes (most connected - your core abstractions)
1. `handleApi()` - 62 edges
2. `run()` - 49 edges
3. `run()` - 41 edges
4. `now()` - 38 edges
5. `render()` - 34 edges
6. `escapeHTML()` - 32 edges
7. `boolean()` - 29 edges
8. `processBuild()` - 24 edges
9. `CustomPlayerController` - 23 edges
10. `appShell()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `handleApi()` --calls--> `sessionCookie()`  [INFERRED]
  server.mjs → src\auth.mjs
- `handleApi()` --calls--> `clearedSessionCookie()`  [INFERRED]
  server.mjs → src\auth.mjs
- `endSession()` --calls--> `deleteSession()`  [INFERRED]
  src\auth.mjs → src\db.mjs
- `handleApi()` --calls--> `boolean()`  [INFERRED]
  server.mjs → src\config.mjs
- `handleApi()` --calls--> `listCommunityRoadmaps()`  [INFERRED]
  server.mjs → src\db.mjs

## Communities

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (88): startDemoSession(), prioritizeVideoInJob(), accountById(), accountFromToken(), applyPlacementAttempt(), clearFailedJobs(), consumeEmailVerification(), consumeOAuthTransaction() (+80 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (16): announceA11y(), applyTheme(), bindInteractions(), calculateProgress(), CustomPlayerController, destroyCustomPlayer(), handleBuildError(), playerCcSvg() (+8 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (34): beginCourseBuild(), enqueue(), escapeHtml(), getTranscriptForVideo(), initialSteps(), parseYouTubeSource(), processBuild(), pumpQueue() (+26 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (26): boolean(), configuredIntegrations(), int(), loadEnvFile(), parseEnvLine(), readConfig(), value(), test() (+18 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (28): capIconSvg(), copyLink(), creatorIconSvg(), editIconSvg(), extractYouTubeId(), formatRelativeTime(), globeIconSvg(), humanizeJobError() (+20 more)

### Community 5 - "Community 5"
Cohesion: 0.13
Nodes (25): bookIconSvg(), clockIconSvg(), communityCourseCard(), communityRoadmapCard(), courseCard(), courseCompletion(), coursePage(), courseProgressRows() (+17 more)

### Community 6 - "Community 6"
Cohesion: 0.14
Nodes (22): addCourseToRoadmap(), api(), bySlug(), getRecentsStorageKey(), handleBuildSuccess(), isProtectedRoute(), jsonBody(), loadCurrentRoute() (+14 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (15): clearedSessionCookie(), endSession(), readCookies(), sessionCookie(), sessionForRequest(), assertProductionConfig(), authRequired(), hash() (+7 more)

### Community 8 - "Community 8"
Cohesion: 0.22
Nodes (17): activeLearningDashboard(), appPageIntro(), appShell(), authPage(), buildCourseForm(), calculateDashboardSubtitle(), createCoursePage(), dashboardLandscapeSvg() (+9 more)

### Community 9 - "Community 9"
Cohesion: 0.32
Nodes (12): brand(), buildCompletionPage(), communityPage(), courseAccessPage(), footer(), header(), heroLandscapeSvg(), homePage() (+4 more)

### Community 10 - "Community 10"
Cohesion: 0.22
Nodes (10): bellIconSvg(), chartBarIconSvg(), currentDailyMinutes(), paceSelectOptions(), placementDayPlan(), placementPage(), placementTime(), settingsPage() (+2 more)

### Community 11 - "Community 11"
Cohesion: 0.22
Nodes (9): appSidebar(), dashboardCourses(), defaultBreadcrumbsForRoute(), profilePage(), renderAvatarMarkup(), renderConsistencyHeatmap(), sidebarLink(), weekTrackerMarkup() (+1 more)

### Community 12 - "Community 12"
Cohesion: 0.6
Nodes (5): fnv1a(), generateAvatarSvg(), generateMonogramSvg(), getPresetArchetype(), resolveAvatarSrc()

### Community 13 - "Community 13"
Cohesion: 1.0
Nodes (0): 

### Community 14 - "Community 14"
Cohesion: 1.0
Nodes (0): 

### Community 15 - "Community 15"
Cohesion: 1.0
Nodes (0): 

### Community 16 - "Community 16"
Cohesion: 1.0
Nodes (0): 

### Community 17 - "Community 17"
Cohesion: 1.0
Nodes (0): 

### Community 18 - "Community 18"
Cohesion: 1.0
Nodes (0): 

### Community 19 - "Community 19"
Cohesion: 1.0
Nodes (0): 

### Community 20 - "Community 20"
Cohesion: 1.0
Nodes (0): 

### Community 21 - "Community 21"
Cohesion: 1.0
Nodes (0): 

### Community 22 - "Community 22"
Cohesion: 1.0
Nodes (0): 

### Community 23 - "Community 23"
Cohesion: 1.0
Nodes (0): 

### Community 24 - "Community 24"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 13`** (2 nodes): `update_header_avatar_btn.mjs`, `normalize()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 14`** (1 nodes): `bootstrap.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 15`** (1 nodes): `find_avatars.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 16`** (1 nodes): `find_listeners.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (1 nodes): `inspect_css.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (1 nodes): `test_browser_tools.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (1 nodes): `db_inspect.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (1 nodes): `export_html.py`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (1 nodes): `test_streaming_pipeline.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (1 nodes): `verify_quiz_spacing.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 23`** (1 nodes): `api_avatar.test.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (1 nodes): `avatar.test.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `boolean()` connect `Community 3` to `Community 0`, `Community 1`, `Community 2`, `Community 5`, `Community 6`, `Community 8`, `Community 11`?**
  _High betweenness centrality (0.255) - this node is a cross-community bridge._
- **Why does `handleApi()` connect `Community 0` to `Community 2`, `Community 3`, `Community 7`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **Why does `now()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Are the 54 inferred relationships involving `handleApi()` (e.g. with `boolean()` and `startDemoSession()`) actually correct?**
  _`handleApi()` has 54 INFERRED edges - model-reasoned connections that need verification._
- **Are the 48 inferred relationships involving `run()` (e.g. with `.click()` and `.close()`) actually correct?**
  _`run()` has 48 INFERRED edges - model-reasoned connections that need verification._
- **Are the 38 inferred relationships involving `run()` (e.g. with `recordLearningEvent()` and `seedCapturedCourses()`) actually correct?**
  _`run()` has 38 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `now()` (e.g. with `allowRequest()` and `formatRelativeTime()`) actually correct?**
  _`now()` has 6 INFERRED edges - model-reasoned connections that need verification._