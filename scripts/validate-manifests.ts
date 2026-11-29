/**
 * Quality gate: validate every registered district manifest against the schema.
 * Exits non-zero on any issue. Run: npm run validate:manifests
 */
import { validateDistrict } from '../packages/world-core/src/index.js';
import { TOMORROW_DISTRICT } from '../content/tomorrow-district.js';

const manifests = [TOMORROW_DISTRICT];
let failures = 0;

for (const m of manifests) {
  const issues = validateDistrict(m);
  if (issues.length === 0) {
    console.log(`✓ ${m.id} — valid (${m.scenarios.length} scenarios, ${m.locations[0]?.buildings.length} buildings)`);
  } else {
    failures += issues.length;
    console.error(`✗ ${m.id} — ${issues.length} issue(s):`);
    for (const i of issues) console.error(`   • ${i.path}: ${i.message}`);
  }
}

if (failures > 0) { console.error(`\n${failures} manifest issue(s).`); process.exit(1); }
console.log('\nAll manifests valid.');
