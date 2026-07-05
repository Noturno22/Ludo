"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Trophy,
  Dices,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavStore } from "@/lib/stores";
import {
  PATH,
  HOME_STRETCH,
  SAFE_SQUARES,
  BASE_CORNERS,
  COLOR_START,
  tokenToCoord,
  type Token,
} from "@/lib/ludo";
import { cn, colorClass, formatKz } from "@/lib/utils";
import { api } from "@/lib/api";

interface MoveRecord {
  t: number;
  socketId: string;
  userId: string;
  username: string;
  color: string;
  dice: number;
  tokenId: number;
  progress: number;
  captured: boolean;
}

interface ReplayItem {
  id: string;
  roomId: string;
  roomName: string;
  winnerId: string | null;
  winnerName: string | null;
  prizePool: number;
  moves: string;
  durationSec: number;
  playedAt: string;
}

const COLOR_SLOTS = ["red", "green", "yellow", "blue"] as const;
const ENTRY_ARROWS: Record<string, string> = { red: "→", green: "↓", yellow: "←", blue: "↑" };

interface Player {
  socketId: string;
  userId: string;
  username: string;
  color: "red" | "green" | "yellow" | "blue";
  tokens: Token[];
}

/** Derive the list of players and their final token state from a move list. */
function derivePlayersFromMoves(moves: MoveRecord[]): Player[] {
  const playerMap = new Map<string, Player>();
  for (const m of moves) {
    if (!playerMap.has(m.userId)) {
      playerMap.set(m.userId, {
        socketId: m.socketId,
        userId: m.userId,
        username: m.username,
        color: m.color as Player["color"],
        tokens: [
          { id: 0, progress: -1 },
          { id: 1, progress: -1 },
          { id: 2, progress: -1 },
          { id: 3, progress: -1 },
        ],
      });
    }
  }
  return Array.from(playerMap.values());
}

/** Apply the first `step` moves to the player state and return the resulting snapshot. */
function applyMoves(moves: MoveRecord[], step: number): Player[] {
  const players = derivePlayersFromMoves(moves);
  for (let i = 0; i < step && i < moves.length; i++) {
    const m = moves[i];
    if (m.tokenId < 0) continue; // pass / no-op
    const p = players.find((x) => x.userId === m.userId);
    if (!p) continue;
    const t = p.tokens.find((tk) => tk.id === m.tokenId);
    if (!t) continue;
    t.progress = m.progress;
  }
  return players;
}

