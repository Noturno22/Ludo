"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Search,
  Lock,
  Users,
  Trophy,
  ArrowLeft,
  Loader2,
  LogIn,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import { useNavStore, useAuthStore, useToast } from "@/lib/stores";
import { formatKz } from "@/lib/utils";
import type { GameRoomInfo, RoomType, WalletInfo } from "@/lib/types";

const TABS: { key: string; label: string }[] = [
  { key: "ALL", label: "Todos" },
  { key: "CLASSIC", label: "Clássico" },
  { key: "TOURNAMENT", label: "Torneio" },
  { key: "QUICK", label: "Rápido" },
];

export default function RoomsScreen() {
  const navigate = useNavStore((s) => s.navigate);
  const back = useNavStore((s) => s.back);
  const toast = useToast();
  const { setWallet } = useAuthStore();

  const [tab, setTab] = useState<string>("ALL");
  const [rooms, setRooms] = useState<GameRoomInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState<string | null>(null);

  async function fetchRooms() {
    setLoading(true);
    try {
      // Fetch BOTH waiting and playing rooms so users can spectate live games.
      const params = new URLSearchParams({ status: "ALL" });
      if (tab !== "ALL") params.set("type", tab);
      const res = await api<{ rooms: GameRoomInfo[] }>(`/api/rooms/list?${params.toString()}`);
      // Only show rooms that are still joinable or currently in progress.
      const filtered = res.rooms.filter((r) => r.status === "WAITING" || r.status === "PLAYING");
      setRooms(filtered);
    } catch (err: any) {
      toast.error("Erro", err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRooms();
     
  }, [tab]);

  async function joinRoom(roomId?: string, roomCode?: string) {
    setJoining(roomId || roomCode || "code");
    try {
      const body: any = roomId ? { roomId } : { code: roomCode };
      const res = await api<{ roomId: string }>("/api/rooms/join", { method: "POST", body });
      try {
        const w = await api<WalletInfo>("/api/wallet/balance");
        setWallet(w);
      } catch {
        /* ignore */
      }
      navigate("game-room", { roomId: res.roomId });
    } catch (err: any) {
      toast.error("Erro ao entrar", err.message);
    } finally {
      setJoining(null);
    }
  }

  function handleCodeJoin() {
    if (code.trim().length < 4) {
      toast.warning("Código inválido", "Digita um código de sala válido.");
      return;
    }
    joinRoom(undefined, code.trim().toUpperCase());
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Salas Disponíveis</h1>
      </header>

      {/* Code join */}
      <div className="glass mt-4 flex items-center gap-2 rounded-2xl p-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Código da sala"
            maxLength={8}
            className="border-transparent bg-white/5 pl-10 uppercase"
          />
        </div>
        <Button onClick={handleCodeJoin} disabled={joining === "code"} size="sm" className="bg-gold text-black">
          {joining === "code" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Entrar
        </Button>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key ? "bg-gold text-black" : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Rooms list */}
      <div className="mt-4 space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="skeleton h-10 w-10 rounded-full" />
                    <div className="space-y-1.5">
                      <div className="skeleton h-4 w-32 rounded" />
                      <div className="skeleton h-2 w-24 rounded" />
                    </div>
                  </div>
                  <div className="skeleton h-5 w-16 rounded-full" />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((j) => (
                    <div key={j} className="skeleton h-12 rounded-xl" />
                  ))}
                </div>
                <div className="skeleton mt-3 h-9 w-full rounded-md" />
              </div>
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
            <p className="text-5xl">🎲</p>
            <p className="mt-2 text-sm font-semibold text-foreground">
              Nenhuma sala aberta neste filtro.
            </p>
            <p className="text-xs text-muted-foreground">
              Cria uma sala nova ou convida um amigo para jogar.
            </p>
            <Button
              onClick={() => navigate("create-room")}
              className="mt-4 bg-gold text-black hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" /> Criar sala
            </Button>
          </div>
        ) : (
          rooms.map((r) => (
            <RoomCard
              key={r.id}
              room={r}
              onJoin={() => joinRoom(r.id)}
              joining={joining === r.id}
              onSpectate={() => navigate("spectator", { roomId: r.id })}
            />
          ))
        )}
      </div>

      {/* Floating create button */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => navigate("create-room")}
        className="glow-gold fixed bottom-24 right-1/2 z-30 flex h-14 w-14 translate-x-[220px] items-center justify-center rounded-full bg-gradient-to-br from-gold to-amber-500 text-black shadow-2xl"
        style={{ marginRight: "max(0px, calc(50% - 220px))" }}
      >
        <Plus className="h-7 w-7" />
      </motion.button>
    </div>
  );
}

function RoomCard({
  room,
  onJoin,
  joining,
  onSpectate,
}: {
  room: GameRoomInfo;
  onJoin: () => void;
  joining: boolean;
  onSpectate: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass card-press rounded-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="h-10 w-10 bg-purple/40">
              <AvatarFallback>{room.creatorAvatar || "🎮"}</AvatarFallback>
            </Avatar>
            {/* Room is "active" — show online dot */}
            <span className="online-dot online-dot-sm" />
          </div>
          <div>
            <p className="flex items-center gap-2 text-sm font-bold">
              {room.isPrivate && <Lock className="h-3 w-3 text-gold" />}
              {room.name}
            </p>
            <p className="text-[11px] text-muted-foreground">
              por {room.creatorUsername} • {room.code}
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="bg-purple/30 text-white">
          {labelForType(room.type)}
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white/5 p-2">
          <p className="text-[10px] uppercase text-muted-foreground">Aposta</p>
          <p className="text-sm font-bold text-gold">{formatKz(room.betAmount)}</p>
        </div>
        <div className="rounded-xl bg-white/5 p-2">
          <p className="text-[10px] uppercase text-muted-foreground">Jogadores</p>
          <p className="flex items-center justify-center gap-1 text-sm font-bold">
            <Users className="h-3 w-3" /> {room.playerCount}/{room.maxPlayers}
          </p>
        </div>
        <div className="rounded-xl bg-white/5 p-2">
          <p className="text-[10px] uppercase text-muted-foreground">Prémio</p>
          <p className="flex items-center justify-center gap-1 text-sm font-bold text-emerald">
            <Trophy className="h-3 w-3" /> {formatKz(room.prizePool)}
          </p>
        </div>
      </div>

      <Button
        onClick={onJoin}
        disabled={joining || room.playerCount >= room.maxPlayers}
        className="mt-3 w-full bg-gold text-black hover:bg-amber-400 disabled:opacity-50"
      >
        {joining ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : room.playerCount >= room.maxPlayers ? (
          "Sala Cheia"
        ) : (
          "Entrar"
        )}
      </Button>

      {/* Spectator entry — visible only for rooms currently playing */}
      {room.status === "PLAYING" && (
        <Button
          onClick={onSpectate}
          variant="outline"
          className="mt-2 w-full border-purple/40 text-purple-foreground hover:bg-purple/10"
        >
          <Eye className="h-4 w-4" /> Modo Espectador
        </Button>
      )}
    </motion.div>
  );
}

function labelForType(type: RoomType): string {
  switch (type) {
    case "CLASSIC":
      return "Clássico";
    case "TOURNAMENT":
      return "Torneio";
    case "QUICK":
      return "Rápido";
    case "PRIVATE":
      return "Privado";
    default:
      return type;
  }
}
