import { create } from "zustand";

// =====================================================================
// Auth store
// =====================================================================
export interface SafeUser {
  id: string;
  username: string;
  email: string;
  avatar: string;
  country: string;
  city: string;
  kycStatus: string;
  kycLevel: number;
  totalWins: number;
  totalLosses: number;
  totalEarnings: number;
  isOnline: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface WalletInfo {
  id: string;
  balance: number;
  lockedBalance: number;
  currency: string;
  totalDeposited: number;
  totalWithdrawn: number;
}

interface AuthState {
  user: SafeUser | null;
  wallet: WalletInfo | null;
  isAuthenticated: boolean;
  setAuth: (user: SafeUser) => void;
  setWallet: (wallet: WalletInfo | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  wallet: null,
  isAuthenticated: false,
  setAuth: (user) => set({ user, isAuthenticated: true }),
  setWallet: (wallet) => set({ wallet }),
  logout: () => set({ user: null, wallet: null, isAuthenticated: false }),
}));

// =====================================================================
// Notifications store
// =====================================================================
export interface NotificationInfo {
  id: string;
  title: string;
  message: string;
  type: "INFO" | "SUCCESS" | "WARNING" | "BET" | "GAME" | "SOCIAL";
  isRead: boolean;
  createdAt: string;
}

interface NotificationState {
  notifications: NotificationInfo[];
  unreadCount: number;
  setNotifications: (notifications: NotificationInfo[], unreadCount?: number) => void;
  addNotification: (n: NotificationInfo) => void;
  markAllRead: () => void;
}

function unreadCountFromList(list: NotificationInfo[]) {
  return list.filter((n) => !n.isRead).length;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  setNotifications: (notifications, unreadCount) =>
    set({
      notifications,
      unreadCount: unreadCount ?? unreadCountFromList(notifications),
    }),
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

// =====================================================================
// Orientation store
// =====================================================================
type Orientation = "portrait" | "landscape";

interface OrientationState {
  orientation: Orientation;
  setOrientation: (o: Orientation) => void;
}

export const useOrientationStore = create<OrientationState>((set) => ({
  orientation: "portrait",
  setOrientation: (orientation) => set({ orientation }),
}));

// =====================================================================
// Toast store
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
  dismiss: (id) =>
    set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export function useToast() {
  const push = useToastStore((s) => s.push);
  const dismiss = useToastStore((s) => s.dismiss);
  return {
    push,
    dismiss,
    success: (title: string, description?: string) =>
      push({ title, description, type: "success" }),
    error: (title: string, description?: string) =>
      push({ title, description, type: "error" }),
    info: (title: string, description?: string) =>
      push({ title, description, type: "info" }),
    warning: (title: string, description?: string) =>
      push({ title, description, type: "warning" }),
  };
}
