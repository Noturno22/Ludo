"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Wallet,
  LogOut,
  Receipt,
  Dice5,
  ShieldCheck,
  Bell,
  ChevronRight,
  Trophy,
  TrendingUp,
  Percent,
  Loader2,
  Crown,
  Volume2,
  VolumeX,
  Users,
  History,
  Settings,
  Award,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { useSettingsStore } from "@/lib/settings-store";
import { cn, formatKz } from "@/lib/utils";
import type { WalletInfo } from "@/lib/types";

export default function ProfileScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const reset = useNavStore((s) => s.reset);
  const toast = useToast();
  const { user, wallet, setWallet, logout } = useAuthStore();
  // Subscribe to the shared store so toggles made here / in SettingsScreen
  // stay in sync instantly.
  const soundEnabled = useSettingsStore((s) => s.sound);
  const setSound = useSettingsStore((s) => s.setSound);

  useEffect(() => {
    api<WalletInfo>("/api/wallet/balance")
      .then(setWallet)
      .catch(() => {});
  }, [setWallet]);

  const totalGames = (user?.totalWins ?? 0) + (user?.totalLosses ?? 0);
  const wins = user?.totalWins ?? 0;
  const losses = user?.totalLosses ?? 0;
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  function handleLogout() {
    api("/api/auth/logout", { method: "POST" }).catch(() => {});
    logout();
    reset("login");
    toast.info("Sessão terminada", "Até já!");
  }

  function toggleSound(v: boolean) {
    setSound(v);
    toast.info(
      v ? "Sons ativados" : "Sons desativados",
      v ? "Efeitos sonoros vão tocar." : "Modo silencioso."
    );
  }

  const menu = [
    { icon: Users, label: "Amigos", screen: "friends" as const, color: "text-emerald" },
    { icon: History, label: "Histórico de Jogos", screen: "history" as const, color: "text-blue-400" },
    { icon: Award, label: "Conquistas", screen: "achievements" as const, color: "text-gold" },
    { icon: Film, label: "Replays", screen: "replay" as const, color: "text-purple-400" },
    { icon: Receipt, label: "Transações", screen: "transactions" as const, color: "text-blue-400" },
    { icon: Dice5, label: "Minhas Apostas", screen: "bets" as const, color: "text-gold" },
    { icon: ShieldCheck, label: "Verificação KYC", screen: "kyc" as const, color: "text-emerald" },
    { icon: Bell, label: "Notificações", screen: "notifications" as const, color: "text-purple-400" },
    { icon: Settings, label: "Definições", screen: "settings" as const, color: "text-muted-foreground" },
  ];

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Perfil</h1>
      </header>

      {/* Profile header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass mt-4 flex flex-col items-center rounded-2xl p-5"
      >
        <div className="relative">
          <Avatar className="h-20 w-20 border-2 border-gold/40 bg-gradient-to-br from-purple to-purple/60 text-3xl">
            <AvatarFallback>{user?.avatar}</AvatarFallback>
          </Avatar>
          {user?.isOnline && <span className="online-dot" />}
          {user?.kycStatus === "VERIFIED" && (
            <span className="absolute -bottom-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-lg font-bold">
          {user?.username}
          {user?.kycStatus === "VERIFIED" && (
            <Badge className="bg-emerald/20 text-[10px] text-emerald">VERIFICADO</Badge>
          )}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <RankBadge earnings={user?.totalEarnings ?? 0} />
          <p className="text-xs text-muted-foreground">
            {user?.city}, {user?.country} • Membro desde {user ? new Date(user.createdAt).toLocaleDateString("pt-AO") : "—"}
          </p>
        </div>

        {/* Level / XP bar */}
        <LevelBar wins={wins} />
      </motion.div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        <Stat icon={Trophy} label="Vitórias" value={wins} color="text-gold" />
        <Stat icon={TrendingUp} label="Derrotas" value={losses} color="text-destructive" />
        <Stat icon={Percent} label="Win Rate" value={`${winRate}%`} color="text-emerald" />
        <Stat icon={Wallet} label="Ganhos" value={formatKz(user?.totalEarnings)} color="text-purple-400" small />
      </div>

      {/* Quick Stats card with donut chart */}
      <QuickStatsCard wins={wins} losses={losses} winRate={winRate} earnings={user?.totalEarnings ?? 0} />

      {/* Wallet */}
      <div className="glass mt-4 rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Saldo da Carteira</p>
            <p className="text-2xl font-extrabold text-gold">{formatKz(wallet?.balance)}</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/15">
            <Wallet className="h-6 w-6 text-gold" />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={() => navigate("deposit")} className="bg-emerald text-black hover:bg-emerald/80">
            Depositar
          </Button>
          <Button onClick={() => navigate("withdraw")} variant="outline" className="border-emerald/40 text-emerald">
            Levantar
          </Button>
        </div>
      </div>

      {/* Game profiles */}
      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Rating por modo</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { mode: "Clássico", rating: 1000 + wins * 12, color: "from-blue-500/20" },
            { mode: "Torneio", rating: 1000 + wins * 18, color: "from-purple/20" },
            { mode: "Rápido", rating: 1000 + wins * 8, color: "from-emerald/20" },
          ].map((g) => (
            <div key={g.mode} className={cn("card-press rounded-xl bg-gradient-to-b to-transparent p-3 text-center", g.color)}>
              <Crown className="mx-auto h-4 w-4 text-gold" />
              <p className="mt-1 text-[10px] text-muted-foreground">{g.mode}</p>
              <p className="text-lg font-bold text-foreground">{g.rating}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Favorite color + recent matches */}
      <FavoriteColorStat wins={wins} />

      <RecentMatches />

      {/* Settings — sound effects toggle */}
      <div className="glass mt-4 flex items-center gap-3 rounded-2xl p-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple/20">
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 text-purple-400" />
          ) : (
            <VolumeX className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Efeitos Sonoros</p>
          <p className="text-[11px] text-muted-foreground">
            {soundEnabled ? "Dados, vitórias e bónus activos" : "Modo silencioso"}
          </p>
        </div>
        <Switch checked={soundEnabled} onCheckedChange={toggleSound} />
      </div>

      {/* Menu */}
      <div className="glass mt-4 overflow-hidden rounded-2xl">
        {menu.map((m, idx) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              onClick={() => navigate(m.screen)}
              className={cn(
                "card-press flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5",
                idx < menu.length - 1 && "border-b border-white/5"
              )}
            >
              <Icon className={cn("h-5 w-5", m.color)} />
              <span className="flex-1 text-sm font-medium">{m.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          );
        })}
      </div>

      <button
        onClick={handleLogout}
        className="card-press mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
      >
        <LogOut className="h-4 w-4" /> Terminar Sessão
      </button>

      <p className="mt-4 text-center text-[10px] text-muted-foreground">
        Não Te Irritas v1.2 • Feito em Angola 🇦🇴
      </p>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  color,
  small,
}: {
  icon: any;
  label: string;
  value: string | number;
  color: string;
  small?: boolean;
}) {
  return (
    <div className="glass card-press flex flex-col items-center rounded-xl p-2 text-center">
      <Icon className={cn("h-4 w-4", color)} />
      <p className={cn("mt-1 font-extrabold", small ? "text-[10px] text-gold" : "text-base text-foreground")}>
        {value}
      </p>
      <p className="text-[9px] text-muted-foreground">{label}</p>
    </div>
  );
}

