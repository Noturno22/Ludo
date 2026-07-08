export const PATH: Array<[number, number]> = [
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],
  [0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0],
];

export const HOME_STRETCH: Record<string, Array<[number, number]>> = {
  red: [[7,1],[7,2],[7,3],[7,4],[7,5]],
  green: [[1,7],[2,7],[3,7],[4,7],[5,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9]],
  blue: [[13,7],[12,7],[11,7],[10,7],[9,7]],
};

export const COLOR_START: Record<string, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_SQUARES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export interface Token {
  id: number;
  progress: number;
}

export function tokenToCoord(color: string, progress: number): [number, number] | null {
  if (progress < 0) return null;
  if (progress <= 50) return PATH[(COLOR_START[color] + progress) % 52];
  if (progress <= 55) return HOME_STRETCH[color][progress - 51];
  return [7, 7];
}

export function tokenPathIndex(color: string, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (COLOR_START[color] + progress) % 52;
}

export function getMovableTokens(tokens: Token[], dice: number): number[] {
  const movable: number[] = [];
  for (const t of tokens) {
    if (t.progress === 56) continue;
    if (t.progress === -1) {
      if (dice === 6) movable.push(t.id);
    } else {
      if (t.progress + dice <= 56) movable.push(t.id);
    }
  }
  return movable;
}

export const BASE_TOKEN_SLOTS: Record<string, Array<[number, number]>> = {
  red: [[1.5,1.5],[1.5,3.5],[3.5,1.5],[3.5,3.5]],
  green: [[1.5,10.5],[1.5,12.5],[3.5,10.5],[3.5,12.5]],
  yellow: [[10.5,10.5],[10.5,12.5],[12.5,10.5],[12.5,12.5]],
  blue: [[10.5,1.5],[10.5,3.5],[12.5,1.5],[12.5,3.5]],
};

export const BASE_CORNERS: Record<string, { r0: number; r1: number; c0: number; c1: number }> = {
  red: { r0: 0, r1: 5, c0: 0, c1: 5 },
  green: { r0: 0, r1: 5, c0: 9, c1: 14 },
  yellow: { r0: 9, r1: 14, c0: 9, c1: 14 },
  blue: { r0: 9, r1: 14, c0: 0, c1: 5 },
};

export const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export function createTokens(): Token[] {
  return [
    { id: 0, progress: -1 },
    { id: 1, progress: -1 },
    { id: 2, progress: -1 },
    { id: 3, progress: -1 },
  ];
}

export function countAtBase(tokens: Token[]): number {
  return tokens.filter((t) => t.progress === -1).length;
}

export function countFinished(tokens: Token[]): number {
  return tokens.filter((t) => t.progress === 56).length;
}

export const COLORS = ["red", "green", "yellow", "blue"] as const;
export type Color = (typeof COLORS)[number];
