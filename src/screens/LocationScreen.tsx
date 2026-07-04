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

/** Major Angolan provinces with their approximate position on the stylized
 *  map (percentages of the viewBox) and the cities we surface. */
const PROVINCES: Array<{ name: string; x: number; y: number }> = [
  { name: "Cabinda",   x: 18, y: 8 },
  { name: "Luanda",    x: 32, y: 28 },
  { name: "Benguela",  x: 28, y: 70 },
  { name: "Huambo",    x: 50, y: 60 },
  { name: "Lubango",   x: 42, y: 86 },
  { name: "Malanje",   x: 52, y: 36 },
  { name: "Sumbe",     x: 30, y: 48 },
  { name: "Lobito",    x: 24, y: 64 },
];

export default function LocationScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const toast = useToast();
  const [players, setPlayers] = useState<NearbyPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [myCity, setMyCity] = useState("");
  const [hovered, setHovered] = useState<NearbyPlayer | null>(null);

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

  // Province player counts
  const provinceCounts = new Map<string, number>();
  for (const p of players) {
    const match = PROVINCES.find(
      (pr) => p.city.toLowerCase().includes(pr.name.toLowerCase()) || pr.name.toLowerCase().includes(p.city.toLowerCase()),
    );
    const key = match?.name || p.city;
    provinceCounts.set(key, (provinceCounts.get(key) || 0) + 1);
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

        {/* Province labels */}
        {PROVINCES.map((pr) => {
          const count = provinceCounts.get(pr.name) || 0;
          return (
            <div
              key={pr.name}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pr.x}%`, top: `${pr.y}%` }}
            >
              <span className="rounded-full bg-black/50 px-1.5 py-0.5 text-[8px] font-bold text-white/80 backdrop-blur-sm">
                {pr.name}
                {count > 0 && <span className="ml-1 text-gold">{count}</span>}
              </span>
            </div>
          );
        })}

        {/* Player pins with hover tooltips and pulsing animation */}
        {players.map((p, idx) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
            onMouseEnter={() => setHovered(p)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => setHovered(hovered?.id === p.id ? null : p)}
            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer"
            style={{ left: `${p.coords.x}%`, top: `${p.coords.y}%` }}
          >
            <div className="relative">
              {p.isOnline && (
                <motion.span
                  animate={{ scale: [1, 2.2, 1], opacity: [0.6, 0, 0.6] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute inset-0 rounded-full bg-emerald/40"
                />
              )}
              <Avatar className="h-8 w-8 border-2 border-gold/60 bg-purple text-xs">
                <AvatarFallback>{p.avatar}</AvatarFallback>
              </Avatar>
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background ${
                  p.isOnline ? "bg-emerald" : "bg-muted-foreground"
                }`}
              />
            </div>

            {/* Hover tooltip */}
            {hovered?.id === p.id && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass absolute left-1/2 top-full z-20 mt-1 w-40 -translate-x-1/2 rounded-xl p-2 shadow-2xl"
              >
                <p className="truncate text-xs font-bold text-foreground">{p.username}</p>
                <p className="text-[10px] text-muted-foreground">{p.city} · {p.distanceKm}km</p>
                <p className="mt-0.5 text-[10px] text-gold">🏆 {p.totalWins} vitórias</p>
              </motion.div>
            )}
          </motion.div>
        ))}

        {/* My location — pulsing gold */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 2.5, 1], opacity: [0.7, 0, 0.7] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 rounded-full bg-gold/40"
            />
            <div className="h-4 w-4 rounded-full border-2 border-white bg-gold" />
          </div>
          <p className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold/90 px-1.5 py-0.5 text-[8px] font-bold text-black">
            TU
          </p>
        </div>

        <Badge className="absolute bottom-2 left-2 bg-black/60 text-white">
          <MapPin className="h-3 w-3" /> {myCity || "Angola"}
        </Badge>
        <Badge className="absolute bottom-2 right-2 bg-emerald/20 text-emerald">
          <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald" />
          {players.filter((p) => p.isOnline).length} online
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

/** Stylized SVG of Angola's silhouette with province dots. */
function AngolaMap() {
  return (
    <svg
      viewBox="0 0 100 130"
      className="absolute inset-0 h-full w-full opacity-30"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="angolaFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255, 215, 0, 0.18)" />
          <stop offset="100%" stopColor="rgba(168, 85, 247, 0.18)" />
        </linearGradient>
      </defs>
      <path
        d="M 20 10 L 60 8 L 70 25 L 80 30 L 78 50 L 90 70 L 80 95 L 60 110 L 35 115 L 18 100 L 12 70 L 5 50 L 12 25 Z"
        fill="url(#angolaFill)"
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
      <path
        d="M 60 15 Q 70 40 65 75"
        fill="none"
        stroke="rgba(106, 13, 173, 0.3)"
        strokeWidth="0.4"
      />
    </svg>
  );
}
