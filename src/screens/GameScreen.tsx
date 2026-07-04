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
  Footprints,
  LogOut,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { getSocket } from "@/lib/socket";
import { cn, colorClass, colorText, formatKz } from "@/lib/utils";
import type { WalletInfo } from "@/lib/types";

interface Player {
  socketId: string;
  userId: string;
  username: string;
  avatar: string;
  color: "red" | "green" | "yellow" | "blue";
  isHost: boolean;
  isReady: boolean;
  position: number;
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
  winnerId?: string | null;
  prizePool: number;
  turnEndsAt?: number;
  players: Player[];
  chatMessages: ChatMsg[];
}

// Path coordinates on a 15x15 grid (absolute index 0-51)
const PATH: Array<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

// Home-stretch coords for finished positions (visual approximation)
const HOME_STRETCH: Record<string, Array<[number, number]>> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

const COLOR_CORNERS: Record<string, { start: [number, number]; end: [number, number] }> = {
  red: { start: [0, 0], end: [5, 5] },
  green: { start: [0, 9], end: [5, 14] },
  yellow: { start: [9, 9], end: [14, 14] },
  blue: { start: [9, 0], end: [5, 5] }, // overlap fix below
};

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export default function GameScreen() {
  const navigate = useNavStore((s) => s.navigate);
  const reset = useNavStore((s) => s.reset);
  const back = useNavStore((s) => s.back);
  const toast = useToast();
  const { user, setWallet } = useAuthStore();
  const roomId = useNavStore((s) => s.params.roomId as string | undefined);

  const [room, setRoom] = useState<RoomState | null>(null);
  const [rolling, setRolling] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [winner, setWinner] = useState<Player | null>(null);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Connect socket
  useEffect(() => {
    if (!roomId || !user) return;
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
    const onDice = () => {
      setRolling(false);
    };
    const onWinner = (w: { userId: string; username: string; avatar: string; prizePool: number }) => {
      const p = room?.players.find((x) => x.userId === w.userId);
      setWinner(p || ({ ...w, color: "red", socketId: "", isHost: false, isReady: true, position: 56, tokensAtBase: 0, tokensFinished: 4 } as Player));
      // Refresh wallet (player might be the winner)
      api<WalletInfo>("/api/wallet/balance").then(setWallet).catch(() => {});
    };
    const onChat = (m: ChatMsg) => {
      setRoom((r) => (r ? { ...r, chatMessages: [...r.chatMessages, m] } : r));
    };
    const onErr = (e: { message: string }) => toast.error("Ação inválida", e.message);

    sock.on("room:state", onState);
    sock.on("game:dice", onDice);
    sock.on("game:winner", onWinner);
    sock.on("chat:message", onChat);
    sock.on("game:error", onErr);

    return () => {
      sock.off("connect", emitJoin);
      sock.off("room:state", onState);
      sock.off("game:dice", onDice);
      sock.off("game:winner", onWinner);
      sock.off("chat:message", onChat);
      sock.off("game:error", onErr);
    };
     
  }, [roomId, user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room?.chatMessages.length, showChat]);

  const me = room?.players.find((p) => p.userId === user?.id);
  const isMyTurn = !!room && !!me && room.currentTurn === me.socketId;

  function rollDice() {
    if (!isMyTurn || rolling || room?.diceRolled) return;
    setRolling(true);
    socketRef.current?.emit("game:roll");
  }

  function move(action: "release" | "advance") {
    socketRef.current?.emit("game:move", { action });
  }

  function passTurn() {
    socketRef.current?.emit("game:pass");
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
          <p className="text-sm font-bold">{room.name}</p>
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
              <p className="text-[9px] text-white/80">🏁 {p.tokensFinished}/4</p>
            </div>
          );
        })}
      </div>

      {/* Board */}
      <div className="mt-3 flex justify-center">
        <Board room={room} myUserId={user?.id} />
      </div>

      {/* Turn + dice controls */}
      <div className="glass mt-4 rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Vez de</p>
            <p className={cn("text-sm font-bold", room.currentTurn === me?.socketId ? "text-gold" : "")}>
              {isMyTurn ? "TU!" : currentTurnName(room)}
            </p>
          </div>
          <Dice value={room.diceValue} rolling={rolling} />
        </div>

        {!isMyTurn ? (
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
        ) : (
          <div className="space-y-2">
            <p className="text-center text-xs text-muted-foreground">
              Tiraste <span className="text-lg font-bold text-gold">{room.diceValue}</span>
              {room.diceValue === 6 && " — podes tirar uma peça da base!"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => move("release")}
                disabled={room.diceValue !== 6 || (me?.tokensAtBase ?? 0) === 0}
                className="bg-purple text-white hover:bg-purple/80 disabled:opacity-40"
              >
                <Footprints className="h-4 w-4" /> Soltar peça
              </Button>
              <Button
                onClick={() => move("advance")}
                disabled={(me?.position ?? -1) < 0}
                className="bg-emerald text-black hover:bg-emerald/80 disabled:opacity-40"
              >
                <Footprints className="h-4 w-4" /> Avançar
              </Button>
            </div>
            <Button onClick={passTurn} variant="ghost" size="sm" className="w-full text-xs">
              Passar a vez
            </Button>
          </div>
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

function currentTurnName(room: RoomState): string {
  const p = room.players.find((x) => x.socketId === room.currentTurn);
  return p?.username || "—";
}

// =====================================================================
// Dice
// =====================================================================
function Dice({ value, rolling }: { value: number | null; rolling: boolean }) {
  const display = rolling ? DICE_FACES[Math.floor(Math.random() * 6)] : value ? DICE_FACES[value - 1] : "🎲";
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
// Ludo board (15x15 grid)
// =====================================================================
function Board({ room, myUserId }: { room: RoomState; myUserId?: string }) {
  // Build a map of (row,col) -> tokens at that cell
  const cellTokens = useMemo(() => {
    const map = new Map<string, Player[]>();
    for (const p of room.players) {
      if (p.position < 0) continue; // in base
      let coord: [number, number] | null = null;
      if (p.position < 52) {
        coord = PATH[p.position];
      } else if (p.position < 56) {
        const stretch = HOME_STRETCH[p.color];
        if (stretch) coord = stretch[Math.min(4, p.position - 52)];
      } else {
        coord = [7, 7]; // finished → center
      }
      if (coord) {
        const key = `${coord[0]}-${coord[1]}`;
        const arr = map.get(key) || [];
        arr.push(p);
        map.set(key, arr);
      }
    }
    return map;
  }, [room.players]);

  const isBaseCell = (r: number, c: number) => {
    for (const color of ["red", "green", "yellow", "blue"]) {
      const corner = COLOR_CORNERS[color];
      const [sr, sc] = corner.start;
      const [er, ec] = corner.end;
      if (color === "blue") {
        // Blue corner is bottom-left
        if (r >= 9 && r <= 14 && c >= 0 && c <= 5) return color;
      } else if (r >= Math.min(sr, er) && r <= Math.max(sr, er) && c >= Math.min(sc, ec) && c <= Math.max(sc, ec)) {
        return color;
      }
    }
    return null;
  };

  const isPathCell = (r: number, c: number) => {
    return PATH.some(([pr, pc]) => pr === r && pc === c);
  };

  const isHomeStretch = (r: number, c: number) => {
    for (const color of Object.keys(HOME_STRETCH)) {
      if (HOME_STRETCH[color].some(([hr, hc]) => hr === r && hc === c)) return color;
    }
    return null;
  };

  const isCenter = (r: number, c: number) => r >= 6 && r <= 8 && c >= 6 && c <= 8;

  const basePlayerFor = (color: string) => room.players.find((p) => p.color === color);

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
          const tokens = cellTokens.get(`${r}-${c}`) || [];

          // Inner token area of each base (3x3 in middle of corner)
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
              {isBaseInner && base && (
                <BaseTokens player={basePlayerFor(base)} color={base} />
              )}
              {center && r === 7 && c === 7 && <span className="text-lg">🏆</span>}
              {tokens.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
                  {tokens.map((t, i) => (
                    <div
                      key={t.socketId + i}
                      className={cn(
                        "ludo-token h-3 w-3 border",
                        colorClass(t.color),
                        t.userId === myUserId && "ring-1 ring-gold"
                      )}
                      title={t.username}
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

function BaseTokens({ player, color }: { player?: Player; color: string }) {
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
