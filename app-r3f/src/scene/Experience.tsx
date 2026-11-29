/**
 * The 3D experience: physics world + environment + ground + buildings + props +
 * player + restrained post. Buildings come straight from the shared manifest,
 * each resolved for the active scenario. Adding a building here is just another
 * <Building/> — no other component changes (the modularity contract).
 */
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { Suspense } from 'react';
import { useWorld } from '../store';
import { EnvironmentRig } from './EnvironmentRig';
import { Ground } from './Ground';
import { Building } from './Building';
import { WorldProps } from './WorldProps';
import { Player } from './Player';

export function Experience() {
  const manifest = useWorld((s) => s.manifest);
  const scenarioId = useWorld((s) => s.scenarioId);
  const phase = useWorld((s) => s.phase);
  const insideId = useWorld((s) => s.insideBuildingId);
  const quality = useWorld((s) => s.settings.quality);

  const location = manifest.locations[0];
  const spawn = location.spawn.position as [number, number, number];
  const active = manifest.interactions;
  const interior = phase === 'interior';
  const dpr: [number, number] = quality === 'low' ? [1, 1] : quality === 'medium' ? [1, 1.5] : [1, 2];

  return (
    <Canvas shadows dpr={dpr} camera={{ fov: 60, position: [-34, 14, 16], near: 0.1, far: 400 }}>
      <Suspense fallback={null}>
        <EnvironmentRig manifest={manifest} scenarioId={scenarioId} />
        <Physics timeStep="vary" gravity={[0, -9.81, 0]}>
          <Ground />
          {location.buildings.map((b) => (
            <Building
              key={b.id}
              def={b}
              scenarioId={scenarioId}
              interior={interior && insideId === b.id}
            />
          ))}
          <WorldProps location={location} />
          {(phase === 'exploring' || phase === 'interior') && (
            <Player spawn={interior ? [spawn[0], spawn[1], spawn[2]] : spawn} active={active} />
          )}
        </Physics>
        <EffectComposer>
          <ToneMapping />
          <Vignette eskil={false} offset={0.2} darkness={0.75} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
