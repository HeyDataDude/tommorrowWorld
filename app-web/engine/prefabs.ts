/**
 * Prefab library: prefab key -> list of sub-parts, each with geometry and a
 * material "slot" name. Scenario material patches are keyed by slot, so e.g.
 * patching the café's "facade" slot recolors only facade parts.
 *
 * This is the asset REGISTRY for Track A. It is data-driven: the engine asks
 * for a prefab by key and gets parts back; it never special-cases the café.
 */
import { box, cylinder, roof, merge } from './geometry.js';

export interface PrefabPart {
  slot: string;
  vertices: Float32Array;
  /** Default material if the manifest does not patch this slot. */
  base: { color: string; roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number; opacity?: number };
}

export type PrefabFactory = () => PrefabPart[];

const registry = new Map<string, PrefabFactory>();
export function registerPrefab(key: string, factory: PrefabFactory): void {
  registry.set(key, factory);
}
export function hasPrefab(key: string): boolean { return registry.has(key); }
export function buildPrefab(key: string): PrefabPart[] {
  const f = registry.get(key);
  if (!f) throw new Error(`Unknown prefab "${key}". Registered: ${[...registry.keys()].join(', ')}`);
  return f();
}

// --- Buildings -------------------------------------------------------------

registerPrefab('cafe-shell', () => [
  { slot: 'facade', vertices: merge(box(4, 2.6, 3.4, 0, 2.6, 0)), base: { color: '#d9cfc0', roughness: 0.85 } },
  // glazed storefront facing the street (-z)
  { slot: 'glass', vertices: merge(box(3.2, 1.6, 0.08, 0, 1.7, -3.42)), base: { color: '#afc9d6', roughness: 0.08, opacity: 0.55 } },
  // door reveal
  { slot: 'trim', vertices: merge(box(1.1, 1.4, 0.2, 0, 1.4, -3.45)), base: { color: '#9a7b53', roughness: 0.6 } },
  // canopy
  { slot: 'trim', vertices: merge(box(4.2, 0.12, 1.1, 0, 3.4, -3.0)), base: { color: '#9a7b53', roughness: 0.6 } },
  { slot: 'facade', vertices: merge(roof(4.1, 3.5, 0.9, 5.2)), base: { color: '#b8ad9a', roughness: 0.9 } },
]);

registerPrefab('tower-slab', () => {
  const parts: PrefabPart[] = [
    { slot: 'facade', vertices: merge(box(5, 10.5, 4.5, 0, 10.5, 0)), base: { color: '#b8b2a6', roughness: 0.85 } },
  ];
  // window bands
  const bands: number[] = [];
  for (let y = 2; y < 20; y += 2.2) bands.push(...box(4.6, 0.7, 0.06, 0, y, 4.52));
  parts.push({ slot: 'glass', vertices: merge(bands), base: { color: '#9fb6c4', roughness: 0.1, opacity: 0.7 } });
  // base accent
  parts.push({ slot: 'accent', vertices: merge(box(5.1, 0.6, 4.6, 0, 0.6, 0)), base: { color: '#8f6b45', roughness: 0.6 } });
  return parts;
});

registerPrefab('block-commercial', () => {
  const parts: PrefabPart[] = [
    { slot: 'facade', vertices: merge(box(6, 6.5, 4.5, 0, 6.5, 0)), base: { color: '#9a9488', roughness: 0.8 } },
  ];
  const glass: number[] = [];
  for (let x = -4.5; x <= 4.5; x += 1.6) glass.push(...box(0.6, 5, 0.06, x, 6, -4.52));
  parts.push({ slot: 'glass', vertices: merge(glass), base: { color: '#8fb0c0', roughness: 0.12, opacity: 0.6 } });
  parts.push({ slot: 'trim', vertices: merge(box(6.1, 0.4, 4.6, 0, 13, 0)), base: { color: '#3a3a3a', roughness: 0.5 } });
  return parts;
});

registerPrefab('pavilion-kiosk', () => [
  { slot: 'facade', vertices: merge(box(3.2, 2.4, 2.8, 0, 2.4, 0)), base: { color: '#c2b49a', roughness: 0.8 } },
  { slot: 'glass', vertices: merge(box(2.6, 1.4, 0.06, 0, 1.6, -2.82)), base: { color: '#a6c2cf', roughness: 0.1, opacity: 0.6 } },
  { slot: 'roof', vertices: merge(box(3.6, 0.2, 3.2, 0, 4.9, 0)), base: { color: '#7a5a3a', roughness: 0.7 } },
]);

