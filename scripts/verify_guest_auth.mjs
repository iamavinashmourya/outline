import { chromium } from "../.agents/skills/stageshow/node_modules/playwright-core/index.mjs";
import assert from "node:assert/strict";

const BASE_URL = "http://127.0.0.1:4174";
const ARTIFACT_DIR = "C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679";

async function run() {
  console.log("Launching headless browser to verify guest auth & back navigation...");
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true
  });

  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });

  console.log("\n[1] Visiting public course as unauthenticated guest...");
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle0" });

  // Get first starter course link
  const firstCourseHref = await page.$eval('.course-card a.course-card-title', el => el.getAttribute('href') || el.closest('a').getAttribute('href')).catch(async () => {
    return await page.$eval('a[href^="/courses/"]', el => el.getAttribute('href'));
  });
  console.log(`  Found starter course link: ${firstCourseHref}`);

  // Navigate to course overview
  await page.goto(`${BASE_URL}${firstCourseHref}`, { waitUntil: "networkidle0" });

  // Verify back link
  const backLinkInfo = await page.$eval('.course-back-link', el => ({
    href: el.getAttribute('href'),
    text: el.innerText.trim()
  }));
  console.log(`  Back link attributes: href="${backLinkInfo.href}", text="${backLinkInfo.text}"`);
  assert.equal(backLinkInfo.href, "/#courses", "Guest back link points to /#courses");

  // Verify no sidebar or workspace shell
  const hasSidebar = await page.$('.app-sidebar');
  assert.equal(hasSidebar, null, "Workspace sidebar is NOT present on public course overview");

  await page.screenshot({ path: `${ARTIFACT_DIR}/guest_course_preview_verified.png` });
  console.log("  ✓ Saved screenshot: guest_course_preview_verified.png");

  // Click back link
  console.log("\n[2] Clicking '← Back to courses' link...");
  await Promise.all([
    page.click('.course-back-link')
  ]);

  // Wait a moment for SPA navigation
  await new Promise(r => setTimeout(r, 600));

  const currentUrl = page.url();
  console.log(`  Current URL after clicking back: ${currentUrl}`);
  assert.ok(currentUrl.includes("#courses"), "URL contains #courses fragment");
  assert.ok(!currentUrl.includes("/my-courses"), "URL does NOT contain /my-courses");
  assert.ok(!currentUrl.includes("/dashboard"), "URL does NOT contain /dashboard");

  const catalogVisible = await page.$eval('#courses', el => {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.top < 800;
  }).catch(() => false);
  console.log(`  #courses is scrolled cleanly in view: ${catalogVisible}`);

  await page.screenshot({ path: `${ARTIFACT_DIR}/guest_back_to_catalog_verified.png` });
  console.log("  ✓ Saved screenshot: guest_back_to_catalog_verified.png");

  // Attempt client-side SPA navigation to protected routes
  console.log("\n[3] Testing Client-Side SPA Route Guard (/my-courses)...");
  await page.evaluate(async () => {
    await window.navigateTo("/my-courses");
  });
  await new Promise(r => setTimeout(r, 600));

  const spaProtectedUrl = page.url();
  console.log(`  URL after navigateTo('/my-courses'): ${spaProtectedUrl}`);
  assert.ok(spaProtectedUrl.includes("/login?callbackUrl="), "SPA redirected to /login");
  assert.ok(spaProtectedUrl.includes("%2Fmy-courses"), "callbackUrl preserved");

  const hasSidebarAfterSpa = await page.$('.app-sidebar');
  assert.equal(hasSidebarAfterSpa, null, "Workspace sidebar is NOT rendered after protected navigation");

  const isAuthPage = await page.$('.auth-card');
  assert.ok(isAuthPage !== null, "Auth page card is displayed");

  await page.screenshot({ path: `${ARTIFACT_DIR}/guest_spa_redirect_verified.png` });
  console.log("  ✓ Saved screenshot: guest_spa_redirect_verified.png");

  console.log("\n[4] Testing Client-Side SPA Route Guard (/dashboard)...");
  await page.evaluate(async () => {
    await window.navigateTo("/dashboard");
  });
  await new Promise(r => setTimeout(r, 600));

  const dashProtectedUrl = page.url();
  console.log(`  URL after navigateTo('/dashboard'): ${dashProtectedUrl}`);
  assert.ok(dashProtectedUrl.includes("/login?callbackUrl="), "SPA redirected to /login");
  assert.ok(dashProtectedUrl.includes("%2Fdashboard"), "callbackUrl preserved");

  await browser.close();
  console.log("\n=======================================================");
  console.log("ALL GUEST AUTH & BACK NAVIGATION VERIFICATIONS PASSED!");
  console.log("=======================================================\n");
}

run().catch(err => {
  console.error("Verification failed:", err);
  process.exit(1);
});
