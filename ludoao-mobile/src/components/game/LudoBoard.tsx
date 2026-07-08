import React from "react";
import Svg, {
  Rect,
  Polygon,
  Text as SvgText,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
import {
  PATH,
  HOME_STRETCH,
  SAFE_SQUARES,
  BASE_CORNERS,
  COLOR_START,
} from "../../lib/ludo";
import { colorHex } from "../../lib/utils";

const BOARD_SIZE = 15;
const COLORS_LIST = ["red", "green", "yellow", "blue"] as const;

interface LudoBoardProps {
  size?: number;
}

export function LudoBoard({ size = 100 }: LudoBoardProps) {
  const cell = size / BOARD_SIZE;

  return (
    <Svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%">
      {/* Background */}
      <Rect x="0" y="0" width={size} height={size} fill="#0D0D1A" rx={cell * 0.5} />

      {/* Base areas - colored corner platforms */}
      {COLORS_LIST.map((color) => {
        const corner = BASE_CORNERS[color];
        const x = corner.c0 * cell;
        const y = corner.r0 * cell;
        const w = (corner.c1 - corner.c0 + 1) * cell;
        const h = (corner.r1 - corner.r0 + 1) * cell;
        return (
          <React.Fragment key={`base-${color}`}>
            <Rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill={colorHex(color)}
              opacity={0.25}
              rx={cell * 0.3}
            />
            <Rect
              x={x + cell * 0.05}
              y={y + cell * 0.05}
              width={w - cell * 0.1}
              height={h - cell * 0.1}
              fill={colorHex(color)}
              opacity={0.12}
              rx={cell * 0.2}
            />
          </React.Fragment>
        );
      })}

      {/* Path cells */}
      {PATH.map(([r, c], idx) => {
        const x = c * cell;
        const y = r * cell;
        const isSafe = SAFE_SQUARES.has(idx);
        const isFicha = COLORS_LIST.some((color) => COLOR_START[color] === idx);
        let fillColor = "#2A2A4A";
        if (isFicha) fillColor = "#4A3A1A";
        else if (isSafe) fillColor = "#1E3A5F";

        return (
          <React.Fragment key={`path-${idx}`}>
            <Rect
              x={x + cell * 0.06}
              y={y + cell * 0.06}
              width={cell * 0.88}
              height={cell * 0.88}
              fill={fillColor}
              rx={cell * 0.12}
            />
            {isFicha && (
              <Rect
                x={x + cell * 0.03}
                y={y + cell * 0.03}
                width={cell * 0.94}
                height={cell * 0.94}
                fill="none"
                stroke={colorHex(
                  COLORS_LIST.find((c) => COLOR_START[c] === idx) || "red"
                )}
                strokeWidth={cell * 0.04}
                rx={cell * 0.15}
                opacity={0.8}
              />
            )}
            {isFicha && (
              <SvgText
                x={x + cell / 2}
                y={y + cell / 2 + cell * 0.08}
                textAnchor="middle"
                fontSize={cell * 0.35}
                fill="#1a1a2e"
                fontWeight="bold"
              >
                ★
              </SvgText>
            )}
            {!isFicha && isSafe && (
              <SvgText
                x={x + cell / 2}
                y={y + cell / 2 + cell * 0.06}
                textAnchor="middle"
                fontSize={cell * 0.2}
                fill="#555555"
              >
                •
              </SvgText>
            )}
          </React.Fragment>
        );
      })}

      {/* Home-stretch cells */}
      {COLORS_LIST.map((color) =>
        HOME_STRETCH[color].map(([r, c], idx) => {
          const x = c * cell;
          const y = r * cell;
          const roman = ["I", "II", "III", "IV", "V"];
          return (
            <React.Fragment key={`hs-${color}-${idx}`}>
              <Rect
                x={x + cell * 0.06}
                y={y + cell * 0.06}
                width={cell * 0.88}
                height={cell * 0.88}
                fill={colorHex(color)}
                opacity={0.7}
                rx={cell * 0.12}
              />
              <SvgText
                x={x + cell / 2}
                y={y + cell / 2 + cell * 0.06}
                textAnchor="middle"
                fontSize={cell * 0.22}
                fill="#FFFFFF"
                fontWeight="bold"
              >
                {roman[idx]}
              </SvgText>
            </React.Fragment>
          );
        })
      )}

      {/* Center area - 4 colored triangles + trophy */}
      {(() => {
        const cx = 7 * cell;
        const cy = 7 * cell;
        const s = cell * 1.8;
        const tris = [
          { pts: `${cx},${cy} ${cx + s},${cy} ${cx + s / 2},${cy + s / 2}`, color: colorHex("red") },
          { pts: `${cx + s},${cy} ${cx + s},${cy + s} ${cx + s / 2},${cy + s / 2}`, color: colorHex("green") },
          { pts: `${cx + s},${cy + s} ${cx},${cy + s} ${cx + s / 2},${cy + s / 2}`, color: colorHex("yellow") },
          { pts: `${cx},${cy + s} ${cx},${cy} ${cx + s / 2},${cy + s / 2}`, color: colorHex("blue") },
        ];
        return (
          <>
            <Rect
              x={cx}
              y={cy}
              width={s}
              height={s}
              fill="#1A1A35"
              rx={cell * 0.15}
            />
            {tris.map((t, i) => (
              <Polygon key={`tri-${i}`} points={t.pts} fill={t.color} opacity={0.6} />
            ))}
            <SvgText
              x={cx + s / 2}
              y={cy + s / 2 + cell * 0.2}
              textAnchor="middle"
              fontSize={cell * 0.5}
            >
              🏆
            </SvgText>
          </>
        );
      })()}
    </Svg>
  );
}
