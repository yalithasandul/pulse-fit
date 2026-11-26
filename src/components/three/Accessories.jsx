import { useMemo } from 'react';
import * as THREE from 'three';
import { accessories, accColor } from '../../data/cosmetics';

/* Simple low-poly accessory meshes. Each one is built from a few shared primitives,
   so adding accessories costs almost nothing to load. Colours come from the player. */
const cache = new Map();
const g = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
const S = () => g('s', () => new THREE.SphereGeometry(1, 16, 12));
const B = () => g('b', () => new THREE.BoxGeometry(1, 1, 1));
const C = () => g('c', () => new THREE.CylinderGeometry(1, 1, 1, 20));
const CONE = () => g('cone', () => new THREE.ConeGeometry(1, 1, 16));
const T = () => g('t', () => new THREE.TorusGeometry(1, 0.08, 8, 36));
const THICK = () => g('tk', () => new THREE.TorusGeometry(1, 0.22, 10, 36));
const BAND = () => g('band', () => new THREE.CylinderGeometry(1, 1, 1, 28, 1, true));
const CAP = () => g('cap', () => new THREE.CapsuleGeometry(1, 1, 4, 10));
const WING = () => g('wing', () => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(0.12, 0.1, 0.3, 0.2, 0.42, 0.16);
  s.bezierCurveTo(0.36, 0.1, 0.38, 0.04, 0.33, 0.0); s.bezierCurveTo(0.3, -0.05, 0.22, -0.08, 0.16, -0.12);
  s.bezierCurveTo(0.1, -0.08, 0.04, -0.04, 0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 });
});
const CAPE = () => g('cape', () => {
  const geo = new THREE.PlaneGeometry(0.34, 0.62, 6, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const t = (0.31 - y) / 0.62; // 0 at top, 1 at bottom
    p.setX(i, x * (0.75 + 0.45 * t));
    p.setZ(i, -0.06 * t * t - Math.cos(x * 9) * 0.012 * t);
  }
  geo.computeVertexNormals();
  return geo;
});

const DARK = new THREE.MeshStandardMaterial({ color: '#15181e', roughness: 0.4 });
const LENS = new THREE.MeshStandardMaterial({ color: '#0b0e14', roughness: 0.05, metalness: 0.7 });
const WHITE = new THREE.MeshStandardMaterial({ color: '#f1f3f6', roughness: 0.4 });

