/**
 * Street furniture, landscaping, vehicles, and plaza elements for Block 01.
 * Repeated props set `instanced: true` so renderers can batch them.
 * Street runs along +X from ~ -12 (west) to ~ +52 (plaza, east): ~120m walkable
 * once you include sidewalks and the plaza depth.
 */
import type { WorldObject } from '../packages/world-core/src/index.js';

const tree = (x: number, z: number, i: number): WorldObject => ({
  id: `prop.tree.${i}`,
  prefab: 'tree-broadleaf',
  transform: { position: [x, 0, z], rotation: [0, (i * 1.3) % Math.PI, 0], scale: [1, 1 + ((i % 3) * 0.08), 1] },
  collider: { kind: 'box', half: [0.35, 3, 0.35] },
  instanced: true,
  materials: { trunk: { color: '#5a4632' }, canopy: { color: '#5f7d44' } },
});

const lamp = (x: number, z: number, i: number): WorldObject => ({
  id: `prop.lamp.${i}`,
  prefab: 'street-lamp',
  transform: { position: [x, 0, z], rotation: [0, 0, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [0.18, 3.5, 0.18] },
  instanced: true,
  materials: { pole: { color: '#2d2f33' }, head: { color: '#ffe3ad', emissive: '#ffd27a', emissiveIntensity: 0.9 } },
});

const bollard = (x: number, z: number, i: number): WorldObject => ({
  id: `prop.bollard.${i}`,
  prefab: 'bollard',
  transform: { position: [x, 0, z], rotation: [0, 0, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [0.16, 0.5, 0.16] },
  instanced: true,
  materials: { body: { color: '#3a3c40', metalness: 0.4, roughness: 0.4 } },
});

const bench = (x: number, z: number, r: number, i: number): WorldObject => ({
  id: `prop.bench.${i}`,
  prefab: 'bench',
  transform: { position: [x, 0, z], rotation: [0, r, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [0.9, 0.45, 0.3] },
  instanced: true,
  materials: { slats: { color: '#8a6a44' }, frame: { color: '#2a2a2a' } },
});

export const STREET_PROPS: WorldObject[] = [
  // Tree rows along both sidewalks.
  ...[-8, 0, 8, 16, 24, 32].map((x, i) => tree(x, 5.5, i)),
  ...[-8, 0, 8, 16, 24, 32].map((x, i) => tree(x, -5.5, i + 10)),
  // Lamps, staggered.
  ...[-6, 6, 18, 30, 40].map((x, i) => lamp(x, 4.2, i)),
  ...[-2, 10, 22, 34, 44].map((x, i) => lamp(x, -4.2, i + 10)),
  // Bollards near the plaza transition.
  ...[36, 38, 40, 42, 44].map((x, i) => bollard(x, -3.4, i)),
  // Benches at the plaza.
  bench(45, 10, Math.PI, 0),
  bench(48, 4, -Math.PI / 2, 1),
  // Plaza monument (interactive discovery point).
  {
    id: 'prop.plaza-monument',
    prefab: 'monument',
    transform: { position: [47, 0, 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
    collider: { kind: 'box', half: [0.8, 2.2, 0.8] },
    interactionIds: ['interaction.plaza.monument'],
    materials: { stone: { color: '#9a958c', roughness: 0.8 }, light: { color: '#ffcf8f', emissive: '#ffb44f', emissiveIntensity: 0.7 } },
  },
  // Transit stop shelter (discovery point).
  {
    id: 'prop.transit-stop',
    prefab: 'transit-shelter',
    transform: { position: [8, 0, -4.6], rotation: [0, 0, 0], scale: [1, 1, 1] },
    collider: { kind: 'box', half: [1.8, 1.4, 0.6] },
    interactionIds: ['interaction.transit.info'],
    materials: { frame: { color: '#36383c', metalness: 0.5 }, canopy: { color: '#bcd2dd', opacity: 0.5, roughness: 0.1 } },
  },
  // A parked vehicle (2030) / autonomous shuttle (2050) — moving element.
  {
    id: 'prop.vehicle.shuttle',
    prefab: 'vehicle-car',
    transform: { position: [2, 0, -2.6], rotation: [0, 0, 0], scale: [1, 1, 1] },
    collider: { kind: 'box', half: [1.0, 0.7, 2.1] },
    materials: { body: { color: '#3b4a5a', metalness: 0.4, roughness: 0.3 }, glass: { color: '#1a2128', opacity: 0.7 } },
  },
];
