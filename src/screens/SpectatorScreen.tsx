"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  MessageSquare,
  Send,
  Eye,
  Loader2,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { useAuthStore, useNavStore } from "@/lib/stores";
import { getSocket } from "@/lib/socket";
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
  players: Player[];
  chatMessages: ChatMsg[];
}

const COLOR_SLOTS = ["red", "green", "yellow", "blue"] as const;
const ENTRY_ARROWS: Record<string, string> = { red: "→", green: "↓", yellow: "←", blue: "↑" };

export default function SpectatorScreen() {
  const navigate = useNavStore((s) => s.navigate);
  const back = useNavStore((s) => s.back);
  const { user } = useAuthStore();
  const roomId = useNavStore((s) => s.params.roomId as string | undefined);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!roomId || !user) return;
    const sock = getSocket();
    if (!sock) return;
    socketRef.current = sock;
    if (!sock.connected) sock.connect();

    const emitSpectate = () => {
      sock.emit("room:spectate", {
        roomId,
        userId: user.id,
        username: user.username,
        avatar: user.avatar,
      });
    };
    if (sock.connected) emitSpectate();
    sock.on("connect", emitSpectate);

    const onState = (s: RoomState) => setRoom(s);
    const onChat = (m: ChatMsg) =>
      setRoom((r) => (r ? { ...r, chatMessages: [...r.chatMessages, m] } : r));
    sock.on("room:state", onState);
    sock.on("chat:message", onChat);

    return () => {
      sock.off("connect", emitSpectate);
      sock.off("room:state", onState);
      sock.off("chat:message", onChat);
    };
  }, [roomId, user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room?.chatMessages.length, showChat]);

  function sendChat() {
    const v = chatInput.trim();
    if (!v) return;
    socketRef.current?.emit("chat:send", { content: v });
    setChatInput("");
  }

  function leaveSpectator() {
    // The server already removed us from `players`; we just leave the socket
    // room implicitly by navigating away. The disconnect handler will clean
    // us out of the spectators set.
    back();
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
        <button onClick={leaveSpectator} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="flex items-center justify-center gap-2 text-sm font-bold">
            {room.name}
            <span className="flex items-center gap-1 rounded-full bg-purple/30 px-2 py-0.5 text-[9px] font-bold text-purple-foreground">
              <Eye className="h-3 w-3" /> ESPECTADOR
            </span>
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
              )}
            >
              <div className="flex items-center justify-center gap-1">
                <Avatar className="h-6 w-6 border border-white/40 bg-black/30">
                  <AvatarFallback className="text-[10px]">{p.avatar}</AvatarFallback>
                </Avatar>
                {p.isHost && <Crown className="h-3 w-3 text-gold" />}
              </div>
              <p className="mt-1 truncate text-[10px] font-bold text-white">{p.username}</p>
              <p className="text-[9px] text-white/80">🏁 {p.tokensFinished ?? 0}/4</p>
            </div>
          );
        })}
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

      {/* Board (read-only) */}
      <div className="mt-3 flex justify-center">
        <Board room={room} />
      </div>

      {/* Status banner */}
      <div className="glass mt-4 rounded-2xl p-4">
        {room.status === "PLAYING" ? (
          <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-muted-foreground">
            👁️ A assistir em modo espectador. Não podes jogar, mas podes conversar no chat.
          </p>
        ) : (
          <p className="rounded-xl bg-white/5 py-3 text-center text-xs text-muted-foreground">
            {room.status === "COUNTDOWN"
              ? "A iniciar..."
              : room.status === "FINISHED"
              ? "Jogo terminado"
              : "À espera de jogadores..."}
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
    </div>
  );
}

// =====================================================================
// Read-only Board — same look as GameScreen but with no movable tokens
// =====================================================================
function Board({ room }: { room: RoomState }) {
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
                  {tokens.map(({ player, token }, i) => (
                    <span
                      key={`${player.socketId}-${token.id}-${i}`}
                      className={cn("ludo-token h-3 w-3 border", colorClass(player.color))}
                      title={`${player.username} • peça ${token.id + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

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
          mine ? "bg-gold/20 text-gold" : "bg-white/5",
        )}
      >
        {!mine && <p className="text-[9px] font-semibold text-muted-foreground">{m.username}</p>}
        <p className="break-words">{m.content}</p>
      </div>
    </div>
  );
}
