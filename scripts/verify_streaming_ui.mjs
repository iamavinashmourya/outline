import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import path from 'node:path';
import { db, createGeneratedCourse, getLesson } from '../src/db.mjs';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING STREAMING JIT UI & UNSYNTHESIZED GUARDS ===');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
    deviceScaleFactor: 2
  });

  // 1. Authenticate with demo session
  console.log('1. Authenticating...');
  await page.goto('http://127.0.0.1:4174/login');
  await page.waitForTimeout(600);
  const demoBtn = await page.$('.auth-demo');
  if (demoBtn) {
    await demoBtn.click();
    await page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(600);
  }

  // 2. Create a simulated in-progress streaming course
  console.log('2. Creating simulated in-progress streaming course in SQLite...');
  const account = db.prepare("SELECT id FROM accounts LIMIT 1").get();
  const mockVideos = [
    { id: "v1_ui", title: "Java Full Course - Lesson 1", creator: "Java Mentor", durationSeconds: 1800, sourceUrl: "https://youtube.com/watch?v=v1_ui" },
    { id: "v2_ui", title: "Java Full Course - Lesson 2", creator: "Java Mentor", durationSeconds: 2400, sourceUrl: "https://youtube.com/watch?v=v2_ui" }
  ];
  const mockLessons = [
    { videoId: "v1_ui", title: "Java Setup & Compiler", summary: "Completed teaching notes.", startSeconds: 0, endSeconds: 900, durationSeconds: 900, synthesisState: "completed", contentMarkdown: "### Java Setup\nEverything is set up.", quiz: { questions: [{ question: "Is Java cross-platform?", options: ["Yes", "No"], answerIndex: 0, explanation: "JVM runs everywhere", replaySeconds: 30 }] } },
    { videoId: "v1_ui", title: "First Class & Main Method", summary: "Completed teaching notes.", startSeconds: 900, endSeconds: 1800, durationSeconds: 900, synthesisState: "completed", contentMarkdown: "### Main Method\nSignature breakdown.", quiz: { questions: [{ question: "What is void?", options: ["No return", "Returns integer"], answerIndex: 0, explanation: "void returns nothing", replaySeconds: 930 }] } },
    { videoId: "v2_ui", title: "Primitive Types & Memory", summary: "Scaffold placeholder.", startSeconds: 0, endSeconds: 1200, durationSeconds: 1200, synthesisState: "scaffold", contentMarkdown: "", quiz: {} },
    { videoId: "v2_ui", title: "Control Flow Statements", summary: "Scaffold placeholder.", startSeconds: 1200, endSeconds: 2400, durationSeconds: 1200, synthesisState: "scaffold", contentMarkdown: "", quiz: {} }
  ];

  const streamCourse = createGeneratedCourse({
    accountId: account.id,
    sourceKind: "playlist",
    sourceId: "java_2026_stream",
    sourceUrl: "https://youtube.com/playlist?list=java_2026_stream",
    title: "Java Full Course 2026 (Streaming Test)",
    creator: "Java Mentor",
    videos: mockVideos,
    lessons: mockLessons,
    buildStatus: "day1_ready"
  });

  // 3. Navigate to the Course Syllabus
  console.log('3. Navigating to Course Syllabus (/courses/' + streamCourse.slug + ')...');
  await page.goto('http://127.0.0.1:4174/courses/' + streamCourse.slug);
  await page.waitForTimeout(800);

  // Verify synthesis banner presence
  const banner = await page.$('.course-synthesis-banner');
  console.log('Course Synthesis Banner Present:', Boolean(banner));
  if (!banner) throw new Error('Course synthesis banner missing on in-progress course!');

  const syllabusScreenshotPath = path.join(outDir, 'streaming_syllabus_banner_verified.png');
  await page.screenshot({ path: syllabusScreenshotPath, fullPage: false });
  console.log(`Saved screenshot: ${syllabusScreenshotPath}`);

  // 4. Navigate to Lesson 1 (Completed Lesson)
  console.log('4. Navigating to Lesson 1 (Synthesized)...');
  await page.goto('http://127.0.0.1:4174/courses/' + streamCourse.slug + '/1');
  await page.waitForTimeout(800);

  const completedBtn = await page.$('button[data-complete-lesson]');
  const completedBtnText = await completedBtn?.textContent();
  console.log('Lesson 1 Complete Button Text:', completedBtnText?.trim());

  // 5. Navigate to Lesson 3 (Unsynthesized Scaffold Lesson)
  console.log('5. Navigating to Lesson 3 (Scaffold / Unsynthesized Guard)...');
  await page.goto('http://127.0.0.1:4174/courses/' + streamCourse.slug + '/3');
  await page.waitForTimeout(800);

  const pendingBanner = await page.$('.synthesis-pending-banner');
  const quizToolStatus = await page.$eval('[data-quiz-tool-status]', el => el.textContent);
  const disabledBtn = await page.$('button[disabled]');
  const disabledBtnText = await disabledBtn?.textContent();

  console.log('Pending Synthesis Banner Present:', Boolean(pendingBanner));
  console.log('Quiz Tool Status:', quizToolStatus);
  console.log('Disabled Complete Button Present:', Boolean(disabledBtn), '| Text:', disabledBtnText?.trim());

  if (!pendingBanner || !disabledBtn) {
    throw new Error('Unsynthesized lesson guard failed verification!');
  }

  const lessonGuardScreenshotPath = path.join(outDir, 'streaming_lesson_guard_verified.png');
  await page.screenshot({ path: lessonGuardScreenshotPath, fullPage: false });
  console.log(`Saved screenshot: ${lessonGuardScreenshotPath}`);

  // 6. Clean up test course
  console.log('6. Cleaning up test course...');
  db.prepare("DELETE FROM courses WHERE id=?").run(streamCourse.id);
  console.log('  ✓ Test course removed cleanly.');

  await browser.close();
  console.log('=== ALL STREAMING JIT UI VERIFICATIONS PASSED 100% ===');
}

main().catch(err => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
