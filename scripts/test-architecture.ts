/**
 * Architecture isolation tests A–D (Part 11). These prove the modular contracts
 * actually work — not merely that folders look organized. Test E (browser
 * interactions) lives in scripts/e2e.ts.
 *
 * Run: npm run test:arch
 */
import {
  DistrictRegistry, resolveBuilding, validateDistrict,
  type DistrictManifest, type BuildingDef,
} from '../packages/world-core/src/index.js';
import { TOMORROW_DISTRICT } from '../content/tomorrow-district.js';
import { FUTURE_CAFE } from '../content/buildings/future-cafe.js';
import { RESIDENTIAL_TOWER, COMMERCIAL_BLOCK, PLAZA_PAVILION } from '../content/buildings/others.js';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean, detail = ''): void {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.error(`  ✗ ${name} ${detail}`); }
}

// ---------------------------------------------------------------------------
console.log('\nTEST A — change café 2050 property; others + movement untouched');
// Snapshot resolved state of unrelated buildings BEFORE mutating the café.
const towerBefore = JSON.stringify(resolveBuilding(RESIDENTIAL_TOWER, 'scenario.2050'));
const commercialBefore = JSON.stringify(resolveBuilding(COMMERCIAL_BLOCK, 'scenario.2050'));
const cafe2030Before = JSON.stringify(resolveBuilding(FUTURE_CAFE, 'scenario.2030'));

// Mutate ONLY the café's 2050 override (as an editor would when changing one
// visual property of the 2050 café).
const cafeClone: BuildingDef = structuredClone(FUTURE_CAFE);
const ov2050 = cafeClone.overrides!.find((o) => o.scenarioId === 'scenario.2050')!;
ov2050.materials!.facade!.color = '#112233'; // a new, obviously different color

const cafe2050After = resolveBuilding(cafeClone, 'scenario.2050');
ok('café 2050 facade reflects the change', cafe2050After.materials.facade?.color === '#112233');
ok('café 2030 is unchanged by a 2050-only edit', JSON.stringify(resolveBuilding(cafeClone, 'scenario.2030')) === cafe2030Before);
ok('residential tower unaffected', JSON.stringify(resolveBuilding(RESIDENTIAL_TOWER, 'scenario.2050')) === towerBefore);
ok('commercial block unaffected', JSON.stringify(resolveBuilding(COMMERCIAL_BLOCK, 'scenario.2050')) === commercialBefore);
// Movement system = collision + controller; they depend only on colliders,
// which are untouched by a material edit.
ok('café collider (movement input) unchanged by a material edit',
  JSON.stringify(cafeClone.collider) === JSON.stringify(FUTURE_CAFE.collider));

// ---------------------------------------------------------------------------
console.log('\nTEST B — register a new timeline entry; engine unchanged');
// A new year is pure data. The resolver + UI consume it with no engine edits.
const withNewYear: DistrictManifest = {
  ...TOMORROW_DISTRICT,
  scenarios: [
    ...TOMORROW_DISTRICT.scenarios,
    {
      id: 'scenario.2040', year: 2040, label: '2040 · Mid Transition', tagline: 'between',
      environment: { timeOfDay: 17.8, sunColor: '#ffd9a0', sunIntensity: 1.1, skyTop: '#275080',
        skyHorizon: '#ffd09a', groundColor: '#625a4e', fogColor: '#e4c59c', fogDensity: 0.014, grade: 0.38 },
    },
  ],
};
ok('new district (with 2040) validates', validateDistrict(withNewYear).length === 0);
ok('café resolves in the brand-new 2040 year', (() => {
  try { resolveBuilding(FUTURE_CAFE, 'scenario.2040'); return true; } catch { return false; }
})());
// Café has no explicit 2040 override -> falls back to base state gracefully.
const cafe2040 = resolveBuilding(FUTURE_CAFE, 'scenario.2040');
ok('café in 2040 falls back to base facade (no override needed)', cafe2040.materials.facade?.color === FUTURE_CAFE.materials!.facade!.color);

// ---------------------------------------------------------------------------
console.log('\nTEST C — add a new location/district manifest; loads via same infra');
const annexDistrict: DistrictManifest = {
  id: 'district.annex-test',
  name: 'Annex (test)',
  summary: 'A second district proving the registry needs no engine edits.',
  defaultScenarioId: 'scenario.2030',
  scenarios: TOMORROW_DISTRICT.scenarios,
  locations: [{
    id: 'location.annex', name: 'Annex Yard',
    spawn: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    buildings: [{ ...structuredClone(PLAZA_PAVILION), id: 'building.annex-pavilion' }],
    props: [],
  }],
  interactions: [],
  stories: [],
};
const registry = new DistrictRegistry();
registry.register(TOMORROW_DISTRICT);
registry.register(annexDistrict);
ok('registry holds both districts', registry.ids().length === 2 && registry.has('district.annex-test'));
ok('annex district is retrievable and valid', validateDistrict(registry.get('district.annex-test')).length === 0);
ok('duplicate registration is rejected', (() => {
  try { registry.register(TOMORROW_DISTRICT); return false; } catch { return true; }
})());

// ---------------------------------------------------------------------------
console.log('\nTEST D — remove/disable an optional content module; rest works');
// Simulate disabling the "others" module: build a district with ONLY the café.
const cafeOnly: DistrictManifest = structuredClone(TOMORROW_DISTRICT);
cafeOnly.locations[0].buildings = cafeOnly.locations[0].buildings.filter((b) => b.id === 'building.future-cafe');
ok('district with the café alone still validates', validateDistrict(cafeOnly).length === 0);
ok('café still resolves with others removed', (() => {
  try { resolveBuilding(cafeOnly.locations[0].buildings[0], 'scenario.2050'); return true; } catch { return false; }
})());
// Conversely, removing the café leaves the others working.
const noCafe: DistrictManifest = structuredClone(TOMORROW_DISTRICT);
noCafe.locations[0].buildings = noCafe.locations[0].buildings.filter((b) => b.id !== 'building.future-cafe');
// Remove café-owned interactions so referential integrity holds (they live in
// the café module; removing the module removes them too).
noCafe.interactions = noCafe.interactions.filter((i) => !i.id.startsWith('interaction.cafe.'));
ok('district without the café still validates', validateDistrict(noCafe).length === 0);

console.log(`\nArchitecture A–D: ${pass} passed, ${fail} failed.`);
if (fail > 0) process.exit(1);
