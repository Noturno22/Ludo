"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Loader2,
  Wallet,
  CheckCircle2,
  Smartphone,
  CreditCard,
  Banknote,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { cn, formatKz } from "@/lib/utils";
import type { WalletInfo } from "@/lib/types";

const PRESETS = [1000, 5000, 10000, 25000];

const METHODS = [
  { id: "UNITEL", label: "Unitel Money", icon: Smartphone, color: "bg-red-500/20 text-red-300" },
  { id: "AFRICELL", label: "Africell Money", icon: Smartphone, color: "bg-orange-500/20 text-orange-300" },
  { id: "BANK", label: "Transferência Bancária", icon: Banknote, color: "bg-blue-500/20 text-blue-300" },
  { id: "VISA", label: "Visa", icon: CreditCard, color: "bg-indigo-500/20 text-indigo-300" },
  { id: "MASTERCARD", label: "Mastercard", icon: CreditCard, color: "bg-amber-500/20 text-amber-300" },
];

export default function WithdrawScreen() {
  const back = useNavStore((s) => s.back);
  const navigate = useNavStore((s) => s.navigate);
  const toast = useToast();
  const { wallet, setWallet, user } = useAuthStore();

  const [amount, setAmount] = useState<number | "">(1000);
  const [method, setMethod] = useState("UNITEL");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const amt = Number(amount) || 0;
  const needsKyc = amt > 5000 && user?.kycStatus !== "VERIFIED";

  async function handleWithdraw() {
    const v = Number(amount);
    if (!v || v <= 0) {
      toast.warning("Valor inválido", "Indica um montante válido.");
      return;
    }
    if (needsKyc) {
      toast.warning("Verificação necessária", "Confirma o KYC para levantar mais de 5.000 Kz.");
      navigate("kyc");
      return;
    }
    if (v > (wallet?.balance ?? 0)) {
      toast.error("Saldo insuficiente", "O montante excede o teu saldo.");
      return;
    }
    setLoading(true);
    try {
      await api("/api/wallet/withdraw", {
        method: "POST",
        body: { amount: v, method, phone: phone || undefined },
      });
      const w = await api<WalletInfo>("/api/wallet/balance");
      setWallet(w);
      toast.success("Levantamento solicitado ✅", `${formatKz(v)} será processado em até 24h.`);
      back();
    } catch (err: any) {
      toast.error("Erro no levantamento", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Levantar</h1>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass mt-4 flex items-center justify-between rounded-2xl p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald/15">
            <Wallet className="h-5 w-5 text-emerald" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo disponível</p>
            <p className="text-xl font-extrabold text-emerald">{formatKz(wallet?.balance)}</p>
          </div>
        </div>
      </motion.div>

      <div className="mt-4 space-y-2">
        <Label className="text-xs">Montante (Kz)</Label>
        <Input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
          className="bg-white/5 text-lg font-bold"
          placeholder="0"
        />
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setAmount(p)}
              className={cn(
                "rounded-lg py-2 text-xs font-bold transition-all",
                amount === p ? "bg-emerald text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
              )}
            >
              {p / 1000}k
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <Label className="text-xs">Método de levantamento</Label>
        <div className="grid grid-cols-1 gap-2">
          {METHODS.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl border-2 p-3 transition-all",
                  method === m.id ? "border-emerald bg-emerald/10" : "border-white/5 bg-white/[0.02] hover:border-white/10"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", m.color)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium">{m.label}</span>
                </div>
                {method === m.id && <CheckCircle2 className="h-5 w-5 text-emerald" />}
              </button>
            );
          })}
        </div>
      </div>

      {(method === "UNITEL" || method === "AFRICELL") && (
        <div className="mt-4 space-y-2">
          <Label className="text-xs">Número de telefone</Label>
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9XX XXX XXX"
            className="bg-white/5"
          />
        </div>
      )}

      {needsKyc && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-400">Verificação KYC obrigatória</p>
            <p className="text-xs text-muted-foreground">
              Para levantar mais de 5.000 Kz tens de confirmar a tua identidade.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 border-amber-500/40 text-amber-300"
              onClick={() => navigate("kyc")}
            >
              Verificar agora
            </Button>
          </div>
        </div>
      )}

      <Button
        onClick={handleWithdraw}
        disabled={loading}
        className="glow-emerald mt-6 h-12 w-full rounded-xl bg-gradient-to-r from-emerald to-emerald/70 text-base font-bold text-black hover:from-emerald/90"
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <>
            <Wallet className="h-5 w-5" /> LEVANTAR AGORA
          </>
        )}
      </Button>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-muted-foreground">
        <Badge variant="outline" className="border-white/10 text-[10px]">
          ⏱ 24h
        </Badge>
        Levantamentos processados em até 24 horas úteis.
      </p>
    </div>
  );
}
