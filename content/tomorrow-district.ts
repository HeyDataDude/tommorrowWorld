/**
 * Tomorrow District — Block 01 manifest assembly.
 *
 * This file COMPOSES independently-authored modules (café, other buildings,
 * props, stories, scenarios) into one validated DistrictManifest. Adding a
 * building = importing its module and adding it to a location's `buildings`
 * array. Nothing else changes.
 */
import type {
  DistrictManifest,
  InteractionDef,
  LocationDef,
} from '../packages/world-core/src/index.js';
import { assertValidDistrict } from '../packages/world-core/src/index.js';

import { TOMORROW_SCENARIOS } from './scenarios.js';
import { STORIES } from './stories.js';
import { FUTURE_CAFE, CAFE_INTERACTIONS } from './buildings/future-cafe.js';
import { OTHER_BUILDINGS } from './buildings/others.js';
import { STREET_PROPS } from './props.js';

const PLAZA_INTERACTIONS: InteractionDef[] = [
  {
    id: 'interaction.plaza.monument',
    kind: 'story',
    prompt: 'Read the transition marker',
    position: [47, 1.4, 2],
    radius: 2.4,
    storyId: 'story.plaza-monument',
  },
  {
    id: 'interaction.transit.info',
    kind: 'story',
    prompt: 'Read: Street & Transit',
    position: [8, 1.4, -4.6],
    radius: 2.4,
    storyId: 'story.transit-stop',
  },
];

const BLOCK_01: LocationDef = {
  id: 'location.block-01',
  name: 'Block 01 — Main Street & Plaza',
  spawn: { position: [-10, 0, 0], rotation: [0, Math.PI / 2, 0], scale: [1, 1, 1] },
  buildings: [FUTURE_CAFE, ...OTHER_BUILDINGS],
  props: STREET_PROPS,
};

export const TOMORROW_DISTRICT: DistrictManifest = assertValidDistrict({
  id: 'district.tomorrow-01',
  name: 'Tomorrow District — Block 01',
  summary:
    'A single, richly detailed future street with a plaza, four facades, and one ' +
    'enterable café. The same ground, imagined across registered years.',
  defaultScenarioId: 'scenario.2030',
  scenarios: TOMORROW_SCENARIOS,
  locations: [BLOCK_01],
  interactions: [...CAFE_INTERACTIONS, ...PLAZA_INTERACTIONS],
  stories: STORIES,
  assets: [
    'cafe-shell', 'cafe-counter', 'cafe-table', 'barista-human', 'menu-chalkboard',
    'planter-tall', 'tower-slab', 'block-commercial', 'pavilion-kiosk',
    'pavilion-greenhouse', 'tree-broadleaf', 'street-lamp', 'bollard', 'bench',
    'monument', 'transit-shelter', 'vehicle-car',
  ],
});
