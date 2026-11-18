import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import path from 'node:path';
import assert from 'node:assert';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING GEN-Z AVATAR SYSTEM & AVATAR STUDIO ===');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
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

    // 2. Verify Topbar and Sidebar Avatars on Dashboard
    console.log('\n[2] Checking Topbar and Sidebar Avatars on Dashboard...');
    await page.goto('http://127.0.0.1:4174/dashboard');
    await page.waitForTimeout(1000);

    const topbarAvatarSrc = await page.$eval('.header-avatar-btn .user-avatar-img', el => el.src);
    console.log('  ✓ Topbar avatar src prefix:', topbarAvatarSrc.slice(0, 45) + '...');
    assert.ok(topbarAvatarSrc.startsWith('data:image/svg+xml;utf8,'), 'Topbar avatar must be SVG data URI');

    const sidebarAvatarSrc = await page.$eval('.sidebar-profile .user-avatar-img', el => el.src);
    console.log('  ✓ Sidebar avatar src prefix:', sidebarAvatarSrc.slice(0, 45) + '...');
    assert.ok(sidebarAvatarSrc.startsWith('data:image/svg+xml;utf8,'), 'Sidebar avatar must be SVG data URI');

    // Capture Dashboard with Avatar
    const dashScreenshot = path.join(outDir, 'avatar_dashboard_verified.png');
    await page.screenshot({ path: dashScreenshot, fullPage: false });
    console.log(`  ✓ Saved dashboard screenshot: ${dashScreenshot}`);

    // 3. Inspect Profile Page
    console.log('\n[3] Verifying Profile Page Hero Avatar...');
    await page.goto('http://127.0.0.1:4174/profile');
    await page.waitForTimeout(800);

    const heroAvatarMetrics = await page.$eval('.profile-avatar-large .user-avatar-wrap', el => {
      const rect = el.getBoundingClientRect();
      const img = el.querySelector('img');
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        hasImg: Boolean(img),
        imgSrcPrefix: img?.src.slice(0, 40)
      };
    });
    console.log('  ✓ Hero avatar metrics:', heroAvatarMetrics);
    assert.ok(heroAvatarMetrics.width >= 70, 'Hero avatar is appropriately large');
    assert.ok(heroAvatarMetrics.hasImg, 'Hero avatar contains inner img');

    const profileScreenshot = path.join(outDir, 'avatar_profile_hero_verified.png');
    await page.screenshot({ path: profileScreenshot, fullPage: false });
    console.log(`  ✓ Saved profile hero screenshot: ${profileScreenshot}`);

    // 4. Inspect Settings Page & Avatar Studio
    console.log('\n[4] Verifying Settings Page Avatar Studio & Preset Selection...');
    await page.goto('http://127.0.0.1:4174/settings');
    await page.waitForTimeout(1000);

    const presetCount = await page.$$eval('.avatar-preset-card', cards => cards.length);
    console.log(`  ✓ Avatar Studio rendered ${presetCount} archetype preset cards`);
    assert.equal(presetCount, 12, 'Must display all 12 curated archetype presets');

    // Click preset "alpine-wanderer"
    console.log('\n[5] Selecting archetype "alpine-wanderer"...');
    const alpineCard = await page.$('[data-avatar-preset="alpine-wanderer"]');
    assert.ok(alpineCard, 'Alpine Wanderer preset card exists');
    await alpineCard.click();
    await page.waitForTimeout(800);

    // Verify showcase name updated
    const currentName = await page.$eval('#avatar-current-name', el => el.textContent.trim());
    console.log(`  ✓ Avatar Studio current archetype: "${currentName}"`);
    assert.equal(currentName, 'Alpine Wanderer', 'Showcase updated to Alpine Wanderer');

    const studioScreenshot = path.join(outDir, 'avatar_studio_settings_verified.png');
    await page.screenshot({ path: studioScreenshot, fullPage: false });
    console.log(`  ✓ Saved Settings Avatar Studio screenshot: ${studioScreenshot}`);

    // 6. Test Dark Mode rendering
    console.log('\n[6] Verifying Dark Mode with Alpine Wanderer archetype...');
    await page.evaluate(() => {
      localStorage.setItem('courseit-local-theme', 'dark');
      document.documentElement.dataset.theme = 'dark';
      if (typeof render === 'function') render();
    });
    await page.waitForTimeout(600);

    const darkStudioScreenshot = path.join(outDir, 'avatar_studio_dark_verified.png');
    await page.screenshot({ path: darkStudioScreenshot, fullPage: false });
    console.log(`  ✓ Saved Dark Mode Avatar Studio screenshot: ${darkStudioScreenshot}`);

    // 7. Test Roll Random Avatar
    console.log('\n[7] Testing 🎲 Roll Random button...');
    const rollBtn = await page.$('[data-avatar-roll="true"]');
    assert.ok(rollBtn, 'Roll button exists');
    await rollBtn.click();
    await page.waitForTimeout(800);

    const rolledName = await page.$eval('#avatar-current-name', el => el.textContent.trim());
    console.log(`  ✓ Rolled new procedural avatar: "${rolledName}"`);
    assert.equal(rolledName, 'Procedural Vector', 'Rolled avatar name must be Procedural Vector');

    // 8. Verify absence of "Gen-Z" or "genz" anywhere in page text
    console.log('\n[8] Verifying absence of "Gen-Z" or "genz" in user-facing UI text...');
    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasGenZ = /gen[-]?z/i.test(bodyText);
    console.log(`  ✓ Body text contains "Gen-Z": ${hasGenZ}`);
    assert.ok(!hasGenZ, 'Settings page must NOT contain the term "Gen-Z" or "genz"');

    const rolledScreenshot = path.join(outDir, 'avatar_studio_rolled_verified.png');
    await page.screenshot({ path: rolledScreenshot, fullPage: false });
    console.log(`  ✓ Saved Rolled Avatar screenshot: ${rolledScreenshot}`);

    console.log('\n==============================================');
    console.log('ALL AVATAR VERIFICATION CHECKS PASSED (ZERO GEN-Z)!');
    console.log('==============================================');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error('\n[FATAL ERROR]', err);
  process.exit(1);
});
