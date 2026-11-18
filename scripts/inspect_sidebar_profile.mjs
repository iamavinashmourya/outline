import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  
  await page.goto('http://127.0.0.1:4174/login');
  await page.waitForTimeout(500);
  const demoBtn = await page.$('.auth-demo');
  if (demoBtn) {
    await demoBtn.click();
    await page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(800);
  }

  await page.goto('http://127.0.0.1:4174/dashboard');
  await page.waitForTimeout(800);

  const profileBtn = await page.$('[data-profile-toggle]');
  console.log('Profile button exists:', Boolean(profileBtn));
  
  // Click profile button to open menu
  await profileBtn.click();
  await page.waitForTimeout(400);

  const menuInfo = await page.$eval('.sidebar-profile-menu', el => {
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      hidden: el.hidden,
      display: cs.display,
      position: cs.position,
      bottom: cs.bottom,
      top: cs.top,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    };
  });
  console.log('Menu info:', menuInfo);

  const btnInfo = await page.$eval('[data-profile-toggle]', el => {
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    };
  });
  console.log('Button info:', btnInfo);

  const screenshotPath = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679/sidebar_profile_current.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Saved screenshot to:', screenshotPath);

  await browser.close();
}

main().catch(console.error);