export default function ReplayViewerScreen() {
  const back = useNavStore((s) => s.back);
  const replayId = useNavStore((s) => s.params.replayId as string | undefined);
  const [replay, setReplay] = useState<ReplayItem | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!replayId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ replays: ReplayItem[] }>("/api/replay");
        if (cancelled) return;
        const found = res.replays.find((r) => r.id === replayId);
        if (found) setReplay(found);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [replayId]);

  const moves: MoveRecord[] = useMemo(() => {
    if (!replay) return [];
    try {
      const parsed = JSON.parse(replay.moves);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [replay]);

  const players = useMemo(() => applyMoves(moves, step), [moves, step]);
  const currentMove = step > 0 ? moves[step - 1] : null;

  if (!replay) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  function next() {
    setStep((s) => Math.min(moves.length, s + 1));
  }
  function prev() {
    setStep((s) => Math.max(0, s - 1));
  }
  function reset() {
    setStep(0);
  }

  return (
    <div className="min-h-screen px-3 py-3">
      <header className="flex items-center justify-between gap-2">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold flex items-center justify-center gap-2">
            {replay.roomName}
            <Badge className="bg-purple/30 text-[9px] text-purple-foreground">REPLAY</Badge>
          </p>
          <p className="text-[10px] text-muted-foreground">
            🏆 {replay.winnerName || "—"} · {formatKz(replay.prizePool)}
          </p>
        </div>
        <div className="w-6" />
      </header>

      {/* Players row */}
      <div className="mt-2 grid grid-cols-4 gap-2">
        {players.map((p) => (
          <div
            key={p.userId}
            className={cn(
              "rounded-xl border-2 p-2 text-center",
              currentMove?.userId === p.userId ? "border-gold glow-gold" : "border-white/5",
              colorClass(p.color),
            )}
          >
            <p className="truncate text-[10px] font-bold text-white">{p.username}</p>
            <p className="text-[9px] text-white/80">
              🏁 {p.tokens.filter((t) => t.progress === 56).length}/4
            </p>
          </div>
        ))}
        {Array.from({ length: Math.max(0, 4 - players.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="rounded-xl border-2 border-dashed border-white/10 p-2 text-center text-[10px] text-muted-foreground"
          >
            —
          </div>
        ))}
      </div>

      {/* Board */}
      <div className="mt-3 flex justify-center">
        <Board players={players} highlightToken={currentMove} />
      </div>

      {/* Step controls */}
      <div className="glass mt-4 rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Lance</span>
          <span className="font-bold text-gold">
            {step} / {moves.length}
          </span>
        </div>
        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-gold to-amber-500"
            style={{ width: `${moves.length > 0 ? (step / moves.length) * 100 : 0}%` }}
          />
        </div>

        {currentMove && (
          <div className="mb-3 rounded-xl bg-white/5 p-3 text-xs">
            <p className="flex items-center gap-2">
              <Dices className="h-3.5 w-3.5 text-gold" />
              <span className="font-bold">{currentMove.username}</span>
              <span className="text-muted-foreground">tirou</span>
              <span className="rounded-md bg-gold/20 px-1.5 py-0.5 font-bold text-gold">
                {currentMove.dice}
              </span>
            </p>
            {currentMove.tokenId >= 0 && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Moveu a peça #{currentMove.tokenId + 1} para a posição {currentMove.progress}
                {currentMove.captured && " · 💥 capturou uma peça!"}
              </p>
            )}
            {currentMove.tokenId < 0 && (
              <p className="mt-1 text-[11px] text-muted-foreground">Sem jogada possível.</p>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            onClick={prev}
            disabled={step === 0}
            variant="outline"
            size="icon"
            className="border-white/15"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button onClick={next} disabled={step >= moves.length} className="flex-1 bg-gold text-black">
            {step >= moves.length ? "Fim" : "Próximo"}
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
          <Button onClick={reset} variant="outline" size="icon" className="border-white/15">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {step === moves.length && replay.winnerName && (
        <div className="glass mt-4 flex items-center justify-center gap-2 rounded-2xl p-4 text-center">
          <Trophy className="h-5 w-5 text-gold" />
          <p className="text-sm font-bold text-gold">
            {replay.winnerName} venceu esta partida!
          </p>
        </div>
      )}
    </div>
  );
}

// =====================================================================
// Replay Board — same look as GameScreen but without interactivity
// =====================================================================
function Board({
  players,
  highlightToken,
}: {
  players: Player[];
  highlightToken: MoveRecord | null;
}) {
  const cellTokens = useMemo(() => {
    const map = new Map<string, Array<{ player: Player; token: Token }>>();
    for (const p of players) {
      for (const t of p.tokens) {
        const coord = tokenToCoord(p.color, t.progress);
        if (!coord) continue;
        const key = `${coord[0]}-${coord[1]}`;
        const arr = map.get(key) || [];
        arr.push({ player: p, token: t });
        map.set(key, arr);
      }
    }
    return map;
  }, [players]);

  const isBaseCell = (r: number, c: number): string | null => {
    for (const color of COLOR_SLOTS) {
      const corner = BASE_CORNERS[color];
      if (r >= corner.r0 && r <= corner.r1 && c >= corner.c0 && c <= corner.c1) return color;
    }
    return null;
  };
  const isPathCell = (r: number, c: number) => PATH.some(([pr, pc]) => pr === r && pc === c);
  const isHomeStretch = (r: number, c: number): string | null => {
    for (const color of Object.keys(HOME_STRETCH)) {
      if (HOME_STRETCH[color].some(([hr, hc]) => hr === r && hc === c)) return color;
    }
    return null;
  };
  const isCenter = (r: number, c: number) => r >= 6 && r <= 8 && c >= 6 && c <= 8;
  const isSafePathCell = (r: number, c: number) => {
    const idx = PATH.findIndex(([pr, pc]) => pr === r && pc === c);
    if (idx < 0) return false;
    return SAFE_SQUARES.has(idx);
  };
  const entryColor = (r: number, c: number): string | null => {
    for (const color of COLOR_SLOTS) {
      const startIdx = COLOR_START[color];
      const [er, ec] = PATH[startIdx];
      if (er === r && ec === c) return color;
    }
    return null;
  };

  return (
    <div
      className="grid gap-px rounded-2xl bg-white/10 p-1 ring-1 ring-white/10"
      style={{
        gridTemplateColumns: "repeat(15, 1fr)",
        width: "min(92vw, 380px)",
        aspectRatio: "1 / 1",
      }}
    >
      {Array.from({ length: 15 }).map((_, r) =>
        Array.from({ length: 15 }).map((_, c) => {
          const base = isBaseCell(r, c);
          const home = isHomeStretch(r, c);
          const path = isPathCell(r, c);
          const center = isCenter(r, c);
          const safe = isSafePathCell(r, c);
          const entry = entryColor(r, c);
          const tokens = cellTokens.get(`${r}-${c}`) || [];
          return (
            <div
              key={`${r}-${c}`}
              className={cn(
                "relative flex items-center justify-center text-[8px]",
                base && cn(colorClass(base), "opacity-90"),
                home &&
                  cn(
                    colorClass(home),
                    "before:absolute before:inset-0 before:bg-gradient-to-br before:from-black/30 before:to-transparent before:content-['']",
                  ),
                path && !base && !home && "bg-white/10",
                center && "bg-gradient-to-br from-purple/50 via-purple/30 to-gold/30",
              )}
            >
              {center && r === 7 && c === 7 && (
                <motion.span
                  animate={{ rotate: [0, 8, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="relative z-10 text-2xl drop-shadow-[0_0_8px_rgba(255,215,0,0.6)]"
                >
                  🏆
                </motion.span>
              )}
              {safe && !center && (
                <span className="absolute right-0 top-0 text-[10px] leading-none text-gold/80 drop-shadow-[0_0_2px_rgba(0,0,0,0.8)]">
                  ★
                </span>
              )}
              {entry && !center && (
                <span
                  className="absolute inset-0 flex items-center justify-center text-[12px] font-bold leading-none opacity-70"
                  style={{
                    color:
                      entry === "red"
                        ? "#FCA5A5"
                        : entry === "green"
                        ? "#86EFAC"
                        : entry === "yellow"
                        ? "#FDE68A"
                        : "#93C5FD",
                  }}
                >
                  {ENTRY_ARROWS[entry]}
                </span>
              )}
              {tokens.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
                  {tokens.map(({ player, token }, i) => {
                    const isHighlighted =
                      highlightToken &&
                      highlightToken.userId === player.userId &&
                      highlightToken.tokenId === token.id;
                    return (
                      <span
                        key={`${player.userId}-${token.id}-${i}`}
                        className={cn(
                          "ludo-token h-3 w-3 border",
                          colorClass(player.color),
                          isHighlighted && "ring-2 ring-gold glow-gold scale-125",
                        )}
                      />
                      );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
