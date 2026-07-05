"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colorHex } from "@/lib/utils";
import type { Token } from "@/lib/ludo";

// ============================================================
// gridToWorld — convert (r, c) grid coords to world (x, y, z)
// boardSize is the world-space size of the 15×15 grid
// ============================================================
function gridToWorld(r: number, c: number, boardSize: number): [number, number, number] {
  const cell = boardSize / 15;
  return [(c - 7) * cell, 0, (r - 7) * cell];
}

export interface PawnData {
  id: string;
  color: string;
  tokenId: number;
  r: number;
  c: number;
  isMovable: boolean;
  isMine: boolean;
  onSelect: () => void;
  inBase: boolean;
}

// ============================================================
// 3D Pawn — cylinder base + sphere top, glossy material
// ============================================================
function Pawn({ data, boardSize }: { data: PawnData; boardSize: number }) {
  const hex = colorHex(data.color);
  const groupRef = useRef<THREE.Group>(null);
  const [x, y, z] = gridToWorld(data.r, data.c, boardSize);

  useFrame(({ clock }) => {
    if (data.isMovable && groupRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.08;
      groupRef.current.scale.setScalar(pulse);
      groupRef.current.position.y = y + 0.05 + Math.sin(clock.elapsedTime * 4) * 0.04;
    } else if (groupRef.current) {
      groupRef.current.scale.setScalar(1);
      groupRef.current.position.y = y;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[x, y, z]}
      onClick={(e) => {
        e.stopPropagation();
        if (data.isMovable) data.onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (data.isMovable) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
      }}
    >
      {/* Base disc */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.24, 0.08, 24]} />
        <meshStandardMaterial color={hex} metalness={0.4} roughness={0.2} />
      </mesh>
      {/* Body (tapered cylinder) */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.2, 0.28, 20]} />
        <meshStandardMaterial color={hex} metalness={0.4} roughness={0.2} />
      </mesh>
      {/* Neck ring */}
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.14, 0.04, 20]} />
        <meshStandardMaterial color={hex} metalness={0.5} roughness={0.15} />
      </mesh>
      {/* Head sphere */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <sphereGeometry args={[0.14, 24, 24]} />
        <meshStandardMaterial color={hex} metalness={0.45} roughness={0.18} />
      </mesh>

      {/* Gold ring if movable */}
      {data.isMovable && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.26, 0.32, 32]} />
          <meshBasicMaterial color="#FBBF24" side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
      )}

      {/* Subtle gold ring if mine */}
      {data.isMine && !data.isMovable && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.29, 32]} />
          <meshBasicMaterial color="#FBBF24" side={THREE.DoubleSide} transparent opacity={0.35} />
        </mesh>
      )}
    </group>
  );
}

// ============================================================
// Board3D — Canvas overlay on the 15×15 grid
// Renders all pawns at their tokenToCoord positions
// ============================================================
interface Board3DProps {
  pawns: PawnData[];
  boardSize?: number;
}

export function Board3D({ pawns, boardSize = 14 }: Board3DProps) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "auto" }}>
      <Canvas
        style={{ position: "absolute", inset: 0, background: "transparent" }}
        gl={{ alpha: true, antialias: true }}
        camera={{
          position: [0, 11, 5.5],
          fov: 38,
          near: 0.1,
          far: 100,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 12, 6]} intensity={0.9} castShadow />
        <directionalLight position={[-4, 8, -4]} intensity={0.3} color="#A855F7" />
        <group>
          {pawns.map((p) => (
            <Pawn key={p.id} data={p} boardSize={boardSize} />
          ))}
        </group>
      </Canvas>
    </div>
  );
}

// ============================================================
// Build pawn data list from room state
// ============================================================
export function buildPawnData(
  players: Array<{
    socketId: string;
    userId: string;
    color: string;
    tokens: Token[];
  }>,
  myUserId: string | undefined,
  movableTokenIds: number[],
  isMyTurn: boolean,
  onSelectToken: (tokenId: number) => void,
  tokenToCoordFn: (color: string, progress: number) => [number, number] | null,
  baseSlots: Record<string, Array<[number, number]>>,
  boardSize: number
): PawnData[] {
  const result: PawnData[] = [];
  for (const player of players) {
    const me = player as { tokens: Token[]; color: string; userId: string; socketId: string };
    const myColor = me.color;
    const isMine = me.userId === myUserId;
    for (const token of me.tokens) {
      let r: number;
      let c: number;
      let inBase = false;
      if (token.progress === -1) {
        const slot = baseSlots[myColor]?.[token.id];
        if (!slot) continue;
        [r, c] = slot;
        inBase = true;
      } else {
        const coord = tokenToCoordFn(myColor, token.progress);
        if (!coord) continue;
        [r, c] = coord;
      }
      const isMovable = isMyTurn && isMine && movableTokenIds.includes(token.id);
      result.push({
        id: `${player.socketId}-${token.id}`,
        color: myColor,
        tokenId: token.id,
        r,
        c,
        isMovable,
        isMine,
        inBase,
        onSelect: () => onSelectToken(token.id),
      });
    }
  }
  return result;
}
