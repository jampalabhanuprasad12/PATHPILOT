import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'framer-motion';

const NODES: [number, number, number][] = [
  [-3.6, -1.5, 0.4], [-2.6, -0.4, -0.6], [-1.5, -0.9, 0.7], [-0.5, 0.3, -0.3],
  [0.7, 0.1, 0.6], [1.7, 1.1, -0.4], [2.8, 0.7, 0.5], [3.7, 1.8, -0.2],
];

function PathGroup() {
  const group = useRef<THREE.Group>(null);
  const reduce = useReducedMotion();
  const curve = useMemo(() => new THREE.CatmullRomCurve3(NODES.map(([x, y, z]) => new THREE.Vector3(x, y, z))), []);
  const points = useMemo(() => curve.getPoints(90), [curve]);

  useFrame((state, delta) => {
    if (reduce || !group.current) return;
    group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.16;
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.12) * 0.03;
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.06;
    void delta;
  });

  return (
    <group ref={group} rotation={[0.08, -0.15, 0]}>
      <Line points={points} color="#5B8CFF" lineWidth={2} transparent opacity={0.7} />
      <Line points={points.map((p) => p.clone().add(new THREE.Vector3(0, -0.035, -0.02)))} color="#8B5CF6" lineWidth={5} transparent opacity={0.12} />
      {NODES.map((position, i) => (
        <Float key={i} speed={reduce ? 0 : 1.1} floatIntensity={reduce ? 0 : 0.35} rotationIntensity={reduce ? 0 : 0.2}>
          <group position={position}>
            <mesh>
              <icosahedronGeometry args={[i === NODES.length - 1 ? 0.32 : 0.17, 1]} />
              <meshStandardMaterial color={i === NODES.length - 1 ? '#A78BFA' : i % 2 ? '#4DD8E8' : '#5B8CFF'} metalness={0.45} roughness={0.28} emissive={i === NODES.length - 1 ? '#4C1D95' : '#101c3a'} emissiveIntensity={0.5} />
            </mesh>
            <mesh scale={1.55}>
              <icosahedronGeometry args={[i === NODES.length - 1 ? 0.32 : 0.17, 1]} />
              <meshBasicMaterial color="#5B8CFF" wireframe transparent opacity={0.12} />
            </mesh>
          </group>
        </Float>
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={`dust-${i}`} position={[Math.sin(i * 2.4) * 4.2, Math.cos(i * 1.7) * 2.2, -1.5 - (i % 4) * 0.5]}>
          <sphereGeometry args={[0.018 + (i % 3) * 0.008, 6, 6]} />
          <meshBasicMaterial color="#93C5FD" transparent opacity={0.45} />
        </mesh>
      ))}
    </group>
  );
}

export default function CareerScene() {
  return (
    <div className="h-[320px] w-full sm:h-[420px]" aria-hidden="true">
      <Canvas dpr={[1, 1.6]} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} camera={{ position: [0, 0, 8], fov: 42 }}>
        <ambientLight intensity={1.1} />
        <pointLight position={[4, 4, 5]} intensity={28} color="#8AB4FF" />
        <pointLight position={[-5, -2, 3]} intensity={18} color="#A78BFA" />
        <PathGroup />
      </Canvas>
    </div>
  );
}


