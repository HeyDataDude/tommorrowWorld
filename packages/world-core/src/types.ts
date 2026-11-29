/**
 * Tomorrow World — core domain types.
 *
 * Framework-agnostic. MUST NOT import React, Three.js, or any renderer.
 * These types model the content graph:
 *
 *   WORLD → DISTRICTS → LOCATIONS → BUILDINGS → { INTERIORS, OBJECTS,
 *            INTERACTIONS, STORIES, SCENARIO OVERRIDES }
 *
 * The timeline is generic: a world declares an ordered list of scenarios
 * (years). There is deliberately NO hardcoded assumption of exactly two years.
 */

export type Vec3 = readonly [number, number, number];
export type Euler = readonly [number, number, number];

/** A stable, namespaced identifier, e.g. "building.future-cafe". */
export type EntityId = string;

/** A hex color string, e.g. "#c8b89a". */
export type ColorHex = string;

// ---------------------------------------------------------------------------
// Scenarios (the generic timeline layer)
// ---------------------------------------------------------------------------

/**
 * A scenario is one registerable point on the timeline (a "year").
 * Adding 2040/2060/2100 means adding a ScenarioDef — no engine edits.
 */
export interface ScenarioDef {
  id: EntityId; // e.g. "scenario.2030"
  year: number; // e.g. 2030
  label: string; // e.g. "2030 · Early Transition"
  /** Short editorial subtitle shown in the timeline UI. */
  tagline: string;
  /** Environment mood for this scenario (sky/lighting/atmosphere). */
  environment: EnvironmentSettings;
  /** Optional ambient audio id for this scenario. */
  ambientAudioId?: EntityId;
}

export interface EnvironmentSettings {
  /** Approx. time of day 0..24, drives sun angle. */
  timeOfDay: number;
  /** Primary sun/light color. */
  sunColor: ColorHex;
  sunIntensity: number;
  /** Ambient/hemisphere sky color. */
  skyTop: ColorHex;
  skyHorizon: ColorHex;
  /** Ground/bounce color. */
  groundColor: ColorHex;
  /** Fog color + density (density 0 disables fog). */
  fogColor: ColorHex;
  fogDensity: number;
  /** Subtle post intensity 0..1 (tone/vignette only — never used to mask design). */
  grade: number;
}

// ---------------------------------------------------------------------------
// Scenario overrides — the declarative transformation layer
// ---------------------------------------------------------------------------

/**
 * A declarative patch applied to a building (or its parts) for a given scenario.
 * Keep this DECLARATIVE. No scattered year-conditionals in render code.
 */
export interface ScenarioOverride {
  scenarioId: EntityId;
  /** Hide the whole building/part in this scenario. */
  hidden?: boolean;
  /** Swap the asset/prefab used for this building in this scenario. */
  assetId?: EntityId;
  /** Material tweaks keyed by material slot name. */
  materials?: Record<string, MaterialPatch>;
  /** Transform override (replaces base transform if present). */
  transform?: Partial<Transform>;
  /** Per-object overrides keyed by object id. */
  objects?: Record<EntityId, ObjectOverride>;
  /** Interaction ids to disable in this scenario. */
  disableInteractions?: EntityId[];
  /** Story id to use for this building in this scenario (overrides base). */
  storyId?: EntityId;
}

export interface MaterialPatch {
  color?: ColorHex;
  emissive?: ColorHex;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  opacity?: number;
}

export interface ObjectOverride {
  hidden?: boolean;
  transform?: Partial<Transform>;
  materials?: Record<string, MaterialPatch>;
}

export interface Transform {
  position: Vec3;
  rotation: Euler;
  scale: Vec3;
}

// ---------------------------------------------------------------------------
// Buildings, objects, interiors
// ---------------------------------------------------------------------------

export type ColliderShape =
  | { kind: 'box'; half: Vec3 }
  | { kind: 'none' };

export interface WorldObject {
  id: EntityId;
  /** Prefab/asset key the renderer knows how to draw. */
  prefab: string;
  transform: Transform;
  collider?: ColliderShape;
  /** Interactions attached to this object. */
  interactionIds?: EntityId[];
  /** Default material patches (per slot). */
  materials?: Record<string, MaterialPatch>;
  /** Marks this object as instanced with others sharing the same prefab. */
  instanced?: boolean;
}

export interface InteriorDef {
  id: EntityId;
  /** Objects present inside the building interior. */
  objects: WorldObject[];
  /** Interior lighting tint, defaults to scenario environment if omitted. */
  tint?: ColorHex;
}

export interface BuildingDef {
  id: EntityId;
  name: string;
  /** Prefab/asset key for the exterior shell. */
  prefab: string;
  transform: Transform;
  collider?: ColliderShape;
  /** Base (scenario-independent) material patches. */
  materials?: Record<string, MaterialPatch>;
  /** Whether the visitor can enter this building. */
  enterable?: boolean;
  /** Door trigger volume (world space) if enterable. */
  door?: { position: Vec3; half: Vec3; interiorSpawn: Vec3 };
  interior?: InteriorDef;
  objects?: WorldObject[];
  interactionIds?: EntityId[];
  storyId?: EntityId;
  /** Declarative per-scenario overrides. */
  overrides?: ScenarioOverride[];
}

// ---------------------------------------------------------------------------
// Interactions & stories
// ---------------------------------------------------------------------------

export type InteractionKind = 'inspect' | 'enter' | 'exit' | 'story' | 'custom';

export interface InteractionDef {
  id: EntityId;
  kind: InteractionKind;
  /** Short verb shown in the prompt, e.g. "Examine", "Enter". */
  prompt: string;
  /** World position of the interaction hotspot. */
  position: Vec3;
  /** Activation radius in meters. */
  radius: number;
  /** Optional story opened on activation. */
  storyId?: EntityId;
  /** Optional opaque payload for custom handlers. */
  payload?: Record<string, unknown>;
}

export interface StoryCard {
  heading: string;
  body: string;
}

export interface StoryDef {
  id: EntityId;
  title: string;
  /** Editorial eyebrow label, e.g. "FIELD NOTE · 2050". */
  eyebrow?: string;
  cards: StoryCard[];
}

// ---------------------------------------------------------------------------
// Locations, districts, world
// ---------------------------------------------------------------------------

export interface LocationDef {
  id: EntityId;
  name: string;
  /** Spawn point for first-person entry into this location. */
  spawn: Transform;
  buildings: BuildingDef[];
  /** Props (trees, benches, lamps, bollards, vehicles) in this location. */
  props?: WorldObject[];
}

export interface DistrictManifest {
  id: EntityId;
  name: string;
  /** Human-readable summary for the map / dev panel. */
  summary: string;
  /** Default scenario id to start in. */
  defaultScenarioId: EntityId;
  /** Ordered list of scenarios available in this district. */
  scenarios: ScenarioDef[];
  locations: LocationDef[];
  interactions: InteractionDef[];
  stories: StoryDef[];
  /** Asset ids this district expects the registry to provide. */
  assets?: EntityId[];
}

export interface WorldManifest {
  id: EntityId;
  name: string;
  tagline: string;
  districtIds: EntityId[];
}
