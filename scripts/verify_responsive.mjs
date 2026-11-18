import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const viewports = [
    { name: 'mobile_360', width: 360, height: 740 },
    { name: 'mobile_390', width: 390, height: 844 },
    { name: 'tablet_768', width: 768, height: 1024 },
    { name: 'desktop_1440', width: 1440, height: 900 }
  ];

  for (const vp of viewports) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2
    });

    // 1. Authenticate with demo session
    await page.goto('http://127.0.0.1:4174/login');
    await page.waitForTimeout(600);
    // Click demo login button
    const demoBtn = await page.$('.auth-demo');
    if (demoBtn) {
      await demoBtn.click();
      await page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(1000);
    } else {
      await page.goto('http://127.0.0.1:4174/dashboard');
      await page.waitForTimeout(1000);
    }

    // Take screenshot of dashboard
    const dashPath = path.join(outDir, `responsive_dash_${vp.name}.png`);
    await page.screenshot({ path: dashPath, fullPage: false });
    console.log(`Saved ${dashPath}`);

    // Check Course Studio
    await page.goto('http://127.0.0.1:4174/new');
    await page.waitForTimeout(600);
    const newPath = path.join(outDir, `responsive_new_${vp.name}.png`);
    await page.screenshot({ path: newPath, fullPage: false });
    console.log(`Saved ${newPath}`);

    // Check Course Syllabus on mobile
    const courseSlug = 'course-plgjplneq1it8-0cmoljs5yev-glksuet0-98147fc6';
    await page.goto(`http://127.0.0.1:4174/courses/${courseSlug}`);
    await page.waitForTimeout(600);
    const syllabusPath = path.join(outDir, `responsive_syllabus_${vp.name}.png`);
    await page.screenshot({ path: syllabusPath, fullPage: false });
    console.log(`Saved ${syllabusPath}`);

    // Check Lesson Player on mobile
    await page.goto(`http://127.0.0.1:4174/courses/${courseSlug}/1`);
    await page.waitForTimeout(600);
    const playerPath = path.join(outDir, `responsive_player_${vp.name}.png`);
    await page.screenshot({ path: playerPath, fullPage: false });
    console.log(`Saved ${playerPath}`);

    // Check Settings on mobile
    await page.goto('http://127.0.0.1:4174/settings');
    await page.waitForTimeout(600);
    const settingsPath = path.join(outDir, `responsive_settings_${vp.name}.png`);
    await page.screenshot({ path: settingsPath, fullPage: false });
    console.log(`Saved ${settingsPath}`);

    await page.close();
  }

  await browser.close();
  console.log('All responsive verification screenshots captured successfully!');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
