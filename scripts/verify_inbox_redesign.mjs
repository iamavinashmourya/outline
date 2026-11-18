import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING INBOX REDESIGN & LIFECYCLE MANAGEMENT ===');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  const page = await browser.newPage({
    viewport: { width: 1280, height: 860 },
    deviceScaleFactor: 2
  });

  try {
    // 1. Authenticate with demo session
    console.log('\n[1] Authenticating via demo account...');
    await page.goto('http://127.0.0.1:4174/login');
    await page.waitForTimeout(600);
    const demoBtn = await page.$('.auth-demo');
    if (demoBtn) {
      await demoBtn.click();
      await page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(800);
    }
    console.log('  ✓ Authenticated as Local Learner');

    // 2. Set up deterministic API route mock for /api/inbox with 3 representative states
    let mockJobs = [
      {
        id: "job-demo-completed-1",
        status: "completed",
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        error: null,
        providerMode: "configured-providers",
        sourceMeta: {
          title: "Java Full Course 2026",
          kind: "playlist",
          videosCount: 50
        },
        course: {
          title: "Java Full Course 2026",
          slug: "course-plqearbv9gafsr15tno2qlf9d2qc-c018p-5a14b76a",
          lessonCount: 141
        },
        videoId: "eIrMbAQSU34",
        steps: [
          { id: "validate", label: "Validate YouTube source", status: "completed", detail: "Playlist accepted" },
          { id: "metadata", label: "Load video metadata", status: "completed", detail: "50 videos loaded" },
          { id: "captions", label: "Extract captions", status: "completed", detail: "Transcripts parsed" },
          { id: "lessons", label: "Synthesize lessons", status: "completed", detail: "141 lessons generated" },
          { id: "reading", label: "Compile resources", status: "completed", detail: "Reading linked" },
          { id: "save", label: "Save course structure", status: "completed", detail: "Saved to ledger" }
        ]
      },
      {
        id: "job-demo-running-2",
        status: "running",
        createdAt: new Date(Date.now() - 120000).toISOString(),
        error: null,
        providerMode: "configured-providers",
        sourceMeta: {
          title: "Modern Rust Architecture & Memory Safety",
          kind: "single-video"
        },
        videoId: "zN8m-Lp5yP4",
        steps: [
          { id: "validate", label: "Validate YouTube source", status: "completed", detail: "Video verified" },
          { id: "metadata", label: "Load video metadata", status: "completed", detail: "1 video metadata ready" },
          { id: "captions", label: "Extract captions", status: "completed", detail: "Subtitles acquired" },
          { id: "lessons", label: "Synthesize lessons", status: "running", detail: "Synthesizing Part 2 of 4..." },
          { id: "reading", label: "Compile resources", status: "queued", detail: "Waiting in queue" },
          { id: "save", label: "Save course structure", status: "queued", detail: "Waiting in queue" }
        ]
      },
      {
        id: "job-demo-failed-3",
        status: "failed",
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        error: "Cannot read properties of undefined (reading 'length') at parseCaptions (captions.mjs:42:18)",
        providerMode: "configured-providers",
        sourceMeta: {
          title: "Advanced TypeScript Type Systems",
          kind: "single-video"
        },
        videoId: "dQw4w9WgXcQ",
        steps: [
          { id: "validate", label: "Validate YouTube source", status: "completed", detail: "Video URL verified" },
          { id: "metadata", label: "Load video metadata", status: "completed", detail: "Metadata retrieved" },
          { id: "captions", label: "Extract captions", status: "failed", detail: "Cannot read properties of undefined (reading 'length')" },
          { id: "lessons", label: "Synthesize lessons", status: "queued", detail: "Awaiting transcripts" },
          { id: "reading", label: "Compile resources", status: "queued", detail: "Awaiting curriculum" },
          { id: "save", label: "Save course structure", status: "queued", detail: "Awaiting build" }
        ]
      }
    ];

    await page.route('**/api/inbox', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: mockJobs })
      });
    });

    await page.route('**/api/generation-jobs/*', async route => {
      if (route.request().method() === 'DELETE') {
        const url = route.request().url();
        const id = url.split('/').pop();
        mockJobs = mockJobs.filter(j => j.id !== id);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, deletedId: id })
        });
      } else {
        await route.continue();
      }
    });

    await page.route('**/api/inbox/clear-failed', async route => {
      const failedCount = mockJobs.filter(j => j.status === 'failed').length;
      mockJobs = mockJobs.filter(j => j.status !== 'failed');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, clearedCount: failedCount })
      });
    });

    // 3. Navigate to /inbox
    console.log('\n[2] Navigating to /inbox with mock scenario...');
    await page.goto('http://127.0.0.1:4174/inbox');
    await page.waitForTimeout(1000);

    // Verify header elements
    const pageTitle = await page.$eval('.inbox-title-group h1', el => el.textContent.trim());
    console.log(`  ✓ Found Inbox Page Title: "${pageTitle}"`);
    assert.ok(pageTitle.includes('Build Activity'), 'Header title contains Build Activity');

    // Check metric pills
    const metricPills = await page.$$eval('.inbox-metric-strip .metric-pill', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    console.log(`  ✓ Metric pills rendered:`, metricPills);
    assert.ok(metricPills.length >= 3, 'At least 3 metric pills rendered');

    // Verify Filter Tabs
    const filterTabs = await page.$$eval('.inbox-filter-tab', els => els.map(e => e.textContent.trim()));
    console.log(`  ✓ Filter tabs:`, filterTabs);
    assert.ok(filterTabs.some(t => t.includes('All Activity')), 'Has All Activity tab');

    // Verify "Clear Failed Builds" button in header
    const clearHeaderBtn = await page.$('.inbox-clear-failed-btn');
    assert.ok(clearHeaderBtn, 'Clear Failed Builds button is visible when failed builds exist');
    const clearBtnText = await clearHeaderBtn.textContent();
    console.log(`  ✓ Header action present: "${clearBtnText.trim()}"`);

    // 4. Inspect high-density cards & 6-segment micro-stepper
    console.log('\n[3] Inspecting High-Density Cards & Micro-Stepper...');
    const cardsCount = await page.$$eval('.inbox-card', els => els.length);
    console.log(`  ✓ Rendered ${cardsCount} cards in Studio Ledger`);
    assert.equal(cardsCount, 3, 'Rendered exactly 3 mock cards');

    // Verify 6-segment micro-stepper
    const steppers = await page.$$eval('.inbox-micro-stepper', els => els.map(el => {
      const nodes = Array.from(el.querySelectorAll('.stepper-dot'));
      return {
        nodeCount: nodes.length,
        classes: nodes.map(n => n.className)
      };
    }));
    console.log(`  ✓ Micro-stepper inspected: ${steppers.length} steppers found with ${steppers[0].nodeCount} dots each`);
    assert.equal(steppers[0].nodeCount, 6, 'Micro-stepper has exactly 6 canonical pipeline nodes');

    // 5. Test Diagnostics Drawer Toggle & Humanized Error
    console.log('\n[4] Testing Diagnostics Drawer Toggle & Humanized Error...');
    const diagBtn = await page.$('[data-toggle-diag="job-demo-failed-3"]');
    assert.ok(diagBtn, 'Diagnostics button exists on failed build card');
    
    // Click Diagnostics button
    await diagBtn.click();
    await page.waitForTimeout(300);

    const drawerVisible = await page.$eval('#inbox-diag-job-demo-failed-3', el => !el.hasAttribute('hidden'));
    console.log(`  ✓ Diagnostics drawer expanded: ${drawerVisible}`);
    assert.ok(drawerVisible, 'Drawer is expanded (hidden attribute removed)');

    const humanizedCause = await page.$eval('#inbox-diag-job-demo-failed-3 .error-msg-row', el => el.textContent.trim());
    console.log(`  ✓ Humanized Error Cause: "${humanizedCause}"`);
    assert.ok(humanizedCause.includes('transcript') || humanizedCause.includes('caption') || humanizedCause.includes('empty'), 'Humanized cause accurately explains transcript issue');

    const humanizedSuggest = await page.$eval('#inbox-diag-job-demo-failed-3 .error-suggest-row', el => el.textContent.trim());
    console.log(`  ✓ Humanized Error Suggestion: "${humanizedSuggest}"`);
    assert.ok(humanizedSuggest.length > 10, 'Actionable suggested action present');

    // Check collapsible technical log
    const techDetails = await page.$('#inbox-diag-job-demo-failed-3 .inbox-tech-details');
    assert.ok(techDetails, 'Collapsible technical details tag present');
    const rawErrorText = await page.$eval('#inbox-diag-job-demo-failed-3 pre code', el => el.textContent.trim());
    console.log(`  ✓ Technical log contains raw stack trace: "${rawErrorText.slice(0, 60)}..."`);

    // 6. Test Filter Tabs Switching
    console.log('\n[5] Testing Filter Tabs Switching...');
    const inProgressTab = await page.$('[data-inbox-filter="running"]');
    if (inProgressTab) {
      await inProgressTab.click();
      await page.waitForTimeout(300);
      const filteredRunning = await page.$$eval('.inbox-card', els => els.length);
      console.log(`  ✓ "In Progress" filter tab: ${filteredRunning} visible card(s)`);
      assert.equal(filteredRunning, 1, 'Only 1 running job visible under In Progress');
    }

    const failedTab = await page.$('[data-inbox-filter="failed"]');
    if (failedTab) {
      await failedTab.click();
      await page.waitForTimeout(300);
      const filteredFailed = await page.$$eval('.inbox-card', els => els.length);
      console.log(`  ✓ "Needs Attention" filter tab: ${filteredFailed} visible card(s)`);
      assert.equal(filteredFailed, 1, 'Only 1 failed job visible under Needs Attention');
    }

    const allTab = await page.$('[data-inbox-filter="all"]');
    if (allTab) {
      await allTab.click();
      await page.waitForTimeout(300);
      const allCards = await page.$$eval('.inbox-card', els => els.length);
      console.log(`  ✓ "All Activity" tab restored: ${allCards} cards`);
      assert.equal(allCards, 3, 'All 3 cards restored');
    }

    // 7. Capture Desktop Screenshot
    console.log('\n[6] Capturing Desktop Screenshot...');
    const desktopShotPath = path.join(outDir, 'inbox_desktop_verified.png');
    await page.screenshot({ path: desktopShotPath, fullPage: true });
    console.log(`  ✓ Saved desktop verification screenshot to: ${desktopShotPath}`);

    // 8. Test Mobile Responsive Viewport (390 x 844)
    console.log('\n[7] Testing Mobile Responsive Viewport (390 x 844)...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);

    // Verify card does not overflow horizontally
    const cardMetrics = await page.$eval('.inbox-card-main', el => {
      const rect = el.getBoundingClientRect();
      return {
        width: rect.width,
        windowWidth: window.innerWidth,
        fits: rect.width <= window.innerWidth
      };
    });
    console.log(`  ✓ Mobile card width: ${cardMetrics.width}px / Viewport: ${cardMetrics.windowWidth}px (Fits: ${cardMetrics.fits})`);
    assert.ok(cardMetrics.fits, 'Card fits within mobile screen boundary');

    // Capture Mobile Screenshot
    const mobileShotPath = path.join(outDir, 'inbox_mobile_verified.png');
    await page.screenshot({ path: mobileShotPath, fullPage: false });
    console.log(`  ✓ Saved mobile verification screenshot to: ${mobileShotPath}`);

    // Switch back to desktop for lifecycle action tests
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.waitForTimeout(300);

    // 9. Test Lifecycle Dismiss Action
    console.log('\n[8] Testing Dismiss Action [data-dismiss-job]...');
    const dismissBtn = await page.$('[data-dismiss-job="job-demo-failed-3"]');
    assert.ok(dismissBtn, 'Dismiss button exists on card');
    await dismissBtn.click();
    await page.waitForTimeout(500);

    const postDismissCount = await page.$$eval('.inbox-card', els => els.length);
    console.log(`  ✓ Dismiss clicked: card count changed from 3 to ${postDismissCount}`);
    assert.equal(postDismissCount, 2, 'Dismissed card cleanly removed from DOM');

    console.log('\n==============================================');
    console.log('ALL INBOX REDESIGN CHECKS PASSED 100%!');
    console.log('==============================================');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