export function useAccMats(look) {
  const key = JSON.stringify([look.acc, look.accColors]);
  return useMemo(() => {
    const out = {};
    for (const id of Object.values(look.acc || {})) {
      const item = accessories.find((a) => a.id === id);
      if (!item) continue;
      const c = accColor(look, item);
      out[id] = item.glow
        ? new THREE.MeshBasicMaterial({ color: c, toneMapped: false, side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({ color: c, roughness: item.metal ? 0.22 : 0.6, metalness: item.metal ? 0.85 : 0.02, side: THREE.DoubleSide });
    }
    return out;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}

const M = ({ geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => <mesh geometry={geo()} material={mat} position={p} rotation={r} scale={s} />;

/* Head-group pieces. The helmet is ~0.18 wide, its top is at y≈0.13, front at z≈0.11. */
export function HeadAcc({ id, mat }) {
  switch (id) {
    case 'acc-antenna': return <><M geo={C} mat={DARK} p={[0.05, 0.17, -0.01]} r={[0, 0, -0.25]} s={[0.004, 0.09, 0.004]} /><M geo={S} mat={mat} p={[0.061, 0.215, -0.01]} s={0.014} /></>;
    case 'acc-catears': return [-1, 1].map((x) => <M key={x} geo={CONE} mat={mat} p={[x * 0.055, 0.15, -0.01]} r={[0, 0, -x * 0.4]} s={[0.036, 0.075, 0.018]} />);
    case 'acc-bunny': return [-1, 1].map((x) => <M key={x} geo={CAP} mat={mat} p={[x * 0.038, 0.21, -0.015]} r={[-0.12, 0, -x * 0.2]} s={[0.02, 0.07, 0.01]} />);
    case 'acc-halo': return <M geo={T} mat={mat} p={[0, 0.185, 0]} r={[Math.PI / 2, 0, 0]} s={[0.07, 0.07, 0.05]} />;
    case 'acc-horns': return [-1, 1].map((x) => <M key={x} geo={CONE} mat={mat} p={[x * 0.06, 0.14, 0.03]} r={[0.25, 0, -x * 0.55]} s={[0.018, 0.065, 0.018]} />);
    case 'acc-crown': return <group position={[0, 0.118, -0.005]}>
      <M geo={BAND} mat={mat} p={[0, 0.012, 0]} s={[0.072, 0.026, 0.078]} />
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <M key={i} geo={CONE} mat={mat} p={[Math.sin(a) * 0.07, 0.04, Math.cos(a) * 0.076]} s={[0.012, 0.03, 0.012]} />; })}
    </group>;
    case 'acc-fin': return <M geo={B} mat={mat} p={[0, 0.145, -0.01]} r={[-0.15, 0, 0]} s={[0.014, 0.06, 0.16]} />;
    case 'acc-propeller': return <group position={[0, 0.14, 0]}>
      <M geo={C} mat={DARK} p={[0, 0.01, 0]} s={[0.006, 0.03, 0.006]} />
      <group rotation={[0, 0.6, 0]}><M geo={B} mat={mat} p={[0, 0.026, 0]} s={[0.12, 0.004, 0.018]} /><M geo={B} mat={mat} p={[0, 0.026, 0]} r={[0, Math.PI / 2, 0]} s={[0.12, 0.004, 0.018]} /></group>
    </group>;
    default: return null;
  }
}

export function FaceAcc({ id, mat }) {
  switch (id) {
    case 'acc-goggles': return <group position={[0, 0.06, 0]}>
      <M geo={BAND} mat={mat} s={[0.094, 0.022, 0.115]} />
      {[-1, 1].map((x) => <M key={x} geo={C} mat={LENS} p={[x * 0.035, 0, 0.108]} r={[Math.PI / 2, 0, 0]} s={[0.026, 0.02, 0.026]} />)}
      {[-1, 1].map((x) => <M key={'r' + x} geo={T} mat={mat} p={[x * 0.035, 0, 0.118]} s={0.027} />)}
    </group>;
    case 'acc-shades': return <group position={[0, 0.03, 0.112]}>
      <M geo={B} mat={mat} p={[0, 0.012, 0]} s={[0.15, 0.008, 0.008]} />
      {[-1, 1].map((x) => <M key={x} geo={B} mat={LENS} p={[x * 0.036, 0, 0.002]} s={[0.055, 0.03, 0.006]} />)}
    </group>;
    case 'acc-mask': return <M geo={S} mat={mat} p={[0, -0.05, 0.05]} s={[0.075, 0.055, 0.075]} />;
    case 'acc-bandana': return <M geo={BAND} mat={mat} p={[0, 0.085, 0]} s={[0.094, 0.026, 0.114]} />;
    default: return null;
  }
}

/* Chest-group pieces: neck base at y≈0.47, upper back surface at z≈-0.1. */
export function NeckAcc({ id, mat }) {
  switch (id) {
    case 'acc-chain': return <M geo={T} mat={mat} p={[0, 0.42, 0.045]} r={[Math.PI / 2 - 0.7, 0, 0]} s={[0.085, 0.09, 0.07]} />;
    case 'acc-phones': return null; // worn on the helmet, see OnHead
    case 'acc-scarf': return <>
      <M geo={THICK} mat={mat} p={[0, 0.43, 0.01]} r={[Math.PI / 2 - 0.25, 0, 0]} s={[0.085, 0.08, 0.1]} />
      <M geo={B} mat={mat} p={[0.045, 0.34, 0.105]} r={[0.15, 0, 0.1]} s={[0.04, 0.14, 0.012]} />
    </>;
    case 'acc-medal': return <>
      <M geo={T} mat={WHITE} p={[0, 0.4, 0.045]} r={[Math.PI / 2 - 0.8, 0, 0]} s={[0.08, 0.095, 0.06]} />
      <M geo={C} mat={mat} p={[0, 0.33, 0.115]} r={[Math.PI / 2 - 0.15, 0, 0]} s={[0.028, 0.006, 0.028]} />
    </>;
    case 'acc-bowtie': return [-1, 1].map((x) => <M key={x} geo={CONE} mat={mat} p={[x * 0.02, 0.43, 0.1]} r={[0, 0, x * Math.PI / 2]} s={[0.016, 0.04, 0.008]} />);
    default: return null;
  }
}

export function BackAcc({ id, mat }) {
  switch (id) {
    case 'acc-backpack': return <group position={[0, 0.27, -0.13]}>
      <M geo={CAP} mat={mat} r={[0, 0, Math.PI / 2]} s={[0.07, 0.08, 0.05]} />
      <M geo={B} mat={mat} p={[0, -0.03, -0.04]} s={[0.12, 0.08, 0.03]} />
      {[-1, 1].map((x) => <M key={x} geo={B} mat={DARK} p={[x * 0.07, 0.04, 0.09]} r={[0.25, 0, 0]} s={[0.022, 0.24, 0.006]} />)}
    </group>;
    case 'acc-wings': return [-1, 1].map((x) => (
      <group key={x} position={[x * 0.03, 0.33, -0.11]} rotation={[0, x * -0.5, 0]} scale={[x, 1, 1]}><mesh geometry={WING()} material={mat} /></group>
    ));
    case 'acc-cape': return <mesh geometry={CAPE()} material={mat} position={[0, 0.15, -0.115]} rotation={[0.08, Math.PI, 0]} />;
    case 'acc-jetpack': return <group position={[0, 0.27, -0.14]}>
      {[-1, 1].map((x) => <group key={x}>
        <M geo={CAP} mat={mat} p={[x * 0.045, 0, 0]} s={[0.035, 0.08, 0.035]} />
        <M geo={CONE} mat={DARK} p={[x * 0.045, -0.105, 0]} r={[Math.PI, 0, 0]} s={[0.028, 0.03, 0.028]} />
      </group>)}
    </group>;
    case 'acc-sword': return <group position={[0, 0.25, -0.13]} rotation={[0, 0, 0.7]}>
      <M geo={B} mat={WHITE} p={[0, -0.04, 0]} s={[0.022, 0.42, 0.006]} />
      <M geo={B} mat={mat} p={[0, 0.18, 0]} s={[0.08, 0.014, 0.016]} />
      <M geo={C} mat={mat} p={[0, 0.23, 0]} s={[0.012, 0.09, 0.012]} />
    </group>;
    default: return null;
  }
}

/* Pelvis (root) pieces: waist at y≈0.08. */
export function WaistAcc({ id, mat, sx = 1.1 }) {
  switch (id) {
    case 'acc-belt': return <>
      <M geo={BAND} mat={mat} p={[0, 0.085, 0]} s={[0.142 * sx, 0.03, 0.142 * 0.68]} />
      <M geo={B} mat={WHITE} p={[0, 0.085, 0.1]} s={[0.04, 0.03, 0.008]} />
    </>;
    case 'acc-fanny': return <>
      <M geo={BAND} mat={DARK} p={[0, 0.07, 0]} s={[0.145 * sx, 0.012, 0.145 * 0.68]} />
      <M geo={CAP} mat={mat} p={[0.03, 0.06, 0.115]} r={[0, 0, Math.PI / 2]} s={[0.03, 0.06, 0.025]} />
    </>;
    case 'acc-tail': return <M geo={CAP} mat={mat} p={[0, -0.02, -0.17]} r={[-0.9, 0, 0]} s={[0.035, 0.12, 0.035]} />;
    default: return null;
  }
}

/* Forearm pieces (one per arm). fore = [length, r1, r2]. */
export function WristAcc({ id, mat, fore, left }) {
  const r = fore[2] + 0.005;
  switch (id) {
    case 'acc-wristbands': return <M geo={BAND} mat={mat} s={[r, 0.045, r]} />;
    case 'acc-watch': return <><M geo={BAND} mat={DARK} s={[r, 0.018, r]} />{left && <M geo={B} mat={mat} p={[r + 0.001, 0, 0]} s={[0.006, 0.03, 0.026]} />}</>;
    case 'acc-bracelet': return [0, 1, 2].map((i) => <M key={i} geo={T} mat={mat} p={[0, i * 0.012 - 0.012, 0]} r={[Math.PI / 2, 0, 0]} s={r + 0.003} />);
    case 'acc-spikes': return <><M geo={BAND} mat={DARK} s={[r, 0.05, r]} />
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <M key={i} geo={CONE} mat={mat} p={[Math.cos(a) * r, 0, Math.sin(a) * r]} r={[0, 0, 0]} s={[0.006, 0.014, 0.006]} />; })}</>;
    case 'acc-glowband': return <M geo={T} mat={mat} r={[Math.PI / 2, 0, 0]} s={r + 0.004} />;
    default: return null;
  }
}

/* Neck-slot items that are really worn on the head (headphones go over the helmet). */
export function OnHead({ id, mat }) {
  if (id !== 'acc-phones') return null;
  return <group position={[0, 0.03, -0.005]}>
    <M geo={() => g('arc', () => new THREE.TorusGeometry(1, 0.1, 10, 40, Math.PI))} mat={DARK} s={[0.1, 0.115, 0.12]} />
    {[-1, 1].map((x) => <M key={x} geo={C} mat={mat} p={[x * 0.098, 0, 0]} r={[0, 0, Math.PI / 2]} s={[0.038, 0.026, 0.038]} />)}
  </group>;
}
