"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  Trophy,
  Lock,
  Crown,
  Dices,
  Coins,
  Flame,
  MessageSquare,
  Video,
  Star,
} from "lucide-react";
import { useNavStore } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";

interface Achievement {
  id: string;
  icon: string;
  Icon: any;
  title: string;
  description: string;
  current: number;
  target: number;
  unlocked: boolean;
  tier: "bronze" | "silver" | "gold" | "diamond";
}

const ACHIEVEMENTS: Achievement[] = [
  {
    id: "a1",
    icon: "🏆",
    Icon: Trophy,
    title: "Primeira Vitória",
    description: "Ganha o teu primeiro jogo",
    current: 1,
    target: 1,
    unlocked: true,
    tier: "bronze",
  },
  {
    id: "a2",
    icon: "💯",
    Icon: Star,
    title: "Cem Jogos",
    description: "Joga 100 partidas",
    current: 67,
    target: 100,
    unlocked: false,
    tier: "silver",
  },
  {
    id: "a3",
    icon: "🎲",
    Icon: Dices,
    title: "Mestre do Dado",
    description: "Lança o número 6 dez vezes",
    current: 4,
    target: 10,
    unlocked: false,
    tier: "silver",
  },
  {
    id: "a4",
    icon: "👑",
    Icon: Crown,
    title: "Rei das Capturas",
    description: "Captura 50 peças adversárias",
    current: 38,
    target: 50,
    unlocked: false,
    tier: "gold",
  },
  {
    id: "a5",
    icon: "💰",
    Icon: Coins,
    title: "Milionário",
    description: "Acumula 1.000.000 Kz em prémios",
    current: 245000,
    target: 1000000,
    unlocked: false,
    tier: "diamond",
  },
  {
    id: "a6",
    icon: "🔥",
    Icon: Flame,
    title: "Invencível",
    description: "Vence 10 jogos seguidos",
    current: 6,
    target: 10,
    unlocked: false,
    tier: "gold",
  },
  {
    id: "a7",
    icon: "💬",
    Icon: MessageSquare,
    title: "Social",
    description: "Envia 100 mensagens no chat",
    current: 100,
    target: 100,
    unlocked: true,
    tier: "bronze",
  },
  {
    id: "a8",
    icon: "📹",
    Icon: Video,
    title: "Streamer",
    description: "Transmite 1 partida ao vivo",
    current: 0,
    target: 1,
    unlocked: false,
    tier: "silver",
  },
];

const TIER_META: Record<
  Achievement["tier"],
  { label: string; color: string; bg: string; ring: string; bar: string }
> = {
  bronze: { label: "Bronze", color: "text-amber-700", bg: "bg-amber-700/20", ring: "ring-amber-700/40", bar: "bg-amber-700" },
  silver: { label: "Prata", color: "text-slate-300", bg: "bg-slate-400/20", ring: "ring-slate-400/40", bar: "bg-slate-400" },
  gold: { label: "Ouro", color: "text-gold", bg: "bg-gold/20", ring: "ring-gold/50", bar: "bg-gold" },
  diamond: { label: "Diamante", color: "text-cyan-300", bg: "bg-cyan-400/20", ring: "ring-cyan-400/50", bar: "bg-cyan-400" },
};

export default function AchievementsScreen() {
  const back = useNavStore((s) => s.back);

  const unlocked = ACHIEVEMENTS.filter((a) => a.unlocked).length;
  const totalPct = Math.round((unlocked / ACHIEVEMENTS.length) * 100);

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Conquistas</h1>
      </header>

      {/* Summary */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass mt-4 rounded-2xl p-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Desbloqueadas
            </p>
            <p className="text-3xl font-extrabold text-gradient-gold">
              {unlocked}/{ACHIEVEMENTS.length}
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/15">
            <Trophy className="h-7 w-7 text-gold" />
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${totalPct}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="h-full rounded-full bg-gradient-to-r from-gold to-amber-500"
          />
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {totalPct}% completo • Continua a jogar para desbloquear mais!
        </p>
      </motion.div>

      {/* Badges grid */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        {ACHIEVEMENTS.map((a, idx) => (
          <BadgeCard key={a.id} achievement={a} delay={idx * 0.05} />
        ))}
      </div>

      <p className="mt-6 text-center text-[10px] text-muted-foreground">
        Conquistas atualizadas em tempo real após cada partida.
      </p>
    </div>
  );
}

function BadgeCard({ achievement: a, delay }: { achievement: Achievement; delay: number }) {
  const meta = TIER_META[a.tier];
  const pct = Math.min(100, Math.round((a.current / a.target) * 100));
  const DisplayIcon = a.Icon;
  const formatVal = (v: number, target: number) =>
    target >= 100000 ? formatKz(v).replace(" Kz", "") : String(v);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay }}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "glass card-press relative overflow-hidden rounded-2xl p-3",
        a.unlocked && "glow-gold",
        !a.unlocked && "opacity-90",
      )}
    >
      {/* Tier label */}
      <span
        className={cn(
          "absolute right-2 top-2 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase",
          meta.bg,
          meta.color,
        )}
      >
        {meta.label}
      </span>

      {/* Icon */}
      <div
        className={cn(
          "mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl ring-2",
          a.unlocked
            ? cn("bg-gold/15", meta.ring)
            : "bg-white/5 ring-white/10 grayscale",
        )}
      >
        {a.unlocked ? (
          <span className="text-2xl">{a.icon}</span>
        ) : (
          <DisplayIcon className="h-6 w-6 text-muted-foreground" />
        )}
      </div>

      {/* Title */}
      <p className="mt-2 text-center text-xs font-bold text-foreground">{a.title}</p>
      <p className="mt-0.5 line-clamp-2 text-center text-[10px] text-muted-foreground">
        {a.description}
      </p>

      {/* Progress / locked overlay */}
      {a.unlocked ? (
        <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-emerald/15 py-1 text-[10px] font-bold text-emerald">
          <Trophy className="h-3 w-3" /> Desbloqueada
        </div>
      ) : (
        <div className="mt-2">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Lock className="h-2.5 w-2.5" /> {formatVal(a.current, a.target)}/{formatVal(a.target, a.target)}
            </span>
            <span>{pct}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, delay: delay + 0.1 }}
              className={cn("h-full rounded-full", meta.bar)}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}
