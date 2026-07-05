"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Trophy,
  Play,
  Calendar,
  Clock,
  Coins,
  Loader2,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useNavStore } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";
import { api } from "@/lib/api";

interface ReplayItem {
  id: string;
  roomId: string;
  roomName: string;
  winnerId: string | null;
  winnerName: string | null;
  prizePool: number;
  moves: string; // JSON string
  durationSec: number;
  playedAt: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-AO", { day: "2-digit", month: "short" }) +
    " · " +
    d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

export default function ReplayScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const [replays, setReplays] = useState<ReplayItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ replays: ReplayItem[] }>("/api/replay");
        if (cancelled) return;
        setReplays(res.replays);
      } catch {
        if (!cancelled) setReplays([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!replays) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <Film className="h-5 w-5 text-purple-400" />
          <h1 className="text-xl font-bold">Replays</h1>
        </div>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass mt-4 rounded-2xl p-4"
      >
        <p className="text-[10px] font-bold uppercase tracking-widest text-purple-400">
          Repetição de Jogos
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Revê as tuas partidas anteriores lance a lance. Clica numa partida para abrir o visualizador.
        </p>
      </motion.div>

      <div className="mt-4 space-y-3">
        {replays.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
            <p className="text-4xl">🎬</p>
            <p className="mt-2 text-sm font-semibold text-foreground">Sem replays ainda</p>
            <p className="text-xs text-muted-foreground">
              Joga uma partida até ao fim e ela aparecerá aqui automaticamente.
            </p>
          </div>
        ) : (
          replays.map((r, idx) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="glass card-press overflow-hidden rounded-2xl p-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple/20">
                  <Trophy className="h-5 w-5 text-gold" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-bold">{r.roomName}</p>
                  <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Calendar className="h-2.5 w-2.5" /> {formatDate(r.playedAt)}
                    <Clock className="h-2.5 w-2.5 ml-1" /> {r.durationSec}s
                  </p>
                </div>
                <div className="text-right">
                  <p className="flex items-center gap-1 text-xs font-bold text-gold">
                    <Coins className="h-3 w-3" /> {formatKz(r.prizePool)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    🏆 {r.winnerName || "—"}
                  </p>
                </div>
              </div>
              <Button
                onClick={() => navigate("replay-viewer", { replayId: r.id })}
                className="mt-3 w-full bg-purple text-white hover:bg-purple/80"
              >
                <Play className="h-4 w-4" /> Ver Replay
              </Button>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
