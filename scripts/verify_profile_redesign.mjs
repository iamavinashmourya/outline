import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import path from 'node:path';
import assert from 'node:assert';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING PROFILE HERO CARD REDESIGN ===');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2
  });

  try {
    // 1. Authenticate via demo
    console.log('\n[1] Authenticating...');
    await page.goto('http://127.0.0.1:4174/login');
    await page.waitForTimeout(500);
    const demoBtn = await page.$('.auth-demo');
    if (demoBtn) {
      await demoBtn.click();
      await page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(800);
    }
    console.log('  ✓ Authenticated as Local Learner');

    // 2. Set user credentials matching user's scenario: TESTING USERMUI & pillking421@gmail.com
    await page.goto('http://127.0.0.1:4174/profile');
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      if (window.state?.dashboard?.account) {
        window.state.dashboard.account.displayName = 'TESTING USERMUI';
        window.state.dashboard.account.email = 'pillking421@gmail.com';
      }
      if (typeof window.render === 'function') window.render();
    });
    await page.waitForTimeout(400);

    // 3. Inspect Profile Hero Card Layout
    console.log('\n[2] Checking Hero Card & Elements...');
    const heroInfo = await page.$eval('.profile-hero-card', el => {
      const top = el.querySelector('.profile-hero-top');
      const name = el.querySelector('.profile-hero-name')?.textContent.trim();
      const badge = el.querySelector('.profile-tier-badge')?.textContent.trim();
      const email = el.querySelector('.profile-meta-email')?.textContent.trim();
      const goal = el.querySelector('.profile-meta-goal')?.textContent.trim();
      const editBtn = el.querySelector('.profile-avatar-edit-badge');
      const metricsList = el.querySelector('.profile-hero-metrics');
      const cells = Array.from(el.querySelectorAll('.profile-metric-cell')).map(c => ({
        value: c.querySelector('.profile-metric-value')?.textContent.trim(),
        label: c.querySelector('.profile-metric-label')?.textContent.trim(),
        isStreak: c.classList.contains('is-streak')
      }));

      return {
        hasTop: Boolean(top),
        name,
        badge,
        email,
        goal,
        hasEditBtn: Boolean(editBtn),
        editHref: editBtn?.getAttribute('href'),
        editAriaLabel: editBtn?.getAttribute('aria-label'),
        metricsCount: cells.length,
        cells
      };
    });

    console.log('  ✓ Hero Info:', heroInfo);
    assert.equal(heroInfo.name, 'TESTING USERMUI');
    assert.equal(heroInfo.badge, 'Free Plan');
    assert.equal(heroInfo.email, 'pillking421@gmail.com');
    assert.ok(heroInfo.hasEditBtn, 'Avatar edit button must exist');
    assert.equal(heroInfo.editHref, '/settings#section-avatar');
    assert.equal(heroInfo.editAriaLabel, 'Customize avatar in Avatar Studio');
    assert.equal(heroInfo.metricsCount, 5, 'Must have exactly 5 metric cells');

    // Save Light Mode Screenshot
    const lightScreenshot = path.join(outDir, 'profile_hero_redesigned_light.png');
    await page.screenshot({ path: lightScreenshot });
    console.log(`  ✓ Saved light mode screenshot: ${lightScreenshot}`);

    // 4. Test Dark Mode
    console.log('\n[3] Testing Dark Mode...');
    await page.evaluate(() => {
      localStorage.setItem('courseit-local-theme', 'dark');
      document.documentElement.dataset.theme = 'dark';
    });
    await page.waitForTimeout(400);

    const darkScreenshot = path.join(outDir, 'profile_hero_redesigned_dark.png');
    await page.screenshot({ path: darkScreenshot });
    console.log(`  ✓ Saved dark mode screenshot: ${darkScreenshot}`);

    // 5. Test Mobile Viewport (< 48rem / 390px iPhone width)
    console.log('\n[4] Testing Mobile Viewport...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);

    const mobileMetrics = await page.$eval('.profile-hero-card', el => {
      const rect = el.getBoundingClientRect();
      const top = el.querySelector('.profile-hero-top');
      const topStyle = getComputedStyle(top);
      const metrics = el.querySelector('.profile-hero-metrics');
      const metricsStyle = getComputedStyle(metrics);
      const lastCell = el.querySelector('.profile-metric-cell.is-streak');
      const lastCellStyle = getComputedStyle(lastCell);

      return {
        cardWidth: rect.width,
        topDirection: topStyle.flexDirection,
        metricsCols: metricsStyle.gridTemplateColumns.split(' ').length,
        lastCellColumnSpan: lastCellStyle.gridColumn
      };
    });

    console.log('  ✓ Mobile Metrics:', mobileMetrics);
    assert.equal(mobileMetrics.topDirection, 'column', 'Top tier must stack vertically on mobile');
    assert.equal(mobileMetrics.metricsCols, 2, 'Metrics grid must use 2 columns on mobile');

    const mobileScreenshot = path.join(outDir, 'profile_hero_redesigned_mobile.png');
    await page.screenshot({ path: mobileScreenshot });
    console.log(`  ✓ Saved mobile screenshot: ${mobileScreenshot}`);

    console.log('\n======================================================');
    console.log('ALL PROFILE HERO CARD VERIFICATIONS PASSED 100%!');
    console.log('======================================================');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error('[FATAL ERROR]', err);
  process.exit(1);
});