// The 2050 replacement: a lighter glazed greenhouse pavilion.
registerPrefab('pavilion-greenhouse', () => {
  const parts: PrefabPart[] = [
    { slot: 'facade', vertices: merge(box(3.2, 0.4, 2.8, 0, 0.4, 0)), base: { color: '#dfe6dc', roughness: 0.4, metalness: 0.2 } },
    { slot: 'glass', vertices: merge(box(3.0, 2.6, 2.6, 0, 3.0, 0)), base: { color: '#dcf2ec', roughness: 0.03, opacity: 0.35, emissive: '#7fe6c2', emissiveIntensity: 0.12 } },
    { slot: 'roof', vertices: merge(roof(3.3, 2.9, 1.2, 5.6)), base: { color: '#3f6b4a', roughness: 0.5 } },
  ];
  return parts;
});

// --- Interior objects ------------------------------------------------------

registerPrefab('cafe-counter', () => [
  { slot: 'body', vertices: merge(box(1.6, 0.55, 0.5, 0, 0.55, 0)), base: { color: '#3b3a37', roughness: 0.5 } },
  { slot: 'top', vertices: merge(box(1.7, 0.06, 0.6, 0, 1.12, 0)), base: { color: '#c9a36a', roughness: 0.35 } },
]);

registerPrefab('cafe-table', () => [
  { slot: 'legs', vertices: merge(cylinder(0.05, 0.72, 8, 0, 0, 0)), base: { color: '#2e2e2e', roughness: 0.4, metalness: 0.3 } },
  { slot: 'top', vertices: merge(cylinder(0.45, 0.05, 16, 0, 0.72, 0)), base: { color: '#b9a079', roughness: 0.4 } },
]);

registerPrefab('barista-human', () => [
  { slot: 'form', vertices: merge(box(0.28, 0.5, 0.18, 0, 1.3, 0)), base: { color: '#5a6b7a', roughness: 0.7 } },
  { slot: 'form', vertices: merge(cylinder(0.16, 0.26, 10, 0, 1.78, 0)), base: { color: '#c8a98a', roughness: 0.6 } },
  { slot: 'form', vertices: merge(box(0.3, 0.6, 0.22, 0, 0.6, 0)), base: { color: '#39434d', roughness: 0.7 } },
]);

registerPrefab('menu-chalkboard', () => [
  { slot: 'frame', vertices: merge(box(0.85, 0.62, 0.05, 0, 0, 0)), base: { color: '#7a5a34', roughness: 0.6 } },
  { slot: 'board', vertices: merge(box(0.78, 0.55, 0.06, 0, 0, 0.01)), base: { color: '#23262a', roughness: 0.9 } },
]);

registerPrefab('planter-tall', () => [
  { slot: 'pot', vertices: merge(cylinder(0.3, 0.6, 10, 0, 0, 0)), base: { color: '#8a8a86', roughness: 0.7 } },
  { slot: 'foliage', vertices: merge(box(0.4, 0.7, 0.4, 0, 1.0, 0)), base: { color: '#5f8a4a', roughness: 0.9 } },
]);

// --- Street furniture & landscaping ---------------------------------------

registerPrefab('tree-broadleaf', () => [
  { slot: 'trunk', vertices: merge(cylinder(0.18, 2.2, 8, 0, 0, 0)), base: { color: '#5a4632', roughness: 0.9 } },
  { slot: 'canopy', vertices: merge(box(1.3, 1.1, 1.3, 0, 3.0, 0), box(1.0, 0.9, 1.0, 0, 3.9, 0)), base: { color: '#5f7d44', roughness: 0.95 } },
]);

registerPrefab('street-lamp', () => [
  { slot: 'pole', vertices: merge(cylinder(0.08, 3.4, 8, 0, 0, 0)), base: { color: '#2d2f33', roughness: 0.5, metalness: 0.4 } },
  { slot: 'pole', vertices: merge(box(0.5, 0.06, 0.1, 0.25, 3.4, 0)), base: { color: '#2d2f33', roughness: 0.5 } },
  { slot: 'head', vertices: merge(box(0.22, 0.1, 0.22, 0.5, 3.36, 0)), base: { color: '#ffe3ad', emissive: '#ffd27a', emissiveIntensity: 0.9, roughness: 0.3 } },
]);

registerPrefab('bollard', () => [
  { slot: 'body', vertices: merge(cylinder(0.12, 0.9, 8, 0, 0, 0)), base: { color: '#3a3c40', metalness: 0.4, roughness: 0.4 } },
]);

registerPrefab('bench', () => [
  { slot: 'frame', vertices: merge(box(0.9, 0.04, 0.35, 0, 0.45, 0)), base: { color: '#2a2a2a', metalness: 0.4, roughness: 0.4 } },
  { slot: 'slats', vertices: merge(box(0.85, 0.05, 0.3, 0, 0.5, 0)), base: { color: '#8a6a44', roughness: 0.7 } },
  { slot: 'frame', vertices: merge(box(0.05, 0.25, 0.3, -0.8, 0.22, 0), box(0.05, 0.25, 0.3, 0.8, 0.22, 0)), base: { color: '#2a2a2a' } },
]);

