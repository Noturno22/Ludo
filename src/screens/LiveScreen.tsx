"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, Loader2, Radio } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useNavStore } from "@/lib/stores";
import type { LiveStreamInfo } from "@/lib/types";

const THUMBS = ["🎲", "🏆", "🎮", "🔥", "💰", "⚡", "🎯", "👑"];

export default function LiveScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const [streams, setStreams] = useState<LiveStreamInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ streams: LiveStreamInfo[] }>("/api/live")
      .then((r) => setStreams(r.streams))
      .catch(() => setStreams([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Transmissões Ao Vivo</h1>
      </header>

      <div className="mt-3 flex items-center gap-2 rounded-xl bg-destructive/15 p-3 text-xs text-red-300">
        <Radio className="h-4 w-4 animate-pulse" />
        {streams.length} streams a decorrer agora
      </div>

      {loading ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass overflow-hidden rounded-2xl">
              <div className="skeleton aspect-video w-full" />
              <div className="space-y-1.5 p-2">
                <div className="skeleton h-3 w-24 rounded" />
                <div className="skeleton h-2 w-16 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : streams.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
          <p className="text-5xl">📡</p>
          <p className="mt-2 text-sm font-semibold text-foreground">
            Nenhuma transmissão ao vivo agora.
          </p>
          <p className="text-xs text-muted-foreground">
            Cria a tua própria stream durante um jogo para aparecres aqui!
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {streams.map((s, idx) => (
            <motion.button
              key={s.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              onClick={() => navigate("live-viewer", { streamId: s.id })}
              className="glass card-press overflow-hidden rounded-2xl text-left"
            >
              <div className="relative flex aspect-video items-center justify-center bg-gradient-to-br from-purple/40 to-gold/20 text-5xl">
                {THUMBS[idx % THUMBS.length]}
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" /> LIVE
                </span>
                <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">
                  <Eye className="h-3 w-3" /> {s.viewers}
                </span>
              </div>
              <div className="p-2">
                <p className="line-clamp-1 text-xs font-bold">{s.title}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="relative">
                    <Avatar className="h-5 w-5 bg-purple/40 text-[10px]">
                      <AvatarFallback>{s.streamerAvatar}</AvatarFallback>
                    </Avatar>
                    <span className="online-dot online-dot-sm" />
                  </div>
                  <span className="truncate text-[10px] text-muted-foreground">
                    {s.streamerUsername}
                  </span>
                </div>
                {s.tags && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {String(s.tags)
                      .split(",")
                      .slice(0, 2)
                      .map((t, i) => (
                        <Badge key={i} variant="secondary" className="bg-white/5 text-[9px]">
                          #{t.trim()}
                        </Badge>
                      ))}
                  </div>
                )}
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
