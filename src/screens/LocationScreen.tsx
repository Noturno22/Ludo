"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, MapPin, Swords, Loader2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useNavStore, useToast } from "@/lib/stores";
import { formatKz } from "@/lib/utils";

interface NearbyPlayer {
  id: string;
  username: string;
  avatar: string;
  city: string;
  country: string;
  totalWins: number;
  totalLosses: number;
  totalEarnings: number;
  isOnline: boolean;
  coords: { x: number; y: number };
  distanceKm: number;
}

export default function LocationScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const toast = useToast();
  const [players, setPlayers] = useState<NearbyPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [myCity, setMyCity] = useState("");

  useEffect(() => {
    api<{ players: NearbyPlayer[]; myCity: string }>("/api/players/nearby")
      .then((r) => {
        setPlayers(r.players);
        setMyCity(r.myCity);
      })
      .catch(() => setPlayers([]))
      .finally(() => setLoading(false));
  }, []);

  function challenge(p: NearbyPlayer) {
    toast.info("Desafio enviado", `Desafiaste ${p.username} para uma partida.`);
    navigate("create-room");
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Jogadores Próximos</h1>
      </header>

      {/* Map */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1a0d2e] to-[#0c0414] p-2"
        style={{ aspectRatio: "3 / 4" }}
      >
        <AngolaMap />
        {/* Player pins */}
        {players.map((p, idx) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${p.coords.x}%`, top: `${p.coords.y}%` }}
          >
            <div className="relative">
              <Avatar className="h-8 w-8 border-2 border-gold/60 bg-purple text-xs">
                <AvatarFallback>{p.avatar}</AvatarFallback>
              </Avatar>
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background ${
                  p.isOnline ? "bg-emerald" : "bg-muted-foreground"
                }`}
              />
            </div>
          </motion.div>
        ))}

        {/* My location */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-full bg-gold/30" />
            <div className="h-4 w-4 rounded-full border-2 border-white bg-gold" />
          </div>
        </div>

        <Badge className="absolute bottom-2 left-2 bg-black/60 text-white">
          <MapPin className="h-3 w-3" /> {myCity || "Angola"}
        </Badge>
      </motion.div>

      {/* List */}
      <h2 className="mt-4 text-sm font-bold">{players.length} jogadores online perto de ti</h2>

      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-gold" />
        </div>
      ) : players.length === 0 ? (
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-8 text-center">
          <p className="text-3xl">🗺️</p>
          <p className="mt-1 text-sm text-muted-foreground">Nenhum jogador online perto de ti.</p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {players.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass card-press flex items-center gap-3 rounded-2xl p-3"
            >
              <div className="relative">
                <Avatar className="h-10 w-10 bg-purple/40">
                  <AvatarFallback>{p.avatar}</AvatarFallback>
                </Avatar>
                {p.isOnline && <span className="online-dot online-dot-sm" />}
              </div>
              <div className="flex-1">
                <p className="flex items-center gap-1 text-sm font-bold">
                  {p.username}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  📍 {p.city} · {p.distanceKm}km · 🏆 {p.totalWins}V
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => challenge(p)}
                className="bg-purple text-white hover:bg-purple/80"
              >
                <Swords className="h-4 w-4" /> Desafiar
              </Button>
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-gold/10 p-3 text-center text-xs text-gold">
        <Trophy className="h-4 w-4" />
        Desafia jogadores locais e sobe no ranking regional!
      </div>
    </div>
  );
}

/** Simple stylized SVG of Angola's silhouette. */
function AngolaMap() {
  return (
    <svg
      viewBox="0 0 100 130"
      className="absolute inset-0 h-full w-full opacity-30"
      preserveAspectRatio="xMidYMid meet"
    >
      <path
        d="M 20 10 L 60 8 L 70 25 L 80 30 L 78 50 L 90 70 L 80 95 L 60 110 L 35 115 L 18 100 L 12 70 L 5 50 L 12 25 Z"
        fill="rgba(255, 215, 0, 0.15)"
        stroke="rgba(255, 215, 0, 0.4)"
        strokeWidth="0.5"
      />
      {/* "Rivers" decoration */}
      <path
        d="M 30 30 Q 45 50 38 80 T 55 110"
        fill="none"
        stroke="rgba(106, 13, 173, 0.4)"
        strokeWidth="0.6"
      />
    </svg>
  );
}
