import React, { useRef } from "react";
import { View, StyleSheet } from "react-native";
import { Canvas, useFrame } from "@react-three/fiber/native";
import * as THREE from "three";
import { colorHex } from "../../lib/utils";
import {
  tokenToCoord,
  BASE_TOKEN_SLOTS,
  type Token,
} from "../../lib/ludo";

// ============================================================
// Types
// ============================================================
export interface Pawn3DData {
  id: string;
  color: string;
  tokenId: number;
  r: number;
  c: number;
  isMovable: boolean;
  isMine: boolean;
  onSelect: () => void;
}

interface Board3DProps {
  pawns: Pawn3DData[];
  boardSize: number;
  cellSize: number;
}

// ============================================================
// gridToWorld — convert (r, c) grid coords to world (x, y, z)
// ============================================================
function gridToWorld(
  r: number,
  c: number,
  cellSize: number
): [number, number, number] {
  // Map grid to world coords centered at origin
  // cellSize maps to 1 world unit so we match the grid visually
  return [(c - 7) * cellSize, 0, (r - 7) * cellSize];
}

// ============================================================
// 3D Pawn — cylinder + sphere, glossy material
// ============================================================
function Pawn({
  data,
  cellSize,
}: {
  data: Pawn3DData;
  cellSize: number;
}) {
  const hex = colorHex(data.color);
  const groupRef = useRef<THREE.Group>(null);
  const [x, y, z] = gridToWorld(data.r, data.c, cellSize);

  // Scale pawn size relative to cellSize
  const scale = cellSize * 0.75;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    if (data.isMovable) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.06;
      groupRef.current.scale.setScalar(pulse);
      groupRef.current.position.y =
        y + Math.sin(clock.elapsedTime * 4) * 0.03;
    } else {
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
    >
      {/* Shadow disc */}
      <mesh
        position={[0, -0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[0.2 * scale, 16]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.2}
        />
      </mesh>

      {/* Base disc */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.18 * scale, 0.2 * scale, 0.06 * scale, 24]} />
        <meshStandardMaterial
          color={hex}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Body (tapered cylinder) */}
      <mesh position={[0, 0.14 * scale, 0]} castShadow>
        <cylinderGeometry
          args={[0.11 * scale, 0.17 * scale, 0.22 * scale, 20]}
        />
        <meshStandardMaterial
          color={hex}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Neck ring */}
      <mesh position={[0, 0.28 * scale, 0]} castShadow>
        <cylinderGeometry
          args={[0.13 * scale, 0.12 * scale, 0.03 * scale, 20]}
        />
        <meshStandardMaterial
          color={hex}
          metalness={0.5}
          roughness={0.15}
        />
      </mesh>

      {/* Head sphere */}
      <mesh position={[0, 0.38 * scale, 0]} castShadow>
        <sphereGeometry args={[0.12 * scale, 24, 24]} />
        <meshStandardMaterial
          color={hex}
          metalness={0.45}
          roughness={0.18}
        />
      </mesh>

      {/* Gold ring if movable */}
      {data.isMovable && (
        <mesh
          position={[0, 0.01, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.22 * scale, 0.28 * scale, 32]} />
          <meshBasicMaterial
            color="#FBBF24"
            side={THREE.DoubleSide}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}

      {/* Subtle gold ring if mine (not movable) */}
      {data.isMine && !data.isMovable && (
        <mesh
          position={[0, 0.01, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.2 * scale, 0.24 * scale, 32]} />
          <meshBasicMaterial
            color="#FBBF24"
            side={THREE.DoubleSide}
            transparent
            opacity={0.35}
          />
        </mesh>
      )}
    </group>
  );
}

// ============================================================
// Board3D — Canvas overlay on the SVG board grid
// ============================================================
export function Board3D({
  pawns,
  boardSize,
  cellSize,
}: Board3DProps) {
  // World unit scale: each cell = cellSize in world units
  const worldBoardSize = 15 * cellSize;
  const halfWorld = worldBoardSize / 2;

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { pointerEvents: "box-none" },
      ]}
    >
      <Canvas
        style={{ flex: 1 }}
        camera={{
          position: [0, halfWorld * 0.85, halfWorld * 0.45],
          fov: 32,
          near: 0.1,
          far: worldBoardSize * 3,
        }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <ambientLight intensity={0.55} />
        <directionalLight
          position={[6, 12, 6]}
          intensity={0.85}
          castShadow
        />
        <directionalLight
          position={[-4, 8, -4]}
          intensity={0.3}
          color="#A855F7"
        />
        <pointLight
          position={[0, 8, 0]}
          intensity={0.2}
          color="#FFD700"
        />
        <hemisphereLight
          args={["#1E1A35", "#0D0A1A", 0.35]}
        />
        <group>
          {pawns.map((p) => (
            <Pawn key={p.id} data={p} cellSize={cellSize} />
          ))}
        </group>
      </Canvas>
    </View>
  );
}

// ============================================================
// buildPawn3DData — build pawn list from room state for 3D
// ============================================================
export function buildPawn3DData(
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
): Pawn3DData[] {
  const result: Pawn3DData[] = [];
  for (const player of players) {
    const myColor = player.color;
    const isMine = player.userId === myUserId;
    for (const token of player.tokens) {
      let r: number;
      let c: number;
      if (token.progress === -1) {
        const slot = BASE_TOKEN_SLOTS[myColor]?.[token.id];
        if (!slot) continue;
        [r, c] = slot;
      } else {
        const coord = tokenToCoord(myColor, token.progress);
        if (!coord) continue;
        [r, c] = coord;
      }
      const isMovable =
        isMyTurn && isMine && movableTokenIds.includes(token.id);
      result.push({
        id: `${player.socketId}-${token.id}`,
        color: myColor,
        tokenId: token.id,
        r,
        c,
        isMovable,
        isMine,
        onSelect: () => onSelectToken(token.id),
      });
    }
  }
  return result;
}
