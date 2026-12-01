import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, Float, PresentationControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

const WORD = 'Cadence';

const PINK = '#ff4d6d';
const PINK_BACK = '#d9375a';
const GOLD = '#ffd166';
const GREEN = '#4ade80';

interface Particle {
  position: [number, number, number];
  color: string;
  phase: number;
}

// A point on a curved, petal-shaped surface.
//   angle  - which direction the petal points (radians around the flower)
//   u      - 0 (base) to 1 (tip) along the petal
//   v      - -1 to 1 across the petal
//   lift   - how far the tip curls upward
const surfacePoint = (
  angle: number,
  u: number,
  v: number,
  length: number,
  width: number,
  lift: number,
  origin: [number, number, number]
): [number, number, number] => {
  const d = 0.12 + u * length;
  const half = Math.pow(Math.sin(Math.PI * u), 0.7) * width;
  const lateral = v * half;
  const y = lift * Math.pow(u, 1.6) + 0.12 * v * v;
  return [
    origin[0] + d * Math.cos(angle) - lateral * Math.sin(angle),
    origin[1] + y,
    origin[2] + d * Math.sin(angle) + lateral * Math.cos(angle),
  ];
};

const buildFlower = (): Particle[] => {
  const list: Particle[] = [];
  const jitter = () => (Math.random() - 0.5) * 0.03;

  const push = (p: [number, number, number], color: string) => {
    list.push({
      position: [p[0] + jitter(), p[1] + jitter(), p[2] + jitter()],
      color,
      phase: Math.random() * Math.PI * 2,
    });
  };

  const addSurface = (
    angle: number,
    rows: number,
    length: number,
    width: number,
    lift: number,
    colsFactor: number,
    origin: [number, number, number],
    color: string
  ) => {
    for (let r = 0; r < rows; r++) {
      const u = 0.1 + (r / (rows - 1)) * 0.85;
      const fullness = Math.pow(Math.sin(Math.PI * u), 0.7);
      const cols = 1 + Math.round(fullness * colsFactor);
      for (let c = 0; c < cols; c++) {
        const v = cols === 1 ? 0 : (-1 + (2 * c) / (cols - 1)) * 0.85;
        push(surfacePoint(angle, u, v, length, width, lift, origin), color);
      }
    }
  };

  const PETALS = 5;
  const origin: [number, number, number] = [0, 0, 0];

  // Back layer of petals (larger and flatter, offset between the front ones)
  for (let i = 0; i < PETALS; i++) {
    const angle = ((i + 0.5) * Math.PI * 2) / PETALS;
    addSurface(angle, 6, 1.45, 0.48, 0.3, 3, origin, PINK_BACK);
  }

  // Front layer of petals (curl upward)
  for (let i = 0; i < PETALS; i++) {
    const angle = (i * Math.PI * 2) / PETALS;
    addSurface(angle, 8, 1.2, 0.42, 0.75, 3, origin, PINK);
  }

  // Center
  const CENTER_COUNT = 18;
  for (let i = 0; i < CENTER_COUNT; i++) {
    const r = 0.18 * Math.sqrt((i + 0.5) / CENTER_COUNT);
    const theta = i * 2.399963; // golden angle spreads points evenly
    push([Math.cos(theta) * r, 0.06 + (0.18 - r) * 0.3, Math.sin(theta) * r], GOLD);
  }

  // Stem
  const STEM_TOP = -0.15;
  const STEM_BOTTOM = -1.9;
  const stemX = (y: number) => {
    const u = Math.min(1, Math.max(0, (STEM_TOP - y) / (STEM_TOP - STEM_BOTTOM)));
    return Math.sin(u * Math.PI) * 0.12; // slight sway
  };
  const STEM_POINTS = 12;
  for (let i = 0; i < STEM_POINTS; i++) {
    const y = STEM_TOP + (i / (STEM_POINTS - 1)) * (STEM_BOTTOM - STEM_TOP);
    push([stemX(y), y, 0], GREEN);
  }

  // Leaves
  const leafYs = [-0.9, -1.3];
  addSurface(0, 4, 0.75, 0.2, 0.55, 2, [stemX(leafYs[0]), leafYs[0], 0], GREEN);
  addSurface(Math.PI, 4, 0.75, 0.2, 0.55, 2, [stemX(leafYs[1]), leafYs[1], 0], GREEN);

  return list;
};

const FlowerCloud = () => {
  const group = useRef<THREE.Group>(null!);
  const worldQuat = useMemo(() => new THREE.Quaternion(), []);
  const particles = useMemo(buildFlower, []);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.getElapsedTime();

    // Slow spin, plus a bloom-in over the first couple of seconds
    g.rotation.y = t * 0.2;
    const grow = Math.min(1, t / 2.5);
    g.scale.setScalar(0.05 + 0.95 * (1 - Math.pow(1 - grow, 3)));

    // Keep every word facing the camera, even though the flower spins
    g.getWorldQuaternion(worldQuat).invert().multiply(state.camera.quaternion);

    g.children.forEach((child, i) => {
      const p = particles[i];
      if (!p) return;
      child.quaternion.copy(worldQuat);
      child.position.y = p.position[1] + Math.sin(t * 1.2 + p.phase) * 0.015; // gentle float
    });
  });

  return (
    <group ref={group}>
      {particles.map((p, i) => (
        <group key={i} position={p.position}>
          <Text
            fontSize={0.06}
            color={p.color}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.004}
            outlineColor={p.color}
            outlineOpacity={0.35}
          >
            {WORD}
          </Text>
        </group>
      ))}
    </group>
  );
};

// Shrinks the flower on narrow screens so it never gets cut off
const ResponsiveFlower = () => {
  const { viewport } = useThree();
  const s = Math.min(1, viewport.width / 3.8);
  return (
    <group scale={s} position={[0, 0.7 * s, 0]}>
      <FlowerCloud />
    </group>
  );
};

export default function TextFlower3D() {
  return (
    <div className="absolute inset-0 z-0">
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 2]}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#ff4d6d" />

        <PresentationControls
          global
          snap
          speed={1.5}
          rotation={[0.55, 0, 0]}
          polar={[-Math.PI / 4, Math.PI / 4]}
          azimuth={[-Math.PI, Math.PI]}
        >
          <Float speed={2} rotationIntensity={0.2} floatIntensity={0.4}>
            <ResponsiveFlower />
          </Float>
        </PresentationControls>

        <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
      </Canvas>
    </div>
  );
}
