"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Lock, User as UserIcon, Eye, EyeOff, Loader2, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import type { WalletInfo, SafeUser } from "@/lib/types";

type Mode = "login" | "register";

export default function LoginScreen() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("mestre@nti.com");
  const [password, setPassword] = useState("demo1234");
  const [username, setUsername] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const { setAuth, setWallet } = useAuthStore();
  const reset = useNavStore((s) => s.reset);
  const toast = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : { email, password, username: username || email.split("@")[0], avatar: "🎲" };

      const res = await api<{ user: SafeUser }>(endpoint, {
        method: "POST",
        body: body as any,
      });

      setAuth(res.user);
      try {
        const wallet = await api<WalletInfo>("/api/wallet/balance");
        setWallet(wallet);
      } catch {
        /* ignore */
      }
      toast.success("Bem-vindo!", `Olá, ${res.user.username}`);
      reset("home");
    } catch (err: any) {
      toast.error("Falha na autenticação", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#2a0a4a] via-[#1a0828] to-[#0c0414] px-6 py-10">
      <div className="pointer-events-none absolute -top-32 -left-20 h-72 w-72 rounded-full bg-purple/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center pt-8">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-gold to-amber-600 text-5xl shadow-2xl glow-gold"
        >
          🎲
        </motion.div>
        <h1 className="mt-4 text-3xl font-extrabold text-gradient-gold">NÃO TE IRRITAS</h1>
        <p className="mt-1 text-xs uppercase tracking-[0.3em] text-white/60">
          Joga • Apuesta • Conquista
        </p>
      </div>

      <motion.div
        key={mode}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="glass relative z-10 mt-10 rounded-2xl p-6"
      >
        <div className="mb-6 grid grid-cols-2 rounded-xl bg-white/5 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === "login" ? "bg-gold text-black" : "text-white/70 hover:text-white"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === "register" ? "bg-gold text-black" : "text-white/70 hover:text-white"
            }`}
          >
            Criar Conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs text-white/70">
                Nome de usuário
              </Label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex: MestreLudo"
                  className="border-white/10 bg-white/5 pl-10 text-white placeholder:text-white/30"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs text-white/70">
              Email
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="border-white/10 bg-white/5 pl-10 text-white placeholder:text-white/30"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs text-white/70">
              Senha
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <Input
                id="password"
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="border-white/10 bg-white/5 pl-10 pr-10 text-white placeholder:text-white/30"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="glow-gold h-12 w-full rounded-xl bg-gradient-to-r from-gold to-amber-500 text-base font-bold text-black hover:from-amber-400 hover:to-amber-500"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : mode === "login" ? (
              <>
                <Gamepad2 className="h-5 w-5" /> Entrar
              </>
            ) : (
              <>
                <Gamepad2 className="h-5 w-5" /> Criar Conta
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-white/40">ou</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => toast.info("Em breve", "Login social disponível em breve.")}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10"
          >
            <span className="text-base">🟢</span> Google
          </button>
          <button
            type="button"
            onClick={() => toast.info("Em breve", "Login social disponível em breve.")}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10"
          >
            <span className="text-base">🔵</span> Facebook
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-gold/20 bg-gold/10 p-3 text-xs text-gold/90">
          <p className="mb-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-gold/80">
            🎁 Contas Demo — senha: <span className="font-bold">demo1234</span>
          </p>
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEmail("mestre@nti.com");
                setPassword("demo1234");
                setMode("login");
              }}
              className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-left text-white transition-colors hover:bg-white/10"
            >
              <span className="flex items-center gap-2"><span>👑</span> <span className="font-semibold">mestre@nti.com</span></span>
              <span className="text-[10px] text-white/40">MestreLudo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("rainha@nti.com");
                setPassword("demo1234");
                setMode("login");
              }}
              className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-left text-white transition-colors hover:bg-white/10"
            >
              <span className="flex items-center gap-2"><span>🦅</span> <span className="font-semibold">rainha@nti.com</span></span>
              <span className="text-[10px] text-white/40">RainhaDice</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("tigre@nti.com");
                setPassword("demo1234");
                setMode("login");
              }}
              className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-left text-white transition-colors hover:bg-white/10"
            >
              <span className="flex items-center gap-2"><span>🐯</span> <span className="font-semibold">tigre@nti.com</span></span>
              <span className="text-[10px] text-white/40">TigreForte</span>
            </button>
          </div>
        </div>
      </motion.div>

      <p className="relative z-10 mt-6 text-center text-[11px] text-white/40">
        Ao continuar, aceitas os Termos de Uso e a Política de Privacidade.
      </p>
    </div>
  );
}
