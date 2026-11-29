/**
 * The world runtime store (Track A). Mirrors the zustand store shape used by
 * Track B so both tracks share one documented state contract. Presentation
 * (UI) subscribes; it never mutates engine internals directly.
 */
import { createStore, type Store, type EntityId } from '../../packages/world-core/src/index.js';

export type AppPhase = 'cinematic' | 'transition' | 'exploring' | 'interior';

export interface Diagnostics {
  fps: number;
  drawCalls: number;
  loadedAssets: number;
  cameraPos: [number, number, number];
  sceneState: 'idle' | 'loading' | 'ready';
  lastError: string | null;
}

export interface Settings {
  quality: 'low' | 'medium' | 'high';
  reducedMotion: boolean;
  muted: boolean;
  invertY: boolean;
}

export interface WorldState {
  phase: AppPhase;
  districtId: EntityId;
  scenarioId: EntityId;
  focusedInteractionPrompt: string | null;
  openStoryId: EntityId | null;
  mapOpen: boolean;
  devOpen: boolean;
  paused: boolean;
  insideBuildingId: EntityId | null;
  settings: Settings;
  diag: Diagnostics;
}

export function createWorldStore(initial: Pick<WorldState, 'districtId' | 'scenarioId'>): Store<WorldState> {
  return createStore<WorldState>({
    phase: 'cinematic',
    districtId: initial.districtId,
    scenarioId: initial.scenarioId,
    focusedInteractionPrompt: null,
    openStoryId: null,
    mapOpen: false,
    devOpen: false,
    paused: false,
    insideBuildingId: null,
    settings: { quality: 'high', reducedMotion: false, muted: false, invertY: false },
    diag: {
      fps: 0, drawCalls: 0, loadedAssets: 0, cameraPos: [0, 0, 0],
      sceneState: 'idle', lastError: null,
    },
  });
}
