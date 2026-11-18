import { chromium } from '../.agents/skills/stageshow/node_modules/playwright-core/index.mjs';
import path from 'node:path';
import assert from 'node:assert';

const outDir = 'C:/Users/avina/.gemini/antigravity/brain/e08a52dd-648e-4776-95d0-ddb2433ae679';

async function main() {
  console.log('=== VERIFYING SIDEBAR PROFILE CARD & UPWARD POPOVER REDESIGN ===');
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

    // 2. Set user identity to matching screenshot: TESTING USERMUI & pillking421@gmail.com
    await page.goto('http://127.0.0.1:4174/dashboard');
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      if (window.state?.dashboard?.account) {
        window.state.dashboard.account.displayName = 'TESTING USERMUI';
        window.state.dashboard.account.email = 'pillking421@gmail.com';
      }
      if (typeof window.render === 'function') window.render();
    });
    await page.waitForTimeout(400);

    // 3. Inspect Profile Card Trigger button
    console.log('\n[2] Checking Profile Card Trigger Button...');
    const triggerMetrics = await page.$eval('[data-profile-toggle]', el => {
      const rect = el.getBoundingClientRect();
      const avatar = el.querySelector('.profile-avatar');
      const dot = el.querySelector('.profile-status-dot');
      const chevron = el.querySelector('.profile-chevron-svg');
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        hasAvatar: Boolean(avatar),
        hasDot: Boolean(dot),
        hasChevron: Boolean(chevron),
        ariaExpanded: el.getAttribute('aria-expanded'),
        ariaHaspopup: el.getAttribute('aria-haspopup'),
        ariaControls: el.getAttribute('aria-controls')
      };
    });
    console.log('  ✓ Trigger Metrics:', triggerMetrics);
    assert.ok(triggerMetrics.height >= 40, 'Trigger button must be at least 40px tall');
    assert.ok(triggerMetrics.hasAvatar, 'Trigger must have avatar');
    assert.ok(triggerMetrics.hasDot, 'Trigger must have status dot');
    assert.equal(triggerMetrics.ariaExpanded, 'false');
    assert.equal(triggerMetrics.ariaHaspopup, 'menu');
    assert.equal(triggerMetrics.ariaControls, 'sidebar-profile-menu');

    // 4. Open Popover Menu
    console.log('\n[3] Clicking Trigger to open Upward Popover...');
    await page.click('[data-profile-toggle]');
    await page.waitForTimeout(400);

    const menuState = await page.$eval('.sidebar-profile-menu', el => {
      const rect = el.getBoundingClientRect();
      const identity = el.querySelector('.sidebar-profile-identity');
      const identityRect = identity?.getBoundingClientRect();
      const badge = el.querySelector('.profile-identity-badge');
      const badgeRect = badge?.getBoundingClientRect();
      const name = el.querySelector('.profile-identity-name');
      const nameRect = name?.getBoundingClientRect();
      const links = Array.from(el.querySelectorAll('.profile-menu-link')).map(l => ({
        text: l.textContent.trim(),
        hasIcon: Boolean(l.querySelector('.profile-menu-icon svg')),
        isDanger: l.classList.contains('is-danger')
      }));
      return {
        hidden: el.hidden,
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        clientHeight: el.clientHeight,
        scrollHeight: el.scrollHeight,
        hasHorizontalScroll: el.scrollWidth > el.clientWidth,
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        identity: {
          clientWidth: identity?.clientWidth,
          scrollWidth: identity?.scrollWidth,
          rect: identityRect ? { x: identityRect.x, y: identityRect.y, width: identityRect.width, right: identityRect.right } : null
        },
        badge: {
          text: badge?.textContent.trim(),
          rect: badgeRect ? { x: badgeRect.x, y: badgeRect.y, width: badgeRect.width, right: badgeRect.right } : null
        },
        name: {
          text: name?.textContent.trim(),
          rect: nameRect ? { x: nameRect.x, y: nameRect.y, width: nameRect.width, right: nameRect.right } : null
        },
        identityBadge: identity?.querySelector('.profile-identity-badge')?.textContent.trim(),
        identityEmail: identity?.querySelector('.profile-identity-email')?.textContent.trim(),
        links
      };
    });

    const btnRect = await page.$eval('[data-profile-toggle]', el => el.getBoundingClientRect());
    console.log('  ✓ Popover rect:', menuState.rect);
    console.log('  ✓ Button rect:', btnRect);
    console.log('  ✓ ClientWidth vs ScrollWidth:', menuState.clientWidth, 'vs', menuState.scrollWidth);
    console.log('  ✓ hasHorizontalScroll:', menuState.hasHorizontalScroll);
    console.log('  ✓ Identity Badge Text:', menuState.identityBadge);
    console.log('  ✓ Badge Right Edge vs Identity Right Edge:', menuState.badge.rect?.right, 'vs', menuState.identity.rect?.right);
    console.log('  ✓ Identity Email:', menuState.identityEmail);
    console.log('  ✓ Menu items count:', menuState.links.length);
    console.log('  ✓ Menu items:', menuState.links.map(l => l.text));

    // CRITICAL ASSERTIONS FOR USER ISSUE & ITEM REMOVAL
    assert.equal(menuState.hasHorizontalScroll, false, 'Menu MUST have ZERO horizontal scroll');
    assert.equal(menuState.scrollWidth, menuState.clientWidth, 'Menu scrollWidth must match clientWidth');
    assert.ok(menuState.badge.rect.right <= menuState.identity.rect.right + 1, 'Badge must NOT overflow or clip on right edge');
    assert.equal(menuState.identityBadge, 'Free Plan', 'Badge text must be full Free Plan without truncation');

    // Verify upward direction: menu top must be ABOVE the button top
    assert.ok(menuState.rect.y < btnRect.y, 'Popover MUST open UPWARD above the profile button');
    assert.equal(menuState.hidden, false, 'Menu must be visible');
    assert.equal(menuState.links.length, 3, 'Must have exactly 3 menu items: My Profile, Settings & Pace, Sign out');
    assert.deepEqual(menuState.links.map(l => l.text), ['My Profile', 'Settings & Pace', 'Sign out']);
    for (const link of menuState.links) {
      assert.ok(link.hasIcon, `Menu item "${link.text}" must have an icon`);
    }

    // Capture Light Mode Screenshots
    const lightScreenshot = path.join(outDir, 'sidebar_profile_upward_light.png');
    await page.screenshot({ path: lightScreenshot });
    console.log(`  ✓ Saved light mode screenshot: ${lightScreenshot}`);

    const detailedScreenshot = path.join(outDir, 'sidebar_profile_detailed_verified.png');
    await page.screenshot({ path: detailedScreenshot });
    console.log(`  ✓ Saved detailed verified screenshot: ${detailedScreenshot}`);

    // 5. Test Dark Mode
    console.log('\n[4] Verifying Dark Mode Appearance...');
    await page.evaluate(() => {
      localStorage.setItem('courseit-local-theme', 'dark');
      document.documentElement.dataset.theme = 'dark';
    });
    await page.waitForTimeout(400);

    const darkScreenshot = path.join(outDir, 'sidebar_profile_upward_dark.png');
    await page.screenshot({ path: darkScreenshot });
    console.log(`  ✓ Saved dark mode screenshot: ${darkScreenshot}`);

    // 6. Test Escape Key and Focus Restoration
    console.log('\n[5] Testing Escape Key & Focus Return...');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    const isClosed = await page.$eval('.sidebar-profile-menu', el => el.hidden);
    const activeElementTag = await page.evaluate(() => document.activeElement?.getAttribute('data-profile-toggle'));
    console.log('  ✓ Menu hidden after Escape:', isClosed);
    console.log('  ✓ Active element has data-profile-toggle:', Boolean(activeElementTag !== null));
    assert.ok(isClosed, 'Menu must close on Escape');
    assert.ok(activeElementTag !== null, 'Focus must return to trigger button');

    // 7. Test Collapsed Rail Mode
    console.log('\n[6] Testing Collapsed Rail Mode (Horizontal Popover)...');
    await page.keyboard.press('Control+b');
    await page.waitForTimeout(400);

    const isCollapsed = await page.$eval('#workspace-shell', el => el.classList.contains('is-collapsed'));
    console.log('  ✓ Workspace collapsed:', isCollapsed);
    assert.ok(isCollapsed, 'Sidebar must be collapsed');

    await page.click('[data-profile-toggle]');
    await page.waitForTimeout(400);

    const collapsedMenuState = await page.$eval('.sidebar-profile-menu', el => {
      const rect = el.getBoundingClientRect();
      return {
        hidden: el.hidden,
        x: rect.x,
        y: rect.y,
        width: rect.width
      };
    });
    const collapsedBtnRect = await page.$eval('[data-profile-toggle]', el => el.getBoundingClientRect());
    console.log('  ✓ Collapsed Popover X:', collapsedMenuState.x);
    console.log('  ✓ Collapsed Button Right edge:', collapsedBtnRect.right);
    assert.ok(collapsedMenuState.x >= collapsedBtnRect.right, 'Collapsed popover must open to the RIGHT of the rail');

    const collapsedScreenshot = path.join(outDir, 'sidebar_profile_collapsed_rail.png');
    await page.screenshot({ path: collapsedScreenshot });
    console.log(`  ✓ Saved collapsed rail screenshot: ${collapsedScreenshot}`);

    console.log('\n======================================================');
    console.log('ALL SIDEBAR PROFILE & POPOVER VERIFICATIONS PASSED!');
    console.log('======================================================');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error('[FATAL ERROR]', err);
  process.exit(1);
});
