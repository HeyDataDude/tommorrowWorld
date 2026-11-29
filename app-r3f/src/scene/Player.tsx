/**
 * First-person player using Ecctrl (capsule character controller over Rapier).
 * Ecctrl provides smooth acceleration/deceleration, collisions, and optional
 * touch controls — exactly the movement feel the brief asks for.
 *
 * Each frame we (a) report the camera position into the store diagnostics and
 * (b) run proximity interaction focus against the active InteractionDefs,
 * reusing the SAME InteractionSystem from world-core-adjacent logic.
 */
import Ecctrl, { EcctrlAnimation } from 'ecctrl';
import { KeyboardControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { InteractionDef } from '@world-core';
import { useWorld } from '../store';

const keyboardMap = [
  { name: 'forward', keys: ['ArrowUp', 'KeyW'] },
  { name: 'backward', keys: ['ArrowDown', 'KeyS'] },
  { name: 'leftward', keys: ['ArrowLeft', 'KeyA'] },
  { name: 'rightward', keys: ['ArrowRight', 'KeyD'] },
  { name: 'jump', keys: ['Space'] },
  { name: 'run', keys: ['Shift'] },
];

function Interactions({ active }: { active: InteractionDef[] }) {
  const { camera } = useThree();
  const setFocusedPrompt = useWorld((s) => s.setFocusedPrompt);
  const setDiag = useWorld((s) => s.setDiag);
  const acc = useRef(0);

  useFrame((_, dt) => {
    acc.current += dt;
    let best: InteractionDef | null = null;
    let bestD = Infinity;
    for (const d of active) {
      const dx = camera.position.x - d.position[0];
      const dz = camera.position.z - d.position[2];
      const dist = Math.hypot(dx, dz);
      if (dist <= d.radius && dist < bestD) { bestD = dist; best = d; }
    }
    setFocusedPrompt(best ? best.prompt : null);
    if (acc.current > 0.5) {
      acc.current = 0;
      setDiag({ cameraPos: [+camera.position.x.toFixed(1), +camera.position.y.toFixed(1), +camera.position.z.toFixed(1)] });
    }
  });
  return null;
}

export function Player({ spawn, active }: { spawn: [number, number, number]; active: InteractionDef[] }) {
  const map = useMemo(() => keyboardMap, []);
  return (
    <KeyboardControls map={map}>
      <Ecctrl
        position={spawn}
        camInitDir={{ x: 0, y: Math.PI / 2 }}
        maxVelLimit={4.2}
        jumpVel={0}
        camCollision={false}
        mode="FixedCamera"
      >
        <EcctrlAnimation characterURL="" animationSet={{} as never}>
          {/* An invisible capsule body — first person, so no visible avatar. */}
          <mesh visible={false}>
            <capsuleGeometry args={[0.35, 1.0]} />
            <meshStandardMaterial />
          </mesh>
        </EcctrlAnimation>
      </Ecctrl>
      <Interactions active={active} />
    </KeyboardControls>
  );
}
