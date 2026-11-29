/**
 * Track B prefab library: prefab key -> React subtree. Same keys as Track A's
 * prefab registry, so the SAME manifests resolve on both renderers. Each part
 * carries a material "slot" so scenario material patches apply per slot.
 *
 * In a full production build these would be <Gltf> components authored from real
 * GLB assets (via gltfjsx); here they are primitive-composed to stay offline-
 * parity with Track A and to keep the demo dependency-light.
 */
import { RigidBody } from '@react-three/rapier';
import type { MaterialPatch } from '@world-core';
import { toMeshStandardProps } from './materials';

type Mats = Record<string, MaterialPatch>;
const box = (
  key: string, args: [number, number, number], pos: [number, number, number],
  slot: string, base: Partial<MaterialPatch>, mats?: Mats,
) => (
  <mesh key={key} position={pos} castShadow receiveShadow>
    <boxGeometry args={args} />
    <meshStandardMaterial {...toMeshStandardProps(base, mats?.[slot])} />
  </mesh>
);

export function Prefab({ prefab, mats }: { prefab: string; mats?: Mats }) {
  switch (prefab) {
    case 'cafe-shell':
      return (<group>
        {box('f', [8, 5.2, 6.8], [0, 2.6, 0], 'facade', { color: '#d9cfc0', roughness: 0.85 }, mats)}
        {box('g', [6.4, 3.2, 0.16], [0, 1.7, -3.42], 'glass', { color: '#afc9d6', roughness: 0.08, opacity: 0.55 }, mats)}
        {box('c', [8.4, 0.24, 2.2], [0, 3.4, -3.0], 'trim', { color: '#9a7b53' }, mats)}
      </group>);
    case 'tower-slab':
      return (<group>
        {box('f', [10, 21, 9], [0, 10.5, 0], 'facade', { color: '#b8b2a6' }, mats)}
        {box('a', [10.2, 1.2, 9.2], [0, 0.6, 0], 'accent', { color: '#8f6b45' }, mats)}
      </group>);
    case 'block-commercial':
      return (<group>
        {box('f', [12, 13, 9], [0, 6.5, 0], 'facade', { color: '#9a9488' }, mats)}
        {box('t', [12.2, 0.8, 9.2], [0, 13, 0], 'trim', { color: '#3a3a3a' }, mats)}
      </group>);
    case 'pavilion-kiosk':
      return box('f', [6.4, 4.8, 5.6], [0, 2.4, 0], 'facade', { color: '#c2b49a' }, mats);
    case 'pavilion-greenhouse':
      return (<group>
        {box('g', [6, 5.2, 5.2], [0, 3, 0], 'glass', { color: '#dcf2ec', roughness: 0.03, opacity: 0.35 }, mats)}
        {box('r', [6.6, 0.4, 5.8], [0, 5.6, 0], 'roof', { color: '#3f6b4a' }, mats)}
      </group>);
    case 'cafe-counter':
      return (<group>
        {box('b', [3.2, 1.1, 1.0], [0, 0.55, 0], 'body', { color: '#3b3a37' }, mats)}
        {box('t', [3.4, 0.12, 1.2], [0, 1.12, 0], 'top', { color: '#c9a36a' }, mats)}
      </group>);
    case 'cafe-table':
      return box('t', [0.9, 0.05, 0.9], [0, 0.72, 0], 'top', { color: '#b9a079' }, mats);
    case 'barista-human':
      return box('f', [0.6, 1.0, 0.4], [0, 1.3, 0], 'form', { color: '#5a6b7a' }, mats);
    case 'menu-chalkboard':
      return box('bd', [1.56, 1.1, 0.12], [0, 0, 0], 'board', { color: '#23262a' }, mats);
    case 'planter-tall':
      return (<group>
        {box('p', [0.6, 0.6, 0.6], [0, 0.3, 0], 'pot', { color: '#8a8a86' }, mats)}
        {box('fo', [0.8, 0.9, 0.8], [0, 1.1, 0], 'foliage', { color: '#5f8a4a' }, mats)}
      </group>);
    case 'tree-broadleaf':
      return (<group>
        {box('tr', [0.36, 2.2, 0.36], [0, 1.1, 0], 'trunk', { color: '#5a4632' }, mats)}
        {box('ca', [2.4, 2.2, 2.4], [0, 3.2, 0], 'canopy', { color: '#5f7d44' }, mats)}
      </group>);
    case 'street-lamp':
      return (<group>
        {box('po', [0.16, 3.4, 0.16], [0, 1.7, 0], 'pole', { color: '#2d2f33' }, mats)}
        {box('he', [0.44, 0.2, 0.44], [0.5, 3.36, 0], 'head', { color: '#ffe3ad', emissive: '#ffd27a', emissiveIntensity: 0.9 }, mats)}
      </group>);
    case 'bollard':
      return box('b', [0.24, 0.9, 0.24], [0, 0.45, 0], 'body', { color: '#3a3c40', metalness: 0.4 }, mats);
    case 'bench':
      return box('s', [1.8, 0.1, 0.6], [0, 0.5, 0], 'slats', { color: '#8a6a44' }, mats);
    case 'monument':
      return (<group>
        {box('s', [1.4, 4, 1.4], [0, 2, 0], 'stone', { color: '#9a958c' }, mats)}
        {box('l', [0.8, 0.6, 0.8], [0, 4.1, 0], 'light', { color: '#ffcf8f', emissive: '#ffb44f', emissiveIntensity: 0.7 }, mats)}
      </group>);
    case 'transit-shelter':
      return box('c', [3.6, 0.1, 1.2], [0, 2.6, 0], 'canopy', { color: '#bcd2dd', opacity: 0.5 }, mats);
    case 'vehicle-car':
      return box('b', [2, 1, 4.2], [0, 0.6, 0], 'body', { color: '#3b4a5a', metalness: 0.4 }, mats);
    default:
      return null;
  }
}

/** A collider-wrapped static prefab for buildings/props that need collision. */
export function StaticPrefab(props: { prefab: string; mats?: Mats }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <Prefab {...props} />
    </RigidBody>
  );
}
