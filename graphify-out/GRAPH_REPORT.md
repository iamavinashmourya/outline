# Graph Report - .  (2026-11-14)

## Corpus Check
- 13 files · ~99,304 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 280 nodes · 777 edges · 18 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 144 edges (avg confidence: 0.8)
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

## God Nodes (most connected - your core abstractions)
1. `handleApi()` - 55 edges
2. `run()` - 39 edges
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
- `allowRequest()` --calls--> `now()`  [INFERRED]
  server.mjs → src\db.mjs
- `handleApi()` --calls--> `boolean()`  [INFERRED]
  server.mjs → src\config.mjs

## Communities

### Community 0 - "Community 0"
Cohesion: 0.12
Nodes (32): beginCourseBuild(), enqueue(), escapeHtml(), initialSteps(), parseYouTubeSource(), processBuild(), pumpQueue(), resumeCourseBuilds() (+24 more)

### Community 1 - "Community 1"
Cohesion: 0.12
Nodes (25): appSidebar(), buildCompletionPage(), communityCourseCard(), communityRoadmapCard(), courseCard(), courseCompletion(), coursePage(), courseProgressRows() (+17 more)

### Community 2 - "Community 2"
Cohesion: 0.1
Nodes (6): bindInteractions(), copyLink(), showToast(), updatePageMetaAndFocus(), MockElement, Option

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (13): calculateProgress(), capIconSvg(), creatorIconSvg(), defaultBreadcrumbsForRoute(), editIconSvg(), formatRelativeTime(), inboxCard(), initializeYouTubePlayer() (+5 more)

### Community 4 - "Community 4"
Cohesion: 0.18
Nodes (18): dashboard(), dashboardLearningStats(), exportAccountData(), getProgress(), listAllNotes(), listCommunityRoadmaps(), listCourses(), listEnrolledRoadmaps() (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.13
Nodes (16): clearedSessionCookie(), endSession(), readCookies(), sessionCookie(), sessionForRequest(), startDemoSession(), assertProductionConfig(), configuredIntegrations() (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.19
Nodes (18): applyTheme(), authPage(), brand(), bySlug(), courseAccessPage(), footer(), header(), heroLandscapeSvg() (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.2
Nodes (16): addCourseToRoadmap(), api(), jsonBody(), loadCurrentRoute(), loadPlacementRoute(), loadRoadmapRoute(), navigateTo(), recordWatchedTime() (+8 more)

### Community 8 - "Community 8"
Cohesion: 0.23
Nodes (14): createRoadmap(), durationSeconds(), enrollRoadmap(), formatDurationLocal(), getCourseById(), getJob(), getRoadmap(), lessonDurationSeconds() (+6 more)

### Community 9 - "Community 9"
Cohesion: 0.21
Nodes (13): createGeneratedCourse(), createLocalCourse(), deleteNote(), deleteRoadmap(), enroll(), getCourse(), setCourseCommunity(), setCourseVisibility() (+5 more)

### Community 10 - "Community 10"
Cohesion: 0.21
Nodes (13): applyPlacementAttempt(), createPlacementAttempt(), deleteAccount(), getBuildUsage(), getLatestPlacementAttempt(), getPlacementAttempt(), getPlacementSource(), now() (+5 more)

### Community 11 - "Community 11"
Cohesion: 0.31
Nodes (12): consumeOAuthTransaction(), saveOAuthTransaction(), callbackUrl(), codeChallenge(), exchangeCode(), finishOAuth(), loadIdentity(), oauthSettings() (+4 more)

### Community 12 - "Community 12"
Cohesion: 0.27
Nodes (12): appPageIntro(), appShell(), communityPage(), dashboardLandscapeSvg(), globeIconSvg(), inboxEmptyState(), inboxPage(), mapPinIconSvg() (+4 more)

### Community 13 - "Community 13"
Cohesion: 0.2
Nodes (12): boolean(), accountById(), accountFromToken(), consumeEmailVerification(), createDemoSession(), createSession(), deleteSession(), findOrCreateOAuthAccount() (+4 more)

### Community 14 - "Community 14"
Cohesion: 0.22
Nodes (11): activeLearningDashboard(), buildCourseForm(), calculateDashboardSubtitle(), createCoursePage(), currentDailyMinutes(), dashboardCourses(), dashboardMetricCard(), dashboardPage() (+3 more)

### Community 15 - "Community 15"
Cohesion: 0.48
Nodes (7): createNote(), getLesson(), listNotes(), recordLearningEvent(), saveLessonActivity(), saveProgress(), saveQuizAttempt()

### Community 16 - "Community 16"
Cohesion: 1.0
Nodes (0): 

### Community 17 - "Community 17"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 16`** (1 nodes): `bootstrap.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (1 nodes): `export_html.py`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `boolean()` connect `Community 13` to `Community 1`, `Community 3`, `Community 4`, `Community 5`, `Community 7`, `Community 8`, `Community 11`, `Community 12`, `Community 14`, `Community 15`?**
  _High betweenness centrality (0.248) - this node is a cross-community bridge._
- **Why does `handleApi()` connect `Community 4` to `Community 0`, `Community 5`, `Community 8`, `Community 9`, `Community 10`, `Community 13`, `Community 15`?**
  _High betweenness centrality (0.165) - this node is a cross-community bridge._
- **Why does `now()` connect `Community 10` to `Community 0`, `Community 3`, `Community 4`, `Community 8`, `Community 9`, `Community 11`, `Community 13`, `Community 15`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **Are the 47 inferred relationships involving `handleApi()` (e.g. with `boolean()` and `startDemoSession()`) actually correct?**
  _`handleApi()` has 47 INFERRED edges - model-reasoned connections that need verification._
- **Are the 36 inferred relationships involving `run()` (e.g. with `recordLearningEvent()` and `seedCapturedCourses()`) actually correct?**
  _`run()` has 36 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `now()` (e.g. with `allowRequest()` and `formatRelativeTime()`) actually correct?**
  _`now()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._