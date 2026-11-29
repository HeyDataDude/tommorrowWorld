/**
 * Timeline-state tests: prove the generic scenario resolver behaves correctly
 * and contains no hardcoded two-year assumption. Run: npm run test:timeline
 */
import {
  resolveBuilding, getScenario, orderedScenarios, nextScenarioId,
  type DistrictManifest, type ScenarioDef,
} from '../packages/world-core/src/index.js';
import { TOMORROW_DISTRICT } from '../content/tomorrow-district.js';
import { FUTURE_CAFE } from '../content/buildings/future-cafe.js';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean, detail = ''): void {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.error(`  ✗ ${name} ${detail}`); }
}

console.log('Timeline / scenario resolution');

// 1. Resolve café in 2030 vs 2050 yields different facade + story.
const c30 = resolveBuilding(FUTURE_CAFE, 'scenario.2030');
const c50 = resolveBuilding(FUTURE_CAFE, 'scenario.2050');
ok('café facade color differs by year', c30.materials.facade?.color !== c50.materials.facade?.color,
  `(${c30.materials.facade?.color} vs ${c50.materials.facade?.color})`);
ok('café story differs by year', c30.storyId === 'story.cafe.2030' && c50.storyId === 'story.cafe.2050');
ok('barista-bot material changes in 2050',
  c50.interiorObjects.find((o) => o.id === 'object.cafe.barista-bot')?.materials.form?.metalness === 0.7);

// 2. Building replacement: pavilion prefab swaps in 2050.
import('../content/buildings/others.js').then((m) => {
  const p30 = resolveBuilding(m.PLAZA_PAVILION, 'scenario.2030');
  const p50 = resolveBuilding(m.PLAZA_PAVILION, 'scenario.2050');
  ok('pavilion prefab is replaced in 2050', p30.prefab === 'pavilion-kiosk' && p50.prefab === 'pavilion-greenhouse');

  // 3. Generic: resolver works for an arbitrarily-registered 3rd year with NO
  //    code changes — proving no hardcoded "exactly two years".
  const future: ScenarioDef = {
    id: 'scenario.2075', year: 2075, label: '2075 · Test', tagline: 't',
    environment: { timeOfDay: 12, sunColor: '#ffffff', sunIntensity: 1, skyTop: '#223355',
      skyHorizon: '#ffddaa', groundColor: '#555555', fogColor: '#dddddd', fogDensity: 0.01, grade: 0.3 },
  };
  const synthetic: DistrictManifest = { ...TOMORROW_DISTRICT, scenarios: [...TOMORROW_DISTRICT.scenarios, future] };
  ok('arbitrary 3rd year resolves without errors', (() => {
    try { resolveBuilding(FUTURE_CAFE, 'scenario.2075'); getScenario(synthetic, 'scenario.2075'); return true; }
    catch { return false; }
  })());
  ok('ordered scenarios sort ascending by year',
    orderedScenarios(synthetic).map((s) => s.year).join(',') === '2030,2050,2075');
  ok('nextScenarioId cycles through all N years (not just 2)',
    nextScenarioId(synthetic, 'scenario.2050') === 'scenario.2075' &&
    nextScenarioId(synthetic, 'scenario.2075') === 'scenario.2030');

  // 4. Unknown scenario throws a readable error.
  ok('unknown scenario throws', (() => {
    try { getScenario(TOMORROW_DISTRICT, 'scenario.9999'); return false; } catch { return true; }
  })());

  console.log(`\nTimeline: ${pass} passed, ${fail} failed.`);
  if (fail > 0) process.exit(1);
});
