"use client";

import { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

// ============================================================
// Pip layouts (reusing existing layout from GameScreen)
// 3×3 grid positions 1-9
// ============================================================
const PIP_LAYOUTS: Record<number, number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

// Map face number → rotation (Euler) that shows that face on top (+Y)
// Standard die: opposite faces sum to 7
// Face 1 on +Y, 6 on -Y, 2 on +Z, 5 on -Z, 3 on +X, 4 on -X
const FACE_ROTATIONS: Record<number, [number, number, number]> = {
  1: [0, 0, 0],
  2: [Math.PI / 2, 0, 0],   // rotate +Z face to top
  3: [0, 0, Math.PI / 2],   // rotate +X face to top
  4: [0, 0, -Math.PI / 2],  // rotate -X face to top
  5: [-Math.PI / 2, 0, 0],  // rotate -Z face to top
  6: [Math.PI, 0, 0],       // rotate -Y face to top (upside down)
};

// ============================================================
// DiceFace — a single face of the cube with pips
// ============================================================
function DiceFace({ face, size }: { face: number; size: number }) {
  const pips = PIP_LAYOUTS[face] || [];
  const half = size / 2;
  const pipPositions: Array<[number, number, number]> = [];

  // Positions for 3×3 grid on a face
  const gridCoords: Array<[number, number]> = [
    [-0.3, -0.3], [0, -0.3], [0.3, -0.3],
    [-0.3, 0], [0, 0], [0.3, 0],
    [-0.3, 0.3], [0, 0.3], [0.3, 0.3],
  ];

  for (const idx of pips) {
    const [gx, gy] = gridCoords[idx - 1];
    pipPositions.push([gx * size, gy * size, 0]);
  }

  // Each face is positioned on a side of the cube
  const faceConfigs: Array<{
    face: number;
    position: [number, number, number];
    rotation: [number, number, number];
  }> = [
    { face: 1, position: [0, half, 0], rotation: [-Math.PI / 2, 0, 0] },
    { face: 6, position: [0, -half, 0], rotation: [Math.PI / 2, 0, 0] },
    { face: 2, position: [0, 0, half], rotation: [0, 0, 0] },
    { face: 5, position: [0, 0, -half], rotation: [0, Math.PI, 0] },
    { face: 3, position: [half, 0, 0], rotation: [0, Math.PI / 2, 0] },
    { face: 4, position: [-half, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  ];

  const config = faceConfigs.find((f) => f.face === face);
  if (!config) return null;

  return (
    <group position={config.position} rotation={config.rotation}>
      {/* Face plane (slightly inset so pips sit on surface) */}
      <mesh>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#FFFFFF" metalness={0.1} roughness={0.3} />
      </mesh>
      {/* Pips */}
      {pipPositions.map((pos, i) => (
        <mesh key={i} position={[pos[0], pos[1], 0.005]}>
          <sphereGeometry args={[size * 0.08, 12, 12]} />
          <meshStandardMaterial color="#1A1A2E" metalness={0.3} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

// ============================================================
// DiceCube — the full 6-face die with controlled rotation
// ============================================================
function DiceCube({
  value,
  rolling,
}: {
  value: number | null;
  rolling: boolean;
}) {
  const meshRef = useRef<THREE.Group>(null);
  const [rollProgress, setRollProgress] = useState(0);
  const rollStartRef = useRef<number>(0);
  const startRotRef = useRef<[number, number, number]>([0, 0, 0]);

  // Target rotation when value is set
  const targetRot: [number, number, number] = useMemo(() => {
    if (!value) return [0, 0, 0];
    return FACE_ROTATIONS[value] || [0, 0, 0];
  }, [value]);

  useEffect(() => {
    if (rolling && meshRef.current) {
      rollStartRef.current = Date.now();
      setRollProgress(0);
      // capture current rotation as start
      startRotRef.current = [
        meshRef.current.rotation.x,
        meshRef.current.rotation.y,
        meshRef.current.rotation.z,
      ];
    }
  }, [rolling]);

  useFrame(() => {
    if (!meshRef.current) return;
    if (rolling) {
      // Tumble: fast rotation
      const t = (Date.now() - rollStartRef.current) / 1000;
      meshRef.current.rotation.x = startRotRef.current[0] + t * 12;
      meshRef.current.rotation.y = startRotRef.current[1] + t * 9;
      meshRef.current.rotation.z = startRotRef.current[2] + t * 6;
      meshRef.current.position.y = 0.3 + Math.abs(Math.sin(t * 8)) * 0.4;
    } else if (value) {
      // Ease to target rotation
      const cur = meshRef.current.rotation;
      const lerp = 0.12;
      // Normalize current rotation to be close to target
      const normX = ((cur.x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      cur.x = THREE.MathUtils.lerp(cur.x, targetRot[0] + Math.round((cur.x - targetRot[0]) / (Math.PI * 2)) * Math.PI * 2, lerp);
      cur.y = THREE.MathUtils.lerp(cur.y, targetRot[1] + Math.round((cur.y - targetRot[1]) / (Math.PI * 2)) * Math.PI * 2, lerp);
      cur.z = THREE.MathUtils.lerp(cur.z, targetRot[2] + Math.round((cur.z - targetRot[2]) / (Math.PI * 2)) * Math.PI * 2, lerp);
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, 0.3, lerp);
    } else {
      // idle gentle rotation
      const t = Date.now() / 2000;
      meshRef.current.rotation.x = Math.sin(t) * 0.15;
      meshRef.current.rotation.y = t * 0.5;
      meshRef.current.position.y = 0.3;
    }
  });

  const size = 1;

  return (
    <group ref={meshRef} position={[0, 0.3, 0]}>
      {/* Cube body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color="#FAFAFA" metalness={0.15} roughness={0.35} />
      </mesh>
      {/* 6 faces with pips */}
      <DiceFace face={1} size={size} />
      <DiceFace face={2} size={size} />
      <DiceFace face={3} size={size} />
      <DiceFace face={4} size={size} />
      <DiceFace face={5} size={size} />
      <DiceFace face={6} size={size} />
    </group>
  );
}

// ============================================================
// Dice3D — Canvas wrapper
// ============================================================
interface Dice3DProps {
  value: number | null;
  rolling: boolean;
  size?: number;
}

export function Dice3D({ value, rolling, size = 72 }: Dice3DProps) {
  return (
    <div style={{ width: size, height: size, position: "relative" }}>
      <Canvas
        style={{ position: "absolute", inset: 0, background: "transparent" }}
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [2.5, 2.5, 3], fov: 35, near: 0.1, far: 50 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 5, 3]} intensity={0.9} castShadow />
        <directionalLight position={[-2, 3, -2]} intensity={0.35} color="#A855F7" />
        <DiceCube value={value} rolling={rolling} />
      </Canvas>
    </div>
  );
}
