# World Content Guide

How to extend Tomorrow World without touching the rendering engine. Everything
here is **data**: validated manifests consumed by both renderers.

All content lives in `content/` and is typed by `packages/world-core`. After any
change, run `npm run validate:manifests` — invalid content fails loudly.

---

## 1. Add a building

Buildings own their data, assets, interactions, stories, and per-year overrides.
A new building does not require editing other buildings or the engine.

**Step 1 — create the module** `content/buildings/my-building.ts`:

```ts
import type { BuildingDef, InteractionDef } from '../../packages/world-core/src/index.js';

const POS: [number, number, number] = [30, 0, -11];

export const MY_BUILDING_INTERACTIONS: InteractionDef[] = [
  { id: 'interaction.my.story', kind: 'story', prompt: 'Read: My Building',
    position: [POS[0], 1.4, POS[2] - 4], radius: 2.2, storyId: 'story.my-building' },
];

export const MY_BUILDING: BuildingDef = {
  id: 'building.my-building',
  name: 'My Building',
  prefab: 'block-commercial',               // reuse a prefab, or register a new one
  transform: { position: POS, rotation: [0, 0, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [5, 7, 4.5] },
  materials: { facade: { color: '#b0a894' } },
  storyId: 'story.my-building',
  interactionIds: ['interaction.my.story'],
  overrides: [
    { scenarioId: 'scenario.2050', materials: { facade: { color: '#c7d0c2' } } },
  ],
};
```

**Step 2 — register a prefab** (only if you need new geometry) in
`app-web/engine/prefabs.ts` (Track A) with `registerPrefab('my-prefab', () => [...])`,
or author a GLB + `<Gltf>` in Track B. Return parts with named material `slot`s so
scenario material patches apply per slot.

**Step 3 — add a story** in `content/stories.ts` (`id: 'story.my-building'`).

**Step 4 — compose** it into the district in `content/tomorrow-district.ts`:

```ts
import { MY_BUILDING, MY_BUILDING_INTERACTIONS } from './buildings/my-building.js';
// …inside the location:
buildings: [FUTURE_CAFE, ...OTHER_BUILDINGS, MY_BUILDING],
// …inside the manifest:
interactions: [...CAFE_INTERACTIONS, ...PLAZA_INTERACTIONS, ...MY_BUILDING_INTERACTIONS],
```

That's it. `npm run validate:manifests && npm run build:web`.

### Make a building enterable

Add `enterable: true`, a `door` (`position`, `half`, `interiorSpawn`), an
`interior` with `objects`, and `enter`/`exit` interactions in the building's
`interactionIds`. The reusable interaction system routes enter/exit automatically
(see `FUTURE_CAFE` for the full pattern). No café-specific code exists in the
engine — the café is just the first building that uses these contracts.

---

## 2. Change a scenario (edit one year)

Scenario transformations are declarative overrides on a building. To change the
2050 café facade color, edit only the café's 2050 override:

```ts
// content/buildings/future-cafe.ts
overrides: [
  { scenarioId: 'scenario.2050', materials: { facade: { color: '#e7e1d2' } } },
]
```

Override capabilities (all optional, all declarative):
`hidden`, `assetId` (prefab replacement), `materials` (per slot), `transform`,
`objects` (per-object overrides), `disableInteractions`, `storyId`.

A year with **no** override for a building falls back to the building's base
state automatically (proven by Test B). Never scatter `if (year === 2050)`
conditionals in render code.

---

## 3. Register a new future year

Add one `ScenarioDef` in `content/scenarios.ts` and include it in the district:

```ts
export const SCENARIO_2075: ScenarioDef = {
  id: 'scenario.2075', year: 2075, label: '2075 · Deep Transition',
  tagline: 'A longer horizon.',
  environment: { timeOfDay: 18, sunColor: '#ffe0b0', sunIntensity: 1.0,
    skyTop: '#16324f', skyHorizon: '#ffd8a8', groundColor: '#55604f',
    fogColor: '#d8e0d0', fogDensity: 0.011, grade: 0.4 },
};
export const TOMORROW_SCENARIOS = [SCENARIO_2030, SCENARIO_2050, SCENARIO_2075];
```

The timeline UI, the year-cycle hotkey (`T`), and the resolver all pick it up
with **no engine changes** (proven by Test B and `test:timeline`). Optionally add
`overrides` for `scenario.2075` to any building you want to look different then.

---

## 4. Register a new district

Create a validated manifest and register it:

```ts
import { DistrictRegistry, assertValidDistrict } from '../packages/world-core/src/index.js';
import { TOMORROW_DISTRICT } from './tomorrow-district.js';

export const MY_DISTRICT = assertValidDistrict({
  id: 'district.my-district', name: 'My District', summary: '…',
  defaultScenarioId: 'scenario.2030',
  scenarios: TOMORROW_SCENARIOS,                // reuse or define your own
  locations: [ /* LocationDef with spawn + buildings + props */ ],
  interactions: [ /* … */ ], stories: [ /* … */ ],
});

const registry = new DistrictRegistry();
registry.register(TOMORROW_DISTRICT).register(MY_DISTRICT);
```

The engine loads whatever the registry holds; it hardcodes no district list
(proven by Test C). Point `TomorrowApp` at `registry.get('district.my-district')`
to boot into it.

---

## Validation & IDs

- Every entity needs a stable, namespaced id (`building.*`, `scenario.*`,
  `interaction.*`, `story.*`, `object.*`, `prop.*`).
- `assertValidDistrict` / `validateDistrict` check required fields, id uniqueness,
  vec3 shapes, hex colors, and referential integrity (overrides/interactions/
  stories/default-scenario must point at ids that exist).
- CI-style gate: `npm run verify` runs typecheck, boundaries, build, manifest
  validation, timeline tests, and architecture tests together.
