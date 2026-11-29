/**
 * Sky, sun, ambient, and fog derived from the active scenario's declarative
 * EnvironmentSettings — the same data Track A feeds into its shader uniforms.
 * Uses drei <Sky> and standard three lights.
 */
import { Sky } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getScenario, type DistrictManifest, type EntityId } from '@world-core';

export function EnvironmentRig({ manifest, scenarioId }: { manifest: DistrictManifest; scenarioId: EntityId }) {
  const env = useMemo(() => getScenario(manifest, scenarioId).environment, [manifest, scenarioId]);
  const { scene } = useThree();

  useEffect(() => {
    scene.fog = new THREE.FogExp2(new THREE.Color(env.fogColor), env.fogDensity);
    return () => { scene.fog = null; };
  }, [scene, env.fogColor, env.fogDensity]);

  // Sun position from time of day (golden hour -> low warm sun).
  const el = Math.max(0.08, Math.sin(((env.timeOfDay - 6) / 12) * Math.PI) * 0.9 + 0.12);
  const sunPos: [number, number, number] = [Math.cos(0.6) * (1 - el) * 100, el * 100, Math.sin(0.6) * (1 - el) * 100 + 20];

  return (
    <>
      <Sky sunPosition={sunPos} turbidity={6} rayleigh={env.timeOfDay > 17 ? 3 : 1} mieCoefficient={0.01} />
      <hemisphereLight args={[new THREE.Color(env.skyTop), new THREE.Color(env.groundColor), 0.7]} />
      <directionalLight
        position={sunPos}
        intensity={env.sunIntensity}
        color={new THREE.Color(env.sunColor)}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
      />
      <ambientLight intensity={0.25} />
    </>
  );
}
