"use client";

import { useMemo } from "react";
import { colorHex } from "@/lib/utils";
import { BASE_CORNERS, BASE_TOKEN_SLOTS } from "@/lib/ludo";

interface PawnData {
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

interface LudoBoardProps {
  size?: number;
  pawns?: PawnData[];
  myColor?: string;
}

const GRID = 21;
const ARM_ROWS = 9;
const CENTER = 3;
const CENTER_COL_START = ARM_ROWS;
const CENTER_COL_END = ARM_ROWS + CENTER - 1;

// Colors — dark gaming theme
const BG_COLOR = "#1a1a2e";
const CELL_COLOR = "#F5F0E8";
const CELL_BORDER = "#1A1A1A";
const CENTER_COLOR = "#B0B0B0";
const FICHA_COLOR = "#808080";

type ArmData = Array<[string | number, string, string | number]>;

const TOP_ARM: ArmData = [
  [16, "VIII", 14],
  [17, "VII", 13],
  [18, "VI", 12],
  [19, "V", 11],
  ["F", "IV", "F"],
  [1, "III", 9],
  [2, "II", 8],
  [3, "I", 7],
  [4, "FICHA", 6],
];

const BOTTOM_ARM: ArmData = [
  [6, "VIII", 4],
  [7, "VII", 3],
  [8, "VI", 2],
  [9, "V", 1],
  ["F", "IV", "F"],
  [11, "III", 19],
  [12, "II", 18],
  [13, "I", 17],
  [14, "FICHA", 16],
];

const LEFT_ARM: ArmData = [
  [14, "FICHA", 16],
  [13, "I", 17],
  [12, "II", 18],
  [11, "III", 19],
  ["F", "IV", "F"],
  [9, "V", 1],
  [8, "VI", 2],
  [7, "VII", 3],
  [6, "VIII", 4],
];

const RIGHT_ARM: ArmData = [
  [5, "VIII", 5],
  [4, "VII", 6],
  [3, "VI", 7],
  [2, "V", 8],
  ["F", "IV", "F"],
  [1, "III", 9],
  [19, "II", 11],
  [18, "I", 12],
  [17, "FICHA", 13],
];

const BASE_FILL: Record<string, string> = {
  red: "#DC2626",
  green: "#16A34A",
  yellow: "#D97706",
  blue: "#2563EB",
};

const ARM_COLORS: Record<string, string> = {
  top: "#DC2626",
  right: "#16A34A",
  bottom: "#D97706",
  left: "#2563EB",
};

function isInCross(row: number, col: number): boolean {
  if (row < ARM_ROWS && col >= CENTER_COL_START && col <= CENTER_COL_END) return true;
  if (row >= ARM_ROWS + CENTER && col >= CENTER_COL_START && col <= CENTER_COL_END) return true;
  if (row >= ARM_ROWS && row < ARM_ROWS + CENTER && col < CENTER_COL_START) return true;
  if (row >= ARM_ROWS && row < ARM_ROWS + CENTER && col > CENTER_COL_END) return true;
  if (row >= ARM_ROWS && row < ARM_ROWS + CENTER && col >= CENTER_COL_START && col <= CENTER_COL_END) return true;
  return false;
}

function isCenterCell(row: number, col: number): boolean {
  return row >= ARM_ROWS && row < ARM_ROWS + CENTER && col >= CENTER_COL_START && col <= CENTER_COL_END;
}

function getArmInfo(row: number, col: number): {
  arm: string; armRow: number; armCol: number;
} | null {
  if (row < ARM_ROWS && col >= CENTER_COL_START && col <= CENTER_COL_END) {
    return { arm: "top", armRow: ARM_ROWS - 1 - row, armCol: col - CENTER_COL_START };
  }
  if (row >= ARM_ROWS + CENTER && col >= CENTER_COL_START && col <= CENTER_COL_END) {
    return { arm: "bottom", armRow: row - (ARM_ROWS + CENTER), armCol: col - CENTER_COL_START };
  }
  if (row >= ARM_ROWS && row < ARM_ROWS + CENTER && col < CENTER_COL_START) {
    return { arm: "left", armRow: col, armCol: row - ARM_ROWS };
  }
  if (row >= ARM_ROWS && row < ARM_ROWS + CENTER && col > CENTER_COL_END) {
    return { arm: "right", armRow: col - CENTER_COL_END - 1, armCol: row - ARM_ROWS };
  }
  return null;
}

function getCellContent(row: number, col: number): {
  text: string; fillColor: string; textColor: string; fontWeight: string; fontSize: number;
} | null {
  if (isCenterCell(row, col)) {
    const isCorner = (row === ARM_ROWS || row === ARM_ROWS + CENTER - 1) && 
                     (col === CENTER_COL_START || col === CENTER_COL_END);
    if (isCorner) {
      return { text: "5", fillColor: CENTER_COLOR, textColor: "#1A1A1A", fontWeight: "900", fontSize: 0.32 };
    }
    const isTopMid = row === ARM_ROWS && col === 10;
    const isBottomMid = row === ARM_ROWS + CENTER - 1 && col === 10;
    const isLeftMid = col === CENTER_COL_START && row === 10;
    const isRightMid = col === CENTER_COL_END && row === 10;
    if (isTopMid || isBottomMid || isLeftMid || isRightMid) {
      return { text: "IX", fillColor: CENTER_COLOR, textColor: "#1A1A1A", fontWeight: "900", fontSize: 0.32 };
    }
    return null;
  }
  const armInfo = getArmInfo(row, col);
  if (!armInfo) return null;
  const { arm, armRow, armCol } = armInfo;

  let data: ArmData;
  switch (arm) {
    case "top": data = TOP_ARM; break;
    case "bottom": data = BOTTOM_ARM; break;
    case "left": data = LEFT_ARM; break;
    case "right": data = RIGHT_ARM; break;
    default: return null;
  }

  const rowData = data[armRow];
  if (!rowData) return null;

  if (armCol === 1) {
    const centerText = String(rowData[1]);
    const isFicha = centerText === "FICHA";
    const isF = armRow === 4;
    const fillColor = isFicha ? FICHA_COLOR : CELL_COLOR;
    const fontSize = isFicha ? 0.22 : isF ? 0.35 : 0.32;
    return { text: centerText, fillColor, textColor: "#1A1A1A", fontWeight: "900", fontSize };
  }

  const num = armCol === 0 ? rowData[0] : rowData[2];
  const isF = armRow === 4 && num === "F";
  const armColor = ARM_COLORS[arm] || CELL_COLOR;
  const fillColor = isF ? armColor : CELL_COLOR;
  const textColor = isF ? "#FFFFFF" : "#1A1A1A";
  return { text: String(num), fillColor, textColor, fontWeight: "700", fontSize: 0.35 };
}

export function LudoBoard({ size = 480, pawns = [], myColor }: LudoBoardProps) {
  const cellSize = size / GRID;

  const cells = useMemo(() => {
    const result: Array<{
      key: string; row: number; col: number;
      x: number; y: number; w: number; h: number;
      content: ReturnType<typeof getCellContent>;
      isC: boolean;
    }> = [];
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        if (!isInCross(row, col)) continue;
        result.push({
          key: `${row}-${col}`,
          row, col,
          x: col * cellSize,
          y: row * cellSize,
          w: cellSize,
          h: cellSize,
          content: getCellContent(row, col),
          isC: isCenterCell(row, col),
        });
      }
    }
    return result;
  }, [cellSize]);

  const baseAreas = useMemo(() => {
    const colors = ["red", "green", "yellow", "blue"] as const;
    return colors.map((color) => ({
      color,
      corners: BASE_CORNERS[color],
      fill: BASE_FILL[color],
    }));
  }, []);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width="100%"
      height="100%"
      style={{
        display: "block",
        backgroundColor: BG_COLOR,
        borderRadius: "12px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
      }}
    >
      <rect x="0" y="0" width={size} height={size} fill={BG_COLOR} rx="12" />

      {baseAreas.map(({ color, corners, fill }) => (
        <rect
          key={`base-${color}`}
          x={corners.c0 * cellSize}
          y={corners.r0 * cellSize}
          width={(corners.c1 - corners.c0 + 1) * cellSize}
          height={(corners.r1 - corners.r0 + 1) * cellSize}
          fill={fill}
          opacity={0.15}
          rx="4"
        />
      ))}

      {cells.map(({ key, x, y, w, h, content, isC }) => (
        <g key={key}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill={isC ? CENTER_COLOR : content?.fillColor || CELL_COLOR}
            stroke={CELL_BORDER}
            strokeWidth={0.5}
            rx={1}
          />
          {content && (
            <text
              x={x + w / 2}
              y={y + h / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={cellSize * content.fontSize}
              fill={content.textColor}
              fontWeight={content.fontWeight}
              fontFamily="Arial, Helvetica, sans-serif"
            >
              {content.text}
            </text>
          )}
        </g>
      ))}

      <g transform={`translate(${(ARM_ROWS + 1) * cellSize + cellSize / 2}, ${(ARM_ROWS + 1) * cellSize + cellSize / 2})`}>
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={cellSize * 0.6}
          fill="#FFD700"
          fontWeight="900"
        >
          ★
        </text>
      </g>

      {pawns.map((pawn) => {
        const hex = colorHex(pawn.color);
        const cx = pawn.c * cellSize + cellSize / 2;
        const cy = pawn.r * cellSize + cellSize / 2;
        const r = cellSize * 0.28;
        const isMovable = pawn.isMovable;
        const isMine = pawn.isMine;

        return (
          <g
            key={pawn.id}
            onClick={() => {
              if (isMovable) pawn.onSelect();
            }}
            style={{ cursor: isMovable ? "pointer" : "default" }}
          >
            <circle cx={cx + 1.5} cy={cy + 1.5} r={r} fill="#000" opacity={0.3} />

            {isMovable && (
              <circle
                cx={cx} cy={cy} r={r + 4}
                fill="none"
                stroke="#FBBF24"
                strokeWidth={2.5}
                opacity={0.85}
              >
                <animate
                  attributeName="r"
                  values={`${r + 3};${r + 6};${r + 3}`}
                  dur="1.2s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.85;0.4;0.85"
                  dur="1.2s"
                  repeatCount="indefinite"
                />
              </circle>
            )}

            {isMine && !isMovable && (
              <circle
                cx={cx} cy={cy} r={r + 3}
                fill="none"
                stroke="#FBBF24"
                strokeWidth={1.5}
                opacity={0.35}
              />
            )}

            <circle cx={cx} cy={cy} r={r} fill={hex} stroke="#FFF" strokeWidth={2} />

            <circle
              cx={cx - r * 0.3}
              cy={cy - r * 0.3}
              r={r * 0.3}
              fill="#FFF"
              opacity={0.3}
            />
          </g>
        );
      })}
    </svg>
  );
}
