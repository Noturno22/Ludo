"use client";

import { useEffect, useState } from "react";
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
  Loader2,
} from "lucide-react";
import { useNavStore } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";
import { api } from "@/lib/api";

interface ServerAchievement {
  id: string;
  code: string;
  tier: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

interface AchievementView {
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

/** Static metadata for each achievement code (icons / titles / copy). */
const META: Record<
  string,
  { icon: string; Icon: any; title: string; description: string; tier: "bronze" | "silver" | "gold" | "diamond" }
> = {
  FIRST_WIN:     { icon: "🏆", Icon: Trophy,        title: "Primeira Vitória", description: "Ganha o teu primeiro jogo",                 tier: "bronze"  },
  HUNDRED_GAMES: { icon: "💯", Icon: Star,          title: "Cem Jogos",         description: "Joga 100 partidas",                          tier: "silver"  },
  DICE_MASTER:   { icon: "🎲", Icon: Dices,         title: "Mestre do Dado",    description: "Lança o número 6 dez vezes",                 tier: "silver"  },
  CAPTURE_KING:  { icon: "👑", Icon: Crown,         title: "Rei das Capturas",  description: "Captura 50 peças adversárias",               tier: "gold"    },
  MILLIONAIRE:   { icon: "💰", Icon: Coins,         title: "Milionário",        description: "Acumula 1.000.000 Kz em prémios",            tier: "diamond" },
  UNDEFEATED:    { icon: "🔥", Icon: Flame,         title: "Invencível",        description: "Vence 10 jogos seguidos",                    tier: "gold"    },
  SOCIAL:        { icon: "💬", Icon: MessageSquare, title: "Social",            description: "Envia 100 mensagens no chat",                tier: "bronze"  },
  STREAMER:      { icon: "📹", Icon: Video,         title: "Streamer",          description: "Transmite 1 partida ao vivo",                tier: "silver"  },
};

const FALLBACK: AchievementView[] = Object.entries(META).map(([code, m]) => ({
  id: code,
  icon: m.icon,
  Icon: m.Icon,
  title: m.title,
  description: m.description,
  current: 0,
  target: code === "MILLIONAIRE" ? 1_000_000 : code === "HUNDRED_GAMES" ? 100 : code === "CAPTURE_KING" ? 50 : 1,
  unlocked: false,
  tier: m.tier,
}));

const TIER_META: Record<
  "bronze" | "silver" | "gold" | "diamond",
  { label: string; color: string; bg: string; ring: string; bar: string }
> = {
  bronze: { label: "Bronze", color: "text-amber-700", bg: "bg-amber-700/20", ring: "ring-amber-700/40", bar: "bg-amber-700" },
  silver: { label: "Prata", color: "text-slate-300", bg: "bg-slate-400/20", ring: "ring-slate-400/40", bar: "bg-slate-400" },
  gold: { label: "Ouro", color: "text-gold", bg: "bg-gold/20", ring: "ring-gold/50", bar: "bg-gold" },
  diamond: { label: "Diamante", color: "text-cyan-300", bg: "bg-cyan-400/20", ring: "ring-cyan-400/50", bar: "bg-cyan-400" },
};

export default function AchievementsScreen() {
  const back = useNavStore((s) => s.back);
  const [achievements, setAchievements] = useState<AchievementView[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ achievements: ServerAchievement[] }>("/api/achievements");
        if (cancelled) return;
        const views: AchievementView[] = res.achievements.map((a) => {
          const m = META[a.code] || {
            icon: "🏅",
            Icon: Trophy,
            title: a.code,
            description: "",
            tier: "bronze" as const,
          };
          const tier = (a.tier || "BRONZE").toLowerCase() as "bronze" | "silver" | "gold" | "diamond";
          return {
            id: a.id,
            icon: m.icon,
            Icon: m.Icon,
            title: m.title,
            description: m.description,
            current: a.progress,
            target: a.target,
            unlocked: a.unlocked,
            tier,
          };
        });
        setAchievements(views);
      } catch (err) {
        // Fallback to static mock list if API call fails
        if (!cancelled) setAchievements(FALLBACK);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!achievements) {
    return (
      <div className="min-h-screen px-4 py-4">
        <header className="flex items-center gap-3">
          <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Conquistas</h1>
        </header>
        <div className="glass mt-4 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="skeleton h-2 w-20 rounded" />
              <div className="skeleton h-7 w-16 rounded" />
            </div>
            <div className="skeleton h-14 w-14 rounded-full" />
          </div>
          <div className="skeleton mt-3 h-2 w-full rounded-full" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="glass rounded-2xl p-3">
              <div className="skeleton mx-auto h-14 w-14 rounded-full" />
              <div className="skeleton mx-auto mt-2 h-3 w-20 rounded" />
              <div className="skeleton mx-auto mt-1.5 h-2 w-24 rounded" />
              <div className="skeleton mt-2 h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const unlocked = achievements.filter((a) => a.unlocked).length;
  const totalPct = Math.round((unlocked / achievements.length) * 100);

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
              {unlocked}/{achievements.length}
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
        {achievements.map((a, idx) => (
          <BadgeCard key={a.id} achievement={a} delay={idx * 0.05} />
        ))}
      </div>

      <p className="mt-6 text-center text-[10px] text-muted-foreground">
        Conquistas sincronizadas com o teu perfil.
      </p>
    </div>
  );
}

function BadgeCard({ achievement: a, delay }: { achievement: AchievementView; delay: number }) {
  const meta = TIER_META[a.tier];
  const pct = a.target > 0 ? Math.min(100, Math.round((a.current / a.target) * 100)) : 0;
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
