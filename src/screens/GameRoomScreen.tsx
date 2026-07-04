"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Copy, Crown, Loader2, LogOut, Play, Send, Share2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { getSocket } from "@/lib/socket";
import { cn, colorClass, formatKz } from "@/lib/utils";
import type { GameRoomInfo } from "@/lib/types";

interface RoomState {
  id: string;
  code: string;
  name: string;
  betAmount: number;
  maxPlayers: number;
  status: "WAITING" | "COUNTDOWN" | "PLAYING" | "FINISHED";
  currentTurn: string | null;
  diceValue: number | null;
  diceRolled: boolean;
  countdownEndsAt?: number;
  winnerId?: string | null;
  prizePool: number;
  players: Array<{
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
  }>;
  chatMessages: Array<{
    id: string;
    userId: string;
    username: string;
    avatar: string;
    content: string;
    type: "USER" | "SYSTEM" | "EMOTE";
    timestamp: number;
  }>;
}

const COLOR_SLOTS = ["red", "green", "yellow", "blue"] as const;

export default function GameRoomScreen() {
  const navigate = useNavStore((s) => s.navigate);
  const back = useNavStore((s) => s.back);
  const toast = useToast();
  const { user } = useAuthStore();
  const roomId = useNavStore((s) => s.params.roomId as string | undefined);

  const [room, setRoom] = useState<RoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Bootstrap: fetch room info, then connect socket
  useEffect(() => {
    if (!roomId) {
      toast.error("Erro", "Sala inválida.");
      back();
      return;
    }
    let cancelled = false;

    (async () => {
      try {
        const res = await api<{ room: GameRoomInfo }>(`/api/rooms/info?roomId=${roomId}`);
        if (cancelled) return;
        // Build initial state from REST (server has DB view)
        const initial: RoomState = {
          id: res.room.id,
          code: res.room.code,
          name: res.room.name,
          betAmount: res.room.betAmount,
          maxPlayers: res.room.maxPlayers,
          status: res.room.status as any,
          currentTurn: null,
          diceValue: null,
          diceRolled: false,
          winnerId: res.room.winnerId,
          prizePool: res.room.prizePool,
          players: res.room.players.map((p) => ({
            socketId: "",
            userId: p.userId,
            username: p.username,
            avatar: p.avatar,
            color: p.color,
            isHost: p.isHost,
            isReady: p.isReady,
            position: p.position,
            tokensAtBase: 4,
            tokensFinished: 0,
          })),
          chatMessages: res.room.chatMessages.map((m) => ({
            id: m.id,
            userId: m.userId,
            username: m.username,
            avatar: m.avatar,
            content: m.content,
            type: m.type,
            timestamp: Date.parse(m.createdAt),
          })),
        };
        setRoom(initial);
        setLoading(false);

        // Connect socket
        const sock = getSocket();
        if (sock && user) {
          socketRef.current = sock;
          if (!sock.connected) sock.connect();

          const emitJoin = () => {
            sock.emit("room:join", {
              roomId,
              userId: user.id,
              username: user.username,
              avatar: user.avatar,
              isHost: res.room.creatorId === user.id,
            });
          };
          if (sock.connected) emitJoin();
          sock.on("connect", emitJoin);

          const onState = (s: RoomState) => setRoom((prev) => ({ ...s, code: prev?.code ?? s.code ?? "" }));
          const onChat = (m: RoomState["chatMessages"][number]) => {
            setRoom((r) => (r ? { ...r, chatMessages: [...r.chatMessages, m] } : r));
          };
          sock.on("room:state", onState);
          sock.on("chat:message", onChat);

          return () => {
            sock.off("connect", emitJoin);
            sock.off("room:state", onState);
            sock.off("chat:message", onChat);
            sock.emit("room:leave");
          };
        }
      } catch (err: any) {
        if (cancelled) return;
        toast.error("Erro", err.message);
        back();
      }
    })();

    return () => {
      cancelled = true;
    };
     
  }, [roomId]);

  // Watch for game start → navigate
  useEffect(() => {
    if (!room) return;
    if (room.status === "COUNTDOWN" && room.countdownEndsAt) {
      const tick = () => {
        const remaining = Math.max(0, Math.ceil((room.countdownEndsAt! - Date.now()) / 1000));
        setCountdown(remaining);
      };
      tick();
      const id = setInterval(tick, 200);
      return () => clearInterval(id);
    } else {
      setCountdown(null);
    }
  }, [room?.status, room?.countdownEndsAt]);

  useEffect(() => {
    if (room?.status === "PLAYING") {
      toast.success("Boa sorte!", "O jogo começou.");
      navigate("game", { roomId: room.id });
    }
     
  }, [room?.status]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room?.chatMessages.length]);

  function toggleReady() {
    socketRef.current?.emit("room:ready");
  }

  function startGame() {
    // Server auto-starts when all ready, but allow host to call ready explicitly
    socketRef.current?.emit("room:ready");
    toast.info("A aguardar jogadores", "Todos têm de estar prontos.");
  }

  function leaveRoom() {
    socketRef.current?.emit("room:leave");
    api("/api/rooms/leave", { method: "POST", body: { roomId } }).catch(() => {});
    back();
  }

  function sendChat() {
    const v = chatInput.trim();
    if (!v) return;
    socketRef.current?.emit("chat:send", { content: v });
    setChatInput("");
  }

  function copyCode() {
    if (!room) return;
    const shareText = `Junta-te à minha sala no Não Te Irritas! 🎲\nCódigo: ${room.code}\nNome: ${room.name}\nAposta: ${formatKz(room.betAmount)}`;
    navigator.clipboard?.writeText(shareText).then(
      () => toast.success("Código copiado!", `Código ${room.code} copiado para a área de transferência.`),
      () => toast.error("Erro", "Não foi possível copiar.")
    );
  }

  async function shareRoom() {
    if (!room) return;
    const shareText = `Junta-te à minha sala no Não Te Irritas! 🎲\nCódigo: ${room.code}\nNome: ${room.name}\nAposta: ${formatKz(room.betAmount)}`;
    // Try native share, fall back to clipboard
    const nav = navigator as any;
    if (nav?.share) {
      try {
        await nav.share({ title: "Não Te Irritas", text: shareText });
        return;
      } catch {
        /* fall through to clipboard */
      }
    }
    copyCode();
  }

  if (loading || !room) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  const me = room.players.find((p) => p.userId === user?.id);
  const isHost = me?.isHost ?? false;
  const allReady = room.players.length >= 2 && room.players.every((p) => p.isReady);

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center justify-between gap-3">
        <button onClick={leaveRoom} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <h1 className="text-base font-bold">{room.name}</h1>
          <p className="text-[11px] text-muted-foreground">
            <span className="font-mono font-bold text-gold">{room.code}</span> • {room.players.length}/{room.maxPlayers} jogadores
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={shareRoom} className="gap-1 text-gold">
          <Share2 className="h-3 w-3" /> Partilhar
        </Button>
      </header>

      {/* Quick code pill */}
      <button
        onClick={copyCode}
        className="card-press mx-auto mt-3 flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5"
      >
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Código da sala</span>
        <span className="font-mono text-sm font-bold text-gold">{room.code}</span>
        <Copy className="h-3 w-3 text-gold/70" />
      </button>

      {/* Room info */}
      <div className="glass mt-3 grid grid-cols-3 gap-2 rounded-2xl p-3 text-center">
        <div>
          <p className="text-[10px] uppercase text-muted-foreground">Aposta</p>
          <p className="text-sm font-bold text-gold">{formatKz(room.betAmount)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-muted-foreground">Prémio</p>
          <p className="text-sm font-bold text-emerald">{formatKz(room.prizePool || room.betAmount * room.maxPlayers)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-muted-foreground">Estado</p>
          <p className="text-sm font-bold">
            {countdown !== null ? `Começa em ${countdown}s` : "À espera"}
          </p>
        </div>
      </div>

      {/* Player slots */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        {COLOR_SLOTS.map((color, idx) => {
          const p = room.players[idx];
          return (
            <motion.div
              key={color}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cn(
                "relative overflow-hidden rounded-2xl border-2 p-4",
                colorClass(color),
                p ? "border-white/20" : "border-dashed border-white/10 bg-white/[0.02]"
              )}
            >
              {p ? (
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="h-10 w-10 border-2 border-white/40 bg-black/30">
                      <AvatarFallback>{p.avatar}</AvatarFallback>
                    </Avatar>
                    <span className="online-dot online-dot-sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 truncate text-sm font-bold text-white">
                      {p.username}
                      {p.isHost && <Crown className="h-3 w-3 text-gold" />}
                    </p>
                    <p className="text-[11px] text-white/80">
                      {p.userId === user?.id ? "Tu" : p.isReady ? "✓ Pronto" : "À espera…"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex h-16 items-center justify-center text-white/50">
                  <div className="text-center">
                    <Users className="mx-auto h-5 w-5" />
                    <p className="text-[11px]">Aguardando…</p>
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Action buttons */}
      <div className="mt-4 space-y-3">
        <Button
          onClick={toggleReady}
          variant={me?.isReady ? "secondary" : "default"}
          className={cn(
            "h-12 w-full rounded-xl font-bold",
            me?.isReady
              ? "bg-emerald/20 text-emerald"
              : "bg-emerald text-black hover:bg-emerald/80"
          )}
        >
          {me?.isReady ? "✓ Estou Pronto" : "Marcar como Pronto"}
        </Button>

        {isHost && (
          <Button
            onClick={startGame}
            disabled={!allReady}
            className="glow-gold h-12 w-full rounded-xl bg-gradient-to-r from-gold to-amber-500 text-base font-bold text-black disabled:opacity-50"
          >
            <Play className="h-5 w-5" /> COMEÇAR JOGO
          </Button>
        )}
        {!isHost && (
          <p className="text-center text-xs text-muted-foreground">
            {room.players.length < 2
              ? "A aguardar mais jogadores..."
              : allReady
              ? "O anfitrião vai iniciar o jogo..."
              : "À espera que todos fiquem prontos."}
          </p>
        )}
      </div>

      {/* Chat */}
      <div className="glass mt-4 rounded-2xl p-3">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Badge variant="secondary" className="bg-purple/30 text-white">
            Chat da sala
          </Badge>
        </div>
        <div className="nice-scroll h-40 space-y-2 overflow-y-auto pr-1">
          {room.chatMessages.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Ainda sem mensagens. Diz olá! 👋
            </p>
          ) : (
            room.chatMessages.map((m) => <ChatBubble key={m.id} m={m} mine={m.userId === user?.id} />)
          )}
          <div ref={chatEndRef} />
        </div>
        <div className="mt-2 flex gap-2">
          <Input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendChat()}
            placeholder="Escreve uma mensagem..."
            className="bg-white/5"
          />
          <Button onClick={sendChat} size="icon" className="bg-gold text-black">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <button
        onClick={leaveRoom}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 py-2 text-sm text-destructive hover:bg-destructive/10"
      >
        <LogOut className="h-4 w-4" /> Sair da sala
      </button>
    </div>
  );
}

function ChatBubble({
  m,
  mine,
}: {
  m: RoomState["chatMessages"][number];
  mine: boolean;
}) {
  if (m.type === "SYSTEM") {
    return (
      <div className="text-center">
        <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] italic text-muted-foreground">
          {m.content}
        </span>
      </div>
    );
  }
  return (
    <div className={cn("flex gap-2", mine ? "flex-row-reverse" : "")}>
      <Avatar className="h-6 w-6 shrink-0 bg-purple/40 text-xs">
        <AvatarFallback>{m.avatar}</AvatarFallback>
      </Avatar>
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-3 py-1.5 text-sm",
          mine ? "bg-gold/20 text-gold" : "bg-white/5 text-foreground"
        )}
      >
        {!mine && <p className="text-[10px] font-semibold text-muted-foreground">{m.username}</p>}
        <p className="break-words">{m.content}</p>
      </div>
    </div>
  );
}
