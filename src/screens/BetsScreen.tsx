"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Dice5 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useNavStore } from "@/lib/stores";
import { cn, formatKz, timeAgo } from "@/lib/utils";
import type { BetInfo, BetStatus } from "@/lib/types";

const STATUS_META: Record<BetStatus, { label: string; color: string; bg: string }> = {
  PENDING: { label: "Em aberto", color: "text-amber-300", bg: "bg-amber-500/15" },
  WON: { label: "Ganha", color: "text-emerald", bg: "bg-emerald/15" },
  LOST: { label: "Perdida", color: "text-destructive", bg: "bg-destructive/15" },
  VOID: { label: "Anulada", color: "text-muted-foreground", bg: "bg-white/5" },
  CANCELLED: { label: "Cancelada", color: "text-muted-foreground", bg: "bg-white/5" },
};

const FILTERS: { key: string; label: string }[] = [
  { key: "ALL", label: "Todas" },
  { key: "PENDING", label: "Em aberto" },
  { key: "WON", label: "Ganhas" },
  { key: "LOST", label: "Perdidas" },
];

export default function BetsScreen() {
  const back = useNavStore((s) => s.back);
  const [bets, setBets] = useState<BetInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    api<{ bets: BetInfo[] }>("/api/bets/history")
      .then((r) => setBets(r.bets))
      .catch(() => setBets([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === "ALL" ? bets : bets.filter((b) => b.status === filter);

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Minhas Apostas</h1>
      </header>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              filter === f.key ? "bg-gold text-black" : "glass text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass rounded-2xl p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="skeleton h-8 w-8 rounded-full" />
                  <div className="space-y-1.5">
                    <div className="skeleton h-3 w-28 rounded" />
                    <div className="skeleton h-2 w-20 rounded" />
                  </div>
                </div>
                <div className="skeleton h-5 w-14 rounded-full" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[0, 1, 2].map((j) => (
                  <div key={j} className="skeleton h-9 rounded-lg" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
          <p className="text-5xl">🎲</p>
          <p className="mt-2 text-sm font-semibold text-foreground">
            {filter === "ALL" ? "Ainda não fizeste apostas." : "Sem apostas neste filtro."}
          </p>
          <p className="text-xs text-muted-foreground">
            Entra numa sala ou cria um desafio para fazeres a tua primeira aposta.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {filtered.map((b, idx) => {
            const meta = STATUS_META[b.status] || STATUS_META.PENDING;
            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
                className="glass rounded-2xl p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/15">
                      <Dice5 className="h-4 w-4 text-gold" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{b.selection}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {b.roomName || "Aposta avulsa"} · {timeAgo(b.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Badge className={cn("border-transparent text-[10px]", meta.bg, meta.color)}>
                    {meta.label}
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-white/5 p-1.5">
                    <p className="text-[9px] uppercase text-muted-foreground">Odds</p>
                    <p className="text-sm font-bold">{b.odds.toFixed(2)}</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-1.5">
                    <p className="text-[9px] uppercase text-muted-foreground">Aposta</p>
                    <p className="text-sm font-bold text-gold">{formatKz(b.stake)}</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-1.5">
                    <p className="text-[9px] uppercase text-muted-foreground">{b.status === "WON" ? "Ganho" : "Potencial"}</p>
                    <p className="text-sm font-bold text-emerald">
                      {formatKz(b.actualWin ?? b.potentialWin)}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
