"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Lock, Dice5 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { formatKz, cn } from "@/lib/utils";
import type { GameRoomInfo, RoomType, WalletInfo } from "@/lib/types";

const BET_PRESETS = [500, 1000, 2500, 5000, 10000];

export default function CreateRoomScreen() {
  const navigate = useNavStore((s) => s.navigate);
  const back = useNavStore((s) => s.back);
  const toast = useToast();
  const { wallet, setWallet } = useAuthStore();

  const [name, setName] = useState("");
  const [type, setType] = useState<RoomType>("CLASSIC");
  const [bet, setBet] = useState(1000);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (loading) return;
    if (isPrivate && password.length < 3) {
      toast.warning("Senha curta", "Define uma senha com pelo menos 3 caracteres.");
      return;
    }
    setLoading(true);
    try {
      const res = await api<{ room: GameRoomInfo }>("/api/rooms/create", {
        method: "POST",
        body: {
          name: name || undefined,
          type,
          betAmount: bet,
          maxPlayers,
          isPrivate,
          password: isPrivate ? password : undefined,
        },
      });
      try {
        const w = await api<WalletInfo>("/api/wallet/balance");
        setWallet(w);
      } catch {
        /* ignore */
      }
      toast.success("Sala criada!", `Código: ${res.room.code}`);
      navigate("game-room", { roomId: res.room.id });
    } catch (err: any) {
      toast.error("Erro ao criar sala", err.message);
    } finally {
      setLoading(false);
    }
  }

  const prize = bet * maxPlayers;

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Criar Sala</h1>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass mt-4 space-y-4 rounded-2xl p-4"
      >
        <div className="space-y-1.5">
          <Label className="text-xs">Nome da sala (opcional)</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Sala do Mestre"
            className="bg-white/5"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Tipo de jogo</Label>
          <Select value={type} onValueChange={(v) => setType(v as RoomType)}>
            <SelectTrigger className="bg-white/5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CLASSIC">Clássico</SelectItem>
              <SelectItem value="TOURNAMENT">Torneio</SelectItem>
              <SelectItem value="QUICK">Rápido</SelectItem>
              <SelectItem value="PRIVATE">Privado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Valor da aposta</Label>
          <div className="grid grid-cols-5 gap-2">
            {BET_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setBet(p)}
                className={cn(
                  "rounded-lg py-2 text-xs font-bold transition-all",
                  bet === p
                    ? "bg-gold text-black"
                    : "bg-white/5 text-white/70 hover:bg-white/10"
                )}
              >
                {p >= 1000 ? `${p / 1000}k` : p}
              </button>
            ))}
          </div>
          <p className="text-right text-xs text-muted-foreground">
            Saldo: <span className="text-gold">{formatKz(wallet?.balance)}</span>
          </p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Jogadores máximos</Label>
          <div className="grid grid-cols-3 gap-2">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setMaxPlayers(n)}
                className={cn(
                  "rounded-lg py-3 text-sm font-bold transition-all",
                  maxPlayers === n
                    ? "bg-purple text-white"
                    : "bg-white/5 text-white/70 hover:bg-white/10"
                )}
              >
                {n} 👥
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-white/5 p-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-gold" />
            <div>
              <p className="text-sm font-semibold">Sala privada</p>
              <p className="text-[11px] text-muted-foreground">Pedir senha para entrar</p>
            </div>
          </div>
          <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
        </div>

        {isPrivate && (
          <div className="space-y-1.5">
            <Label className="text-xs">Senha</Label>
            <Input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha da sala"
              className="bg-white/5"
            />
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl bg-emerald/10 p-3">
          <div>
            <p className="text-xs text-muted-foreground">Prémio total</p>
            <p className="text-lg font-extrabold text-emerald">{formatKz(prize)}</p>
          </div>
          <Badge className="bg-emerald/20 text-emerald">🎉 Winner takes all</Badge>
        </div>

        <Button
          onClick={handleCreate}
          disabled={loading}
          className="glow-gold w-full bg-gradient-to-r from-gold to-amber-500 text-base font-bold text-black hover:from-amber-400"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              <Dice5 className="h-5 w-5" /> CRIAR SALA
            </>
          )}
        </Button>
      </motion.div>
    </div>
  );
}
