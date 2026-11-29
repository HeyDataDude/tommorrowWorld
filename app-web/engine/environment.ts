/**
 * Translate a scenario's declarative EnvironmentSettings into renderer uniforms
 * (sun direction from time-of-day, colors to linear RGB). Pure function.
 */
import type { EnvironmentSettings } from '../../packages/world-core/src/index.js';
import type { EnvUniforms } from './gl.js';
import { hexToRgb, type Vec3, normalize } from './math.js';

export function toEnvUniforms(env: EnvironmentSettings): EnvUniforms {
  // Map 0..24h to a sun elevation. Golden hour ~17-18h => low, warm.
  const hourAngle = ((env.timeOfDay - 6) / 12) * Math.PI; // 6h sunrise .. 18h sunset
  const elevation = Math.sin(hourAngle); // 1 at noon, ~0 at 6/18h
  const el = Math.max(0.08, elevation * 0.9 + 0.12);
  const az = 0.6; // fixed pleasant azimuth
  const sunDir: Vec3 = normalize([Math.cos(az) * (1 - el), el, Math.sin(az) * (1 - el) + 0.2]);
  return {
    sunDir,
    sunColor: hexToRgb(env.sunColor),
    sunIntensity: env.sunIntensity,
    skyColor: hexToRgb(env.skyTop),
    groundColor: hexToRgb(env.groundColor),
    fogColor: hexToRgb(env.fogColor),
    fogDensity: env.fogDensity,
    grade: env.grade,
  };
}
