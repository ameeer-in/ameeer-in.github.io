// Optional Playwright regression check against a running local preview.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = new URL('http://localhost:' + (process.env.PORT || 8000) + '/#arcade');

async function check(browser, width, height, touch) {
  const page = await browser.newPage({
    viewport: {width, height}, isMobile: touch, hasTouch: touch,
    colorScheme: touch ? 'dark' : 'light',
  });
  try {
    await page.route('**/*', route => new URL(route.request().url()).origin === url.origin
      ? route.continue() : route.fulfill({contentType: 'text/html', body: '<!doctype html>'}));
    await page.goto(url.href);
    const game = page.frameLocator('.console iframe');
    const start = game.locator('#start');
    const score = game.locator('#score');
    const fire = game.locator('[data-action=fire]');
    const select = () => touch ? start.tap() : start.click();
    await select();
    await page.locator('.console').scrollIntoViewIfNeeded();
    const box = await fire.boundingBox();
    const x = box.x + box.width/2, y = box.y + box.height/2;
    const session = await page.context().newCDPSession(page);

    // Hold a real input across a loss, then keep firing at its old position.
    if (touch) {
      await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]});
    } else {
      await page.keyboard.down('Space');
    }
    await game.locator('[data-action=fire].active').waitFor({timeout: 3000});
    await start.waitFor({state: 'visible', timeout: 40000});
    if (touch) {
      await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    } else {
      await page.keyboard.up('Space');
    }
    const result = await score.textContent();
    for (let i = 0; i < 12; i++) {
      if (touch) await page.touchscreen.tap(x, y);
      else await page.keyboard.press('Space');
    }
    assert(await start.isVisible());
    assert.equal(await start.textContent(), 'Play again');
    assert.equal(await score.textContent(), result);
    const button = await start.boundingBox();
    const canvas = await game.locator('canvas').boundingBox();
    const label = await score.boundingBox();
    assert(button.y >= label.y + label.height);
    assert(Math.abs(button.x + button.width/2 - canvas.x - canvas.width/2) < 2);
    await select();
    assert(await start.isHidden());
    assert.equal(await game.locator('#points').textContent(), '00000');
    if (touch) {
      await page.setViewportSize({width: height, height: width});
      await start.waitFor({state: 'visible', timeout: 3000});
      assert.equal(await start.textContent(), 'Resume');
      await page.waitForFunction(() => {
        const box = document.querySelector('.console iframe').getBoundingClientRect();
        return box.top >= 0 && box.bottom <= innerHeight;
      }, null, {timeout: 3000});
    }
    console.log(width + 'x' + height + ' - replay requires a deliberate selection');
  } finally {
    await page.close();
  }
}

async function main() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_PATH});
  try {
    await Promise.all([
      check(browser, 390, 844, true),
      check(browser, 844, 390, true),
      check(browser, 1440, 900, false),
    ]);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
