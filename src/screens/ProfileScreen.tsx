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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";
import type { WalletInfo } from "@/lib/types";

const SOUND_KEY = "nti-sound-enabled";

export default function ProfileScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const reset = useNavStore((s) => s.reset);
  const toast = useToast();
  const { user, wallet, setWallet, logout } = useAuthStore();
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    api<WalletInfo>("/api/wallet/balance")
      .then(setWallet)
      .catch(() => {});
    try {
      const stored = localStorage.getItem(SOUND_KEY);
      if (stored !== null) setSoundEnabled(stored === "true");
    } catch {
      /* ignore */
    }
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
    setSoundEnabled(v);
    try {
      localStorage.setItem(SOUND_KEY, String(v));
    } catch {
      /* ignore */
    }
    toast.info(
      v ? "Sons ativados" : "Sons desativados",
      v ? "Efeitos sonoros vão tocar." : "Modo silencioso."
    );
  }

  const menu = [
    { icon: Receipt, label: "Transações", screen: "transactions" as const, color: "text-blue-400" },
    { icon: Dice5, label: "Minhas Apostas", screen: "bets" as const, color: "text-gold" },
    { icon: ShieldCheck, label: "Verificação KYC", screen: "kyc" as const, color: "text-emerald" },
    { icon: Bell, label: "Notificações", screen: "notifications" as const, color: "text-purple-400" },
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
        <p className="text-xs text-muted-foreground">
          {user?.city}, {user?.country} • Membro desde {user ? new Date(user.createdAt).toLocaleDateString("pt-AO") : "—"}
        </p>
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
        Não Te Irritas v1.1 • Feito em Angola 🇦🇴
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
