/** Convert a world-core MaterialPatch (+ prefab default) into three material props. */
import type { MaterialPatch } from '@world-core';

export function toMeshStandardProps(base: Partial<MaterialPatch>, patch?: MaterialPatch) {
  const color = patch?.color ?? base.color ?? '#cccccc';
  const emissive = patch?.emissive ?? base.emissive ?? '#000000';
  const opacity = patch?.opacity ?? base.opacity ?? 1;
  return {
    color,
    emissive,
    emissiveIntensity: patch?.emissiveIntensity ?? base.emissiveIntensity ?? 0,
    roughness: patch?.roughness ?? base.roughness ?? 0.85,
    metalness: patch?.metalness ?? base.metalness ?? 0,
    transparent: opacity < 1,
    opacity,
  };
}
