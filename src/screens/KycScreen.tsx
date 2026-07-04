"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Upload,
  User,
  IdCard,
  Camera,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { cn } from "@/lib/utils";
import type { SafeUser } from "@/lib/types";

export default function KycScreen() {
  const back = useNavStore((s) => s.back);
  const { user, setAuth } = useAuthStore();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.username || "");
  const [idNumber, setIdNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const status = user?.kycStatus || "PENDING";

  async function handleSubmit() {
    if (!fullName.trim() || !idNumber.trim()) {
      toast.warning("Campos obrigatórios", "Preenche o nome e o número do BI.");
      return;
    }
    setLoading(true);
    try {
      await api("/api/kyc", {
        method: "POST",
        body: { action: "submit", fullName, idNumber },
      });
      // Update local user
      if (user) {
        const updated: SafeUser = { ...user, kycStatus: "VERIFIED", kycLevel: 2 };
        setAuth(updated);
      }
      toast.success("KYC verificado ✅", "Já podes levantar montantes superiores.");
      back();
    } catch (err: any) {
      toast.error("Erro no KYC", err.message);
    } finally {
      setLoading(false);
    }
  }

  const statusBadge = () => {
    switch (status) {
      case "VERIFIED":
        return (
          <Badge className="bg-emerald/20 text-emerald">
            <CheckCircle2 className="h-3 w-3" /> Verificado
          </Badge>
        );
      case "SUBMITTED":
        return (
          <Badge className="bg-amber-500/20 text-amber-300">
            <Clock className="h-3 w-3" /> Em análise
          </Badge>
        );
      case "REJECTED":
        return <Badge className="bg-destructive/20 text-destructive">Rejeitado</Badge>;
      default:
        return (
          <Badge className="bg-white/10 text-muted-foreground">
            <Clock className="h-3 w-3" /> Pendente
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Verificação KYC</h1>
      </header>

      {/* Status banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "glass mt-4 flex items-center gap-3 rounded-2xl p-4",
          status === "VERIFIED" && "border-emerald/30"
        )}
      >
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full",
            status === "VERIFIED" ? "bg-emerald/15" : "bg-amber-500/15"
          )}
        >
          <ShieldCheck
            className={cn("h-6 w-6", status === "VERIFIED" ? "text-emerald" : "text-amber-400")}
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold">Estado da verificação</p>
            {statusBadge()}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {status === "VERIFIED"
              ? "A tua identidade está verificada. Podes levantar sem limites."
              : "Verifica a tua identidade para levantar montantes superiores a 5.000 Kz."}
          </p>
        </div>
      </motion.div>

      {status === "VERIFIED" ? (
        <div className="glass mt-4 rounded-2xl p-6 text-center">
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald/15"
          >
            <CheckCircle2 className="h-10 w-10 text-emerald" />
          </motion.div>
          <p className="mt-3 text-base font-bold">Conta verificada!</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Nível {user?.kycLevel ?? 2} · Aproveita todos os recursos sem limites.
          </p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass mt-4 space-y-4 rounded-2xl p-4"
        >
          <div className="space-y-1.5">
            <Label className="text-xs">Nome completo</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Como aparece no BI"
                className="bg-white/5 pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Número do Bilhete de Identidade</Label>
            <div className="relative">
              <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                placeholder="000000000LA000"
                className="bg-white/5 pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Foto do Bilhete de Identidade</Label>
            <button
              type="button"
              onClick={() => toast.info("Upload", "Funcionalidade de upload disponível em breve.")}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] py-8 text-center"
            >
              <Upload className="h-6 w-6 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Toque para carregar foto do BI</p>
            </button>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Selfie</Label>
            <button
              type="button"
              onClick={() => toast.info("Camera", "Funcionalidade de câmara disponível em breve.")}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] py-8 text-center"
            >
              <Camera className="h-6 w-6 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Toque para tirar uma selfie</p>
            </button>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="glow-emerald w-full bg-emerald text-black hover:bg-emerald/80"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
            Submeter Verificação
          </Button>

          <p className="text-center text-[10px] text-muted-foreground">
            🔒 Os teus dados são processados de forma segura e confidencial.
          </p>
        </motion.div>
      )}
    </div>
  );
}
