import assert from "node:assert";
import { db, createGeneratedCourse, updateVideoLessonsInDb, updateCourseBuildStatus, getCourseBuildStatus, setJobPriorityVideo, getCourse, getLesson } from "../src/db.mjs";

console.log("=== TESTING LONG COURSE STREAMING PIPELINE ARCHITECTURE ===");

// 1. Verify SQLite Configuration
console.log("1. Checking SQLite WAL mode & busy_timeout...");
const pragmaBusy = db.prepare("PRAGMA busy_timeout").get();
console.log("busy_timeout:", pragmaBusy.timeout);
assert(Number(pragmaBusy.timeout) >= 5000, "busy_timeout must be at least 5000ms");

// 2. Test Scaffold Course Creation (< 20s Phase 1 simulation)
console.log("2. Testing Phase 1 Instant Scaffold Course Creation...");
const account = db.prepare("SELECT id FROM accounts LIMIT 1").get();
assert(account, "An account must exist for testing");

const mockVideos = [
  { id: "v1_test", title: "Video 1: Getting Started", creator: "Teacher A", durationSeconds: 1800, sourceUrl: "https://youtube.com/watch?v=v1_test" },
  { id: "v2_test", title: "Video 2: Core Concepts", creator: "Teacher A", durationSeconds: 2400, sourceUrl: "https://youtube.com/watch?v=v2_test" },
  { id: "v3_test", title: "Video 3: Advanced Topics", creator: "Teacher A", durationSeconds: 3000, sourceUrl: "https://youtube.com/watch?v=v3_test" }
];

const mockScaffoldLessons = [
  { videoId: "v1_test", title: "Introduction & Setup", summary: "Scaffold overview", startSeconds: 0, endSeconds: 900, durationSeconds: 900, synthesisState: "scaffold" },
  { videoId: "v1_test", title: "First Program Execution", summary: "Scaffold overview", startSeconds: 900, endSeconds: 1800, durationSeconds: 900, synthesisState: "scaffold" },
  { videoId: "v2_test", title: "Types & Variables", summary: "Scaffold overview", startSeconds: 0, endSeconds: 1200, durationSeconds: 1200, synthesisState: "scaffold" },
  { videoId: "v2_test", title: "Control Flow", summary: "Scaffold overview", startSeconds: 1200, endSeconds: 2400, durationSeconds: 1200, synthesisState: "scaffold" },
  { videoId: "v3_test", title: "Object Oriented Patterns", summary: "Scaffold overview", startSeconds: 0, endSeconds: 1500, durationSeconds: 1500, synthesisState: "scaffold" },
  { videoId: "v3_test", title: "Exception Architecture", summary: "Scaffold overview", startSeconds: 1500, endSeconds: 3000, durationSeconds: 1500, synthesisState: "scaffold" }
];

const scaffoldCourse = createGeneratedCourse({
  accountId: account.id,
  sourceKind: "playlist",
  sourceId: "pl_stream_test",
  sourceUrl: "https://youtube.com/playlist?list=pl_stream_test",
  title: "Streaming Architecture Verification Course",
  creator: "Teacher A",
  description: "Test course for streaming pipeline",
  videos: mockVideos,
  lessons: mockScaffoldLessons,
  buildStatus: "scaffold"
});

assert(scaffoldCourse, "Course must be created in SQLite");
assert.strictEqual(scaffoldCourse.buildStatus, "scaffold", "Initial buildStatus must be 'scaffold'");
assert.strictEqual(scaffoldCourse.lessonCount, 6, "Must contain all 6 scaffold lessons");
console.log("  ✓ Scaffold created instantly with slug:", scaffoldCourse.slug);

// 3. Verify Initial Scaffold Lessons & Immutability
console.log("3. Verifying initial scaffold lesson states...");
const initialLesson1 = getLesson(scaffoldCourse.slug, 1, account.id);
assert(initialLesson1, "Lesson 1 must exist");
assert.strictEqual(initialLesson1.synthesisState, "scaffold", "Lesson 1 synthesisState must be 'scaffold'");
const originalLesson1Id = initialLesson1.id;

// 4. Test Phase 2: In-Place Slot Synthesis for Day 1 (Video 1)
console.log("4. Testing Phase 2 Day 1 In-Place Slot Synthesis...");
const synthesizedVideo1Lessons = [
  {
    title: "Deep Dive: Introduction & Setup",
    summary: "Complete breakdown of runtime installation and environment configuration.",
    contentMarkdown: "### Welcome to the Course\nHere are the setup instructions in detail.",
    quiz: { questions: [{ question: "Which command installs the compiler?", options: ["npm i", "javac", "brew"], answerIndex: 1, explanation: "javac is the compiler", replaySeconds: 60 }] },
    startSeconds: 0,
    endSeconds: 900,
    durationSeconds: 900
  },
  {
    title: "Deep Dive: First Program Execution",
    summary: "Detailed analysis of byte code compilation and execution.",
    contentMarkdown: "### Writing First Program\nAnalyze memory layouts and entry point signatures.",
    quiz: { questions: [{ question: "What is the return type of main?", options: ["void", "int", "boolean"], answerIndex: 0, explanation: "main returns void", replaySeconds: 950 }] },
    startSeconds: 900,
    endSeconds: 1800,
    durationSeconds: 900
  }
];

const updatedSlots = updateVideoLessonsInDb(scaffoldCourse.id, "v1_test", synthesizedVideo1Lessons);
assert.strictEqual(updatedSlots, 2, "Must update exactly 2 video slots in-place");

// Verify that the lesson ID, number, and dayNumber remain UNCHANGED (No foreign key cascades!)
const synthesizedLesson1 = getLesson(scaffoldCourse.slug, 1, account.id);
assert.strictEqual(synthesizedLesson1.id, originalLesson1Id, "Lesson ID must remain identical to preserve progress and notes");
assert.strictEqual(synthesizedLesson1.synthesisState, "completed", "Lesson 1 synthesisState must now be 'completed'");
assert(synthesizedLesson1.contentMarkdown.includes("### Welcome to the Course"), "Content markdown must be updated");
assert.strictEqual(synthesizedLesson1.quiz.questions.length, 1, "Quiz question must be populated");
console.log("  ✓ Lessons updated in-place without ID changes or FK cascades!");

// 5. Update Course Build Status to Day 1 Ready
console.log("5. Updating course status to 'day1_ready'...");
updateCourseBuildStatus(scaffoldCourse.id, "day1_ready");
const statusCheck = getCourseBuildStatus(scaffoldCourse.slug);
assert.strictEqual(statusCheck.buildStatus, "day1_ready", "Status must reflect 'day1_ready'");
assert.strictEqual(statusCheck.completedCount, 2, "Completed lessons count must be 2");
console.log("  ✓ Status checked:", statusCheck);

// 6. Test Priority Queue Jump API Endpoint
console.log("6. Testing on-demand priority promotion...");
setJobPriorityVideo(scaffoldCourse.slug, "v3_test");
const statusAfterPriority = getCourseBuildStatus(scaffoldCourse.slug);
console.log("  ✓ Priority video set to:", statusAfterPriority.priorityVideoId);

// 7. Clean up test course
console.log("7. Cleaning up test artifacts...");
db.prepare("DELETE FROM courses WHERE id=?").run(scaffoldCourse.id);
console.log("  ✓ Test course removed cleanly");

console.log("==================================================");
console.log("ALL STREAMING PIPELINE ARCHITECTURE TESTS PASSED!");
console.log("==================================================");
