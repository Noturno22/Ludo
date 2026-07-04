"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Trophy,
  Users,
  Clock,
  Coins,
  Crown,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavStore, useToast } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";

type TournamentStatus = "UPCOMING" | "ACTIVE" | "FINISHED";

interface Tournament {
  id: string;
  name: string;
  prizePool: number;
  entryFee: number;
  participants: number;
  capacity: number;
  startsAt: string;
  status: TournamentStatus;
  region: string;
}

const TOURNAMENTS: Tournament[] = [
  {
    id: "t1",
    name: "Torneio Dourado",
    prizePool: 500000,
    entryFee: 5000,
    participants: 47,
    capacity: 64,
    startsAt: "Hoje, 21:00",
    status: "UPCOMING",
    region: "Luanda",
  },
  {
    id: "t2",
    name: "Copa Luanda",
    prizePool: 250000,
    entryFee: 2500,
    participants: 32,
    capacity: 32,
    startsAt: "Em curso",
    status: "ACTIVE",
    region: "Luanda",
  },
  {
    id: "t3",
    name: "Liga Nacional",
    prizePool: 1000000,
    entryFee: 10000,
    participants: 18,
    capacity: 64,
    startsAt: "Sáb, 18:00",
    status: "UPCOMING",
    region: "Nacional",
  },
  {
    id: "t4",
    name: "Desafio Benguela",
    prizePool: 150000,
    entryFee: 1500,
    participants: 64,
    capacity: 64,
    startsAt: "Terminado",
    status: "FINISHED",
    region: "Benguela",
  },
  {
    id: "t5",
    name: "Torneio Relâmpago",
    prizePool: 80000,
    entryFee: 800,
    participants: 12,
    capacity: 16,
    startsAt: "Em 15min",
    status: "UPCOMING",
    region: "Nacional",
  },
  {
    id: "t6",
    name: "Copa dos Campeões",
    prizePool: 750000,
    entryFee: 7500,
    participants: 24,
    capacity: 32,
    startsAt: "Dom, 20:00",
    status: "UPCOMING",
    region: "Nacional",
  },
];

const STATUS_META: Record<
  TournamentStatus,
  { label: string; color: string; bg: string }
> = {
  UPCOMING: { label: "Próximo", color: "text-amber-300", bg: "bg-amber-500/20" },
  ACTIVE: { label: "Em Curso", color: "text-emerald", bg: "bg-emerald/20" },
  FINISHED: { label: "Terminado", color: "text-muted-foreground", bg: "bg-white/10" },
};

const FILTERS: { key: "ALL" | "UPCOMING" | "ACTIVE" | "FINISHED"; label: string }[] = [
  { key: "ALL", label: "Todos" },
  { key: "UPCOMING", label: "Próximos" },
  { key: "ACTIVE", label: "Em Curso" },
  { key: "FINISHED", label: "Terminados" },
];

export default function TournamentScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const toast = useToast();
  const [filter, setFilter] = useState<"ALL" | TournamentStatus>("ALL");
  const [registered, setRegistered] = useState<Set<string>>(new Set());

  const list = filter === "ALL" ? TOURNAMENTS : TOURNAMENTS.filter((t) => t.status === filter);

  function handleRegister(t: Tournament) {
    if (t.status === "FINISHED") return;
    if (registered.has(t.id)) return;
    setRegistered((s) => new Set(s).add(t.id));
    toast.success(
      "Inscrição confirmada!",
      `${t.name} • Taxa ${formatKz(t.entryFee)} debitada.`,
    );
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-gold" />
          <h1 className="text-xl font-bold">Torneios</h1>
        </div>
      </header>

      {/* Hero stat */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glow-gold mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-gold/20 via-purple/20 to-transparent p-4"
      >
        <p className="text-[10px] font-bold uppercase tracking-widest text-gold">
          Total em Prémios
        </p>
        <p className="text-3xl font-extrabold text-gradient-gold">
          {formatKz(TOURNAMENTS.reduce((a, t) => a + t.prizePool, 0))}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {TOURNAMENTS.length} torneios ativos esta semana • {TOURNAMENTS.reduce((a, t) => a + t.participants, 0)} jogadores inscritos
        </p>
      </motion.div>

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

      {/* Tournament cards */}
      <div className="mt-4 space-y-3">
        {list.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
            <p className="text-4xl">🏆</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Nenhum torneio neste filtro.
            </p>
          </div>
        ) : (
          list.map((t, idx) => (
            <TournamentCard
              key={t.id}
              tournament={t}
              registered={registered.has(t.id)}
              onRegister={() => handleRegister(t)}
              onViewBracket={() => navigate("tournament", {})}
              delay={idx * 0.04}
            />
          ))
        )}
      </div>

      {/* Sample bracket visualization */}
      <div className="mt-6">
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
          Quartos-de-Final • Copa Luanda
        </p>
        <Bracket />
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Crown className="h-3 w-3 text-gold" />
        <span>Os prémios são creditados 24h após o final do torneio.</span>
      </div>
    </div>
  );
}

