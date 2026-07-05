"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  MessageSquare,
  Send,
  Trophy,
  Loader2,
  Dices,
  LogOut,
  Crown,
  Info,
  MoreVertical,
  BookOpen,
  UserPlus,
  Settings,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, isDemoMode } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { getSocket } from "@/lib/socket";
import {
  PATH,
  HOME_STRETCH,
  SAFE_SQUARES,
  BASE_CORNERS,
  BASE_TOKEN_SLOTS,
  COLOR_START,
  tokenToCoord,
  type Token,
} from "@/lib/ludo";
import { cn, colorClass, glowClass, colorHex, formatKz } from "@/lib/utils";
import { playDiceRoll, playDiceLand, playMove, playCapture, playWin, playLose, playTurnStart } from "@/lib/sounds";
import type { WalletInfo } from "@/lib/types";
import { Board3D, buildPawnData } from "@/components/game/Board3D";
import { Dice3D } from "@/components/game/Dice3D";

interface Player {
  socketId: string;
  userId: string;
  username: string;
  avatar: string;
  color: "red" | "green" | "yellow" | "blue";
  isHost: boolean;
  isReady: boolean;
  tokens: Token[];
  tokensAtBase: number;
  tokensFinished: number;
  position?: number;
}

interface ChatMsg {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  type: "USER" | "SYSTEM" | "EMOTE";
  timestamp: number;
}

interface RoomState {
  id: string;
  name: string;
  betAmount: number;
  maxPlayers: number;
  status: "WAITING" | "COUNTDOWN" | "PLAYING" | "FINISHED";
  currentTurn: string | null;
  diceValue: number | null;
  diceRolled: boolean;
  movableTokenIds?: number[];
  winnerId?: string | null;
  prizePool: number;
  countdownEndsAt?: number;
  turnEndsAt?: number;
  players: Player[];
  chatMessages: ChatMsg[];
}

const COLOR_SLOTS = ["red", "green", "yellow", "blue"] as const;
const REACTION_EMOJIS = ["👍", "🔥", "😂", "😮", "❤️", "🎉"];

interface FloatingReaction {
  id: string;
  emoji: string;
  username: string;
  x: number; // percentage 0..100
}

interface TrailDot {
  id: string;
  x: number;
  y: number;
}

interface CaptureExplosion {
  id: string;
  socketId: string;
  tokenId: number;
  color: string;
  x: number; // percentage 0..100 (board-relative)
  y: number;
  at: number;
}

interface CapturedToken {
  id: string;
  color: string;
  tokenId: number;
  username: string;
  baseX: number; // base slot position (percentage of board)
  baseY: number;
  startX: number; // capture cell position (percentage of board)
  startY: number;
  at: number;
}

