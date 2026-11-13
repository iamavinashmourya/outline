# Graph Report - .  (2026-11-13)

## Corpus Check
- 13 files · ~87,737 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 269 nodes · 746 edges · 21 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 141 edges (avg confidence: 0.8)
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

## God Nodes (most connected - your core abstractions)
1. `handleApi()` - 55 edges
2. `run()` - 39 edges
3. `now()` - 35 edges
4. `render()` - 30 edges
5. `escapeHTML()` - 28 edges
6. `boolean()` - 18 edges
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
- `allowRequest()` --calls--> `now()`  [INFERRED]
  server.mjs → src\db.mjs
- `handleApi()` --calls--> `boolean()`  [INFERRED]
  server.mjs → src\config.mjs

## Communities

### Community 0 - "Community 0"
Cohesion: 0.11
Nodes (33): beginCourseBuild(), enqueue(), escapeHtml(), initialSteps(), parseYouTubeSource(), processBuild(), pumpQueue(), resumeCourseBuilds() (+25 more)

### Community 1 - "Community 1"
Cohesion: 0.1
Nodes (6): bindInteractions(), copyLink(), showToast(), updatePageMetaAndFocus(), MockElement, Option

### Community 2 - "Community 2"
Cohesion: 0.21
Nodes (18): accountById(), accountFromToken(), consumeEmailVerification(), createSession(), dashboard(), dashboardLearningStats(), deleteSession(), exportAccountData() (+10 more)

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (10): applyTheme(), calculateProgress(), courseProgressRows(), defaultBreadcrumbsForRoute(), formatRelativeTime(), inboxCard(), initializeYouTubePlayer(), lessonIsComplete() (+2 more)

### Community 4 - "Community 4"
Cohesion: 0.2
Nodes (16): addCourseToRoadmap(), api(), jsonBody(), loadCurrentRoute(), loadPlacementRoute(), loadRoadmapRoute(), navigateTo(), recordWatchedTime() (+8 more)

### Community 5 - "Community 5"
Cohesion: 0.17
Nodes (15): createGeneratedCourse(), createLocalCourse(), deleteAccount(), deleteNote(), deleteRoadmap(), enroll(), getCourse(), saveEmailVerification() (+7 more)

### Community 6 - "Community 6"
Cohesion: 0.21
Nodes (13): assertProductionConfig(), listCommunityRoadmaps(), allowRequest(), authRequired(), handleApi(), hash(), intInRange(), isProtectedRoute() (+5 more)

### Community 7 - "Community 7"
Cohesion: 0.26
Nodes (15): appPageIntro(), appShell(), bySlug(), communityPage(), courseAccessPage(), createCoursePage(), dashboardLandscapeSvg(), inboxEmptyState() (+7 more)

### Community 8 - "Community 8"
Cohesion: 0.21
Nodes (13): authPage(), brand(), footer(), header(), heroLandscapeSvg(), homePage(), legalPage(), notFoundPage() (+5 more)

### Community 9 - "Community 9"
Cohesion: 0.31
Nodes (12): consumeOAuthTransaction(), saveOAuthTransaction(), callbackUrl(), codeChallenge(), exchangeCode(), finishOAuth(), loadIdentity(), oauthSettings() (+4 more)

### Community 10 - "Community 10"
Cohesion: 0.24
Nodes (11): buildCompletionPage(), courseCard(), courseCompletion(), dayCompletion(), lessonOutlineRows(), lessonPage(), lessonRows(), renderMarkdown() (+3 more)

### Community 11 - "Community 11"
Cohesion: 0.25
Nodes (11): appSidebar(), communityCourseCard(), communityRoadmapCard(), coursePage(), courseShareDialog(), escapeHTML(), placementBanner(), playIconSvg() (+3 more)

### Community 12 - "Community 12"
Cohesion: 0.29
Nodes (10): applyPlacementAttempt(), createRoadmap(), enrollRoadmap(), getBuildUsage(), getRoadmap(), now(), roadmapStages(), savePlan() (+2 more)

### Community 13 - "Community 13"
Cohesion: 0.39
Nodes (8): boolean(), configuredIntegrations(), int(), loadEnvFile(), parseEnvLine(), readConfig(), value(), hasActiveBuilds()

### Community 14 - "Community 14"
Cohesion: 0.29
Nodes (8): activeLearningDashboard(), buildCourseForm(), calculateDashboardSubtitle(), currentDailyMinutes(), dashboardCourses(), dashboardPage(), formatWatchedTime(), paceSelectOptions()

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (8): durationSeconds(), formatDurationLocal(), getCourseById(), getJob(), lessonDurationSeconds(), lessonRows(), seedCapturedCourses(), toCourse()

### Community 16 - "Community 16"
Cohesion: 0.29
Nodes (7): clearedSessionCookie(), endSession(), readCookies(), sessionCookie(), sessionForRequest(), startDemoSession(), createDemoSession()

### Community 17 - "Community 17"
Cohesion: 0.48
Nodes (7): createNote(), getLesson(), listNotes(), recordLearningEvent(), saveLessonActivity(), saveProgress(), saveQuizAttempt()

### Community 18 - "Community 18"
Cohesion: 0.4
Nodes (6): createPlacementAttempt(), getLatestPlacementAttempt(), getPlacementAttempt(), getPlacementSource(), placementCourse(), savePlacementAnswer()

### Community 19 - "Community 19"
Cohesion: 1.0
Nodes (0): 

### Community 20 - "Community 20"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 19`** (1 nodes): `bootstrap.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (1 nodes): `export_html.py`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `boolean()` connect `Community 13` to `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 15`, `Community 17`?**
  _High betweenness centrality (0.235) - this node is a cross-community bridge._
- **Why does `handleApi()` connect `Community 6` to `Community 0`, `Community 2`, `Community 5`, `Community 12`, `Community 13`, `Community 15`, `Community 16`, `Community 17`, `Community 18`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Why does `now()` connect `Community 12` to `Community 0`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 9`, `Community 15`, `Community 16`, `Community 17`, `Community 18`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Are the 47 inferred relationships involving `handleApi()` (e.g. with `boolean()` and `startDemoSession()`) actually correct?**
  _`handleApi()` has 47 INFERRED edges - model-reasoned connections that need verification._
- **Are the 36 inferred relationships involving `run()` (e.g. with `recordLearningEvent()` and `seedCapturedCourses()`) actually correct?**
  _`run()` has 36 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `now()` (e.g. with `allowRequest()` and `formatRelativeTime()`) actually correct?**
  _`now()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._