"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  SafeUser,
  WalletInfo,
  NotificationInfo,
} from "@/lib/types";

// =====================================================================
// Screen navigation
// =====================================================================
export type Screen =
  | "splash"
  | "login"
  | "home"
  | "rooms"
  | "create-room"
  | "game-room"
  | "game"
  | "chat"
  | "deposit"
  | "withdraw"
  | "ranking"
  | "location"
  | "live"
  | "live-viewer"
  | "profile"
  | "transactions"
  | "bets"
  | "notifications"
  | "kyc"
  | "tournament"
  | "friends"
  | "history"
  | "settings"
  | "achievements"
  | "spectator"
  | "replay"
  | "replay-viewer";

export interface NavParams {
  roomId?: string;
  streamId?: string;
  betAmount?: number;
  [key: string]: unknown;
}

interface NavState {
  screen: Screen;
  params: NavParams;
  history: Array<{ screen: Screen; params: NavParams }>;
  navigate: (screen: Screen, params?: NavParams) => void;
  back: () => void;
  reset: (screen: Screen) => void;
}

export const useNavStore = create<NavState>((set, get) => ({
  screen: "splash",
  params: {},
  history: [],
  navigate: (screen, params = {}) =>
    set((state) => ({
      screen,
      params,
      history: [...state.history, { screen: state.screen, params: state.params }].slice(-20),
    })),
  back: () =>
    set((state) => {
      if (state.history.length === 0) return { screen: "home", params: {}, history: [] };
      const prev = state.history[state.history.length - 1];
      return {
        screen: prev.screen,
        params: prev.params,
        history: state.history.slice(0, -1),
      };
    }),
  reset: (screen) => set({ screen, params: {}, history: [] }),
}));

// =====================================================================
// Auth store — persisted to localStorage
// =====================================================================
interface AuthState {
  user: SafeUser | null;
  wallet: WalletInfo | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setAuth: (user: SafeUser) => void;
  setWallet: (wallet: WalletInfo | null) => void;
  logout: () => void;
  setHydrated: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      wallet: null,
      isAuthenticated: false,
      isHydrated: false,
      setAuth: (user) => set({ user, isAuthenticated: true }),
      setWallet: (wallet) => set({ wallet }),
      logout: () => set({ user: null, wallet: null, isAuthenticated: false }),
      setHydrated: (v) => set({ isHydrated: v }),
    }),
    {
      name: "nti-auth",
      onRehydrateStorage: () => (state) => {
        if (state) state.setHydrated(true);
      },
    }
  )
);

// =====================================================================
// Notifications store
// =====================================================================
interface NotificationState {
  notifications: NotificationInfo[];
  unreadCount: number;
  setNotifications: (notifications: NotificationInfo[], unreadCount?: number) => void;
  addNotification: (n: NotificationInfo) => void;
  markAllRead: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  setNotifications: (notifications, unreadCount) =>
    set((s) => ({
      notifications,
      unreadCount: unreadCount ?? unreadCountFromList(notifications),
    })),
  addNotification: (n) =>
    set((s) => ({
      notifications: [n, ...s.notifications].slice(0, 50),
      unreadCount: s.unreadCount + 1,
    })),
  markAllRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    })),
}));

function unreadCountFromList(list: NotificationInfo[]) {
  return list.filter((n) => !n.isRead).length;
}

// =====================================================================
// Toast store (lightweight, screen-rendered)
// =====================================================================
export type ToastType = "success" | "error" | "info" | "warning";
export interface AppToast {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

interface ToastState {
  toasts: AppToast[];
  push: (t: Omit<AppToast, "id">) => string;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (t) => {
    const id = Math.random().toString(36).slice(2, 10);
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));
    }, 3500);
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

/** Convenience helper hook. */
export function useToast() {
  const push = useToastStore((s) => s.push);
  const dismiss = useToastStore((s) => s.dismiss);
  return {
    push,
    dismiss,
    success: (title: string, description?: string) => push({ title, description, type: "success" }),
    error: (title: string, description?: string) => push({ title, description, type: "error" }),
    info: (title: string, description?: string) => push({ title, description, type: "info" }),
    warning: (title: string, description?: string) => push({ title, description, type: "warning" }),
  };
}
