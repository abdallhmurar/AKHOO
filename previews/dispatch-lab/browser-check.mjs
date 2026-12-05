// Run with the local server started. Uses the repository's Playwright dev dependency.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const baseURL = 'http://127.0.0.1:4192';
const screenshotDir = new URL('../../test-results/dispatch-lab/', import.meta.url);
await mkdir(screenshotDir, { recursive: true });
for (const [name, engine, viewport, touch] of [
  ['desktop', chromium, { width: 1440, height: 1100 }, false],
  ['android-size', chromium, { width: 393, height: 851 }, true],
  ['iphone-size', webkit, { width: 375, height: 812 }, true],
  ['small-phone', chromium, { width: 320, height: 740 }, true],
]) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: touch ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    const failures = [];
    const requests = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
    page.on('request', request => requests.push(request.url()));
    page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
    await page.goto(baseURL);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('#smart-count').textContent(), '3 من 3');
    assert.equal(await page.locator('#baseline-count').textContent(), '2 من 3');
    assert.ok((await page.locator('#request-detail').textContent()).includes('بنرشّح ليان للفزعة'));
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(noOverflow, `${name} should fit viewport`);
    await page.screenshot({ path: new URL(`${name}.png`, screenshotDir).pathname.replace(/^\/(.:\/)/, '$1'), fullPage: true });
    await page.locator('#request-tabs [data-request="r2"]').click();
    await page.locator('#decline').click();
    assert.equal(await page.locator('#smart-count').textContent(), '2 من 3');
    assert.ok((await page.locator('#request-detail').textContent()).includes('اعتذر عن هالطلب'));
    await page.locator('#expand').click();
    await page.locator('#expand').click();
    assert.equal(await page.locator('#radius-value').textContent(), '5 كم');
    assert.equal(await page.locator('#smart-count').textContent(), '3 من 3');
    assert.ok((await page.locator('#request-detail').textContent()).includes('بنرشّح رامي للفزعة'));
    await page.locator('#reset').click();
    await page.getByRole('switch', { name: 'توفّر ليان' }).click();
    assert.equal(await page.locator('#smart-count').textContent(), '2 من 3');
    await page.locator('#scenario').selectOption('empty');
    assert.equal(await page.locator('#smart-count').textContent(), '0 من 3');
    assert.ok((await page.locator('#request-detail').textContent()).includes('لسه ما لقينا حدا'));
    await page.locator('#scenario').selectOption('single');
    assert.equal(await page.locator('#smart-count').textContent(), '1 من 1');
    assert.equal(await page.locator('#request-tabs button').count(), 1);
    await page.locator('#reset').click();
    await page.locator('#run').click();
    assert.equal(await page.locator('#connections path').count(), 3);
    await page.locator('#map.replay').waitFor();
    await page.locator('#map:not(.replay)').waitFor();
    await page.locator('#map').screenshot({ path: new URL(`${name}-map.png`, screenshotDir).pathname.replace(/^\/(.:\/)/, '$1') });
    assert.ok(requests.every(url => url.startsWith(baseURL + '/')), 'No external requests permitted');
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    assert.deepEqual(failures, []);
    console.log(`${name}: initial comparison, refusal, expansion, availability, empty, single, reset, replay, layout and network isolation passed`);
    await context.close();
  } finally { await browser.close(); }
}

const headers = await fetch(baseURL).then(r => r.headers);
assert.ok(headers.get('content-security-policy').includes("connect-src 'none'"));
for (const path of ['/package.json', '/.env', '/server.mjs', '/..%2f..%2f.env']) {
  assert.equal((await fetch(baseURL + path)).status, 404);
}
assert.equal((await fetch(baseURL, { method: 'POST', body: '{}' })).status, 405);
console.log('Server: private files inaccessible, write methods denied, network blocked by CSP');