function TournamentCard({
  tournament: t,
  registered,
  onRegister,
  onViewBracket,
  delay,
}: {
  tournament: Tournament;
  registered: boolean;
  onRegister: () => void;
  onViewBracket: () => void;
  delay: number;
}) {
  const meta = STATUS_META[t.status];
  const fillPct = Math.round((t.participants / t.capacity) * 100);
  const isFull = t.participants >= t.capacity;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass card-press overflow-hidden rounded-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15">
            <Trophy className="h-5 w-5 text-gold" />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">{t.name}</p>
            <p className="text-[11px] text-muted-foreground">{t.region}</p>
          </div>
        </div>
        <Badge className={cn("border-transparent text-[10px] font-bold", meta.bg, meta.color)}>
          {meta.label}
        </Badge>
      </div>

      {/* Prize pool — big gold number */}
      <div className="mt-3 flex items-end justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Prémio Total
          </p>
          <p className="text-2xl font-extrabold text-gold glow-gold">{formatKz(t.prizePool)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase text-muted-foreground">Entrada</p>
          <p className="flex items-center gap-1 text-sm font-bold text-gold">
            <Coins className="h-3.5 w-3.5" /> {formatKz(t.entryFee)}
          </p>
        </div>
      </div>

      {/* Participants + time */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-white/5 p-2">
          <p className="flex items-center gap-1 text-[10px] uppercase text-muted-foreground">
            <Users className="h-3 w-3" /> Participantes
          </p>
          <p className="text-sm font-bold text-foreground">
            {t.participants}/{t.capacity}
          </p>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-gold to-amber-500"
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl bg-white/5 p-2">
          <p className="flex items-center gap-1 text-[10px] uppercase text-muted-foreground">
            <Clock className="h-3 w-3" /> Início
          </p>
          <p className="text-sm font-bold text-foreground">{t.startsAt}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            {t.status === "ACTIVE" ? "A decorrer agora" : isFull ? "Lotado" : "Inscrições abertas"}
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Button
          onClick={onRegister}
          disabled={t.status === "FINISHED" || registered || isFull}
          className={cn(
            "flex-1",
            registered
              ? "bg-emerald/20 text-emerald"
              : "glow-gold bg-gradient-to-r from-gold to-amber-500 text-black hover:bg-amber-400",
          )}
        >
          {registered ? (
            <>
              <CheckCircle2 className="h-4 w-4" /> Inscrito
            </>
          ) : t.status === "FINISHED" ? (
            "Terminado"
          ) : isFull ? (
            "Lotado"
          ) : (
            <>
              <Zap className="h-4 w-4" /> Inscrever
            </>
          )}
        </Button>
        <Button
          onClick={onViewBracket}
          variant="outline"
          className="border-white/15 text-muted-foreground"
        >
          Bracket
        </Button>
      </div>
    </motion.div>
  );
}

// =====================================================================
// Simple bracket — 8 players, 4 quarterfinal matchups
// =====================================================================
const BRACKET_MATCHES = [
  { id: "qf1", p1: "MestreLudo", p2: "xandao", s1: 3, s2: 1, winner: "MestreLudo" },
  { id: "qf2", p1: "AnabelaP", p2: "kikuxo", s1: 2, s2: 4, winner: "kikuxo" },
  { id: "qf3", p1: "DonaMarta", p2: "tobias", s1: 4, s2: 2, winner: "DonaMarta" },
  { id: "qf4", p1: "zefera", p2: "lu_bnf", s1: 4, s2: 3, winner: "zefera" },
];

function Bracket() {
  return (
    <div className="glass rounded-2xl p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {BRACKET_MATCHES.map((m) => (
          <div
            key={m.id}
            className="rounded-xl border border-white/5 bg-white/[0.03] p-2"
          >
            <p className="mb-1 text-[9px] uppercase text-muted-foreground">
              {m.id.toUpperCase()}
            </p>
            <BracketRow name={m.p1} score={m.s1} won={m.winner === m.p1} />
            <div className="my-0.5 h-px bg-white/5" />
            <BracketRow name={m.p2} score={m.s2} won={m.winner === m.p2} />
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        Meias-finais: MestreLudo vs kikuxo • DonaMarta vs zefera
      </p>
    </div>
  );
}

function BracketRow({ name, score, won }: { name: string; score: number; won: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={cn(
          "flex items-center gap-1 text-xs font-semibold",
          won ? "text-gold" : "text-muted-foreground",
        )}
      >
        {won && <Crown className="h-3 w-3 text-gold" />}
        {name}
      </span>
      <span className={cn("text-xs font-bold", won ? "text-gold" : "text-muted-foreground")}>
        {score}
      </span>
    </div>
  );
}
