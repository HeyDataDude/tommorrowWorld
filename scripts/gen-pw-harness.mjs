// Generates a Playwright code snippet that serves app-web entirely from an
// in-memory route map (base64), so the Playwright browser can load the app
// without any reachable HTTP server or filesystem access in its VM.
// Output: dist-node/pw-harness.js  (a single `async (page) => {...}` function)
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const ROOT = '/projects/sandbox/tommorrowWorld/app-web';
const OUT = '/projects/sandbox/.kiro/artifacts/screenshots/pw-harness.js';

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.map': 'application/json', '.svg': 'image/svg+xml',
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
  if ((await stat(f)).size > 2_000_000) continue;
  const ext = extname(f);
  if (ext === '.map') continue; // skip sourcemaps for size
  const rel = '/' + relative(ROOT, f).split('\\').join('/');
  map[rel] = {
    type: TYPES[ext] ?? 'application/octet-stream',
    text: await readFile(f, 'utf8'),
  };
}

const harness = `async (page) => {
  const MAP = ${JSON.stringify(map)};
  await page.route('**/*', async (route) => {
    const raw = route.request().url();
    const m = raw.match(/^https?:\\/\\/[^/]+(\\/[^?#]*)/);
    let p = decodeURIComponent(m ? m[1] : '/');
    if (p === '/') p = '/index.html';
    const entry = MAP[p];
    if (!entry) { await route.fulfill({ status: 404, body: 'not found: ' + p }); return; }
    await route.fulfill({ status: 200, headers: { 'content-type': entry.type }, body: entry.text });
  });
  await page.goto('http://tw.local/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  return 'loaded ' + Object.keys(MAP).length + ' files';
}`;

await mkdir('/projects/sandbox/.kiro/artifacts/screenshots', { recursive: true });
await writeFile(OUT, harness);
console.log('Wrote', OUT, '(', Object.keys(map).length, 'files )');
