# Graph Report - .  (2026-11-13)

## Corpus Check
- 10 files · ~47,620 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 238 nodes · 648 edges · 17 communities detected
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 82 edges (avg confidence: 0.8)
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

## God Nodes (most connected - your core abstractions)
1. `handleApi()` - 54 edges
2. `now()` - 35 edges
3. `render()` - 28 edges
4. `escapeHTML()` - 26 edges
5. `boolean()` - 16 edges
6. `appShell()` - 15 edges
7. `coursePage()` - 14 edges
8. `processBuild()` - 14 edges
9. `footer()` - 12 edges
10. `api()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `handleApi()` --calls--> `sessionCookie()`  [INFERRED]
  server.mjs → src\auth.mjs
- `handleApi()` --calls--> `clearedSessionCookie()`  [INFERRED]
  server.mjs → src\auth.mjs
- `allowRequest()` --calls--> `now()`  [INFERRED]
  server.mjs → src\db.mjs
- `handleApi()` --calls--> `boolean()`  [INFERRED]
  server.mjs → src\config.mjs
- `handleApi()` --calls--> `startDemoSession()`  [INFERRED]
  server.mjs → src\auth.mjs

## Communities

### Community 0 - "Community 0"
Cohesion: 0.12
Nodes (31): beginCourseBuild(), enqueue(), escapeHtml(), initialSteps(), parseYouTubeSource(), processBuild(), pumpQueue(), resumeCourseBuilds() (+23 more)

### Community 1 - "Community 1"
Cohesion: 0.13
Nodes (21): dashboard(), dashboardLearningStats(), deleteNote(), deleteRoadmap(), exportAccountData(), getProgress(), listAllNotes(), listCommunityRoadmaps() (+13 more)

### Community 2 - "Community 2"
Cohesion: 0.18
Nodes (23): accountById(), accountFromToken(), consumeEmailVerification(), consumeOAuthTransaction(), createDemoSession(), createRoadmap(), createSession(), deleteAccount() (+15 more)

### Community 3 - "Community 3"
Cohesion: 0.19
Nodes (18): boolean(), configuredIntegrations(), int(), loadEnvFile(), parseEnvLine(), readConfig(), value(), hasActiveBuilds() (+10 more)

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (12): applyTheme(), bindInteractions(), calculateProgress(), courseProgressRows(), formatRelativeTime(), inboxCard(), initializeYouTubePlayer(), lessonIsComplete() (+4 more)

### Community 5 - "Community 5"
Cohesion: 0.17
Nodes (19): activeLearningDashboard(), appSidebar(), buildCourseForm(), communityCourseCard(), communityRoadmapCard(), courseCard(), courseCompletion(), coursePage() (+11 more)

### Community 6 - "Community 6"
Cohesion: 0.17
Nodes (18): addCourseToRoadmap(), api(), copyLink(), jsonBody(), loadCurrentRoute(), loadPlacementRoute(), loadRoadmapRoute(), navigateTo() (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.31
Nodes (13): appPageIntro(), appShell(), communityPage(), courseAccessPage(), createCoursePage(), dashboardLandscapeSvg(), inboxEmptyState(), inboxPage() (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.23
Nodes (13): authPage(), brand(), buildCompletionPage(), footer(), header(), heroLandscapeSvg(), homePage(), legalPage() (+5 more)

### Community 9 - "Community 9"
Cohesion: 0.29
Nodes (8): bySlug(), dayCompletion(), lessonOutlineRows(), lessonPage(), lessonRows(), rememberRecent(), renderMarkdown(), setProgressState()

### Community 10 - "Community 10"
Cohesion: 0.29
Nodes (8): applyPlacementAttempt(), createPlacementAttempt(), getLatestPlacementAttempt(), getPlacementAttempt(), getPlacementSource(), placementCourse(), savePlacementAnswer(), savePlan()

### Community 11 - "Community 11"
Cohesion: 0.29
Nodes (7): clearedSessionCookie(), endSession(), readCookies(), sessionCookie(), sessionForRequest(), startDemoSession(), deleteSession()

### Community 12 - "Community 12"
Cohesion: 0.29
Nodes (8): durationSeconds(), formatDurationLocal(), getCourseById(), getJob(), lessonDurationSeconds(), lessonRows(), seedCapturedCourses(), toCourse()

### Community 13 - "Community 13"
Cohesion: 0.48
Nodes (7): createNote(), getLesson(), listNotes(), recordLearningEvent(), saveLessonActivity(), saveProgress(), saveQuizAttempt()

### Community 14 - "Community 14"
Cohesion: 0.29
Nodes (7): createGeneratedCourse(), createLocalCourse(), enroll(), getCourse(), setCourseCommunity(), setCourseVisibility(), shortDuration()

### Community 15 - "Community 15"
Cohesion: 1.0
Nodes (0): 

### Community 16 - "Community 16"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 15`** (1 nodes): `bootstrap.mjs`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 16`** (1 nodes): `export_html.py`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `boolean()` connect `Community 3` to `Community 1`, `Community 2`, `Community 5`, `Community 6`, `Community 9`, `Community 12`, `Community 13`?**
  _High betweenness centrality (0.309) - this node is a cross-community bridge._
- **Why does `now()` connect `Community 2` to `Community 0`, `Community 1`, `Community 4`, `Community 10`, `Community 12`, `Community 13`, `Community 14`?**
  _High betweenness centrality (0.187) - this node is a cross-community bridge._
- **Why does `handleApi()` connect `Community 1` to `Community 0`, `Community 2`, `Community 3`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 14`?**
  _High betweenness centrality (0.165) - this node is a cross-community bridge._
- **Are the 46 inferred relationships involving `handleApi()` (e.g. with `boolean()` and `startDemoSession()`) actually correct?**
  _`handleApi()` has 46 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `now()` (e.g. with `allowRequest()` and `formatRelativeTime()`) actually correct?**
  _`now()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 13 inferred relationships involving `boolean()` (e.g. with `handleApi()` and `setProgressState()`) actually correct?**
  _`boolean()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._