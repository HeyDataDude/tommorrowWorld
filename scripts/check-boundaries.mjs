// Module-boundary check (zero deps). Enforces the architecture's hard rules:
//  - world-core must not import React, Three.js, any renderer, or the DOM-ish UI.
//  - content/ must not import a renderer or UI.
//  - UI must not import the collision/controller internals directly (it talks
//    to the engine via the app's public API).
// Run: npm run check:boundaries
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = process.cwd();

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (e.name.endsWith('.ts')) out.push(p);
  }
  return out;
}

function importsOf(src) {
  const re = /import\s+[^'"]*['"]([^'"]+)['"]/g;
  const out = [];
  let m;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}

const rules = [
  {
    name: 'world-core is framework-agnostic',
    dir: join(ROOT, 'packages/world-core/src'),
    forbid: [/react/i, /three/i, /\/engine\//, /\/ui\//, /\.\.\/\.\.\/app-web/],
  },
  {
    name: 'content imports no renderer or UI',
    dir: join(ROOT, 'content'),
    forbid: [/react/i, /three/i, /\/engine\//, /\/ui\//, /app-web\/(engine|ui)/],
  },
  {
    name: 'UI does not reach into engine internals (collision/controller/scene/gl)',
    dir: join(ROOT, 'app-web/ui'),
    forbid: [/engine\/(collision|controller|scene|gl|input|camera)\b/],
  },
];

let violations = 0;
for (const rule of rules) {
  const files = await walk(rule.dir).catch(() => []);
  for (const f of files) {
    const src = await readFile(f, 'utf8');
    for (const imp of importsOf(src)) {
      for (const bad of rule.forbid) {
        if (bad.test(imp)) {
          violations++;
          console.error(`✗ [${rule.name}] ${f.replace(ROOT + '/', '')} imports "${imp}"`);
        }
      }
    }
  }
}

// Guard against a God-file: no single engine file over 400 lines.
const engineFiles = await walk(join(ROOT, 'app-web/engine')).catch(() => []);
for (const f of engineFiles) {
  const lines = (await readFile(f, 'utf8')).split('\n').length;
  if (lines > 400) { violations++; console.error(`✗ [no god-file] ${f.replace(ROOT + '/', '')} has ${lines} lines (>400)`); }
}

if (violations > 0) { console.error(`\n${violations} boundary violation(s).`); process.exit(1); }
console.log('✓ Module boundaries respected; no god-files.');
