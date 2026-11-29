/**
 * Track B world store — the SAME state shape as Track A's world-store, built on
 * real `zustand`. This is the documented store contract shared across tracks.
 */
import { create } from 'zustand';
import {
  getScenario, nextScenarioId, type DistrictManifest, type EntityId,
} from '@world-core';
import { TOMORROW_DISTRICT } from '@content/tomorrow-district';

export type AppPhase = 'cinematic' | 'transition' | 'exploring' | 'interior';

export interface Settings {
  quality: 'low' | 'medium' | 'high';
  reducedMotion: boolean;
  muted: boolean;
  invertY: boolean;
}

export interface WorldState {
  manifest: DistrictManifest;
  phase: AppPhase;
  scenarioId: EntityId;
  focusedInteractionPrompt: string | null;
  openStoryId: EntityId | null;
  mapOpen: boolean;
  devOpen: boolean;
  paused: boolean;
  insideBuildingId: EntityId | null;
  settings: Settings;
  diag: { fps: number; drawCalls: number; cameraPos: [number, number, number] };

  // actions
  enterWorld(): void;
  setPhase(p: AppPhase): void;
  setScenario(id: EntityId): void;
  toggleScenario(): void;
  openStory(id: EntityId): void;
  closeStory(): void;
  toggleMap(): void;
  toggleDev(): void;
  togglePause(): void;
  setFocusedPrompt(p: string | null): void;
  setInside(id: EntityId | null): void;
  setDiag(d: Partial<WorldState['diag']>): void;
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]): void;
}

export const useWorld = create<WorldState>((set, get) => ({
  manifest: TOMORROW_DISTRICT,
  phase: 'cinematic',
  scenarioId: TOMORROW_DISTRICT.defaultScenarioId,
  focusedInteractionPrompt: null,
  openStoryId: null,
  mapOpen: false,
  devOpen: false,
  paused: false,
  insideBuildingId: null,
  settings: { quality: 'high', reducedMotion: false, muted: false, invertY: false },
  diag: { fps: 0, drawCalls: 0, cameraPos: [0, 0, 0] },

  enterWorld: () => { if (get().phase === 'cinematic') set({ phase: 'transition' }); },
  setPhase: (p) => set({ phase: p }),
  setScenario: (id) => { getScenario(get().manifest, id); set({ scenarioId: id }); },
  toggleScenario: () => set({ scenarioId: nextScenarioId(get().manifest, get().scenarioId) }),
  openStory: (id) => set({ openStoryId: id }),
  closeStory: () => set({ openStoryId: null }),
  toggleMap: () => set((s) => ({ mapOpen: !s.mapOpen })),
  toggleDev: () => set((s) => ({ devOpen: !s.devOpen })),
  togglePause: () => set((s) => ({ paused: !s.paused })),
  setFocusedPrompt: (p) => { if (p !== get().focusedInteractionPrompt) set({ focusedInteractionPrompt: p }); },
  setInside: (id) => set({ insideBuildingId: id }),
  setDiag: (d) => set((s) => ({ diag: { ...s.diag, ...d } })),
  setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
}));
