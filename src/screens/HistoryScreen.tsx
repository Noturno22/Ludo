"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Trophy,
  XCircle,
  Calendar,
  Swords,
  TrendingUp,
  Coins,
  Percent,
  Loader2,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthStore, useNavStore } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";
import { api } from "@/lib/api";

type Result = "WIN" | "LOSS";

interface ServerGame {
  id: string;
  roomName: string;
  opponent: string;
  result: Result;
  amount: number;
  durationSec: number;
  playedAt: string;
}

interface PastGame {
  id: string;
  date: string;
  roomName: string;
  opponent: string;
  opponentAvatar: string;
  result: Result;
  amount: number;
  durationMin: number;
}

const OPPONENT_AVATARS: Record<string, string> = {
  xandao: "🐉",
  kikuxo: "🎲",
  AnabelaP: "🦊",
  tobias: "🦁",
  zefera: "🦅",
  DonaMarta: "👑",
  lu_bnf: "🐯",
  mc_vivo: "🎤",
  nany_q: "🦋",
  bruninh0: "🚀",
};

function avatarFor(name: string) {
  return OPPONENT_AVATARS[name] || "🎮";
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yesterday = new Date(now.getTime() - 86400_000);
  const sameYesterday = d.toDateString() === yesterday.toDateString();
  const time = d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `Hoje, ${time}`;
  if (sameYesterday) return `Ontem, ${time}`;
  const daysAgo = Math.floor((now.getTime() - d.getTime()) / 86400_000);
  if (daysAgo < 7) return `${daysAgo} dias atrás, ${time}`;
  return d.toLocaleDateString("pt-AO") + ", " + time;
}

type Filter = "ALL" | "WINS" | "LOSSES";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "Todas" },
  { key: "WINS", label: "Vitórias" },
  { key: "LOSSES", label: "Derrotas" },
];

export default function HistoryScreen() {
  const back = useNavStore((s) => s.back);
  const { user } = useAuthStore();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [games, setGames] = useState<PastGame[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ history: ServerGame[] }>("/api/history");
        if (cancelled) return;
        const mapped: PastGame[] = res.history.map((g) => ({
          id: g.id,
          date: formatDate(g.playedAt),
          roomName: g.roomName,
          opponent: g.opponent,
          opponentAvatar: avatarFor(g.opponent),
          result: g.result as Result,
          amount: g.amount,
          durationMin: Math.max(1, Math.round(g.durationSec / 60)),
        }));
        setGames(mapped);
      } catch {
        if (!cancelled) setGames([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    if (!games) return { total: 0, wins: 0, losses: 0, winRate: 0, earnings: 0 };
    const total = games.length;
    const wins = games.filter((g) => g.result === "WIN").length;
    const losses = total - wins;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
    const earnings = games.reduce((a, g) => a + g.amount, 0);
    return { total, wins, losses, winRate, earnings };
  }, [games]);

  const filtered = useMemo(() => {
    if (!games) return [];
    if (filter === "ALL") return games;
    if (filter === "WINS") return games.filter((g) => g.result === "WIN");
    return games.filter((g) => g.result === "LOSS");
  }, [games, filter]);

  if (!games) {
    return (
      <div className="min-h-screen px-4 py-4">
        <header className="flex items-center gap-3">
          <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Histórico de Jogos</h1>
        </header>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass rounded-2xl p-3">
              <div className="skeleton h-4 w-4 rounded-full" />
              <div className="skeleton mt-2 h-2 w-12 rounded" />
              <div className="skeleton mt-1.5 h-5 w-16 rounded" />
            </div>
          ))}
        </div>
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-8 w-20 rounded-full" />
          ))}
        </div>
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="glass rounded-2xl p-3">
              <div className="flex items-center gap-3">
                <div className="skeleton h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton h-3 w-32 rounded" />
                  <div className="skeleton h-2 w-24 rounded" />
                </div>
                <div className="skeleton h-3 w-12 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Histórico de Jogos</h1>
      </header>

      {/* Stats summary */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard
          icon={<TrendingUp className="h-4 w-4 text-blue-400" />}
          label="Partidas"
          value={String(stats.total)}
        />
        <StatCard
          icon={<Trophy className="h-4 w-4 text-gold" />}
          label="Vitórias"
          value={String(stats.wins)}
        />
        <StatCard
          icon={<Percent className="h-4 w-4 text-emerald" />}
          label="Win Rate"
          value={`${stats.winRate}%`}
        />
        <StatCard
          icon={<Coins className="h-4 w-4 text-gold" />}
          label="Ganhos"
          value={formatKz(stats.earnings)}
          small
          positive={stats.earnings >= 0}
        />
      </div>

      {/* Filters */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              filter === f.key ? "bg-gold text-black" : "glass text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Games list */}
      <div className="mt-4 space-y-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={filter}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-2"
          >
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
                <p className="text-4xl">🎲</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Sem jogos neste filtro.
                </p>
              </div>
            ) : (
              filtered.map((g, idx) => (
                <GameRow key={g.id} game={g} delay={idx * 0.03} myAvatar={user?.avatar || "🎮"} />
              ))
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="mt-6 text-center text-[10px] text-muted-foreground">
        Histórico guardado no servidor • {stats.total} partidas
      </p>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  small,
  positive,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  small?: boolean;
  positive?: boolean;
}) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center gap-1.5">
        {icon}
        <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
      </div>
      <p
        className={cn(
          "mt-1 font-extrabold",
          small ? "text-sm" : "text-lg",
          positive === undefined && "text-foreground",
          positive === true && "text-emerald",
          positive === false && "text-destructive",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function GameRow({
  game,
  delay,
  myAvatar,
}: {
  game: PastGame;
  delay: number;
  myAvatar: string;
}) {
  const isWin = game.result === "WIN";
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={cn(
        "glass flex items-center gap-3 rounded-2xl p-3",
        isWin ? "border-l-2 border-l-gold" : "border-l-2 border-l-destructive/60",
      )}
    >
      {/* Result icon */}
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
          isWin ? "bg-gold/15" : "bg-destructive/15",
        )}
      >
        {isWin ? (
          <Trophy className="h-5 w-5 text-gold" />
        ) : (
          <XCircle className="h-5 w-5 text-destructive" />
        )}
      </span>

      {/* Opponent */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="flex -space-x-2">
          <Avatar className="h-7 w-7 border-2 border-background bg-purple/40 text-xs">
            <AvatarFallback>{myAvatar}</AvatarFallback>
          </Avatar>
          <Avatar className="h-7 w-7 border-2 border-background bg-purple/30 text-xs">
            <AvatarFallback>{game.opponentAvatar}</AvatarFallback>
          </Avatar>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">
            vs {game.opponent}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{game.roomName}</p>
        </div>
      </div>

      {/* Right column: date + amount */}
      <div className="text-right">
        <p
          className={cn(
            "text-sm font-extrabold",
            isWin ? "text-emerald" : "text-destructive",
          )}
        >
          {isWin ? "+" : ""}
          {formatKz(game.amount)}
        </p>
        <p className="flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
          <Calendar className="h-2.5 w-2.5" /> {game.date}
        </p>
        <p className="flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
          <Swords className="h-2.5 w-2.5" /> {game.durationMin}min
        </p>
      </div>
    </motion.div>
  );
}
