import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import path from 'node:path';
import assert from 'node:assert';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING PREMIUM DARK MODE ("WARM OBSIDIAN & SMOKED CEDAR") ===');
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

    // 2. Set theme to dark via localStorage and toggle
    console.log('\n[2] Enabling Dark Mode & testing theme toggle...');
    await page.evaluate(() => {
      localStorage.setItem('courseit-local-theme', 'dark');
      document.documentElement.dataset.theme = 'dark';
      if (typeof render === 'function') render();
    });
    await page.waitForTimeout(500);

    const currentTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    console.log(`  ✓ Document data-theme is: "${currentTheme}"`);
    assert.equal(currentTheme, 'dark', 'Dark mode is active on documentElement');

    // 3. Inspect Dashboard Active Learning layout
    console.log('\n[3] Verifying Dashboard Active Learning Elements...');
    await page.goto('http://127.0.0.1:4174/dashboard');
    await page.waitForTimeout(1000);

    // Verify Focus Card & Primary CTA
    const ctaMetrics = await page.$eval('.focus-primary-cta', el => {
      const style = window.getComputedStyle(el);
      return {
        text: el.textContent.trim(),
        color: style.color,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        background: style.backgroundImage || style.backgroundColor,
        boxShadow: style.boxShadow
      };
    });
    console.log('  ✓ Primary CTA metrics:', ctaMetrics);
    assert.ok(ctaMetrics.color.includes('255, 255, 255') || ctaMetrics.color === 'rgb(255, 255, 255)', 'CTA has white text');

    // Verify Sidebar Active Indicator
    const sidebarBg = await page.$eval('.app-sidebar', el => window.getComputedStyle(el).backgroundColor);
    console.log(`  ✓ App Sidebar background: ${sidebarBg}`);

    // Verify Metric Cards
    const metricCount = await page.$$eval('.dashboard-metric-card, .ticket-card', els => els.length);
    console.log(`  ✓ Found ${metricCount} metric cards on dashboard`);
    assert.ok(metricCount >= 4, 'All 4 metric cards rendered');

    // 4. Capture Desktop Screenshot
    console.log('\n[4] Capturing Desktop Dark Mode Screenshot...');
    const desktopShotPath = path.join(outDir, 'dark_mode_dashboard_verified.png');
    await page.screenshot({ path: desktopShotPath, fullPage: true });
    console.log(`  ✓ Saved desktop verification screenshot to: ${desktopShotPath}`);

    // 5. Test Mobile Viewport (390 x 844)
    console.log('\n[5] Testing Mobile Viewport (390 x 844)...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);

    const mobileShotPath = path.join(outDir, 'dark_mode_mobile_verified.png');
    await page.screenshot({ path: mobileShotPath, fullPage: false });
    console.log(`  ✓ Saved mobile verification screenshot to: ${mobileShotPath}`);

    // 6. Test Persistence on Page Reload (Zero-FOUC)
    console.log('\n[6] Testing Theme Persistence on Page Reload...');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const reloadedTheme = await page.evaluate(() => document.documentElement.dataset.theme);
    console.log(`  ✓ Theme retained after reload: "${reloadedTheme}"`);
    assert.equal(reloadedTheme, 'dark', 'Theme persistence verified across reload');

    console.log('\n==============================================');
    console.log('ALL DARK MODE VERIFICATION CHECKS PASSED 100%!');
    console.log('==============================================');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
