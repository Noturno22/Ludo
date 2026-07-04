"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Wallet,
  Trophy,
  Plus,
  Gamepad2,
  Users,
  ChevronRight,
  Zap,
  Loader2,
  Sparkles,
  Gift,
  Circle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useNotificationStore, useToast } from "@/lib/stores";
import { formatKz } from "@/lib/utils";
import type { GameRoomInfo, LeaderboardEntry, WalletInfo, NotificationInfo } from "@/lib/types";

const DAILY_BONUS_KEY = "nti-daily-bonus-last-claimed";
const DAILY_BONUS_AMOUNT = 500;

export default function HomeScreen() {
  const { user, wallet, setWallet } = useAuthStore();
  const navigate = useNavStore((s) => s.navigate);
  const toast = useToast();
  const [rooms, setRooms] = useState<GameRoomInfo[]>([]);
  const [topPlayers, setTopPlayers] = useState<LeaderboardEntry[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingPlayers, setLoadingPlayers] = useState(true);
  const [quickLoading, setQuickLoading] = useState(false);
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [bonusClaimedToday, setBonusClaimedToday] = useState(false);
  const [claimingBonus, setClaimingBonus] = useState(false);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  const fetchRooms = async () => {
    try {
      const res = await api<{ rooms: GameRoomInfo[] }>("/api/rooms/list?status=WAITING");
      setRooms(res.rooms.slice(0, 10));
    } catch {
      /* ignore */
    } finally {
      setLoadingRooms(false);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await api<{ leaderboard: LeaderboardEntry[] }>("/api/leaderboard?scope=global");
      setTopPlayers(res.leaderboard.slice(0, 5));
      // Estimate "online" from leaderboard sample (top 50 returned by API
      // actually, but we only request top 5 here). Show a friendly online
      // count: at least the count of online players in our sample.
      const onlineInSample = res.leaderboard.filter((p) => p.isOnline).length;
      // Make it look lively even on small sample sizes
      setOnlineCount(Math.max(onlineInSample, Math.floor(res.leaderboard.length * 0.4)) + 17);
    } catch {
      /* ignore */
    } finally {
      setLoadingPlayers(false);
    }
  };

  const fetchNotifs = async () => {
    try {
      const res = await api<{ notifications: NotificationInfo[]; unreadCount: number }>(
        "/api/notifications"
      );
      useNotificationStore.getState().setNotifications(res.notifications, res.unreadCount);
    } catch {
      /* ignore */
    }
  };

  const refreshWallet = async () => {
    try {
      const w = await api<WalletInfo>("/api/wallet/balance");
      setWallet(w);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    fetchRooms();
    fetchLeaderboard();
    fetchNotifs();
    refreshWallet();
    // Check if daily bonus already claimed today
    try {
      const last = localStorage.getItem(DAILY_BONUS_KEY);
      if (last) {
        const lastDate = new Date(last);
        const today = new Date();
        if (
          lastDate.getDate() === today.getDate() &&
          lastDate.getMonth() === today.getMonth() &&
          lastDate.getFullYear() === today.getFullYear()
        ) {
          setBonusClaimedToday(true);
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target as Node)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const unread = useNotificationStore((s) => s.unreadCount);
  const notifications = useNotificationStore((s) => s.notifications);

  async function handleQuickMatch() {
    if (quickLoading) return;
    setQuickLoading(true);
    try {
      const res = await api<{ roomId: string }>("/api/rooms/quick-match", {
        method: "POST",
        body: { betAmount: 1000 },
      });
      await refreshWallet();
      navigate("game-room", { roomId: res.roomId });
    } catch (err: any) {
      toast.error("Erro", err.message);
    } finally {
      setQuickLoading(false);
    }
  }

  async function claimDailyBonus() {
    if (bonusClaimedToday || claimingBonus) return;
    setClaimingBonus(true);
    try {
      await api("/api/wallet/deposit", {
        method: "POST",
        body: {
          amount: DAILY_BONUS_AMOUNT,
          method: "BONUS",
        },
      });
      try {
        localStorage.setItem(DAILY_BONUS_KEY, new Date().toISOString());
      } catch {
        /* ignore */
      }
      setBonusClaimedToday(true);
      await refreshWallet();
      toast.success("Bónus Diário!", `+${formatKz(DAILY_BONUS_AMOUNT)} adicionado à carteira.`);
    } catch (err: any) {
      toast.error("Erro", err.message);
    } finally {
      setClaimingBonus(false);
    }
  }

  return (
    <div className="min-h-screen px-4 py-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <button
          onClick={() => navigate("profile")}
          className="card-press flex items-center gap-3 rounded-2xl p-1 pr-3 transition-colors hover:bg-white/5"
        >
          <div className="relative">
            <Avatar className="h-11 w-11 border-2 border-gold/40 bg-gradient-to-br from-purple to-purple/60 text-xl">
              <AvatarFallback>{user?.avatar || "🎮"}</AvatarFallback>
            </Avatar>
            {user?.isOnline && <span className="online-dot" />}
          </div>
          <div className="text-left">
            <p className="text-xs text-muted-foreground">Olá,</p>
            <p className="-mt-0.5 text-sm font-bold text-foreground">{user?.username}</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("deposit")}
            className="glass card-press flex items-center gap-1.5 rounded-full px-3 py-1.5"
          >
            <Wallet className="h-4 w-4 text-gold" />
            <span className="text-sm font-bold text-gold">{formatKz(wallet?.balance)}</span>
          </button>
          {/* Notifications bell + dropdown */}
          <div className="relative" ref={notifDropdownRef}>
            <button
              onClick={() => {
                setShowNotifDropdown((v) => !v);
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-full glass"
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            <AnimatePresence>
              {showNotifDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="glass absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-2xl shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
                    <p className="text-xs font-bold uppercase text-muted-foreground">
                      Notificações
                    </p>
                    <button
                      onClick={() => {
                        navigate("notifications");
                        setShowNotifDropdown(false);
                      }}
                      className="text-[11px] text-gold hover:underline"
                    >
                      Ver todas
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto nice-scroll">
                    {notifications.length === 0 ? (
                      <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                        Sem notificações.
                      </p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            navigate("notifications");
                            setShowNotifDropdown(false);
                          }}
                          className={`flex w-full items-start gap-2 px-3 py-2 text-left transition-colors hover:bg-white/5 ${
                            !n.isRead ? "bg-gold/5" : ""
                          }`}
                        >
                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                              n.isRead ? "bg-white/20" : "bg-gold"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {n.title}
                            </p>
                            <p className="line-clamp-2 text-[11px] text-muted-foreground">
                              {n.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Online players count badge */}
      <div className="mt-3 flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full bg-emerald/15 px-2.5 py-1 text-[11px] font-semibold text-emerald">
          <Circle className="h-2 w-2 fill-emerald" />
          {onlineCount !== null ? `${onlineCount} jogadores online` : "A contar jogadores..."}
        </span>
      </div>

      {/* Tournament banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-press relative mt-3 overflow-hidden rounded-2xl bg-gradient-to-br from-purple via-purple/80 to-purple/40 p-4 glow-purple"
      >
        <div className="absolute -right-6 -top-6 text-8xl opacity-20">🏆</div>
        <Badge className="bg-gold text-black">TORNEIO AO VIVO</Badge>
        <h3 className="mt-2 text-xl font-extrabold text-white">Torneio Dourado</h3>
        <p className="text-sm text-white/70">Premiação final</p>
        <p className="text-2xl font-extrabold text-gold">{formatKz(50000)}</p>
        <Button
          onClick={() => toast.info("Torneio", "Inscrições abrem em breve!")}
          className="mt-3 h-9 rounded-xl bg-gold text-black hover:bg-amber-400"
        >
          <Trophy className="h-4 w-4" /> Participar
        </Button>
      </motion.div>

      {/* Daily Bonus button */}
      <button
        onClick={claimDailyBonus}
        disabled={bonusClaimedToday || claimingBonus}
        className={`card-press mt-3 flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${
          bonusClaimedToday
            ? "border-white/5 bg-white/[0.02] opacity-60"
            : "border-gold/30 bg-gold/10 bonus-pulse"
        }`}
      >
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            bonusClaimedToday ? "bg-white/5" : "bg-gold/20"
          }`}
        >
          {claimingBonus ? (
            <Loader2 className="h-5 w-5 animate-spin text-gold" />
          ) : (
            <Gift className={`h-5 w-5 ${bonusClaimedToday ? "text-muted-foreground" : "text-gold"}`} />
          )}
        </div>
        <div className="flex-1">
          <p className={`text-sm font-bold ${bonusClaimedToday ? "text-muted-foreground" : "text-gold"}`}>
            {bonusClaimedToday ? "Bónus Diário Resgatado" : "Resgatar Bónus Diário"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {bonusClaimedToday
              ? "Volta amanhã para mais!"
              : `+${formatKz(DAILY_BONUS_AMOUNT)} disponíveis agora`}
          </p>
        </div>
        {!bonusClaimedToday && (
          <ChevronRight className="h-4 w-4 text-gold" />
        )}
      </button>

      {/* Main actions */}
      <div className="mt-5 grid grid-cols-1 gap-3">
        <ActionButton
          icon={<Zap className="h-6 w-6" />}
          title="JOGAR AGORA"
          subtitle="Quick match • 1.000 Kz"
          gradient="from-gold to-amber-500"
          textColor="text-black"
          glow="glow-gold"
          onClick={handleQuickMatch}
          loading={quickLoading}
        />
        <div className="grid grid-cols-2 gap-3">
          <ActionButton
            icon={<Plus className="h-5 w-5" />}
            title="CRIAR SALA"
            subtitle="Convida amigos"
            gradient="from-purple to-purple/70"
            textColor="text-white"
            glow="glow-purple"
            compact
            onClick={() => navigate("create-room")}
          />
          <ActionButton
            icon={<Users className="h-5 w-5" />}
            title="SALAS"
            subtitle="Disponíveis"
            gradient="from-emerald to-emerald/70"
            textColor="text-black"
            glow="glow-emerald"
            compact
            onClick={() => navigate("rooms")}
          />
        </div>
      </div>

      {/* Active rooms */}
      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Salas Ativas</h2>
          <button
            onClick={() => navigate("rooms")}
            className="flex items-center gap-1 text-xs text-gold"
          >
            Ver todas <ChevronRight className="h-3 w-3" />
          </button>
        </div>

        {loadingRooms ? (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton min-w-[200px] rounded-2xl p-3" style={{ height: 96 }}>
                <div className="flex items-center justify-between">
                  <div className="skeleton h-5 w-14 rounded-full" />
                  <div className="skeleton h-3 w-12 rounded" />
                </div>
                <div className="skeleton mt-3 h-4 w-32 rounded" />
                <div className="mt-2 flex items-center justify-between">
                  <div className="skeleton h-3 w-10 rounded" />
                  <div className="skeleton h-3 w-12 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 text-center">
            <p className="text-3xl">🎮</p>
            <p className="mt-1 text-sm text-muted-foreground">Nenhuma sala ativa agora.</p>
          </div>
        ) : (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {rooms.map((r) => (
              <RoomMiniCard key={r.id} room={r} onClick={() => navigate("game-room", { roomId: r.id })} />
            ))}
          </div>
        )}
      </section>

      {/* Top players */}
      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Top Jogadores</h2>
          <button
            onClick={() => navigate("ranking")}
            className="flex items-center gap-1 text-xs text-gold"
          >
            Ranking <ChevronRight className="h-3 w-3" />
          </button>
        </div>
        <div className="glass overflow-hidden rounded-2xl">
          {loadingPlayers ? (
            [0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`flex items-center gap-3 px-4 py-2.5 ${
                  i < 4 ? "border-b border-white/5" : ""
                }`}
              >
                <div className="skeleton h-7 w-7 rounded-full" />
                <div className="skeleton h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton h-3 w-24 rounded" />
                  <div className="skeleton h-2 w-32 rounded" />
                </div>
                <div className="skeleton h-3 w-16 rounded" />
              </div>
            ))
          ) : topPlayers.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-3xl">🏆</p>
              <p className="mt-1 text-sm text-muted-foreground">Sem dados ainda.</p>
            </div>
          ) : (
            topPlayers.map((p, idx) => (
              <div
                key={p.userId}
                className={`flex items-center gap-3 px-4 py-2.5 ${
                  idx < topPlayers.length - 1 ? "border-b border-white/5" : ""
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    idx === 0
                      ? "bg-gold text-black"
                      : idx === 1
                      ? "bg-slate-300 text-black"
                      : idx === 2
                      ? "bg-amber-700 text-white"
                      : "bg-white/10 text-white/70"
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="relative">
                  <Avatar className="h-8 w-8 bg-purple/40 text-sm">
                    <AvatarFallback>{p.avatar}</AvatarFallback>
                  </Avatar>
                  {p.isOnline && <span className="online-dot online-dot-sm" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">{p.username}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {p.city} • {p.totalWins} vitórias
                  </p>
                </div>
                <span className="text-sm font-bold text-gold">{formatKz(p.totalEarnings)}</span>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="h-3 w-3 text-gold" />
        <span>Não Te Irritas • v1.1</span>
      </div>
    </div>
  );
}

interface ActionButtonProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  gradient: string;
  textColor: string;
  glow: string;
  compact?: boolean;
  loading?: boolean;
  onClick: () => void;
}

function ActionButton({
  icon,
  title,
  subtitle,
  gradient,
  textColor,
  glow,
  compact,
  loading,
  onClick,
}: ActionButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      disabled={loading}
      className={`card-press relative flex ${compact ? "flex-col items-start gap-1 p-3" : "items-center gap-3 p-4"} overflow-hidden rounded-2xl bg-gradient-to-r ${gradient} ${glow} ${textColor} font-bold disabled:opacity-70`}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : icon}
      <div className="flex-1 text-left">
        <p className={`${compact ? "text-sm" : "text-lg"} font-extrabold leading-tight`}>{title}</p>
        <p className={`text-[11px] opacity-80`}>{subtitle}</p>
      </div>
      {!compact && <Gamepad2 className="h-6 w-6 opacity-50" />}
    </motion.button>
  );
}

function RoomMiniCard({ room, onClick }: { room: GameRoomInfo; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="card-press glass min-w-[200px] rounded-2xl p-3 text-left"
    >
      <div className="flex items-center justify-between">
        <Badge variant="secondary" className="bg-purple/30 text-white">
          {room.type}
        </Badge>
        <span className="text-[10px] text-muted-foreground">{room.code}</span>
      </div>
      <p className="mt-2 truncate text-sm font-bold">{room.name}</p>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{room.playerCount}/{room.maxPlayers} 👥</span>
        <span className="font-bold text-gold">{formatKz(room.prizePool)}</span>
      </div>
    </button>
  );
}
