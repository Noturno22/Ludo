"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Crown, Loader2, MapPin, Trophy } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";
import type { LeaderboardEntry } from "@/lib/types";

const TABS = [
  { key: "global", label: "Global" },
  { key: "country", label: "País" },
  { key: "friends", label: "Amigos" },
];

const MEDAL = ["🥇", "🥈", "🥉"];

export default function RankingScreen() {
  const back = useNavStore((s) => s.back);
  const { user } = useAuthStore();
  const [tab, setTab] = useState("global");
  const [list, setList] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard?scope=${tab}`)
      .then((r) => setList(r.leaderboard))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [tab]);

  const top3 = list.slice(0, 3);
  const rest = list.slice(3);

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Ranking</h1>
      </header>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              tab === t.key ? "bg-gold text-black" : "glass text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-5 space-y-3">
          {/* Podium skeleton */}
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="skeleton h-14 w-14 rounded-full" />
                <div className="skeleton mt-2 h-3 w-16 rounded" />
                <div className="skeleton mt-2 h-20 w-full rounded-t-lg" />
              </div>
            ))}
          </div>
          {/* List skeleton */}
          <div className="glass mt-5 overflow-hidden rounded-2xl">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5",
                  i < 4 && "border-b border-white/5",
                )}
              >
                <div className="skeleton h-5 w-5 rounded" />
                <div className="skeleton h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton h-3 w-28 rounded" />
                  <div className="skeleton h-2 w-32 rounded" />
                </div>
                <div className="skeleton h-3 w-16 rounded" />
              </div>
            ))}
          </div>
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
          <p className="text-5xl">🏆</p>
          <p className="mt-2 text-sm font-semibold text-foreground">Sem dados de ranking ainda.</p>
          <p className="text-xs text-muted-foreground">Joga a tua primeira partida para entrares no ranking!</p>
        </div>
      ) : (
        <>
          {/* Podium */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            {/* 2nd */}
            {top3[1] && <Podium entry={top3[1]} place={2} />}
            {/* 1st */}
            {top3[0] && <Podium entry={top3[0]} place={1} />}
            {/* 3rd */}
            {top3[2] && <Podium entry={top3[2]} place={3} />}
          </div>

          {/* List */}
          <div className="glass mt-5 overflow-hidden rounded-2xl">
            {rest.map((e, idx) => (
              <motion.div
                key={e.userId}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5",
                  idx < rest.length - 1 && "border-b border-white/5",
                  e.userId === user?.id && "bg-gold/10"
                )}
              >
                <span className="w-6 text-center text-xs font-bold text-muted-foreground">{e.rank}</span>
                <div className="relative">
                  <Avatar className="h-8 w-8 bg-purple/40 text-sm">
                    <AvatarFallback>{e.avatar}</AvatarFallback>
                  </Avatar>
                  {e.isOnline && <span className="online-dot online-dot-sm" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-sm font-semibold">
                    {e.username}
                    {e.userId === user?.id && <span className="text-[10px] text-gold">(tu)</span>}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MapPin className="h-2.5 w-2.5" /> {e.city} • {e.totalWins}V · {e.winRate}%
                  </p>
                </div>
                <span className="text-sm font-bold text-gold">{formatKz(e.totalEarnings)}</span>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Podium({ entry, place }: { entry: LeaderboardEntry; place: 1 | 2 | 3 }) {
  const height = place === 1 ? "h-32" : place === 2 ? "h-24" : "h-20";
  const colors =
    place === 1
      ? "from-gold to-amber-600 text-black"
      : place === 2
      ? "from-slate-300 to-slate-500 text-black"
      : "from-amber-700 to-amber-900 text-white";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: place * 0.08 }}
      className="flex flex-col items-center"
    >
      <div className="relative">
        <Avatar className={cn("h-14 w-14 border-2 bg-purple/40 text-lg", place === 1 ? "border-gold" : "border-white/30")}>
          <AvatarFallback>{entry.avatar}</AvatarFallback>
        </Avatar>
        {entry.isOnline && <span className="online-dot" />}
        {place === 1 && <Crown className="absolute -top-4 left-1/2 h-5 w-5 -translate-x-1/2 text-gold" />}
      </div>
      <p className="mt-1 max-w-full truncate text-center text-xs font-bold">{entry.username}</p>
      <p className="text-[10px] text-muted-foreground">{formatKz(entry.totalEarnings)}</p>
      <div
        className={cn(
          "mt-2 flex w-full items-start justify-center rounded-t-lg bg-gradient-to-b pt-1 text-2xl font-extrabold",
          height,
          colors
        )}
      >
        {MEDAL[place - 1]}
      </div>
    </motion.div>
  );
}
