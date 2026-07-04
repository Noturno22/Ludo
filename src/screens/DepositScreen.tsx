"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Wallet, CheckCircle2, Smartphone, CreditCard, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function DepositScreen() {
  const back = useNavStore((s) => s.back);
  const toast = useToast();
  const { wallet, setWallet } = useAuthStore();

  const [amount, setAmount] = useState<number | "">(1000);
  const [method, setMethod] = useState("UNITEL");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleDeposit() {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.warning("Valor inválido", "Indica um montante válido.");
      return;
    }
    setLoading(true);
    try {
      const res = await api<{ balance: number }>("/api/wallet/deposit", {
        method: "POST",
        body: { amount: amt, method, phone: phone || undefined },
      });
      const w = await api<WalletInfo>("/api/wallet/balance");
      setWallet(w);
      toast.success("Depósito confirmado ✅", `Recebeste ${formatKz(amt)} via ${method}.`);
      back();
    } catch (err: any) {
      toast.error("Erro no depósito", err.message);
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
        <h1 className="text-xl font-bold">Depositar</h1>
      </header>

      {/* Balance */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass mt-4 flex items-center justify-between rounded-2xl p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15">
            <Wallet className="h-5 w-5 text-gold" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Saldo atual</p>
            <p className="text-xl font-extrabold text-gold">{formatKz(wallet?.balance)}</p>
          </div>
        </div>
      </motion.div>

      {/* Amount */}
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
                amount === p ? "bg-gold text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
              )}
            >
              {p / 1000}k
            </button>
          ))}
        </div>
      </div>

      {/* Method */}
      <div className="mt-4 space-y-2">
        <Label className="text-xs">Método de pagamento</Label>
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
                  method === m.id ? "border-gold bg-gold/10" : "border-white/5 bg-white/[0.02] hover:border-white/10"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", m.color)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium">{m.label}</span>
                </div>
                {method === m.id && <CheckCircle2 className="h-5 w-5 text-gold" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Phone (for mobile money) */}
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

      <Button
        onClick={handleDeposit}
        disabled={loading}
        className="glow-gold mt-6 h-12 w-full rounded-xl bg-gradient-to-r from-gold to-amber-500 text-base font-bold text-black hover:from-amber-400"
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <>
            <Wallet className="h-5 w-5" /> DEPOSITAR AGORA
          </>
        )}
      </Button>

      <p className="mt-4 text-center text-[11px] text-muted-foreground">
        🔒 Pagamento seguro. O saldo é creditado instantaneamente.
      </p>
    </div>
  );
}
