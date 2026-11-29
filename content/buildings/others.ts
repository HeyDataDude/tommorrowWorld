/**
 * The three other distinct building exteriors on Block 01.
 * Each owns its own data and 2050 override. They do not reference each other
 * or the café. Removing any one does not affect the rest (see Test D).
 *
 * Street runs along +X; south side is negative Z, north side positive Z.
 */
import type { BuildingDef } from '../../packages/world-core/src/index.js';

/** A tall residential/mixed block on the south side, west end. */
export const RESIDENTIAL_TOWER: BuildingDef = {
  id: 'building.residential-tower',
  name: 'Linden Residences',
  prefab: 'tower-slab',
  transform: { position: [-6, 0, -11], rotation: [0, 0, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [5, 11, 4.5] },
  materials: {
    facade: { color: '#b8b2a6', roughness: 0.85 },
    accent: { color: '#8f6b45', roughness: 0.6 },
    glass: { color: '#9fb6c4', roughness: 0.1, opacity: 0.6 },
  },
  storyId: undefined,
  overrides: [
    {
      scenarioId: 'scenario.2050',
      materials: {
        facade: { color: '#c7c9bd', roughness: 0.7 },
        accent: { color: '#5f8f5a' }, // greened balconies
        glass: { color: '#bfe0da', roughness: 0.06, opacity: 0.5, emissive: '#2a6b55', emissiveIntensity: 0.06 },
      },
    },
  ],
};

/** A mid-rise commercial building, north side west end. */
export const COMMERCIAL_BLOCK: BuildingDef = {
  id: 'building.commercial-block',
  name: 'Meridian Works',
  prefab: 'block-commercial',
  transform: { position: [-4, 0, 11], rotation: [0, 0, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [6, 7, 4.5] },
  materials: {
    facade: { color: '#9a9488', roughness: 0.8 },
    trim: { color: '#3a3a3a', roughness: 0.5 },
    glass: { color: '#8fb0c0', roughness: 0.12, opacity: 0.55 },
  },
  overrides: [
    {
      scenarioId: 'scenario.2050',
      materials: {
        facade: { color: '#adb6ad', roughness: 0.6, metalness: 0.15 },
        trim: { color: '#2a3f36' },
        glass: { color: '#cfeae2', roughness: 0.05, opacity: 0.45, emissive: '#53c9ff', emissiveIntensity: 0.1 },
      },
    },
  ],
};

/**
 * A low pavilion at the plaza end (east). In 2030 it is a kiosk/retail unit;
 * in 2050 it is REPLACED by a civic greenhouse pavilion (asset swap), proving
 * building replacement, not just material tweaks.
 */
export const PLAZA_PAVILION: BuildingDef = {
  id: 'building.plaza-pavilion',
  name: 'Block 01 Pavilion',
  prefab: 'pavilion-kiosk',
  transform: { position: [42, 0, 6], rotation: [0, -0.3, 0], scale: [1, 1, 1] },
  collider: { kind: 'box', half: [3.4, 2.6, 3 ] },
  materials: {
    facade: { color: '#c2b49a', roughness: 0.8 },
    roof: { color: '#7a5a3a', roughness: 0.7 },
    glass: { color: '#a6c2cf', roughness: 0.1, opacity: 0.6 },
  },
  overrides: [
    {
      scenarioId: 'scenario.2050',
      assetId: 'pavilion-greenhouse', // asset/prefab REPLACEMENT in 2050
      materials: {
        facade: { color: '#dfe6dc', roughness: 0.4, metalness: 0.2 },
        roof: { color: '#3f6b4a' },
        glass: { color: '#dcf2ec', roughness: 0.03, opacity: 0.35, emissive: '#7fe6c2', emissiveIntensity: 0.14 },
      },
    },
  ],
};

export const OTHER_BUILDINGS: BuildingDef[] = [
  RESIDENTIAL_TOWER,
  COMMERCIAL_BLOCK,
  PLAZA_PAVILION,
];
