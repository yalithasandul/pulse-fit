import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { EquipmentModel } from './Models';

const radiusFor = (w) => (w < 640 ? 2.3 : w < 1024 ? 2.9 : 3.4);
const MIN_SCALE = 0.5;
const MAX_SCALE = 1.2;
const FADED = new THREE.Color('#2a313b');
const tmp = new THREE.Color();

function Carousel({ items, active, dragRef, onSelect }) {
  const group = useRef();
  const { size } = useThree();
  const n = items.length;
  const step = (Math.PI * 2) / n;
  const radius = radiusFor(size.width);

  // always take the short way round to the newly active item
  useEffect(() => {
    const d = dragRef.current;
    const TAU = Math.PI * 2;
    const diff = ((((-active * step - d.target + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    if (Math.abs(diff) > 1e-4) d.target += diff;
  }, [active, step, dragRef]);

  useFrame((_, dt) => {
    if (!group.current) return;
    const d = dragRef.current;
    const k = d.dragging ? 18 : 3.5;
    const cur = group.current.rotation.y;
    group.current.rotation.y = cur + (d.target - cur) * (1 - Math.exp(-k * Math.min(dt, 0.05)));
  });

  return (
    <group ref={group}>
      {items.map((item, i) => (
        <Item
          key={item.id}
          item={item}
          angle={i * step}
          radius={radius}
          carousel={group}
          isActive={i === active}
          onClick={(e) => { e.stopPropagation(); if (!dragRef.current.moved) onSelect(i); }}
        />
      ))}
    </group>
  );
}

/* Size, colour and spin follow how close the item is to the front, every frame,
   so nothing jumps while dragging or easing into the snap. */
function Item({ item, angle, radius, carousel, isActive, onClick }) {
  const slot = useRef();
  const scaler = useRef();
  const spin = useRef();
  const model = useRef();
  const mats = useRef([]);

  useEffect(() => {
    const list = [];
    model.current?.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material.clone();
      o.material = m;
      list.push({ m, base: m.color.clone() });
    });
    mats.current = list;
    return () => list.forEach(({ m }) => m.dispose());
  }, [item]);

  useFrame((_, dt) => {
    if (!carousel.current || !scaler.current) return;
    slot.current.rotation.y = -carousel.current.rotation.y;
    const facing = (Math.cos(angle + carousel.current.rotation.y) + 1) / 2;
    const f = facing * facing * (3 - 2 * facing);
    scaler.current.scale.setScalar(MIN_SCALE + (MAX_SCALE - MIN_SCALE) * Math.pow(f, 1.4));
    const fade = 1 - Math.pow(f, 1.8);
    for (const { m, base } of mats.current) m.color.copy(tmp.copy(base).lerp(FADED, fade * 0.8));
    // the front item turns slowly so its shape reads in 3D
    if (spin.current) spin.current.rotation.y += Math.min(dt, 0.05) * (isActive ? 0.6 : 0.15);
  });

  return (
    <group ref={slot} position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}>
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.7}>
        <group
          ref={scaler}
          onClick={onClick}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <group ref={spin}>
            <group ref={model}><EquipmentModel item={item} /></group>
          </group>
        </group>
      </Float>
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    const z = size.width < 640 ? 10 : 9;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, state.pointer.x * 0.4, 3, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.6 + state.pointer.y * 0.25, 3, d);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 3, d);
    camera.lookAt(0, 0.3, 0);
  });
  return null;
}

export default function HeroScene({ items, active, onSelect, dragRef, running = true, onContextLost }) {
  const item = items[active];
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={running ? 'always' : 'never'}
      camera={{ position: [0, 1.6, 9], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'default' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onContextLost?.(); }, { once: true });
      }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      <directionalLight position={[-5, 2, -3]} intensity={0.8} color="#9fb4ff" />
      <pointLight position={[-3, 1, 4]} intensity={25} color={item.accent} />
      <Rig />
      <Carousel items={items} active={active} dragRef={dragRef} onSelect={onSelect} />
    </Canvas>
  );
}
