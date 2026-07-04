"use client";

import { useMemo, useState } from "react";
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
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthStore, useNavStore } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";

type Result = "WIN" | "LOSS";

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

const PAST_GAMES: PastGame[] = [
  { id: "h1", date: "Hoje, 14:32", roomName: "Sala cmr6s", opponent: "xandao", opponentAvatar: "🐉", result: "WIN", amount: 2000, durationMin: 8 },
  { id: "h2", date: "Hoje, 12:18", roomName: "Sala K9X82Z", opponent: "kikuxo", opponentAvatar: "🎲", result: "WIN", amount: 1500, durationMin: 6 },
  { id: "h3", date: "Ontem, 21:05", roomName: "Torneio Dourado", opponent: "AnabelaP", opponentAvatar: "🦊", result: "LOSS", amount: -5000, durationMin: 14 },
  { id: "h4", date: "Ontem, 19:42", roomName: "Sala RPQ7L1", opponent: "tobias", opponentAvatar: "🦁", result: "WIN", amount: 1000, durationMin: 5 },
  { id: "h5", date: "Ontem, 18:11", roomName: "Sala 8Z2VBN", opponent: "zefera", opponentAvatar: "🦅", result: "LOSS", amount: -800, durationMin: 4 },
  { id: "h6", date: "2 dias atrás, 22:30", roomName: "Copa Luanda", opponent: "DonaMarta", opponentAvatar: "👑", result: "WIN", amount: 12000, durationMin: 18 },
  { id: "h7", date: "3 dias atrás, 17:55", roomName: "Sala 4M9XPL", opponent: "lu_bnf", opponentAvatar: "🐯", result: "WIN", amount: 2500, durationMin: 9 },
  { id: "h8", date: "4 dias atrás, 16:20", roomName: "Sala T5R2EW", opponent: "mc_vivo", opponentAvatar: "🎤", result: "LOSS", amount: -1200, durationMin: 7 },
  { id: "h9", date: "5 dias atrás, 14:00", roomName: "Sala Q8W1ER", opponent: "nany_q", opponentAvatar: "🦋", result: "WIN", amount: 3000, durationMin: 11 },
  { id: "h10", date: "6 dias atrás, 21:45", roomName: "Sala Y3U9IO", opponent: "bruninh0", opponentAvatar: "🚀", result: "LOSS", amount: -500, durationMin: 3 },
];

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

  const stats = useMemo(() => {
    const total = PAST_GAMES.length;
    const wins = PAST_GAMES.filter((g) => g.result === "WIN").length;
    const losses = total - wins;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
    const earnings = PAST_GAMES.reduce((a, g) => a + g.amount, 0);
    return { total, wins, losses, winRate, earnings };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "ALL") return PAST_GAMES;
    if (filter === "WINS") return PAST_GAMES.filter((g) => g.result === "WIN");
    return PAST_GAMES.filter((g) => g.result === "LOSS");
  }, [filter]);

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
        Histórico dos últimos 30 dias • {stats.total} partidas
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
