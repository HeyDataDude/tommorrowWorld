/**
 * Generic scenario (timeline) resolution.
 *
 * This is the heart of the time-travel system. It is deliberately generic:
 * it knows nothing about 2030 or 2050 specifically. Given a building and a
 * scenario id, it folds the building's declarative overrides into a single
 * resolved render state. Renderers consume ONLY the resolved state and never
 * branch on specific years.
 *
 * Add a new year by registering a ScenarioDef + (optionally) overrides. No
 * change to this file or to any renderer is required.
 */

import type {
  BuildingDef,
  DistrictManifest,
  EntityId,
  MaterialPatch,
  ScenarioDef,
  ScenarioOverride,
  Transform,
  WorldObject,
} from './types.js';

export interface ResolvedObject {
  id: EntityId;
  prefab: string;
  transform: Transform;
  collider: WorldObject['collider'];
  materials: Record<string, MaterialPatch>;
  interactionIds: EntityId[];
  instanced: boolean;
  hidden: boolean;
}

export interface ResolvedBuilding {
  id: EntityId;
  name: string;
  prefab: string;
  transform: Transform;
  collider: BuildingDef['collider'];
  materials: Record<string, MaterialPatch>;
  enterable: boolean;
  door: BuildingDef['door'];
  hidden: boolean;
  storyId?: EntityId;
  interactionIds: EntityId[];
  disabledInteractionIds: Set<EntityId>;
  objects: ResolvedObject[];
  interiorObjects: ResolvedObject[];
}

function mergeMaterials(
  base: Record<string, MaterialPatch> | undefined,
  patch: Record<string, MaterialPatch> | undefined,
): Record<string, MaterialPatch> {
  const out: Record<string, MaterialPatch> = {};
  for (const [slot, m] of Object.entries(base ?? {})) out[slot] = { ...m };
  for (const [slot, m] of Object.entries(patch ?? {})) out[slot] = { ...out[slot], ...m };
  return out;
}

function mergeTransform(base: Transform, patch: Partial<Transform> | undefined): Transform {
  if (!patch) return base;
  return {
    position: patch.position ?? base.position,
    rotation: patch.rotation ?? base.rotation,
    scale: patch.scale ?? base.scale,
  };
}

function resolveObject(
  o: WorldObject,
  override: ScenarioOverride | undefined,
): ResolvedObject {
  const ov = override?.objects?.[o.id];
  return {
    id: o.id,
    prefab: o.prefab,
    transform: mergeTransform(o.transform, ov?.transform),
    collider: o.collider,
    materials: mergeMaterials(o.materials, ov?.materials),
    interactionIds: o.interactionIds ?? [],
    instanced: Boolean(o.instanced),
    hidden: Boolean(ov?.hidden),
  };
}

/**
 * Fold a building's base definition + the active scenario's override into one
 * resolved, renderer-ready state. Pure function — no side effects, no globals.
 */
export function resolveBuilding(
  building: BuildingDef,
  scenarioId: EntityId,
): ResolvedBuilding {
  const override = (building.overrides ?? []).find((o) => o.scenarioId === scenarioId);

  const disabled = new Set<EntityId>(override?.disableInteractions ?? []);

  return {
    id: building.id,
    name: building.name,
    prefab: override?.assetId ?? building.prefab,
    transform: mergeTransform(building.transform, override?.transform),
    collider: building.collider,
    materials: mergeMaterials(building.materials, override?.materials),
    enterable: Boolean(building.enterable),
    door: building.door,
    hidden: Boolean(override?.hidden),
    storyId: override?.storyId ?? building.storyId,
    interactionIds: building.interactionIds ?? [],
    disabledInteractionIds: disabled,
    objects: (building.objects ?? []).map((o) => resolveObject(o, override)),
    interiorObjects: (building.interior?.objects ?? []).map((o) => resolveObject(o, override)),
  };
}

export function getScenario(
  manifest: DistrictManifest,
  scenarioId: EntityId,
): ScenarioDef {
  const s = manifest.scenarios.find((x) => x.id === scenarioId);
  if (!s) {
    throw new Error(
      `Scenario "${scenarioId}" is not registered in district "${manifest.id}". ` +
        `Known: ${manifest.scenarios.map((x) => x.id).join(', ')}`,
    );
  }
  return s;
}

/** Ordered scenario list (by year ascending) for timeline UIs. */
export function orderedScenarios(manifest: DistrictManifest): ScenarioDef[] {
  return [...manifest.scenarios].sort((a, b) => a.year - b.year);
}

/** The next scenario after the current one, wrapping around. For a "toggle". */
export function nextScenarioId(manifest: DistrictManifest, currentId: EntityId): EntityId {
  const ordered = orderedScenarios(manifest);
  const idx = ordered.findIndex((s) => s.id === currentId);
  if (idx === -1) return ordered[0]?.id ?? currentId;
  return ordered[(idx + 1) % ordered.length].id;
}
