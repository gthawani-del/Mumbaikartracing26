import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin = 'http://127.0.0.1:4173';
await mkdir('qa-artifacts', { recursive: true });
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
server.stdout.on('data', chunk => process.stdout.write(chunk));
server.stderr.on('data', chunk => process.stderr.write(chunk));

async function ready() {
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await fetch(origin)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error('Vite preview server did not become ready');
}

let browser;
let failures = 0;
async function test(name, device, run) {
  const context = await browser.newContext(device);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(45000);
  try {
    await run(page);
    assert.deepEqual(errors, [], 'Uncaught JavaScript errors');
    console.log('PASS', name);
  } catch (error) {
    failures++;
    console.error('FAIL', name, error);
  } finally {
    await page.screenshot({ path: 'qa-artifacts/' + name.replace(/[^a-z0-9]+/gi, '-') + '.png', fullPage: true, timeout: 15000 }).catch(e => console.warn('Screenshot unavailable:', e.message));
    await context.close();
  }
}
try {
  await ready();
  browser = await chromium.launch({ headless: true, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const devices = [
    ['desktop', { viewport: { width: 1440, height: 900 } }],
    ['touch-390', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ];
  for (const [label, device] of devices) {
    await test('lobby-' + label, device, async page => {
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
      await page.locator('#launch').waitFor();
      assert.match(await page.locator('#launch').getAttribute('href'), /marine-drive/);
      await page.locator('nav [data-race="kart"]').click();
      assert.equal(await page.locator('#launch').getAttribute('href'), '/sea-link-cinematic/');
      await page.locator('nav [data-race="auto"]').click();
      assert.match(await page.locator('#launch').getAttribute('href'), /marine-drive/);
      await page.locator('#load-status').waitFor();
    });
    await test('marine-' + label, device, async page => {
      await page.goto(origin + '/marine-drive.html', { waitUntil: 'domcontentloaded' });
      await page.locator('#start:not([disabled])').waitFor({ timeout: 55000 });
      await page.locator('#start').click();
      await page.locator('#hud').waitFor({ state: 'visible' });
      await page.locator('#game canvas').waitFor({ state: 'attached' });
      await page.locator('#pause').click();
      await page.locator('#overlay').waitFor({ state: 'visible' });
      await page.locator('#resume').click();
      await page.locator('#overlay').waitFor({ state: 'hidden' });
      if (device.hasTouch) await page.locator('[data-control="left"]').waitFor({ state: 'visible' });
    });
    await test('sea-link-' + label, device, async page => {
      await page.goto(origin + '/sea-link-cinematic/', { waitUntil: 'domcontentloaded' });
      await page.locator('#route-svg .race-route').waitFor({ state: 'attached' });
      await page.locator('#start-race').click();
      await page.locator('#review-dialog[open]').waitFor();
      await page.locator('#launch-race').click();
      await page.locator('#game-canvas canvas').waitFor({ state: 'attached', timeout: 55000 });
      await page.locator('#game-view').waitFor({ state: 'visible' });
      if (device.hasTouch) await page.locator('[data-control="accelerate"]').waitFor({ state: 'visible' });
      await page.locator('#pause-race').click();
      await page.locator('#pause-overlay').waitFor({ state: 'visible' });
      await page.locator('#resume-race').click();
      await page.locator('#pause-overlay').waitFor({ state: 'hidden' });
    });
  }
} catch (fatal) {
  console.error('FATAL browser QA error:', fatal);
  failures++;
} finally {
  await browser?.close().catch(error => console.warn('Browser shutdown:', error.message));
  server.kill('SIGTERM');
}
// npm preview can leave a child process holding stdout open; exit after all screenshots have been saved.
process.exit(failures ? 1 : 0);
