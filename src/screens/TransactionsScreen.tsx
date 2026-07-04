"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Dice5,
  Gift,
  Loader2,
  Settings2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useNavStore } from "@/lib/stores";
import { cn, formatKz, timeAgo } from "@/lib/utils";
import type { TransactionInfo, TransactionType } from "@/lib/types";

const TYPE_META: Record<
  TransactionType,
  { icon: any; label: string; color: string; bg: string; sign: "+" | "-" }
> = {
  DEPOSIT: { icon: ArrowDownLeft, label: "Depósito", color: "text-emerald", bg: "bg-emerald/15", sign: "+" },
  WITHDRAWAL: { icon: ArrowUpRight, label: "Levantamento", color: "text-destructive", bg: "bg-destructive/15", sign: "-" },
  BET_PLACEMENT: { icon: Dice5, label: "Aposta", color: "text-gold", bg: "bg-gold/15", sign: "-" },
  BET_SETTLEMENT: { icon: Dice5, label: "Prémio aposta", color: "text-gold", bg: "bg-gold/15", sign: "+" },
  BONUS: { icon: Gift, label: "Bónus", color: "text-emerald", bg: "bg-emerald/15", sign: "+" },
  ADJUSTMENT: { icon: Settings2, label: "Ajuste", color: "text-purple-400", bg: "bg-purple/15", sign: "+" },
};

export default function TransactionsScreen() {
  const back = useNavStore((s) => s.back);
  const [txs, setTxs] = useState<TransactionInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ transactions: TransactionInfo[] }>("/api/wallet/transactions")
      .then((r) => setTxs(r.transactions))
      .catch(() => setTxs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Transações</h1>
      </header>

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="glass flex items-center gap-3 rounded-2xl p-3">
              <div className="skeleton h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton h-3 w-24 rounded" />
                <div className="skeleton h-2 w-32 rounded" />
              </div>
              <div className="skeleton h-3 w-16 rounded" />
            </div>
          ))}
        </div>
      ) : txs.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
          <p className="text-5xl">📜</p>
          <p className="mt-2 text-sm font-semibold text-foreground">
            Sem transações registadas.
          </p>
          <p className="text-xs text-muted-foreground">
            Faz um depósito ou ganha um jogo para veres aqui o histórico.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {txs.map((t, idx) => {
            const meta = TYPE_META[t.type] || TYPE_META.ADJUSTMENT;
            const Icon = meta.icon;
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
                className="glass flex items-center gap-3 rounded-2xl p-3"
              >
                <span className={cn("flex h-10 w-10 items-center justify-center rounded-full", meta.bg)}>
                  <Icon className={cn("h-5 w-5", meta.color)} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{meta.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {t.method || "—"} · {timeAgo(t.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn("text-sm font-bold", meta.color)}>
                    {meta.sign}
                    {formatKz(t.amount)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Saldo: {formatKz(t.balanceAfter)}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