registerPrefab('monument', () => [
  { slot: 'stone', vertices: merge(box(0.7, 2.0, 0.7, 0, 2.0, 0)), base: { color: '#9a958c', roughness: 0.8 } },
  { slot: 'light', vertices: merge(box(0.4, 0.3, 0.4, 0, 4.1, 0)), base: { color: '#ffcf8f', emissive: '#ffb44f', emissiveIntensity: 0.7, roughness: 0.3 } },
]);

registerPrefab('transit-shelter', () => [
  { slot: 'frame', vertices: merge(box(1.8, 0.06, 0.6, 0, 2.6, 0), box(0.05, 1.3, 0.05, -1.7, 1.3, 0), box(0.05, 1.3, 0.05, 1.7, 1.3, 0)), base: { color: '#36383c', metalness: 0.5, roughness: 0.4 } },
  { slot: 'canopy', vertices: merge(box(1.9, 0.05, 0.7, 0, 2.6, 0)), base: { color: '#bcd2dd', opacity: 0.5, roughness: 0.1 } },
  { slot: 'frame', vertices: merge(box(1.6, 0.4, 0.08, 0, 0.5, 0.25)), base: { color: '#2a2c30' } },
]);

registerPrefab('vehicle-car', () => [
  { slot: 'body', vertices: merge(box(0.95, 0.4, 2.0, 0, 0.5, 0), box(0.9, 0.35, 1.0, 0, 1.0, -0.1)), base: { color: '#3b4a5a', metalness: 0.4, roughness: 0.3 } },
  { slot: 'glass', vertices: merge(box(0.85, 0.3, 0.9, 0, 1.0, -0.1)), base: { color: '#1a2128', opacity: 0.7, roughness: 0.1 } },
  { slot: 'body', vertices: merge(cylinder(0.26, 0.2, 10, -0.8, 0, 0.7), cylinder(0.26, 0.2, 10, 0.6, 0, 0.7), cylinder(0.26, 0.2, 10, -0.8, 0, -0.7), cylinder(0.26, 0.2, 10, 0.6, 0, -0.7)), base: { color: '#15171a', roughness: 0.8 } },
]);

/** Café interior room shell: floor, three walls, ceiling (open toward -z street). */
registerPrefab('cafe-interior-shell', () => [
  { slot: 'floor', vertices: merge(box(3.8, 0.04, 3.2, 0, 0.02, 0.1)), base: { color: '#b9a98f', roughness: 0.9 } },
  { slot: 'wall', vertices: merge(box(3.8, 2.4, 0.1, 0, 2.4, 3.3)), base: { color: '#cdbfa8', roughness: 0.95 } }, // back (+z)
  { slot: 'wall', vertices: merge(box(0.1, 2.4, 3.3, -3.75, 2.4, 0)), base: { color: '#c3b59e', roughness: 0.95 } }, // left (-x)
  { slot: 'wall', vertices: merge(box(0.1, 2.4, 3.3, 3.75, 2.4, 0)), base: { color: '#c3b59e', roughness: 0.95 } }, // right (+x)
  { slot: 'ceiling', vertices: merge(box(3.9, 0.08, 3.4, 0, 4.78, 0)), base: { color: '#e6dcc9', roughness: 0.9 } },
  { slot: 'light', vertices: merge(box(1.2, 0.05, 1.2, 0, 4.7, 0.2)), base: { color: '#fff3dc', emissive: '#ffe6b8', emissiveIntensity: 1.6, roughness: 0.3 } },
]);

/** A large flat ground plane (street + sidewalks baked by color later). */
registerPrefab('ground', () => [
  { slot: 'ground', vertices: merge(box(80, 0.05, 40, 20, -0.05, 0)), base: { color: '#6b6256', roughness: 1.0 } },
]);

/** The road surface strip down the middle of the street. */
registerPrefab('road', () => [
  { slot: 'road', vertices: merge(box(40, 0.02, 3.4, 20, 0.01, 0)), base: { color: '#2f3134', roughness: 0.9 } },
]);

/** Sidewalk strips either side of the road. */
registerPrefab('sidewalk', () => [
  { slot: 'walk', vertices: merge(box(40, 0.08, 2.2, 20, 0.04, 5.6), box(40, 0.08, 2.2, 20, 0.04, -5.6)), base: { color: '#8c877c', roughness: 0.95 } },
]);

/** The plaza paving at the east end. */
registerPrefab('plaza', () => [
  { slot: 'plaza', vertices: merge(box(10, 0.06, 12, 46, 0.03, 2)), base: { color: '#9a948a', roughness: 0.9 } },
]);
