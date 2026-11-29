import { RigidBody } from '@react-three/rapier';

/** Ground, road, sidewalks, and plaza paving — shared across all scenarios. */
export function Ground() {
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[20, -0.05, 0]} receiveShadow>
          <boxGeometry args={[160, 0.1, 80]} />
          <meshStandardMaterial color="#6b6256" roughness={1} />
        </mesh>
      </RigidBody>
      <mesh position={[20, 0.01, 0]} receiveShadow>
        <boxGeometry args={[80, 0.02, 6.8]} />
        <meshStandardMaterial color="#2f3134" roughness={0.9} />
      </mesh>
      <mesh position={[20, 0.04, 5.6]} receiveShadow>
        <boxGeometry args={[80, 0.08, 4.4]} />
        <meshStandardMaterial color="#8c877c" roughness={0.95} />
      </mesh>
      <mesh position={[20, 0.04, -5.6]} receiveShadow>
        <boxGeometry args={[80, 0.08, 4.4]} />
        <meshStandardMaterial color="#8c877c" roughness={0.95} />
      </mesh>
      <mesh position={[46, 0.03, 2]} receiveShadow>
        <boxGeometry args={[20, 0.06, 24]} />
        <meshStandardMaterial color="#9a948a" roughness={0.9} />
      </mesh>
    </group>
  );
}
