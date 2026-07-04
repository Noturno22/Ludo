"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Info,
  Trophy,
  Gamepad2,
  Users,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useNavStore, useNotificationStore } from "@/lib/stores";
import { cn, timeAgo } from "@/lib/utils";
import type { NotificationInfo } from "@/lib/types";

const TYPE_META: Record<
  string,
  { icon: any; color: string; bg: string }
> = {
  INFO: { icon: Info, color: "text-blue-400", bg: "bg-blue-500/15" },
  SUCCESS: { icon: CheckCircle2, color: "text-emerald", bg: "bg-emerald/15" },
  WARNING: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/15" },
  BET: { icon: Trophy, color: "text-gold", bg: "bg-gold/15" },
  GAME: { icon: Gamepad2, color: "text-purple-400", bg: "bg-purple/15" },
  SOCIAL: { icon: Users, color: "text-pink-400", bg: "bg-pink-500/15" },
};

export default function NotificationsScreen() {
  const back = useNavStore((s) => s.back);
  const { notifications, setNotifications, markAllRead } = useNotificationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ notifications: NotificationInfo[]; unreadCount: number }>("/api/notifications")
      .then((r) => setNotifications(r.notifications, r.unreadCount))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [setNotifications]);

  async function handleMarkAllRead() {
    try {
      await api("/api/notifications", {
        method: "POST",
        body: { action: "mark_all_read" },
      });
      markAllRead();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Notificações</h1>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleMarkAllRead}
            className="gap-1 text-xs text-gold"
          >
            <CheckCheck className="h-4 w-4" /> Marcar lidas
          </Button>
        )}
      </header>

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="glass flex gap-3 rounded-2xl p-3">
              <div className="skeleton h-9 w-9 shrink-0 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton h-3 w-32 rounded" />
                <div className="skeleton h-2 w-48 rounded" />
                <div className="skeleton h-2 w-12 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-2 text-sm font-semibold text-foreground">Sem notificações.</p>
          <p className="text-xs text-muted-foreground">
            Bónus, torneios e convites de amigos aparecem aqui.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {notifications.map((n, idx) => {
            const meta = TYPE_META[n.type] || TYPE_META.INFO;
            const Icon = meta.icon;
            return (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
                className={cn(
                  "glass flex gap-3 rounded-2xl p-3",
                  !n.isRead && "border-l-2 border-l-gold"
                )}
              >
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", meta.bg)}>
                  <Icon className={cn("h-4 w-4", meta.color)} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-bold">{n.title}</p>
                    {!n.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-gold" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">{timeAgo(n.createdAt)}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
