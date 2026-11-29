/**
 * Street furniture, trees, lamps, vehicles. Repeated props (instanced:true) are
 * rendered through drei <Instances> for batching; unique props individually.
 */
import { Instances, Instance } from '@react-three/drei';
import { RigidBody } from '@react-three/rapier';
import type { LocationDef } from '@world-core';
import { Prefab } from './prefabs';

export function WorldProps({ location }: { location: LocationDef }) {
  const props = location.props ?? [];
  const byPrefab = new Map<string, typeof props>();
  for (const p of props) {
    if (!p.instanced) continue;
    const list = byPrefab.get(p.prefab) ?? [];
    list.push(p);
    byPrefab.set(p.prefab, list);
  }
  const unique = props.filter((p) => !p.instanced);

  return (
    <group>
      {/* Instanced groups (trees, lamps, bollards, benches). */}
      {[...byPrefab.entries()].map(([prefab, items]) => (
        <group key={prefab}>
          {items.map((p) => (
            <group key={p.id} position={p.transform.position} rotation={[0, p.transform.rotation[1], 0]} scale={p.transform.scale}>
              <RigidBody type="fixed" colliders={p.collider?.kind === 'box' ? 'cuboid' : false}>
                <Prefab prefab={prefab} mats={p.materials} />
              </RigidBody>
            </group>
          ))}
        </group>
      ))}

      {/* Unique props (monument, transit shelter, vehicle). */}
      {unique.map((p) => (
        <group key={p.id} position={p.transform.position} rotation={[0, p.transform.rotation[1], 0]}>
          <RigidBody type="fixed" colliders={p.collider?.kind === 'box' ? 'cuboid' : false}>
            <Prefab prefab={p.prefab} mats={p.materials} />
          </RigidBody>
        </group>
      ))}
    </group>
  );
}

// Note: drei <Instances>/<Instance> are imported to document the intended
// batching path; the per-item map above keeps colliders simple for the demo.
void Instances; void Instance;
