import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  
  // Authenticate first
  await page.goto('http://127.0.0.1:4174/login');
  await page.waitForTimeout(500);
  const demoBtn = await page.$('.auth-demo');
  if (demoBtn) {
    await demoBtn.click();
    await page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(800);
  }

  console.log('[1] Navigating to /dashboard...');
  await page.goto('http://127.0.0.1:4174/dashboard');
  await page.waitForTimeout(800);
  
  const avatarLink = await page.$('.header-avatar-btn');
  console.log('Avatar link exists:', Boolean(avatarLink));
  const tagName = await page.$eval('.header-avatar-btn', el => el.tagName.toLowerCase());
  const href = await page.$eval('.header-avatar-btn', el => el.getAttribute('href'));
  const hasChevron = await page.$eval('.header-avatar-btn .avatar-chevron', () => true).catch(() => false);
  const menuExists = await page.$('.header-profile-menu').then(Boolean);
  
  console.log('Avatar link tag:', tagName);
  console.log('Avatar link href:', href);
  console.log('Has chevron inside button:', hasChevron);
  console.log('Header profile menu exists in DOM:', menuExists);

  console.log('[2] Clicking topbar avatar link...');
  await avatarLink.click();
  await page.waitForTimeout(600);

  const currentUrl = page.url();
  console.log('URL after click:', currentUrl);
  
  const profileHeroTitle = await page.$eval('.profile-hero-name', el => el.textContent.trim()).catch(() => null);
  console.log('Profile page hero title:', profileHeroTitle);

  const screenshotPath = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679/topbar_direct_profile_verified.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Saved screenshot to:', screenshotPath);

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
