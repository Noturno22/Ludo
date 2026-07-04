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
  DICE_FACES,
  tokenToCoord,
  type Token,
} from "@/lib/ludo";
import { cn, colorClass, formatKz } from "@/lib/utils";
import type { WalletInfo } from "@/lib/types";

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
  // legacy field kept for type compat with old room payloads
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
  const [winner, setWinner] = useState<Player | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [turnRemaining, setTurnRemaining] = useState<number>(30);
  const [demoBadge, setDemoBadge] = useState(false);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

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

    const onState = (s: RoomState) => setRoom(s);
    const onDice = (d: { value: number; rolledBy: string; movableTokenIds?: number[] }) => {
      setRolling(false);
      // Optional UX nudge
      if (d.rolledBy === sock.id && d.movableTokenIds && d.movableTokenIds.length > 1) {
        // Player has to choose — highlight handled by movableTokenIds
      }
    };
    const onMoveUpdate = () => {
      // server emits room:state immediately after, so no extra work needed
    };
    const onWinner = (w: { userId: string; username: string; avatar: string; prizePool: number }) => {
      const p = room?.players.find((x) => x.userId === w.userId);
      setWinner(
        p || ({
          ...w,
          color: "red" as const,
          socketId: "",
          isHost: false,
          isReady: true,
          tokens: [],
          tokensAtBase: 0,
          tokensFinished: 4,
        })
      );
      api<WalletInfo>("/api/wallet/balance").then(setWallet).catch(() => {});
    };
    const onChat = (m: ChatMsg) => {
      setRoom((r) => (r ? { ...r, chatMessages: [...r.chatMessages, m] } : r));
    };
    const onErr = (e: { message: string }) => toast.error("Ação inválida", e.message);

    sock.on("room:state", onState);
    sock.on("game:dice", onDice);
    sock.on("game:move-update", onMoveUpdate);
    sock.on("game:winner", onWinner);
    sock.on("chat:message", onChat);
    sock.on("game:error", onErr);

    return () => {
      sock.off("connect", emitJoin);
      sock.off("room:state", onState);
      sock.off("game:dice", onDice);
      sock.off("game:move-update", onMoveUpdate);
      sock.off("game:winner", onWinner);
      sock.off("chat:message", onChat);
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

  function rollDice() {
    if (!isMyTurn || rolling || room?.diceRolled) return;
    setRolling(true);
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

  if (!room) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-3 py-3">
      <header className="flex items-center justify-between gap-2">
        <button onClick={leaveGame} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold">
            {room.name}
            {demoBadge && (
              <span className="ml-2 rounded-full bg-purple/30 px-2 py-0.5 align-middle text-[9px] font-bold text-purple-foreground">
                DEMO
              </span>
            )}
          </p>
          <p className="text-[10px] text-muted-foreground">
            Prémio: <span className="font-bold text-emerald">{formatKz(room.prizePool)}</span>
          </p>
        </div>
        <Button size="icon" variant="ghost" onClick={() => setShowChat((v) => !v)}>
          <MessageSquare className="h-5 w-5" />
        </Button>
      </header>

      {/* Players row */}
      <div className="mt-2 grid grid-cols-4 gap-2">
        {room.players.map((p) => {
          const active = room.currentTurn === p.socketId;
          return (
            <div
              key={p.socketId}
              className={cn(
                "rounded-xl border-2 p-2 text-center transition-all",
                active ? "border-gold glow-gold" : "border-white/5",
                colorClass(p.color),
                p.userId === user?.id && "ring-2 ring-gold/40"
              )}
            >
              <div className="flex items-center justify-center gap-1">
                <div className="relative">
                  <Avatar className="h-6 w-6 border border-white/40 bg-black/30">
                    <AvatarFallback className="text-[10px]">{p.avatar}</AvatarFallback>
                  </Avatar>
                  <span className="online-dot online-dot-sm" />
                </div>
                {p.isHost && <Crown className="h-3 w-3 text-gold" />}
              </div>
              <p className="mt-1 truncate text-[10px] font-bold text-white">{p.username}</p>
              <p className="text-[9px] text-white/80">🏁 {p.tokensFinished ?? countFinished(p.tokens)}/4</p>
            </div>
          );
        })}
        {/* Empty slots */}
        {Array.from({ length: Math.max(0, room.maxPlayers - room.players.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="rounded-xl border-2 border-dashed border-white/10 p-2 text-center text-[10px] text-muted-foreground"
          >
            <div className="mx-auto my-1 h-6 w-6 rounded-full bg-white/5" />
            À espera...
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
        />
      </div>

      {/* Turn + dice controls */}
      <div className="glass mt-4 rounded-2xl p-4">
        {/* Turn timer bar */}
        {room.status === "PLAYING" && (
          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                turnRemaining <= 5 ? "bg-red-500" : turnRemaining <= 10 ? "bg-amber-400" : "bg-gold"
              )}
              style={{ width: `${Math.max(0, Math.min(100, (turnRemaining / 30) * 100))}%` }}
            />
          </div>
        )}

        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Vez de</p>
            <p className={cn("text-sm font-bold", isMyTurn ? "text-gold" : "")}>
              {isMyTurn ? "TU!" : currentTurnName(room)}
            </p>
          </div>
          <Dice value={room.diceValue} rolling={rolling} />
        </div>

        {room.status !== "PLAYING" ? (
          <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-muted-foreground">
            {room.status === "COUNTDOWN" ? "A iniciar..." : room.status === "FINISHED" ? "Jogo terminado" : "À espera de jogadores..."}
          </p>
        ) : !isMyTurn ? (
          <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-muted-foreground">
            À espera da jogada do adversário...
          </p>
        ) : !room.diceRolled ? (
          <Button
            onClick={rollDice}
            disabled={rolling}
            className="glow-gold h-12 w-full rounded-xl bg-gradient-to-r from-gold to-amber-500 text-base font-bold text-black"
          >
            {rolling ? <Loader2 className="h-5 w-5 animate-spin" /> : <Dices className="h-5 w-5" />}
            Lançar Dado
          </Button>
        ) : movableTokenIds.length === 0 ? (
          <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-muted-foreground">
            Sem jogadas possíveis. A passar...
          </p>
        ) : movableTokenIds.length === 1 ? (
          <p className="rounded-xl bg-gold/10 py-3 text-center text-xs text-gold">
            🎯 A mover a única peça possível...
          </p>
        ) : (
          <p className="rounded-xl bg-gold/10 py-3 text-center text-xs text-gold">
            Toca numa peça destacada para mover! ({movableTokenIds.length} opções)
          </p>
        )}
      </div>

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
            <DialogTitle className="text-center text-2xl">🏆 VITÓRIA!</DialogTitle>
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
            <p className="text-sm text-muted-foreground">Ganhou a partida!</p>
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
// Dice
// =====================================================================
function Dice({ value, rolling }: { value: number | null; rolling: boolean }) {
  const display = rolling
    ? DICE_FACES[Math.floor(Math.random() * 6)]
    : value
    ? DICE_FACES[value - 1]
    : "🎲";
  return (
    <motion.div
      animate={rolling ? { rotate: [0, 90, 180, 270, 360], scale: [1, 1.15, 1] } : {}}
      transition={{ duration: 0.6, repeat: rolling ? Infinity : 0 }}
      className={cn(
        "flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-3xl",
        value ? "border-gold bg-gold/10 glow-gold" : "border-white/10 bg-white/5"
      )}
    >
      {display}
    </motion.div>
  );
}

// =====================================================================
// Ludo board (15x15 grid) — 4 tokens per player
// =====================================================================
function Board({
  room,
  myUserId,
  movableTokenIds,
  isMyTurn,
  onSelectToken,
}: {
  room: RoomState;
  myUserId?: string;
  movableTokenIds: number[];
  isMyTurn: boolean;
  onSelectToken: (tokenId: number) => void;
}) {
  // Map (row,col) -> tokens at that cell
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

  // Map of (color,tokenId) -> is movable & is mine
  const movableSet = useMemo(() => {
    const s = new Set<string>();
    if (isMyTurn) {
      const me = room.players.find((p) => p.userId === myUserId);
      if (me) {
        for (const id of movableTokenIds) {
          s.add(`${me.color}-${id}`);
        }
      }
    }
    return s;
  }, [movableTokenIds, isMyTurn, room.players, myUserId]);

  const basePlayerFor = (color: string) => room.players.find((p) => p.color === color);

  const isBaseCell = (r: number, c: number): string | null => {
    for (const color of COLOR_SLOTS) {
      const corner = BASE_CORNERS[color];
      if (r >= corner.r0 && r <= corner.r1 && c >= corner.c0 && c <= corner.c1) {
        return color;
      }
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

  // Is this a safe-square on the main path?
  const isSafePathCell = (r: number, c: number) => {
    const idx = PATH.findIndex(([pr, pc]) => pr === r && pc === c);
    if (idx < 0) return false;
    return SAFE_SQUARES.has(idx);
  };

  return (
    <div
      className="grid gap-px rounded-2xl bg-white/5 p-1"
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
          const tokens = cellTokens.get(`${r}-${c}`) || [];

          // Inner token area of each base (4 slots)
          const isBaseInner =
            base &&
            ((base === "red" && r >= 1 && r <= 4 && c >= 1 && c <= 4) ||
              (base === "green" && r >= 1 && r <= 4 && c >= 10 && c <= 13) ||
              (base === "yellow" && r >= 10 && r <= 13 && c >= 10 && c <= 13) ||
              (base === "blue" && r >= 10 && r <= 13 && c >= 1 && c <= 4));

          return (
            <div
              key={`${r}-${c}`}
              className={cn(
                "relative flex items-center justify-center text-[8px]",
                base && colorClass(base),
                home && colorClass(home),
                path && !base && !home && "bg-white/10",
                center && "bg-gradient-to-br from-purple/40 to-gold/20",
                isBaseInner && "ring-1 ring-white/40"
              )}
            >
              {isBaseInner && base && <BaseTokens player={basePlayerFor(base)} color={base} />}
              {center && r === 7 && c === 7 && <span className="text-lg">🏆</span>}
              {safe && !center && <span className="absolute right-0 top-0 text-[6px] text-white/40">★</span>}
              {tokens.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
                  {tokens.map(({ player, token }, i) => {
                    const isMovable = movableSet.has(`${player.color}-${token.id}`);
                    const isMine = player.userId === myUserId;
                    return (
                      <button
                        key={`${player.socketId}-${token.id}-${i}`}
                        type="button"
                        disabled={!isMovable}
                        onClick={() => isMovable && onSelectToken(token.id)}
                        className={cn(
                          "ludo-token h-3 w-3 border",
                          colorClass(player.color),
                          isMine && "ring-1 ring-gold",
                          isMovable && "animate-pulse-gold cursor-pointer ring-2 ring-gold",
                          !isMovable && isMine && "cursor-default"
                        )}
                        title={`${player.username} • peça ${token.id + 1}${isMovable ? " (toca para mover)" : ""}`}
                        aria-label={`${player.username} token ${token.id + 1}`}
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

function BaseTokens({ player, color }: { player?: Player; color: string }) {
  const tokens = player?.tokens;
  // If the new tokens array is available, render each token's state
  if (tokens && tokens.length > 0) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-0.5">
        {tokens.map((t, i) => (
          <div
            key={i}
            className={cn(
              "h-2 w-2 rounded-full border border-white/60",
              t.progress === -1 ? colorClass(color) : "bg-white/10"
            )}
          />
        ))}
      </div>
    );
  }
  // Fallback: count-based view
  const count = player?.tokensAtBase ?? 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-0.5">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-2 w-2 rounded-full border border-white/60",
            i < count ? colorClass(color) : "bg-white/10"
          )}
        />
      ))}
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
