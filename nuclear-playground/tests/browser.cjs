// Optional integration checks. Run with Playwright installed and set CHROMIUM_PATH
// when using a system Chromium. No server, external requests or saved game required.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const bundle = require('../build.cjs');

const url = 'https://playground.test/';
const step = (page, frames = 1) => page.evaluate(n => window.advanceFrames(n), frames);

async function openGame(browser, html, width, height, touch) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, offline: true
  });
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', err => errors.push(err.stack || err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.route('**/*', route => {
    const path = route.request().url();
    if (path === url) return route.fulfill({ contentType: 'text/html', body: html });
    if (path === url + 'favicon.ico') return route.fulfill({ status: 204 });
    errors.push('Unexpected resource ' + path);
    return route.abort();
  });
  // Advance the shipped game loop five physics steps at a time. Keep all input,
  // canvas geometry, browser storage and modal behavior in the real browser.
  await page.addInitScript(() => {
    let time = 0, handle = 0, callbacks = new Map();
    performance.now = () => time;
    window.requestAnimationFrame = cb => {
      callbacks.set(++handle, cb);
      return handle;
    };
    window.cancelAnimationFrame = key => callbacks.delete(key);
    window.advanceFrames = count => {
      while (count-- > 0) {
        time += 83.34;
        const frame = callbacks;
        callbacks = new Map();
        for (const cb of frame.values()) cb(time);
      }
    };
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await step(page);
  assert.deepEqual(errors, []);
  const tools = page.locator('#tools button');
  const maps = page.locator('#mapList button');
  const canvas = page.locator('#city');
  const press = key => page.keyboard.press(key);
  const point = (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  async function click(target) {
    const button = typeof target === 'string' ? page.locator(target) : target;
    assert(await button.isEnabled(), 'Disabled ' + button);
    const b = await button.boundingBox();
    assert(b && b.width > 0 && b.height > 0, 'Not visible ' + button);
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    assert(x > 0 && x < width && y > 0 && y < height, 'Off screen ' + button);
    assert(await button.evaluate((el, [x,y]) => el.contains(document.elementFromPoint(x,y)), [x,y]),
      'Covered ' + button);
    await point(x,y);
  }
  // The initial camera centers on x=340 in the starting and empty maps.
  // The viewport can crop sky or add headroom. Coordinates are bottom-aligned.
  async function aim(x = 280, y = 260) {
    const [a,b] = await canvas.evaluate((el, [x,y]) => {
      const r = el.getBoundingClientRect();
      const left = Math.max(0, Math.round(340 - el.width / 2));
      return [r.left + r.width * (x-left) / el.width, r.bottom - r.height * (384-y) / el.height];
    }, [x,y]);
    assert(a >= 0 && b >= 0 && a < width && b < height);
    await point(a,b);
  }
  async function damage(expected, label) {
    const [money, percent] = await page.evaluate(() =>
      ['cost', 'percent'].map(id => document.getElementById(id).textContent.trim()));
    assert.match(money, /^\$[\d,.]+[KM]?$/i, label);
    assert.match(percent, /^\d+%$/, label);
    const cost = parseFloat(money.slice(1).replaceAll(',', '')), pct = parseInt(percent, 10);
    assert(expected ? cost > 0 && pct > 0 && pct <= 100 : cost === 0 && pct === 0,
      label + ' showed ' + money + ' / ' + percent);
    return [money, percent];
  }
  async function choose(index, name) {
    await click('#map');
    assert(await page.locator('#places').isVisible());
    assert.equal(await maps.count(), 4);
    await click(maps.nth(index));
    assert.equal(await page.locator('#mapName').textContent(), name);
    assert(await page.locator('#places').isHidden());
  }

  try {
    assert.equal(await tools.count(), 6);
    const allReachable = await tools.evaluateAll(list => list.every(button => {
      const box = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }));
    assert(allReachable, 'Tool grid clipped or covered at ' + width + 'x' + height);
    await damage(false, 'New city');
    assert(await page.locator('#replay').isDisabled());
    await click('#help');
    assert(await page.locator('#guide').isVisible());
    await click('#guide .close');
    assert(await page.locator('#guide').isHidden());

    for (let i = 0; i < (touch ? 1 : 6); i++) {
      await click('#resetGame');
      await step(page);
      await damage(false, 'Reset');
      await click(tools.nth(i));
      assert.equal(await tools.nth(i).getAttribute('aria-pressed'), 'true');
      await aim();
      await step(page, 30);
      const tool = await tools.nth(i).getAttribute('aria-label');
      const result = await damage(true, tool);
      assert(await page.locator('#replay').isEnabled());
      if (i === 0) {
        await click('#pauseGame');
        await step(page);
        assert.match(await page.locator('#status').innerText(), /pause/i);
        await step(page, 16);
        assert.deepEqual(await damage(true, 'Paused'), result);
        await click('#pauseGame');
        await step(page);
        assert(await page.locator('#status').isHidden(), 'Resume left the game paused');
        await click('#replay');
        await step(page);
        assert.match(await page.locator('#status').innerText(), /replaying/i);
        await step(page, 29);
        assert.deepEqual(await damage(true, 'Replay'), result);
        await click('#replay');
        assert.equal(await page.locator('#replay span').innerText(), 'Replay');
      }
    }

    await click('#resetGame');
    await step(page);
    await damage(false, 'Final reset');
    assert(await page.locator('#replay').isDisabled());
    const rate = await page.locator('#rate').innerText();
    await click('#rate');
    assert.notEqual(await page.locator('#rate').innerText(), rate);
    if (!touch) {
      await press('b');
      assert.equal(await page.locator('#build').getAttribute('aria-pressed'), 'true');
      await press('d');
      await press('2');
      assert.equal(await tools.nth(1).getAttribute('aria-pressed'), 'true');
      await canvas.focus();
      await press('ArrowLeft');
      await press('Enter');
      await step(page, 48);
      await damage(true, 'Keyboard');
      await press('r');
      await step(page);
      await damage(false, 'Keyboard reset');
      await choose(1, 'Port Azure');
      await choose(2, 'Neon Heights');
    }

    // Empty Shore has no building here. Damage after rebuilding demonstrates
    // that the placed structure survived the reset and is destructible.
    await choose(3, 'Empty Shore');
    await click('#build');
    await click(tools.first());
    await aim(280, 160);
    if (!touch) {
      await page.reload();
      await step(page);
      assert.equal(await page.locator('#mapName').textContent(), 'Empty Shore');
    }
    await click('#resetGame');
    await click('#destroy');
    await click(tools.first());
    await aim();
    await step(page, 24);
    await damage(true, 'Player building');
    assert.deepEqual(errors, []);
    console.log(width + 'x' + height + (touch ? ' touch' : ' desktop') + ' passed');
  } finally {
    await page.close();
  }
}

async function run() {
  const html = bundle();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    await openGame(browser, html, 1280, 760, false);
    await openGame(browser, html, 844, 390, true);
    await openGame(browser, html, 390, 844, true);
  } finally {
    await browser.close();
  }
}
run().catch(err => { console.error(err); process.exitCode=1; });