export default function GameScreen() {
  const navigate = useNavStore((s) => s.navigate);
  const reset = useNavStore((s) => s.reset);
  const toast = useToast();
  const { user, setWallet } = useAuthStore();
  const roomId = useNavStore((s) => s.params.roomId as string | undefined);

  const [room, setRoom] = useState<RoomState | null>(null);
  const [rolling, setRolling] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [winner, setWinner] = useState<{
    userId: string;
    username: string;
    avatar: string;
    prizePool: number;
  } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [turnRemaining, setTurnRemaining] = useState<number>(30);
  const [demoBadge, setDemoBadge] = useState(false);
  const [rollHistory, setRollHistory] = useState<number[]>([]);
  const [showSparkles, setShowSparkles] = useState(false);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [trailDots, setTrailDots] = useState<TrailDot[]>([]);
  const [showTurnBanner, setShowTurnBanner] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [captureExplosions, setCaptureExplosions] = useState<CaptureExplosion[]>([]);
  const [capturedTokens, setCapturedTokens] = useState<CapturedToken[]>([]);
  const [animatingToken, setAnimatingToken] = useState<{ socketId: string; tokenId: number } | null>(null);
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>({});
  const [currentRound] = useState(1);
  const [totalRounds] = useState(10);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  // Track which tokens are off-base so we can detect captures
  const prevProgressRef = useRef<Record<string, number>>({});
  // Track previous currentTurn to detect when it becomes MY turn
  const prevTurnRef = useRef<string | null>(null);
  // Track previous token position to render the trail
  const prevTokenCellRef = useRef<Record<string, [number, number]>>({});
  // Track whether we've already saved a replay for this game
  const replaySavedRef = useRef<boolean>(false);

  // Save a replay entry to the server (best-effort, fire-and-forget).
  // Declared before the useEffect that calls it so the lint rule is happy.
  async function saveReplay(w: {
    userId: string;
    username: string;
    prizePool: number;
    roomName?: string;
    moves?: unknown[];
  }) {
    try {
      await api("/api/replay", {
        method: "POST",
        body: {
          roomId,
          roomName: w.roomName || "Sala",
          winnerId: w.userId,
          winnerName: w.username,
          prizePool: w.prizePool,
          moves: w.moves || [],
          durationSec: 0,
        },
      });
    } catch {
      /* best-effort */
    }
  }

  // Connect socket
  useEffect(() => {
    if (!roomId || !user) return;
    setDemoBadge(isDemoMode());
    const sock = getSocket();
    if (!sock) return;
    socketRef.current = sock;
    if (!sock.connected) sock.connect();

    const emitJoin = () => {
      sock.emit("room:join", {
        roomId,
        userId: user.id,
        username: user.username,
        avatar: user.avatar,
      });
    };
    if (sock.connected) emitJoin();
    sock.on("connect", emitJoin);

    const onState = (s: RoomState) => {
      // Track previous progress so we can detect captures when room:state
      // arrives (fallback path — primary capture signal comes from
      // game:move-update which carries the capturedTokens array).
      for (const p of s.players) {
        if (!p.tokens) continue;
        for (const t of p.tokens) {
          const key = `${p.userId}-${t.id}`;
          prevProgressRef.current[key] = t.progress;
        }
      }

      // Detect turn change to ME → show banner + chime
      const me = s.players.find((p) => p.userId === user.id);
      if (me && s.status === "PLAYING") {
        if (
          prevTurnRef.current !== null &&
          prevTurnRef.current !== s.currentTurn &&
          s.currentTurn === me.socketId
        ) {
          setShowTurnBanner(true);
          playTurnStart();
          setTimeout(() => setShowTurnBanner(false), 2000);
        }
        prevTurnRef.current = s.currentTurn;
      }

      setRoom(s);
    };
    const onDice = (d: { value: number; rolledBy: string; movableTokenIds?: number[] }) => {
      setRolling(false);
      setRollHistory((h) => [d.value, ...h].slice(0, 5));
      // Roll sound plays immediately when the user clicks "Lançar Dado" (in
      // rollDice() below); here the dice has finished tumbling, so play the
      // landing clack.
      playDiceLand();
      setShowSparkles(true);
      setTimeout(() => setShowSparkles(false), 700);
    };
    const onMoveUpdate = (info: {
      socketId: string;
      userId: string;
      username: string;
      color: string;
      tokenId: number;
      progress: number;
      captured?: boolean;
      capturedTokens?: Array<{ color: string; tokenId: number; username: string; socketId: string }>;
      finished?: boolean;
    }) => {
      playMove();
      setAnimatingToken({ socketId: info.socketId, tokenId: info.tokenId });
      setTimeout(() => setAnimatingToken(null), 800);

      // Render a fading trail behind the moving token. We position the dots
      // using the previously-stored cell coordinate, then the new coordinate
      // is computed from the player's color + new token progress.
      const newCoord = tokenToCoord(info.color, info.progress);
      const key = `${info.userId}-${info.tokenId}`;
      const prevCoord = prevTokenCellRef.current[key];
      if (prevCoord && newCoord) {
        // Linearly interpolate 5 dots along the line for a smooth trail
        const dots: TrailDot[] = [];
        for (let i = 1; i <= 5; i++) {
          const t = i / 6;
          const r = prevCoord[0] + (newCoord[0] - prevCoord[0]) * t;
          const c = prevCoord[1] + (newCoord[1] - prevCoord[1]) * t;
          // Convert grid (r,c) → percentage of the 15x15 board
          dots.push({
            id: `${key}-${i}-${Date.now()}`,
            x: (c / 14) * 100,
            y: (r / 14) * 100,
          });
        }
        setTrailDots((cur) => [...cur, ...dots]);
        // Auto-clear after the animation completes
        setTimeout(() => {
          setTrailDots((cur) => cur.filter((d) => !dots.some((x) => x.id === d.id)));
        }, 900);
      }
      if (newCoord) prevTokenCellRef.current[key] = newCoord;

      // Capture animation
      const capList = info.capturedTokens || (info.captured ? [{ color: info.color, tokenId: -1, username: "", socketId: info.socketId }] : []);
      if (capList.length > 0) {
        playCapture();
        const landingCoord = newCoord;
        if (landingCoord) {
          const xPct = (landingCoord[1] / 14) * 100;
          const yPct = (landingCoord[0] / 14) * 100;
          // Explosion at the landing cell
          const explosionId = Math.random().toString(36).slice(2);
          setCaptureExplosions((prev) => [
            ...prev,
            { id: explosionId, socketId: info.socketId, tokenId: info.tokenId, color: info.color, x: xPct, y: yPct, at: Date.now() },
          ]);
          setTimeout(() => {
            setCaptureExplosions((prev) => prev.filter((e) => e.id !== explosionId));
          }, 1200);

          // Blast-off animation for each captured token — flies from the
          // landing cell back to its base slot.
          for (const cap of capList) {
            const baseSlots = BASE_TOKEN_SLOTS[cap.color] || BASE_TOKEN_SLOTS.red;
            // Use the captured token's id if available, otherwise fall back
            // to the first slot.
            const slotIdx = cap.tokenId >= 0 && cap.tokenId < baseSlots.length ? cap.tokenId : 0;
            const slot = baseSlots[slotIdx];
            const capId = Math.random().toString(36).slice(2);
            setCapturedTokens((prev) => [
              ...prev,
              {
                id: capId,
                color: cap.color,
                tokenId: cap.tokenId,
                username: cap.username,
                startX: xPct,
                startY: yPct,
                baseX: (slot[1] / 14) * 100,
                baseY: (slot[0] / 14) * 100,
                at: Date.now(),
              },
            ]);
            setTimeout(() => {
              setCapturedTokens((prev) => prev.filter((c) => c.id !== capId));
            }, 1100);
          }
        }
      }
    };
    const onWinner = (w: {
      userId: string;
      username: string;
      avatar: string;
      prizePool: number;
      roomName?: string;
      moves?: unknown[];
    }) => {
      setWinner({
        userId: w.userId,
        username: w.username,
        avatar: w.avatar,
        prizePool: w.prizePool,
      });
      if (w.userId === user.id) {
        playWin();
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 4000);
      } else {
        playLose();
      }
      // Save a replay entry (client-side, fire-and-forget)
      if (!replaySavedRef.current && w.moves) {
        replaySavedRef.current = true;
        saveReplay(w).catch(() => {});
      }
      api<WalletInfo>("/api/wallet/balance").then(setWallet).catch(() => {});
    };
    const onChat = (m: ChatMsg) => {
      setRoom((r) => (r ? { ...r, chatMessages: [...r.chatMessages, m] } : r));
    };
    const onReaction = (r: { emoji: string; userId: string; username: string }) => {
      const id = Math.random().toString(36).slice(2, 10);
      const x = 10 + Math.random() * 80;
      setReactions((cur) => [...cur, { id, emoji: r.emoji, username: r.username, x }]);
      setReactionCounts((cur) => ({ ...cur, [r.emoji]: (cur[r.emoji] || 0) + 1 }));
      setTimeout(() => {
        setReactions((cur) => cur.filter((rr) => rr.id !== id));
      }, 2200);
    };
    const onErr = (e: { message: string }) => toast.error("Ação inválida", e.message);

    sock.on("room:state", onState);
    sock.on("game:dice", onDice);
    sock.on("game:move-update", onMoveUpdate);
    sock.on("game:winner", onWinner);
    sock.on("chat:message", onChat);
    sock.on("game:reaction", onReaction);
    sock.on("game:error", onErr);

    return () => {
      sock.off("connect", emitJoin);
      sock.off("room:state", onState);
      sock.off("game:dice", onDice);
      sock.off("game:move-update", onMoveUpdate);
      sock.off("game:winner", onWinner);
      sock.off("chat:message", onChat);
      sock.off("game:reaction", onReaction);
      sock.off("game:error", onErr);
    };
  }, [roomId, user?.id]);

  // Countdown effect (3..2..1..GO)
  useEffect(() => {
    if (!room || room.status !== "COUNTDOWN" || !room.countdownEndsAt) {
      setCountdown(null);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((room.countdownEndsAt! - Date.now()) / 1000));
      setCountdown(remaining);
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [room?.status, room?.countdownEndsAt]);

  // Turn timer
  useEffect(() => {
    if (!room || room.status !== "PLAYING" || !room.turnEndsAt) {
      setTurnRemaining(30);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((room.turnEndsAt! - Date.now()) / 1000));
      setTurnRemaining(remaining);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [room?.status, room?.turnEndsAt, room?.currentTurn]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room?.chatMessages.length, showChat]);

  const me = room?.players.find((p) => p.userId === user?.id);
  const isMyTurn = !!room && !!me && room.currentTurn === me.socketId;
  const movableTokenIds: number[] = room?.movableTokenIds ?? [];
  const canRoll = isMyTurn && !rolling && !room?.diceRolled;

  function rollDice() {
    if (!isMyTurn || rolling || room?.diceRolled) return;
    setRolling(true);
    playDiceRoll();
    setShowSparkles(true);
    setTimeout(() => setShowSparkles(false), 700);
    socketRef.current?.emit("game:roll");
  }

  function selectToken(tokenId: number) {
    if (!isMyTurn || !room?.diceRolled) return;
    if (!movableTokenIds.includes(tokenId)) return;
    socketRef.current?.emit("game:select", { tokenId });
  }

  function leaveGame() {
    socketRef.current?.emit("room:leave");
    api("/api/rooms/leave", { method: "POST", body: { roomId } }).catch(() => {});
    reset("home");
  }

  function sendChat() {
    const v = chatInput.trim();
    if (!v) return;
    socketRef.current?.emit("chat:send", { content: v });
    setChatInput("");
  }

  function sendReaction(emoji: string) {
    socketRef.current?.emit("game:reaction", { emoji });
  }

  if (!room) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="game-bg relative min-h-screen px-3 pb-20 pt-3">
      {/* Header — back | room code + info | prize | chat + menu */}
      <header className="flex items-center justify-between gap-2">
        <button onClick={leaveGame} className="rounded-full p-1.5 text-white/80 hover:bg-white/10 hover:text-white">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-white">Sala {room.name.replace("Sala ", "").slice(0, 8)}</span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/10 text-[9px] font-bold text-white/70">
              i
            </span>
            {demoBadge && (
              <span className="rounded-full bg-purple/30 px-1.5 py-0.5 text-[8px] font-bold text-purple-foreground">
                DEMO
              </span>
            )}
          </div>
          <p className="text-[10px] text-white/50">
            Prémio: <span className="font-bold text-emerald-400">{formatKz(room.prizePool)}</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowChat((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/8 text-white/80 hover:bg-white/15"
          >
            <MessageSquare className="h-4 w-4" />
          </button>
          <button className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/8 text-white/80 hover:bg-white/15">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Turn change banner */}
      <AnimatePresence>
        {showTurnBanner && (
          <motion.div
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            className="fixed inset-x-0 top-2 z-50 mx-auto flex max-w-[420px] justify-center"
          >
            <div className="glow-gold rounded-full bg-gradient-to-r from-gold via-amber-400 to-amber-600 px-6 py-2 text-sm font-extrabold text-black shadow-2xl">
              🎉 Tua vez!
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confetti overlay */}
      <AnimatePresence>
        {showConfetti && <Confetti />}
      </AnimatePresence>

      {/* Floating reactions overlay */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px]">
        <AnimatePresence>
          {reactions.map((r) => (
            <motion.div
              key={r.id}
              initial={{ y: 0, opacity: 1, scale: 0.5, x: `${r.x}%` }}
              animate={{ y: -300, opacity: 0, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2, ease: "easeOut" }}
              className="absolute bottom-20 -translate-x-1/2 flex flex-col items-center"
            >
              <span className="text-4xl drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">{r.emoji}</span>
              <span className="mt-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
                {r.username}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Players row — 4 slots with color glow, crown for host, empty = purple + */}
      <div className="mt-3 grid grid-cols-4 gap-2">
        {room.players.map((p) => {
          const active = room.currentTurn === p.socketId;
          const finished = p.tokensFinished ?? countFinished(p.tokens);
          return (
            <div
              key={p.socketId}
              className={cn(
                "relative rounded-2xl border bg-black/40 p-2 text-center backdrop-blur-sm transition-all",
                active ? cn("border-white/30", glowClass(p.color)) : "border-white/8",
              )}
            >
              {/* Color accent bar on top */}
              <div
                className="absolute inset-x-2 top-0 h-0.5 rounded-full"
                style={{ background: colorHex(p.color), opacity: active ? 1 : 0.5 }}
              />
              {/* Crown for host */}
              {p.isHost && (
                <Crown
                  className="absolute -top-1.5 -left-1 z-10 h-4 w-4 drop-shadow-[0_0_3px_rgba(0,0,0,0.8)]"
                  style={{ color: "#FBBF24" }}
                />
              )}
              {/* Avatar with colored ring */}
              <div className="relative mx-auto w-fit">
                <div
                  className="rounded-full p-[2px]"
                  style={{ background: active ? colorHex(p.color) : `${colorHex(p.color)}55` }}
                >
                  <Avatar className="h-7 w-7 border border-black/30 bg-black/40">
                    <AvatarFallback className="text-[11px]">{p.avatar}</AvatarFallback>
                  </Avatar>
                </div>
                <span className="online-dot online-dot-sm" />
              </div>
              <p className="mt-1 truncate text-[9px] font-bold text-white">{p.username}</p>
              <p className="text-[8px] text-white/60">🏁 {finished}/4</p>
            </div>
          );
        })}
        {Array.from({ length: Math.max(0, room.maxPlayers - room.players.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="rounded-2xl border border-purple-500/20 bg-black/30 p-2 text-center"
          >
            <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-purple-600/30 ring-1 ring-purple-400/40">
              <span className="text-sm font-bold text-purple-300">+</span>
            </div>
            <p className="mt-1 text-[9px] text-white/40">À espera...</p>
          </div>
        ))}
      </div>

      {/* Countdown overlay */}
      <AnimatePresence>
        {countdown !== null && countdown > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              key={countdown}
              initial={{ scale: 2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="text-9xl font-extrabold text-gold glow-gold"
            >
              {countdown}
            </motion.div>
          </motion.div>
        )}
        {countdown === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1.2 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="text-8xl font-extrabold text-emerald glow-emerald">GO!</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Board */}
      <div className="mt-3 flex justify-center">
        <Board
          room={room}
          myUserId={user?.id}
          movableTokenIds={movableTokenIds}
          isMyTurn={isMyTurn && !!room.diceRolled}
          onSelectToken={selectToken}
          trailDots={trailDots}
          captureExplosions={captureExplosions}
          capturedTokens={capturedTokens}
          animatingToken={animatingToken}
        />
      </div>

      {/* Turn + dice + reactions — Angolan reference layout */}
      <div className="mt-4 rounded-2xl border border-white/8 bg-black/40 p-3 backdrop-blur-sm">
        {/* Turn timer bar */}
        {room.status === "PLAYING" && (
          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                turnRemaining <= 5 ? "bg-red-500" : turnRemaining <= 10 ? "bg-amber-400" : "bg-amber-500"
              )}
              style={{ width: `${Math.max(0, Math.min(100, (turnRemaining / 30) * 100))}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          {/* Left: current player avatar + "Vez de" + name */}
          <div className="flex items-center gap-2">
            {(() => {
              const turnPlayer = room.players.find((p) => p.socketId === room.currentTurn);
              if (!turnPlayer) return <div className="h-10 w-10" />;
              return (
                <div className="relative">
                  <div
                    className="rounded-full p-[2px]"
                    style={{ background: colorHex(turnPlayer.color) }}
                  >
                    <Avatar className="h-9 w-9 border border-black/30 bg-black/40">
                      <AvatarFallback className="text-xs">{turnPlayer.avatar}</AvatarFallback>
                    </Avatar>
                  </div>
                  {turnPlayer.isHost && (
                    <Crown className="absolute -top-1 -left-1 h-3.5 w-3.5" style={{ color: "#FBBF24" }} />
                  )}
                </div>
              );
            })()}
            <div>
              <p className="text-[10px] text-white/50">Vez de</p>
              <p className="text-sm font-bold" style={{ color: "#D97706" }}>
                {isMyTurn ? "TU!" : currentTurnName(room)}
              </p>
              <p className="text-[9px] text-emerald-400">Boa sorte! 🍀</p>
            </div>
          </div>

          {/* Center: 3D dice (Three.js) on purple radial glow */}
          <div className="relative flex flex-col items-center">
            <div
              className="absolute inset-0 -m-4 rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(124,58,237,0.45) 0%, transparent 70%)",
              }}
            />
            <div className="relative">
              <Dice3D value={room.diceValue} rolling={rolling} size={80} />
            </div>
          </div>

          {/* Right: "Rolagem" label + value badge + extras button */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="text-center">
              <p className="text-[9px] text-white/50">Rolagem</p>
              {room.diceValue ? (
                <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-purple-600/40 text-sm font-bold text-white ring-1 ring-purple-400/50">
                  {room.diceValue}
                </div>
              ) : (
                <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-xs text-white/30">
                  —
                </div>
              )}
            </div>
            <button
              onClick={rollDice}
              disabled={!canRoll}
              className="rounded-full bg-purple-600/40 px-2.5 py-1 text-[9px] font-bold text-white ring-1 ring-purple-400/50 transition hover:bg-purple-600/60 disabled:opacity-40"
            >
              🎲 Rolagens extras!
            </button>
          </div>
        </div>

        {/* Reactions grid 2×3 with counts */}
        <div className="mt-3 grid grid-cols-6 gap-1.5">
          {REACTION_EMOJIS.map((emoji, idx) => {
            const count = reactionCounts[emoji] || 0;
            return (
              <button
                key={emoji}
                onClick={() => sendReaction(emoji)}
                className="card-press relative flex flex-col items-center rounded-xl bg-white/5 py-1.5 transition hover:bg-white/10"
                aria-label={`Reagir com ${emoji}`}
              >
                <span className="text-lg leading-none">{emoji}</span>
                {count > 0 && (
                  <span className="mt-0.5 text-[8px] font-bold text-white/70">{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Action status / roll button */}
        <div className="mt-3">
          {room.status !== "PLAYING" ? (
            <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-white/50">
              {room.status === "COUNTDOWN" ? "A iniciar..." : room.status === "FINISHED" ? "Jogo terminado" : "À espera de jogadores..."}
            </p>
          ) : !isMyTurn ? (
            <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-white/50">
              À espera da jogada de {currentTurnName(room)}...
            </p>
          ) : !room.diceRolled ? (
            <Button
              onClick={rollDice}
              disabled={rolling}
              className="h-12 w-full rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 text-sm font-bold text-white shadow-[0_0_20px_rgba(124,58,237,0.5)] hover:from-purple-500 hover:to-purple-600"
            >
              {rolling ? <Loader2 className="h-5 w-5 animate-spin" /> : <Dices className="h-5 w-5" />}
              Lançar Dado
            </Button>
          ) : movableTokenIds.length === 0 ? (
            <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-white/50">
              Sem jogadas possíveis. A passar...
            </p>
          ) : movableTokenIds.length === 1 ? (
            <p className="rounded-xl bg-amber-500/10 py-3 text-center text-xs font-semibold text-amber-400">
              🎯 A mover a única peça possível...
            </p>
          ) : (
            <p className="rounded-xl bg-amber-500/10 py-3 text-center text-xs font-semibold text-amber-400">
              Toca numa peça destacada para mover! ({movableTokenIds.length} opções)
            </p>
          )}
        </div>
      </div>

      {/* Bottom navigation — 5 items with central timer+round */}
      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[440px] items-center justify-around rounded-t-2xl border-t border-white/8 bg-black/70 px-2 py-2 backdrop-blur-lg">
        <button className="flex flex-col items-center gap-0.5 text-white/60 hover:text-white">
          <BookOpen className="h-5 w-5" />
          <span className="text-[8px] font-medium">Regras</span>
        </button>
        <button onClick={leaveGame} className="flex flex-col items-center gap-0.5 text-white/60 hover:text-white">
          <LogOut className="h-5 w-5" />
          <span className="text-[8px] font-medium">Sair</span>
        </button>
        {/* Central elevated item — shield + timer + round */}
        <div className="flex flex-col items-center -mt-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-purple-800 shadow-[0_0_16px_rgba(124,58,237,0.6)] ring-2 ring-purple-400/40">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <span className="mt-0.5 text-[10px] font-bold text-amber-400">
            {Math.floor(turnRemaining / 60).toString().padStart(2, "0")}:{(turnRemaining % 60).toString().padStart(2, "0")}
          </span>
          <span className="text-[7px] text-white/50">Rodada {currentRound}/{totalRounds}</span>
        </div>
        <button className="flex flex-col items-center gap-0.5 text-white/60 hover:text-white">
          <UserPlus className="h-5 w-5" />
          <span className="text-[8px] font-medium">Convidar</span>
        </button>
        <button className="flex flex-col items-center gap-0.5 text-white/60 hover:text-white">
          <Settings className="h-5 w-5" />
          <span className="text-[8px] font-medium">Config.</span>
        </button>
      </nav>

      {/* Chat drawer */}
      <AnimatePresence>
        {showChat && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="glass fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] rounded-t-2xl p-3"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold">Chat da sala</p>
              <button onClick={() => setShowChat(false)} className="text-xs text-muted-foreground">
                Fechar
              </button>
            </div>
            <div className="nice-scroll h-40 space-y-2 overflow-y-auto pr-1">
              {room.chatMessages.map((m) => (
                <ChatLine key={m.id} m={m} mine={m.userId === user?.id} />
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendChat()}
                placeholder="Mensagem..."
                className="bg-white/5"
              />
              <Button onClick={sendChat} size="icon" className="bg-gold text-black">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Winner modal */}
      <Dialog open={!!winner} onOpenChange={(o) => !o && reset("home")}>
        <DialogContent className="border-gold/40 bg-gradient-to-br from-purple/40 to-background">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">
              {winner?.userId === user?.id ? "🏆 VITÓRIA!" : "🎉 Parabéns!"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <motion.div
              initial={{ scale: 0.5, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring" }}
              className="text-7xl"
            >
              {winner?.avatar || "🏆"}
            </motion.div>
            <p className="text-xl font-extrabold text-gold">{winner?.username}</p>
            <p className="text-sm text-muted-foreground">
              {winner?.userId === user?.id ? "Ganhaste a partida!" : `Venceu a partida`}
            </p>
            <div className="rounded-xl bg-emerald/15 px-4 py-2">
              <p className="text-xs text-muted-foreground">Prémio</p>
              <p className="text-lg font-bold text-emerald">{formatKz(room.prizePool)}</p>
            </div>
            <Button
              onClick={() => reset("home")}
              className="glow-gold w-full bg-gold text-black hover:bg-amber-400"
            >
              Voltar ao Início
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function countFinished(tokens: Token[] | undefined): number {
  if (!tokens) return 0;
  return tokens.filter((t) => t.progress === 56).length;
}

function currentTurnName(room: RoomState): string {
  const p = room.players.find((x) => x.socketId === room.currentTurn);
  return p?.username || "—";
}

// =====================================================================
// Confetti — 100 particles falling from top with random rotation
// =====================================================================
function Confetti() {
  const colors = ["#FFD700", "#A855F7", "#10B981", "#FBBF24", "#F59E0B"];
  const particles = useMemo(
    () =>
      Array.from({ length: 100 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 2.5 + Math.random() * 1.5,
        color: colors[i % colors.length],
        rotate: Math.random() * 720 - 360,
        size: 6 + Math.random() * 8,
      })),
    [],
  );
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: -40, x: `${p.x}%`, opacity: 1, rotate: 0 }}
          animate={{ y: "110vh", opacity: 0, rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn" }}
          className="absolute top-0 rounded-sm"
          style={{ width: p.size, height: p.size * 0.5, background: p.color }}
        />
      ))}
    </motion.div>
  );
}

// =====================================================================
// 3D Realistic Dice — cube with 6 faces, physics-like tumble animation
// =====================================================================
function Dice({
  value,
  rolling,
  history,
  sparkles,
}: {
  value: number | null;
  rolling: boolean;
  history: number[];
  sparkles: boolean;
}) {
  const [displayFace, setDisplayFace] = useState(1);

  // Tumble through faces while rolling
  useEffect(() => {
    if (!rolling) {
      if (value) setDisplayFace(value);
      return;
    }
    const interval = setInterval(() => {
      setDisplayFace(Math.floor(Math.random() * 6) + 1);
    }, 60);
    return () => clearInterval(interval);
  }, [rolling, value]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ perspective: "400px" }}>
        {/* Shadow under dice */}
        <motion.div
          animate={rolling ? { scale: [1, 0.7, 1], opacity: [0.4, 0.2, 0.4] } : { scale: 1, opacity: 0.3 }}
          transition={{ duration: 0.3, repeat: rolling ? Infinity : 0 }}
          className="absolute left-1/2 top-full h-2 w-12 -translate-x-1/2 translate-y-1 rounded-full bg-black blur-md"
        />

        {/* 3D Dice cube */}
        <motion.div
          animate={
            rolling
              ? {
                  rotateX: [0, 180, 360, 540, 720],
                  rotateY: [0, 90, 270, 450, 720],
                  rotateZ: [0, 45, 90, 135, 180],
                  y: [0, -20, 0, -10, 0],
                  x: [0, 5, -5, 3, 0],
                }
              : { rotateX: 0, rotateY: 0, rotateZ: 0, x: 0, y: 0 }
          }
          transition={{
            duration: rolling ? 0.8 : 0.3,
            repeat: rolling ? Infinity : 0,
            ease: "easeInOut",
          }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-16 w-16"
        >
          {/* 6 faces of the cube */}
          <DiceFace n={1} displayN={displayFace} rolled={!!value} />
          <DiceFace n={2} displayN={displayFace} rolled={!!value} />
          <DiceFace n={3} displayN={displayFace} rolled={!!value} />
          <DiceFace n={4} displayN={displayFace} rolled={!!value} />
          <DiceFace n={5} displayN={displayFace} rolled={!!value} />
          <DiceFace n={6} displayN={displayFace} rolled={!!value} />
        </motion.div>

        {/* Glow when rolled */}
        {value && !rolling && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="pointer-events-none absolute inset-0 rounded-2xl bg-gold/20 blur-xl"
          />
        )}

        {/* Particle sparkles */}
        <AnimatePresence>
          {sparkles &&
            Array.from({ length: 12 }).map((_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              const dist = 50 + Math.random() * 30;
              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
                  animate={{
                    opacity: 0,
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist,
                    scale: 1.5,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 rounded-full bg-gold"
                  style={{ boxShadow: "0 0 8px rgba(255,215,0,1)" }}
                />
              );
            })}
        </AnimatePresence>
      </div>

      {/* Roll history with mini dice */}
      {history.length > 0 && (
        <div className="no-scrollbar flex items-center gap-1.5">
          {history.map((h, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              className={cn(
                "mini-dice h-5 w-5",
                i === 0 ? "text-gold" : "text-muted-foreground/60",
              )}
            >
              <PipsMini n={h} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// Individual cube face positioned in 3D space
function DiceFace({ n, displayN, rolled }: { n: number; displayN: number; rolled: boolean }) {
  // Only show the displayFace on the "front" face; others are hidden but exist for 3D effect
  const isFront = n === 1;
  const transforms: Record<number, string> = {
    1: "translateZ(32px)",
    2: "rotateY(180deg) translateZ(32px)",
    3: "rotateY(90deg) translateZ(32px)",
    4: "rotateY(-90deg) translateZ(32px)",
    5: "rotateX(90deg) translateZ(32px)",
    6: "rotateX(-90deg) translateZ(32px)",
  };
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center rounded-xl border-2 p-2",
        rolled
          ? "border-gold/80 bg-gradient-to-br from-gold via-amber-400 to-amber-600"
          : "border-white/15 bg-gradient-to-br from-slate-700 to-slate-900",
      )}
      style={{ transform: transforms[n], backfaceVisibility: "hidden" }}
    >
      {isFront && <Pips n={displayN} rolled={rolled} />}
    </div>
  );
}

/** Real-die pip layouts (large). */
function Pips({ n, rolled }: { n: number; rolled: boolean }) {
  const layouts: Record<number, number[]> = {
    1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9],
  };
  const active = new Set(layouts[n] || []);
  return (
    <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-0.5">
      {Array.from({ length: 9 }).map((_, i) => {
        const idx = i + 1;
        const on = active.has(idx);
        return (
          <div key={idx} className="flex items-center justify-center">
            {on && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className={cn(
                  "h-2 w-2 rounded-full",
                  rolled ? "bg-black/80" : "bg-gold shadow-[0_0_6px_rgba(255,215,0,0.8)]",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Mini pips for roll history. */
function PipsMini({ n }: { n: number }) {
  const layouts: Record<number, number[]> = {
    1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9],
  };
  const active = new Set(layouts[n] || []);
  return (
    <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-px">
      {Array.from({ length: 9 }).map((_, i) => (
        <i key={i} className={cn(active.has(i + 1) ? "on" : "")} />
      ))}
    </div>
  );
}

// =====================================================================
// Ludo board (15x15 grid) — 4 tokens per player + token movement trail
// =====================================================================
function Board({
  room,
  myUserId,
  movableTokenIds,
  isMyTurn,
  onSelectToken,
  trailDots,
  captureExplosions,
  capturedTokens,
  animatingToken,
}: {
  room: RoomState;
  myUserId?: string;
  movableTokenIds: number[];
  isMyTurn: boolean;
  onSelectToken: (tokenId: number) => void;
  trailDots: TrailDot[];
  captureExplosions: CaptureExplosion[];
  capturedTokens: CapturedToken[];
  animatingToken: { socketId: string; tokenId: number } | null;
}) {
  const cellTokens = useMemo(() => {
    const map = new Map<string, Array<{ player: Player; token: Token }>>();
    for (const p of room.players) {
      if (!p.tokens) continue;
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
  }, [room.players]);

  const movableSet = useMemo(() => {
    const s = new Set<string>();
    if (isMyTurn) {
      const me = room.players.find((p) => p.userId === myUserId);
      if (me) {
        for (const id of movableTokenIds) s.add(`${me.color}-${id}`);
      }
    }
    return s;
  }, [movableTokenIds, isMyTurn, room.players, myUserId]);

  const basePlayerFor = (color: string) => room.players.find((p) => p.color === color);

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
  const ENTRY_ARROWS: Record<string, string> = { red: "→", green: "↓", yellow: "←", blue: "↑" };

  const baseTokenCount = (color: string): { atBase: number; total: number } => {
    const p = room.players.find((x) => x.color === color);
    if (!p) return { atBase: 0, total: 4 };
    if (p.tokens && p.tokens.length > 0) {
      return {
        atBase: p.tokens.filter((t) => t.progress === -1).length,
        total: p.tokens.length,
      };
    }
    return { atBase: p.tokensAtBase ?? 0, total: 4 };
  };

  return (
    <div
      className="relative grid gap-px rounded-3xl bg-black/60 p-1.5 ring-1 ring-white/15"
      style={{
        gridTemplateColumns: "repeat(15, 1fr)",
        width: "min(92vw, 380px)",
        aspectRatio: "1 / 1",
        boxShadow: "0 0 40px rgba(124,58,237,0.15), inset 0 0 20px rgba(0,0,0,0.5)",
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
          const isBaseInner =
            base &&
            ((base === "red" && r >= 1 && r <= 4 && c >= 1 && c <= 4) ||
              (base === "green" && r >= 1 && r <= 4 && c >= 10 && c <= 13) ||
              (base === "yellow" && r >= 10 && r <= 13 && c >= 10 && c <= 13) ||
              (base === "blue" && r >= 10 && r <= 13 && c >= 1 && c <= 4));
          const isBaseCornerLabel =
            base &&
            ((base === "red" && r === 0 && c === 5) ||
              (base === "green" && r === 0 && c === 9) ||
              (base === "yellow" && r === 14 && c === 9) ||
              (base === "blue" && r === 14 && c === 5));

          return (
            <div
              key={`${r}-${c}`}
              className={cn(
                "relative flex items-center justify-center text-[8px]",
                base && !isBaseInner && cn(colorClass(base), "opacity-40"),
                base && isBaseInner && cn(colorClass(base)),
                home && cn(colorClass(home), "opacity-75"),
                path && !base && !home && "board-cell",
                center && "bg-gradient-to-br from-purple/40 via-purple/20 to-amber-900/30",
                isBaseInner && "ring-1 ring-white/20"
              )}
            >
              {center && r === 7 && c === 7 && (
                <>
                  {/* 4 colored triangles in pinwheel converging to center */}
                  <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
                    <polygon points="0,0 100,0 50,50" fill="#DC2626" opacity="0.85" />
                    <polygon points="100,0 100,100 50,50" fill="#16A34A" opacity="0.85" />
                    <polygon points="100,100 0,100 50,50" fill="#D97706" opacity="0.85" />
                    <polygon points="0,100 0,0 50,50" fill="#2563EB" opacity="0.85" />
                  </svg>
                  <motion.span
                    animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.1, 1] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    className="relative z-10 text-xl drop-shadow-[0_0_10px_rgba(255,215,0,0.9)]"
                  >
                    🏆
                  </motion.span>
                </>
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
                  aria-label={`${entry} entry point`}
                >
                  {ENTRY_ARROWS[entry]}
                </span>
              )}
              {isBaseCornerLabel && base && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span
                    className={cn(
                      "rounded-full px-1 py-0.5 text-[7px] font-extrabold text-white shadow",
                      "bg-black/40 ring-1 ring-white/30",
                    )}
                  >
                    {baseTokenCount(base).atBase}/4
                  </span>
                </span>
              )}
              {tokens.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
                  {tokens.map(({ player, token }, i) => {
                    const isMovable = movableSet.has(`${player.color}-${token.id}`);
                    const isMine = player.userId === myUserId;
                    const isAnimating =
                      !!animatingToken &&
                      animatingToken.socketId === player.socketId &&
                      animatingToken.tokenId === token.id;
                    return (
                      <motion.button
                        key={`${player.socketId}-${token.id}-${i}`}
                        type="button"
                        disabled={!isMovable}
                        onClick={() => isMovable && onSelectToken(token.id)}
                        animate={isAnimating ? { scale: [1, 1.4, 1], y: [0, -3, 0] } : { scale: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: "easeInOut" }}
                        className={cn(
                          "relative rounded-full border-2 border-white/80",
                          colorClass(player.color),
                          isMine && "ring-1 ring-amber-400/50",
                          isMovable && "animate-pulse-gold cursor-pointer ring-2 ring-amber-400 z-20",
                          !isMovable && isMine && "cursor-default"
                        )}
                        style={{
                          width: "70%",
                          height: "70%",
                          maxWidth: "16px",
                          maxHeight: "16px",
                          boxShadow: `0 2px 5px rgba(0,0,0,0.6), inset 0 1px 2px rgba(255,255,255,0.5), 0 0 8px ${colorHex(player.color)}99`,
                        }}
                        title={`${player.username} • peça ${token.id + 1}${isMovable ? " (toca para mover)" : ""}`}
                        aria-label={`${player.username} token ${token.id + 1}`}
                      >
                        <span
                          className="pointer-events-none absolute inset-0 rounded-full"
                          style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.45), transparent 55%)" }}
                        />
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* 3D Pawns overlay — Three.js canvas on top of the 2D grid.
          Replaces the flat circles with real 3D pawns (cylinder + sphere).
          R3F handles raycasting automatically via onClick on each Pawn. */}
      <Board3D
        pawns={buildPawnData(
          room.players,
          myUserId,
          movableTokenIds,
          isMyTurn,
          onSelectToken,
          tokenToCoord,
          BASE_TOKEN_SLOTS,
          14
        )}
        boardSize={14}
      />

      {/* Base tokens overlay — exactly 4 pawns per base, tappable when movable.
          tokenToCoord returns null for progress===-1, so these aren't in cellTokens.
          Rendered ONCE per color (not per cell) to avoid the 64-circle overlap bug. */}
      {COLOR_SLOTS.map((color) => {
        const player = basePlayerFor(color);
        if (!player) return null;
        const slots = BASE_TOKEN_SLOTS[color];
        return player.tokens.map((token, i) => {
          const slot = slots[token.id] || slots[i];
          if (!slot) return null;
          const [sRow, sCol] = slot;
          const isMovable = movableSet.has(`${color}-${token.id}`);
          const inBase = token.progress === -1;
          return (
            <motion.button
              key={`base-${color}-${token.id}`}
              type="button"
              disabled={!isMovable}
              onClick={() => isMovable && onSelectToken(token.id)}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className={cn(
                "absolute flex items-center justify-center rounded-full border-2 border-white/80 shadow-lg",
                colorClass(color),
                isMovable && "cursor-pointer ring-2 ring-amber-400 animate-pulse-gold z-20",
                !isMovable && "cursor-default",
                !inBase && "opacity-25"
              )}
              style={{
                left: `${((sCol + 0.5) / 15) * 100}%`,
                top: `${((sRow + 0.5) / 15) * 100}%`,
                width: "5.5%",
                height: "5.5%",
                transform: "translate(-50%, -50%)",
                boxShadow: `0 2px 5px rgba(0,0,0,0.6), inset 0 1px 2px rgba(255,255,255,0.5), 0 0 8px ${colorHex(color)}99`,
              }}
              title={`${player.username} • peça ${token.id + 1}${isMovable ? " (toca para mover)" : ""}`}
              aria-label={`${player.username} token ${token.id + 1} na base`}
            >
              <span
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.45), transparent 55%)" }}
              />
            </motion.button>
          );
        });
      })}

      {/* Token movement trail — gold dots that fade out, positioned over the board */}
      <AnimatePresence>
        {trailDots.map((d) => (
          <motion.span
            key={d.id}
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 0, scale: 0.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="pointer-events-none absolute h-2 w-2 rounded-full bg-gold"
            style={{
              left: `${(d.x / 100) * 100}%`,
              top: `${(d.y / 100) * 100}%`,
              boxShadow: "0 0 6px rgba(255,215,0,0.9)",
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}
      </AnimatePresence>

      {/* Capture explosions — 💥 bursts outward with red/orange particles */}
      <AnimatePresence>
        {captureExplosions.map((ex) => (
          <motion.div
            key={ex.id}
            initial={{ opacity: 1, scale: 0.4 }}
            animate={{ opacity: 0, scale: 1.8 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="pointer-events-none absolute"
            style={{
              left: `${ex.x}%`,
              top: `${ex.y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <span className="block text-2xl drop-shadow-[0_0_6px_rgba(255,80,0,0.9)]">💥</span>
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (i / 8) * Math.PI * 2;
              const dist = 24 + Math.random() * 16;
              const colors = ["#FF4500", "#FF8C00", "#FFD700", "#FF6347"];
              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  animate={{
                    opacity: 0,
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist,
                    scale: 0.2,
                  }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
                  style={{
                    background: colors[i % colors.length],
                    boxShadow: `0 0 6px ${colors[i % colors.length]}`,
                  }}
                />
              );
            })}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Captured token "blast off" — flies from capture cell back to base slot */}
      <AnimatePresence>
        {capturedTokens.map((cap) => (
          <motion.div
            key={cap.id}
            initial={{
              left: `${cap.startX}%`,
              top: `${cap.startY}%`,
              scale: 1.4,
              opacity: 1,
              filter: "hue-rotate(0deg) brightness(1.5)",
            }}
            animate={{
              left: `${cap.baseX}%`,
              top: `${cap.baseY}%`,
              scale: [1.4, 1.8, 0.6],
              opacity: [1, 0.9, 0],
              filter: ["hue-rotate(0deg) brightness(1.5)", "hue-rotate(-30deg) brightness(2)", "hue-rotate(0deg) brightness(1)"],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: "easeIn" }}
            className={cn(
              "pointer-events-none absolute h-3 w-3 rounded-full border-2 border-white",
              colorClass(cap.color),
            )}
            style={{ transform: "translate(-50%, -50%)" }}
          >
            <span className="absolute inset-0 animate-ping rounded-full bg-red-500/60" />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// =====================================================================
// Chat line
// =====================================================================
function ChatLine({ m, mine }: { m: ChatMsg; mine: boolean }) {
  if (m.type === "SYSTEM") {
    return (
      <div className="text-center">
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] italic text-muted-foreground">
          {m.content}
        </span>
      </div>
    );
  }
  return (
    <div className={cn("flex gap-2", mine ? "flex-row-reverse" : "")}>
      <Avatar className="h-5 w-5 shrink-0 bg-purple/40 text-[10px]">
        <AvatarFallback>{m.avatar}</AvatarFallback>
      </Avatar>
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-2 py-1 text-xs",
          mine ? "bg-gold/20 text-gold" : "bg-white/5"
        )}
      >
        {!mine && <p className="text-[9px] font-semibold text-muted-foreground">{m.username}</p>}
        <p className="break-words">{m.content}</p>
      </div>
    </div>
  );
}
