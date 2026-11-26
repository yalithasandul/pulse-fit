import * as THREE from 'three';

/* Lightweight procedural gym equipment. Geometry and materials are created once
   and shared, so the whole carousel costs only a handful of GPU buffers. */
const SEG = 32;
const cache = new Map();
const once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };

const metal = (c) => once('metal-' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.85 }));
const rubber = (c) => once('rub-' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05 }));

const plateGeo = once('plate', () => new THREE.CylinderGeometry(0.55, 0.55, 0.22, SEG));
const plateSmallGeo = once('plateS', () => new THREE.CylinderGeometry(0.42, 0.42, 0.16, SEG));
const barGeo = once('bar', () => new THREE.CylinderGeometry(0.085, 0.085, 2.3, 16));
const gripGeo = once('grip', () => new THREE.CylinderGeometry(0.11, 0.11, 0.8, 16));
const capGeo = once('cap', () => new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16));
const bellGeo = once('bell', () => new THREE.SphereGeometry(0.72, SEG, 24));
const baseGeo = once('kbBase', () => new THREE.CylinderGeometry(0.42, 0.42, 0.1, SEG));
const kbHandleGeo = once('kbHandle', () => new THREE.TorusGeometry(0.42, 0.085, 12, 32, Math.PI));
const ballGeo = once('ball', () => new THREE.SphereGeometry(0.85, 40, 28));
const seamGeo = once('seam', () => new THREE.TorusGeometry(0.855, 0.03, 8, 48));
const ropeHandleGeo = once('rHandle', () => new THREE.CapsuleGeometry(0.09, 0.55, 6, 14));
const ropeGeo = once('rope', () => {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = Math.PI * (0.15 + t * 1.7);
    pts.push(new THREE.Vector3(Math.cos(a) * 1.0, -Math.sin(a) * 1.15 + 0.35, Math.sin(t * Math.PI * 2) * 0.18));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.035, 8, false);
});

export function Dumbbell({ color }) {
  return (
    <group rotation={[0.3, 0.4, Math.PI / 2 - 0.25]} scale={0.95}>
      <mesh geometry={barGeo} material={metal('#c9d1db')} />
      <mesh geometry={gripGeo} material={rubber('#20262f')} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, s * 0.62, 0]} geometry={plateGeo} material={rubber(color)} />
          <mesh position={[0, s * 0.82, 0]} geometry={plateSmallGeo} material={rubber('#20262f')} />
          <mesh position={[0, s * 0.94, 0]} geometry={capGeo} material={metal('#c9d1db')} />
        </group>
      ))}
    </group>
  );
}

export function Kettlebell({ color }) {
  return (
    <group position={[0, -0.25, 0]} rotation={[0.15, 0.5, 0]}>
      <mesh geometry={bellGeo} material={rubber(color)} />
      <mesh position={[0, -0.66, 0]} geometry={baseGeo} material={rubber('#20262f')} />
      <mesh position={[0, 0.55, 0]} geometry={kbHandleGeo} material={metal('#c9d1db')} />
    </group>
  );
}

export function MedBall({ color }) {
  return (
    <group rotation={[0.5, 0.3, 0.2]}>
      <mesh geometry={ballGeo} material={rubber(color)} />
      <mesh geometry={seamGeo} material={rubber('#20262f')} />
      <mesh rotation={[Math.PI / 2, 0, 0]} geometry={seamGeo} material={rubber('#20262f')} />
    </group>
  );
}

export function JumpRope({ color }) {
  return (
    <group rotation={[0.25, 0.3, 0]} position={[0, 0.15, 0]}>
      <mesh geometry={ropeGeo} material={rubber(color)} />
      <mesh position={[0.92, 0.55, 0]} rotation={[0, 0, -0.35]} geometry={ropeHandleGeo} material={rubber('#20262f')} />
      <mesh position={[-0.92, 0.55, 0]} rotation={[0, 0, 0.35]} geometry={ropeHandleGeo} material={rubber('#20262f')} />
    </group>
  );
}

export function EquipmentModel({ item }) {
  switch (item.model) {
    case 'kettlebell': return <Kettlebell color={item.accent} />;
    case 'ball': return <MedBall color={item.accent} />;
    case 'rope': return <JumpRope color={item.accent} />;
    default: return <Dumbbell color={item.accent} />;
  }
}
