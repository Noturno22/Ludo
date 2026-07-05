"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home as HomeIcon,
  Gamepad2,
  Trophy,
  Radio,
  User as UserIcon,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToastStore, type Screen } from "@/lib/stores";
import type { WalletInfo, NotificationInfo } from "@/lib/types";
import { cn } from "@/lib/utils";

import SplashScreen from "@/screens/SplashScreen";
import LoginScreen from "@/screens/LoginScreen";
import HomeScreen from "@/screens/HomeScreen";
import RoomsScreen from "@/screens/RoomsScreen";
import CreateRoomScreen from "@/screens/CreateRoomScreen";
import GameRoomScreen from "@/screens/GameRoomScreen";
import GameScreen from "@/screens/GameScreen";
import ChatScreen from "@/screens/ChatScreen";
import DepositScreen from "@/screens/DepositScreen";
import WithdrawScreen from "@/screens/WithdrawScreen";
import RankingScreen from "@/screens/RankingScreen";
import LocationScreen from "@/screens/LocationScreen";
import LiveScreen from "@/screens/LiveScreen";
import LiveViewerScreen from "@/screens/LiveViewerScreen";
import ProfileScreen from "@/screens/ProfileScreen";
import TransactionsScreen from "@/screens/TransactionsScreen";
import BetsScreen from "@/screens/BetsScreen";
import NotificationsScreen from "@/screens/NotificationsScreen";
import KycScreen from "@/screens/KycScreen";
import TournamentScreen from "@/screens/TournamentScreen";
import FriendsScreen from "@/screens/FriendsScreen";
import HistoryScreen from "@/screens/HistoryScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import AchievementsScreen from "@/screens/AchievementsScreen";
import SpectatorScreen from "@/screens/SpectatorScreen";
import ReplayScreen from "@/screens/ReplayScreen";
import ReplayViewerScreen from "@/screens/ReplayViewerScreen";

const NO_NAV_SCREENS: Screen[] = ["splash", "login", "game", "game-room", "chat", "live-viewer", "spectator", "replay-viewer"];

export default function App() {
  const [bootstrapping, setBootstrapping] = useState(true);
  const screen = useNavStore((s) => s.screen);
  const navigate = useNavStore((s) => s.navigate);
  const reset = useNavStore((s) => s.reset);
  const { isAuthenticated, setAuth, setWallet, logout, user } = useAuthStore();

  // Bootstrap: validate session cookie via /api/auth/me
  useEffect(() => {
    (async () => {
      try {
        const res = await api<{ user: any }>("/api/auth/me");
        if (res.user) {
          setAuth(res.user);
          // Fetch wallet in background
          try {
            const wallet = await api<WalletInfo>("/api/wallet/balance");
            setWallet(wallet);
          } catch {
            /* ignore */
          }
          reset("home");
        } else {
          reset("login");
        }
      } catch {
        reset("login");
      } finally {
        setBootstrapping(false);
      }
    })();
     
  }, []);

  if (bootstrapping || screen === "splash") {
    return (
      <div className="mobile-frame">
        <SplashScreen
          ready={!bootstrapping}
          onDone={() => {
            if (isAuthenticated || user) reset("home");
            else reset("login");
          }}
        />
      </div>
    );
  }

  return (
    <div className="mobile-frame nti-bg flex flex-col">
      <main className="flex-1 overflow-y-auto nice-scroll pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 14, x: 6 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: -10, x: -4 }}
            transition={{ duration: 0.26, ease: "easeOut" }}
          >
            {renderScreen(screen)}
          </motion.div>
        </AnimatePresence>
      </main>

      {isAuthenticated && !NO_NAV_SCREENS.includes(screen) && <BottomNav />}

      <ToastContainer />
    </div>
  );

  function renderScreen(s: Screen) {
    switch (s) {
      case "login":
        return <LoginScreen />;
      case "home":
        return <HomeScreen />;
      case "rooms":
        return <RoomsScreen />;
      case "create-room":
        return <CreateRoomScreen />;
      case "game-room":
        return <GameRoomScreen />;
      case "game":
        return <GameScreen />;
      case "chat":
        return <ChatScreen />;
      case "deposit":
        return <DepositScreen />;
      case "withdraw":
        return <WithdrawScreen />;
      case "ranking":
        return <RankingScreen />;
      case "location":
        return <LocationScreen />;
      case "live":
        return <LiveScreen />;
      case "live-viewer":
        return <LiveViewerScreen />;
      case "profile":
        return <ProfileScreen />;
      case "transactions":
        return <TransactionsScreen />;
      case "bets":
        return <BetsScreen />;
      case "notifications":
        return <NotificationsScreen />;
      case "kyc":
        return <KycScreen />;
      case "tournament":
        return <TournamentScreen />;
      case "friends":
        return <FriendsScreen />;
      case "history":
        return <HistoryScreen />;
      case "settings":
        return <SettingsScreen />;
      case "achievements":
        return <AchievementsScreen />;
      case "spectator":
        return <SpectatorScreen />;
      case "replay":
        return <ReplayScreen />;
      case "replay-viewer":
        return <ReplayViewerScreen />;
      default:
        return <LoginScreen />;
    }
  }
}

// =====================================================================
// Bottom navigation
// =====================================================================
function BottomNav() {
  const screen = useNavStore((s) => s.screen);
  const navigate = useNavStore((s) => s.navigate);
  const unread = useAuthStore; // placeholder to avoid unused
  void unread;

  const items: Array<{ key: Screen; icon: any; label: string }> = [
    { key: "home", icon: HomeIcon, label: "Início" },
    { key: "rooms", icon: Gamepad2, label: "Salas" },
    { key: "ranking", icon: Trophy, label: "Ranking" },
    { key: "live", icon: Radio, label: "Live" },
    { key: "profile", icon: UserIcon, label: "Perfil" },
  ];

  return (
    <nav className="sticky bottom-0 z-40 border-t border-white/5 bg-background/95 backdrop-blur-xl">
      <div className="grid grid-cols-5 px-1 py-1.5">
        {items.map(({ key, icon: Icon, label }) => {
          const active = screen === key;
          return (
            <button
              key={key}
              onClick={() => navigate(key)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-gold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-12 items-center justify-center rounded-xl transition-all",
                  active && "bg-gold/15 glow-gold"
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// =====================================================================
// Toast container
// =====================================================================
function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  const iconFor = (t: string) => {
    switch (t) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-emerald-400" />;
      case "error":
        return <AlertCircle className="h-5 w-5 text-red-400" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-amber-400" />;
      default:
        return <Info className="h-5 w-5 text-blue-400" />;
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] mx-auto flex max-w-[420px] flex-col gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="glass pointer-events-auto flex items-start gap-3 rounded-xl p-3 shadow-lg"
          >
            <div className="mt-0.5">{iconFor(t.type)}</div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Re-export NotificationInfo type alias so screens can import from a single place if desired
export type { NotificationInfo };
