/**
 * Scenario (timeline) definitions for Tomorrow District.
 *
 * These are DATA. Registering a new year (2040, 2060, 2100) means adding an
 * entry here (plus optional building overrides). No engine code changes.
 */
import type { ScenarioDef } from '../packages/world-core/src/index.js';

export const SCENARIO_2030: ScenarioDef = {
  id: 'scenario.2030',
  year: 2030,
  label: '2030 · Early Transition',
  tagline: 'The street as it begins to change — familiar, warming toward what comes next.',
  ambientAudioId: 'audio.ambient.2030',
  environment: {
    timeOfDay: 17.5, // golden hour
    sunColor: '#ffd9a0',
    sunIntensity: 1.15,
    skyTop: '#2f5a86',
    skyHorizon: '#f6c98f',
    groundColor: '#6b6256',
    fogColor: '#e9c79b',
    fogDensity: 0.016,
    grade: 0.35,
  },
};

export const SCENARIO_2050: ScenarioDef = {
  id: 'scenario.2050',
  year: 2050,
  label: '2050 · Quiet Systems',
  tagline: 'Two decades on — greener, calmer, more autonomous. The same ground, re-imagined.',
  ambientAudioId: 'audio.ambient.2050',
  environment: {
    timeOfDay: 18.2,
    sunColor: '#ffe9c2',
    sunIntensity: 1.05,
    skyTop: '#1f4a74',
    skyHorizon: '#ffdcae',
    groundColor: '#5f6b58',
    fogColor: '#dfe6d6',
    fogDensity: 0.012,
    grade: 0.42,
  },
};

export const TOMORROW_SCENARIOS: ScenarioDef[] = [SCENARIO_2030, SCENARIO_2050];
