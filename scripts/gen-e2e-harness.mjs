// Generates a Playwright harness that loads the app (via in-memory routes) and
// then drives the full interaction flow (Test E), capturing state at each step.
// Output: /projects/sandbox/.kiro/artifacts/screenshots/e2e-harness.js
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const ROOT = '/projects/sandbox/tommorrowWorld/app-web';
const OUTDIR = '/projects/sandbox/.kiro/artifacts/screenshots';
const OUT = join(OUTDIR, 'e2e-harness.js');

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml',
};

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = await walk(ROOT);
const map = {};
for (const f of files) {
  if (extname(f) === '.map') continue;
  if ((await stat(f)).size > 2_000_000) continue;
  const rel = '/' + relative(ROOT, f).split('\\').join('/');
  map[rel] = { type: TYPES[extname(f)] ?? 'application/octet-stream', text: await readFile(f, 'utf8') };
}

const harness = `async (page) => {
  const MAP = ${JSON.stringify(map)};
  const results = [];
  await page.route('**/*', async (route) => {
    const raw = route.request().url();
    const m = raw.match(/^https?:\\/\\/[^/]+(\\/[^?#]*)/);
    let p = decodeURIComponent(m ? m[1] : '/');
    if (p === '/') p = '/index.html';
    const entry = MAP[p];
    if (!entry) { await route.fulfill({ status: 404, body: 'nf:' + p }); return; }
    await route.fulfill({ status: 200, headers: { 'content-type': entry.type }, body: entry.text });
  });

  await page.goto('http://tw.local/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!(window).__tw, null, { timeout: 5000 });
  await page.waitForTimeout(800);

  const snap = async (name, file) => {
    const st = await page.evaluate(() => (window).__tw.getState());
    results.push({ step: name, phase: st.phase, scenario: st.scenarioId, inside: st.insideBuildingId, story: st.openStoryId, fps: st.diag.fps, draws: st.diag.drawCalls, assets: st.diag.loadedAssets, cam: st.diag.cameraPos, prompt: st.focusedInteractionPrompt });
    if (file) await page.screenshot({ path: '${OUTDIR}/' + file, type: 'png', scale: 'css' });
  };

  const tw = () => (window).__tw;
  await snap('cinematic', '01-cinematic.png');

  // 1) ENTER THE WORLD -> transition -> first person
  await page.evaluate(() => (window).__tw.enterWorld());
  await page.waitForTimeout(2200);
  await snap('after-enter', '02-first-person.png');

  // 2) Walk down the street via REAL key input (proves WASD + collisions).
  await page.evaluate(async () => {
    const press = (t, k) => window.dispatchEvent(new KeyboardEvent(t, { key: k }));
    press('keydown', 'w');
    await new Promise(r => setTimeout(r, 1800));
    press('keyup', 'w');
  });
  await page.waitForTimeout(300);
  await snap('walked', '03-walked-street.png');

  // 3) Change year 2030 -> 2050 mid-street (same location visibly transforms).
  const camBefore = await page.evaluate(() => (window).__tw.getState().diag.cameraPos);
  await page.evaluate(() => (window).__tw.setScenario('scenario.2050'));
  await page.waitForTimeout(1300);
  const camAfter = await page.evaluate(() => (window).__tw.getState().diag.cameraPos);
  results.push({ step: 'position-preserved-across-year', before: camBefore, after: camAfter });
  await snap('year-2050', '04-year-2050.png');

  // back to 2030 to confirm reversibility
  await page.evaluate(() => (window).__tw.setScenario('scenario.2030'));
  await page.waitForTimeout(1200);
  await snap('year-2030-again', '05-year-2030-again.png');

  // 4) Approach the café door, verify prompt, ENTER. Door hotspot is at
  //    [18,1.2,5.6] radius 2.6; stand at z=4.2 (~1.4m away).
  await page.evaluate(() => (window).__tw.teleport(18, 4.2, 0));
  await page.waitForTimeout(300);
  const doorPrompt = await page.evaluate(() => (window).__tw.focusedPrompt());
  results.push({ step: 'cafe-door-prompt', prompt: doorPrompt });
  await snap('at-door', '06-cafe-door.png');

  await page.evaluate(() => (window).__tw.interactNow());
  await page.waitForTimeout(600);
  await snap('inside-cafe', '07-inside-cafe.png');

  // 5) Examine the barista -> opens a story panel. Hotspot [19.8,1.2,9.4] r1.9;
  //    stand just in front at (19.4, 8.6) which is clear of colliders.
  await page.evaluate(() => (window).__tw.teleport(19.4, 8.6, 0));
  await page.waitForTimeout(300);
  const baristaPrompt = await page.evaluate(() => (window).__tw.focusedPrompt());
  results.push({ step: 'barista-prompt', prompt: baristaPrompt, cam: await page.evaluate(() => (window).__tw.getState().diag.cameraPos) });
  await page.evaluate(() => (window).__tw.interactNow());
  await page.waitForTimeout(500);
  await snap('story-open', '08-story-panel.png');
  const storyOpen = await page.evaluate(() => (window).__tw.getState().openStoryId);
  results.push({ step: 'story-open-id', story: storyOpen });
  await page.evaluate(() => (window).__tw.closeStory());
  await page.waitForTimeout(300);

  // 6) Switch year INSIDE the café (interior transforms).
  await page.evaluate(() => (window).__tw.setScenario('scenario.2050'));
  await page.waitForTimeout(1300);
  await snap('inside-2050', '09-inside-2050.png');

  // 7) Exit back to the street. Exit hotspot at [18,1.2,5.6] r2.4; stand there.
  await page.evaluate(() => (window).__tw.teleport(18, 6.4, 0));
  await page.waitForTimeout(300);
  const exitPrompt = await page.evaluate(() => (window).__tw.focusedPrompt());
  results.push({ step: 'exit-prompt', prompt: exitPrompt });
  await page.evaluate(() => (window).__tw.interactNow());
  await page.waitForTimeout(600);
  await snap('exited', '10-exited.png');

  // 8) Open the map and dev panel for UI screenshots.
  await page.evaluate(() => (window).__tw.getState());
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '\`' }))); // dev panel
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }))); // map
  await page.waitForTimeout(400);
  await snap('ui-overlays', '11-ui-map-dev.png');

  return JSON.stringify(results, null, 2);
}`;

await mkdir(OUTDIR, { recursive: true });
await writeFile(OUT, harness);
console.log('Wrote', OUT, '(', Object.keys(map).length, 'files )');
