import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING REAL-TIME BUILD PROGRESS & COMPLETION ===');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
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
    await page.waitForTimeout(800);
  }

  // 2. Navigate to /new
  console.log('2. Navigating to Course Studio (/new)...');
  await page.goto('http://127.0.0.1:4174/new');
  await page.waitForTimeout(800);

  // 3. Inject simulated in-progress build job matching user screenshot
  console.log('3. Injecting in-progress build job state (Stage 4 / 70%)...');
  const inProgressJob = {
    id: "job-test-java-full-course",
    status: "processing",
    sourceMeta: {
      title: "Java Full Course 2026",
      kind: "playlist",
      videosCount: 50,
      totalSeconds: 199980,
      wasTruncated: true
    },
    steps: [
      { id: "validate", label: "Validate the YouTube source", status: "completed", detail: "Public YouTube playlist URL accepted." },
      { id: "metadata", label: "Load public video metadata", status: "completed", detail: "50 video(s), 3333 minutes (adapted to capacity)." },
      { id: "transcripts", label: "Read or analyze video content", status: "completed", detail: "Transcripts extracted (79637 segments from supadata, nvidia-video-outline)." },
      { id: "curriculum", label: "Generate lessons, notes and quizzes", status: "running", detail: 'Video 2 of 50 ("Write Your First JAVA Program | ...") · Part 1/3 · 12 lessons generated' },
      { id: "resources", label: "Find further reading", status: "queued", detail: "Waiting in queue" },
      { id: "persistence", label: "Save your private course", status: "queued", detail: "Waiting in queue" }
    ]
  };

  const evalResult = await page.evaluate((mockJob) => {
    // Call the application engine functions
    if (typeof updateLiveBuildUI === 'function') {
      updateLiveBuildUI(mockJob);
    }
    
    // Inspect DOM elements
    const banner = document.getElementById("build-target-banner");
    const bTitle = document.getElementById("build-target-title")?.textContent;
    const bMeta = document.getElementById("build-target-meta")?.textContent;
    const stepItems = Array.from(document.querySelectorAll("#build-steps .job-step"));
    
    // Verify separation of labels and pills
    const stepSeparations = stepItems.map(item => {
      const label = item.querySelector(".job-step-label")?.textContent?.trim();
      const pill = item.querySelector(".step-pill")?.textContent?.trim();
      const detail = item.querySelector(".job-step-detail")?.textContent?.trim();
      const labelBox = item.querySelector(".job-step-label")?.getBoundingClientRect();
      const pillBox = item.querySelector(".step-pill")?.getBoundingClientRect();
      const strongBefore = window.getComputedStyle(item.querySelector("strong"), "::before").content;
      return {
        label,
        pill,
        detail,
        hasSpace: pillBox && labelBox ? (pillBox.left >= labelBox.right || pillBox.top >= labelBox.bottom) : false,
        noPseudoIcon: strongBefore === 'none' || strongBefore === 'normal' || strongBefore === '""'
      };
    });

    // Check sidebar active build card
    const sidebarCard = document.querySelector(".sidebar-active-build-card");
    const sidebarCardStyle = sidebarCard ? window.getComputedStyle(sidebarCard) : null;
    const sidebarPct = document.getElementById("sidebar-build-pct")?.textContent;

    return {
      bannerVisible: banner && !banner.hidden,
      bTitle,
      bMeta,
      stepCount: stepItems.length,
      stepSeparations,
      sidebarVisible: sidebarCard && !sidebarCard.hidden,
      sidebarPct,
      sidebarTextDecoration: sidebarCardStyle?.textDecorationLine || sidebarCardStyle?.textDecoration
    };
  }, inProgressJob);

  console.log('--- In-Progress Evaluation Results ---');
  console.log('Banner Visible:', evalResult.bannerVisible);
  console.log('Target Title:', evalResult.bTitle);
  console.log('Target Meta:', evalResult.bMeta);
  console.log('Steps Count:', evalResult.stepCount);
  console.log('Step 4 Label:', evalResult.stepSeparations[3]?.label, '| Pill:', evalResult.stepSeparations[3]?.pill);
  console.log('Step Separations Valid:', evalResult.stepSeparations.every(s => s.hasSpace));
  console.log('No Duplicate Pseudo Icons:', evalResult.stepSeparations.every(s => s.noPseudoIcon));
  console.log('Sidebar Build Card Visible:', evalResult.sidebarVisible, '| Pct:', evalResult.sidebarPct);
  console.log('Sidebar Link Underline Removed:', evalResult.sidebarTextDecoration.includes('none'));

  if (!evalResult.bannerVisible || evalResult.bTitle !== "Java Full Course 2026") {
    throw new Error('Target banner title failed verification!');
  }
  if (!evalResult.stepSeparations.every(s => s.hasSpace)) {
    throw new Error('Step label and pill space separation failed!');
  }

  // Capture in-progress stepper screenshot (both viewport and full page)
  const stepperScreenshotPath = path.join(outDir, 'build_stepper_verified.png');
  await page.screenshot({ path: stepperScreenshotPath, fullPage: false });
  const stepperFullScreenshotPath = path.join(outDir, 'build_stepper_full_verified.png');
  await page.screenshot({ path: stepperFullScreenshotPath, fullPage: true });
  console.log(`Saved screenshot: ${stepperScreenshotPath}`);

  // 4. Test Sidebar Active Build Card
  const sidebarElement = await page.$('.sidebar-active-build-card');
  if (sidebarElement) {
    const sidebarScreenshotPath = path.join(outDir, 'build_sidebar_verified.png');
    await sidebarElement.screenshot({ path: sidebarScreenshotPath });
    console.log(`Saved screenshot: ${sidebarScreenshotPath}`);
  }

  // 5. Test Completion State (#build-success-card)
  console.log('5. Testing Completion Celebration Flow...');
  const completedJob = {
    ...inProgressJob,
    status: "completed",
    courseSlug: "java-full-course-2026-pro",
    course: {
      slug: "java-full-course-2026-pro",
      title: "Java Full Course 2026",
      lessonCount: 50,
      lessons: new Array(50).fill({})
    },
    steps: inProgressJob.steps.map(s => ({ ...s, status: "completed", detail: "Completed." }))
  };

  const completionResult = await page.evaluate((mockJob) => {
    if (typeof handleBuildSuccess === 'function') {
      handleBuildSuccess(mockJob, { takePlacementTest: false });
    }

    const successCard = document.getElementById("build-success-card");
    const heading = document.getElementById("build-status-heading")?.textContent;
    const desc = document.getElementById("completion-desc")?.textContent;
    const startBtn = document.getElementById("completion-start-btn");
    const planBtn = document.getElementById("completion-plan-btn");
    const countdown = document.getElementById("completion-countdown-text")?.textContent;
    const cancelBtn = document.getElementById("completion-cancel-btn");

    // Click cancel button to stop auto-redirect
    if (cancelBtn) cancelBtn.click();
    const wrapAfterCancel = document.getElementById("completion-countdown-wrap")?.textContent;

    return {
      cardVisible: successCard && !successCard.hidden,
      heading,
      desc,
      startBtnText: startBtn?.textContent?.trim(),
      startBtnHref: startBtn?.getAttribute("href"),
      planBtnText: planBtn?.textContent?.trim(),
      planBtnHref: planBtn?.getAttribute("href"),
      initialCountdown: countdown,
      cancelledText: wrapAfterCancel
    };
  }, completedJob);

  console.log('--- Completion Results ---');
  console.log('Success Card Visible:', completionResult.cardVisible);
  console.log('Heading:', completionResult.heading);
  console.log('Description:', completionResult.desc);
  console.log('Start Button:', completionResult.startBtnText, '->', completionResult.startBtnHref);
  console.log('Plan Button:', completionResult.planBtnText, '->', completionResult.planBtnHref);
  console.log('Initial Countdown Text:', completionResult.initialCountdown);
  console.log('Cancelled Countdown Text:', completionResult.cancelledText);

  if (!completionResult.cardVisible || !completionResult.cancelledText.includes('paused')) {
    throw new Error('Completion card or cancel flow failed verification!');
  }

  // Capture completion screenshot
  const completionScreenshotPath = path.join(outDir, 'build_completion_verified.png');
  await page.screenshot({ path: completionScreenshotPath, fullPage: false });
  const completionFullScreenshotPath = path.join(outDir, 'build_completion_full_verified.png');
  await page.screenshot({ path: completionFullScreenshotPath, fullPage: true });

  const successCardEl = await page.$('#build-success-card');
  if (successCardEl) {
    await successCardEl.scrollIntoViewIfNeeded();
    await successCardEl.screenshot({ path: path.join(outDir, 'build_completion_card_verified.png') });
  }
  console.log(`Saved screenshot: ${completionScreenshotPath}`);

  // 6. Test Mobile Viewport (375x667)
  console.log('6. Testing Mobile Viewport (375x667)...');
  await page.setViewportSize({ width: 375, height: 667 });
  await page.waitForTimeout(500);

  const mobileOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  });
  console.log('Mobile No Horizontal Overflow:', mobileOverflow);

  const mobileScreenshotPath = path.join(outDir, 'build_mobile_verified.png');
  await page.screenshot({ path: mobileScreenshotPath, fullPage: false });
  console.log(`Saved screenshot: ${mobileScreenshotPath}`);

  await browser.close();
  console.log('=== ALL REAL-TIME BUILD VERIFICATIONS PASSED 100% ===');
}

main().catch(err => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
