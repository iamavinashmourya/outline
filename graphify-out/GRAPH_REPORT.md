# Graph Report - .  (2026-11-14)

## Corpus Check
- 13 files · ~102,870 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 287 nodes · 796 edges · 20 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 148 edges (avg confidence: 0.8)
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

## God Nodes (most connected - your core abstractions)
1. `handleApi()` - 57 edges
2. `run()` - 41 edges
3. `now()` - 35 edges
4. `escapeHTML()` - 30 edges
5. `render()` - 30 edges
6. `boolean()` - 20 edges
7. `appShell()` - 17 edges
8. `MockElement` - 17 edges
9. `coursePage()` - 15 edges
10. `processBuild()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `handleApi()` --calls--> `sessionCookie()`  [INFERRED]
  server.mjs → src\auth.mjs
- `handleApi()` --calls--> `clearedSessionCookie()`  [INFERRED]
  server.mjs → src\auth.mjs
- `endSession()` --calls--> `deleteSession()`  [INFERRED]
  src\auth.mjs → src\db.mjs
- `handleApi()` --calls--> `boolean()`  [INFERRED]
  server.mjs → src\config.mjs
- `handleApi()` --calls--> `startDemoSession()`  [INFERRED]
  server.mjs → src\auth.mjs

## Communities

### Community 0 - "Community 0"
Cohesion: 0.13
Nodes (29): beginCourseBuild(), enqueue(), escapeHtml(), initialSteps(), parseYouTubeSource(), processBuild(), pumpQueue(), resumeCourseBuilds() (+21 more)

### Community 1 - "Community 1"
Cohesion: 0.1
Nodes (7): bindInteractions(), copyLink(), notesPage(), showToast(), updatePageMetaAndFocus(), MockElement, Option

### Community 2 - "Community 2"
Cohesion: 0.13
Nodes (25): consumeOAuthTransaction(), createRoadmap(), deleteAccount(), deleteCourse(), deleteNote(), deleteRoadmap(), enrollRoadmap(), getBuildUsage() (+17 more)

### Community 3 - "Community 3"
Cohesion: 0.14
Nodes (16): calculateProgress(), capIconSvg(), courseProgressRows(), creatorIconSvg(), editIconSvg(), formatRelativeTime(), inboxCard(), initializeYouTubePlayer() (+8 more)

### Community 4 - "Community 4"
Cohesion: 0.12
Nodes (15): clearedSessionCookie(), endSession(), readCookies(), sessionCookie(), sessionForRequest(), assertProductionConfig(), authRequired(), hash() (+7 more)

### Community 5 - "Community 5"
Cohesion: 0.22
Nodes (17): boolean(), configuredIntegrations(), int(), loadEnvFile(), parseEnvLine(), readConfig(), value(), callbackUrl() (+9 more)

### Community 6 - "Community 6"
Cohesion: 0.22
Nodes (17): applyTheme(), authPage(), brand(), buildCompletionPage(), bySlug(), communityPage(), courseAccessPage(), footer() (+9 more)

### Community 7 - "Community 7"
Cohesion: 0.23
Nodes (15): createGeneratedCourse(), createLocalCourse(), durationSeconds(), enroll(), formatDurationLocal(), getCourse(), getCourseById(), getJob() (+7 more)

### Community 8 - "Community 8"
Cohesion: 0.2
Nodes (16): addCourseToRoadmap(), api(), jsonBody(), loadCurrentRoute(), loadPlacementRoute(), loadRoadmapRoute(), navigateTo(), recordWatchedTime() (+8 more)

### Community 9 - "Community 9"
Cohesion: 0.19
Nodes (13): bookIconSvg(), clockIconSvg(), courseCard(), courseCompletion(), dayCompletion(), lessonOutlineRows(), lessonPage(), lessonRows() (+5 more)

### Community 10 - "Community 10"
Cohesion: 0.23
Nodes (12): appPageIntro(), appShell(), createCoursePage(), dashboardLandscapeSvg(), defaultBreadcrumbsForRoute(), globeIconSvg(), inboxEmptyState(), inboxPage() (+4 more)

### Community 11 - "Community 11"
Cohesion: 0.29
Nodes (12): dashboard(), dashboardLearningStats(), exportAccountData(), getProgress(), hasActiveBuilds(), listAllNotes(), listCommunityRoadmaps(), listCourses() (+4 more)

### Community 12 - "Community 12"
Cohesion: 0.25
Nodes (11): appSidebar(), communityCourseCard(), communityRoadmapCard(), coursePage(), courseShareDialog(), escapeHTML(), placementBanner(), playIconSvg() (+3 more)

### Community 13 - "Community 13"
Cohesion: 0.2
Nodes (11): startDemoSession(), accountById(), accountFromToken(), consumeEmailVerification(), createDemoSession(), createSession(), deleteSession(), findOrCreateOAuthAccount() (+3 more)

### Community 14 - "Community 14"
Cohesion: 0.24
Nodes (10): activeLearningDashboard(), buildCourseForm(), calculateDashboardSubtitle(), currentDailyMinutes(), dashboardCourses(), dashboardMetricCard(), dashboardPage(), formatWatchedTime() (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (8): applyPlacementAttempt(), createPlacementAttempt(), getLatestPlacementAttempt(), getPlacementAttempt(), getPlacementSource(), placementCourse(), savePlacementAnswer(), savePlan()

### Community 16 - "Community 16"
Cohesion: 0.48
Nodes (7): createNote(), getLesson(), listNotes(), recordLearningEvent(), saveLessonActivity(), saveProgress(), saveQuizAttempt()

### Community 17 - "Community 17"
Cohesion: 0.4
Nodes (5): bellIconSvg(), chartBarIconSvg(), settingsPage(), sparkleIconSvg(), userShieldIconSvg()

### Community 18 - "Community 18"
Cohesion: 1.0
Nodes (0): 

### Community 19 - "Community 19"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 18`** (1 nodes): `bootstrap.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (1 nodes): `export_html.py`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `boolean()` connect `Community 5` to `Community 2`, `Community 7`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 16`?**
  _High betweenness centrality (0.248) - this node is a cross-community bridge._
- **Why does `handleApi()` connect `Community 11` to `Community 0`, `Community 2`, `Community 4`, `Community 5`, `Community 7`, `Community 13`, `Community 15`, `Community 16`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Why does `now()` connect `Community 2` to `Community 0`, `Community 3`, `Community 7`, `Community 11`, `Community 13`, `Community 15`, `Community 16`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Are the 49 inferred relationships involving `handleApi()` (e.g. with `boolean()` and `startDemoSession()`) actually correct?**
  _`handleApi()` has 49 INFERRED edges - model-reasoned connections that need verification._
- **Are the 38 inferred relationships involving `run()` (e.g. with `recordLearningEvent()` and `seedCapturedCourses()`) actually correct?**
  _`run()` has 38 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `now()` (e.g. with `allowRequest()` and `formatRelativeTime()`) actually correct?**
  _`now()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._