// =====================================================================
// Quick Stats card with donut chart (recharts)
// =====================================================================
function QuickStatsCard({
  wins,
  losses,
  winRate,
  earnings,
}: {
  wins: number;
  losses: number;
  winRate: number;
  earnings: number;
}) {
  // Lazy import to keep initial bundle slim
  const [Chart, setChart] = useState<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const mod = await import("recharts");
        if (mounted) {
          setChart(() => mod);
          setReady(true);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const data = [
    { name: "Vitórias", value: wins || 0, color: "#FFD700" },
    { name: "Derrotas", value: losses || 0, color: "#EF4444" },
  ];
  const hasData = (wins || 0) + (losses || 0) > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="glass mt-4 rounded-2xl p-4"
    >
      <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
        Estatísticas Rápidas
      </p>
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 shrink-0">
          {ready && Chart && hasData ? (
            <Chart.PieChart width={96} height={96}>
              <Chart.Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={28}
                outerRadius={44}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
                stroke="none"
              >
                {data.map((entry, i) => (
                  <Chart.Cell key={i} fill={entry.color} />
                ))}
              </Chart.Pie>
            </Chart.PieChart>
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full border-4 border-white/10">
              <span className="text-[10px] text-muted-foreground">Sem dados</span>
            </div>
          )}
          {/* Center label */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-extrabold text-gold">{winRate}%</span>
            <span className="text-[8px] uppercase text-muted-foreground">Win rate</span>
          </div>
        </div>
        <div className="flex-1 space-y-2">
          <LegendRow color="#FFD700" label="Vitórias" value={wins} />
          <LegendRow color="#EF4444" label="Derrotas" value={losses} />
          <div className="flex items-center justify-between border-t border-white/5 pt-1.5 text-xs">
            <span className="text-muted-foreground">Total partidas</span>
            <span className="font-bold text-foreground">{wins + losses}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Ganhos totais</span>
            <span className="font-bold text-emerald">{formatKz(earnings)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function LegendRow({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        {label}
      </span>
      <span className="font-bold text-foreground">{value}</span>
    </div>
  );
}

// =====================================================================
// Level / XP bar — based on total wins
// =====================================================================
function LevelBar({ wins }: { wins: number }) {
  // Each level requires more wins: level = floor(sqrt(wins)) + 1
  const level = Math.floor(Math.sqrt(wins)) + 1;
  const curLevelWins = (level - 1) * (level - 1);
  const nextLevelWins = level * level;
  const intoLevel = wins - curLevelWins;
  const needed = nextLevelWins - curLevelWins;
  const pct = Math.min(100, Math.round((intoLevel / needed) * 100));

  return (
    <div className="mt-3 w-full">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1 font-semibold text-gold">
          <Crown className="h-3 w-3" /> Nível {level}
        </span>
        <span>{wins} XP • Próximo: {nextLevelWins}</span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="h-full rounded-full bg-gradient-to-r from-gold via-amber-500 to-orange-500"
        />
      </div>
    </div>
  );
}

// =====================================================================
// Rank badge — based on earnings
// =====================================================================
function RankBadge({ earnings }: { earnings: number }) {
  let tier: "Bronze" | "Prata" | "Ouro" | "Platinum" | "Diamante";
  let cls: string;
  if (earnings >= 1_000_000) {
    tier = "Diamante";
    cls = "bg-cyan-400/20 text-cyan-300";
  } else if (earnings >= 500_000) {
    tier = "Platinum";
    cls = "bg-violet-400/20 text-violet-300";
  } else if (earnings >= 100_000) {
    tier = "Ouro";
    cls = "bg-gold/20 text-gold";
  } else if (earnings >= 10_000) {
    tier = "Prata";
    cls = "bg-slate-400/20 text-slate-300";
  } else {
    tier = "Bronze";
    cls = "bg-amber-700/20 text-amber-700";
  }
  return (
    <Badge className={cn("border-transparent text-[10px] font-bold", cls)}>
      <Crown className="mr-1 h-2.5 w-2.5" /> {tier}
    </Badge>
  );
}

// =====================================================================
// Favorite color stat — which Ludo color wins most
// =====================================================================
function FavoriteColorStat({ wins }: { wins: number }) {
  // Mock distribution: in real life derived from past games
  const colors = [
    { name: "Vermelho", css: "ludo-red", pct: 38 },
    { name: "Verde", css: "ludo-green", pct: 27 },
    { name: "Amarelo", css: "ludo-yellow", pct: 22 },
    { name: "Azul", css: "ludo-blue", pct: 13 },
  ];
  const top = colors[0];
  void wins;

  return (
    <div className="glass mt-4 rounded-2xl p-4">
      <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
        Cor Favorita
      </p>
      <div className="flex items-center gap-3">
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-full ring-2 ring-white/20", top.css)}>
          <Crown className="h-5 w-5 text-white drop-shadow" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-foreground">{top.name}</p>
          <p className="text-[11px] text-muted-foreground">
            Vitórias com esta cor: {top.pct}%
          </p>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {colors.map((c) => (
          <div key={c.name} className="flex items-center gap-2">
            <span className={cn("h-2.5 w-2.5 rounded-full", c.css)} />
            <span className="flex-1 text-[11px] text-muted-foreground">{c.name}</span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/5">
              <div
                className={cn("h-full rounded-full", c.css)}
                style={{ width: `${c.pct}%` }}
              />
            </div>
            <span className="w-8 text-right text-[10px] font-bold text-muted-foreground">{c.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// =====================================================================
// Recent matches mini-list (mock data)
// =====================================================================
function RecentMatches() {
  const recent = [
    { id: "r1", opp: "xandao", avatar: "🐉", win: true, amount: 2000, when: "Hoje, 14:32" },
    { id: "r2", opp: "kikuxo", avatar: "🎲", win: true, amount: 1500, when: "Hoje, 12:18" },
    { id: "r3", opp: "AnabelaP", avatar: "🦊", win: false, amount: -5000, when: "Ontem, 21:05" },
  ];
  return (
    <div className="glass mt-4 rounded-2xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase text-muted-foreground">
          Partidas Recentes
        </p>
        <button
          onClick={() => useNavStore.getState().navigate("history")}
          className="text-[11px] text-gold hover:underline"
        >
          Ver tudo
        </button>
      </div>
      <div className="space-y-2">
        {recent.map((m) => (
          <div key={m.id} className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full",
                m.win ? "bg-gold/15" : "bg-destructive/15",
              )}
            >
              {m.win ? (
                <Trophy className="h-4 w-4 text-gold" />
              ) : (
                <span className="text-destructive">✕</span>
              )}
            </span>
            <Avatar className="h-7 w-7 bg-purple/40 text-xs">
              <AvatarFallback>{m.avatar}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="text-xs font-semibold">vs {m.opp}</p>
              <p className="text-[10px] text-muted-foreground">{m.when}</p>
            </div>
            <span
              className={cn(
                "text-xs font-extrabold",
                m.win ? "text-emerald" : "text-destructive",
              )}
            >
              {m.win ? "+" : ""}
              {formatKz(m.amount)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
