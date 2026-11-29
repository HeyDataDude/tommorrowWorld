/**
 * Renders a building for the active scenario using the SHARED resolver.
 * `resolveBuilding` (from world-core) folds declarative overrides into render
 * state; this component just maps that state onto React/three. No year
 * conditionals live here — the data decides everything.
 */
import { useMemo } from 'react';
import type { BuildingDef, EntityId } from '@world-core';
import { resolveBuilding } from '@world-core';
import { StaticPrefab, Prefab } from './prefabs';

export function Building({ def, scenarioId, interior }: {
  def: BuildingDef;
  scenarioId: EntityId;
  interior: boolean;
}) {
  const r = useMemo(() => resolveBuilding(def, scenarioId), [def, scenarioId]);
  if (r.hidden) return null;

  const [px, py, pz] = r.transform.position;
  return (
    <group>
      {/* Exterior shell (collider only when NOT inside, so you can walk in). */}
      {!interior ? (
        <group position={[px, py, pz]} rotation={[0, r.transform.rotation[1], 0]}>
          <StaticPrefab prefab={r.prefab} mats={r.materials} />
        </group>
      ) : (
        <group position={[px, py, pz]} rotation={[0, r.transform.rotation[1], 0]}>
          <Prefab prefab={r.prefab} mats={r.materials} />
        </group>
      )}

      {/* Exterior detail objects. */}
      {r.objects.filter((o) => !o.hidden).map((o) => (
        <group key={o.id} position={o.transform.position} rotation={[0, o.transform.rotation[1], 0]}>
          <Prefab prefab={o.prefab} mats={o.materials} />
        </group>
      ))}

      {/* Interior objects (only when inside). */}
      {interior && r.interiorObjects.filter((o) => !o.hidden).map((o) => (
        <group key={o.id} position={o.transform.position} rotation={[0, o.transform.rotation[1], 0]}>
          <Prefab prefab={o.prefab} mats={o.materials} />
        </group>
      ))}
    </group>
  );
}
