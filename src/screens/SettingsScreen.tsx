"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Vibrate,
  Bell,
  Globe,
  Moon,
  Sun,
  Eye,
  Info,
  LogOut,
  FileText,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { cn } from "@/lib/utils";
import { playClick } from "@/lib/sounds";

const SOUND_KEY = "nti-sound-enabled";
const VIBRATE_KEY = "nti-vibrate-enabled";
const PUSH_KEY = "nti-push-enabled";
const PRIVACY_KEY = "nti-show-online";
const LANG_KEY = "nti-lang";
const THEME_KEY = "nti-theme";

type Lang = "PT" | "EN";
type Theme = "DARK" | "AUTO";

export default function SettingsScreen() {
  const back = useNavStore((s) => s.back);
  const reset = useNavStore((s) => s.reset);
  const { logout, user } = useAuthStore();
  const toast = useToast();

  const [sound, setSound] = useState(true);
  const [vibrate, setVibrate] = useState(true);
  const [push, setPush] = useState(true);
  const [showOnline, setShowOnline] = useState(true);
  const [lang, setLang] = useState<Lang>("PT");
  const [theme, setTheme] = useState<Theme>("DARK");

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const s = localStorage.getItem(SOUND_KEY);
      if (s !== null) setSound(s === "true");
      const v = localStorage.getItem(VIBRATE_KEY);
      if (v !== null) setVibrate(v === "true");
      const p = localStorage.getItem(PUSH_KEY);
      if (p !== null) setPush(p === "true");
      const pr = localStorage.getItem(PRIVACY_KEY);
      if (pr !== null) setShowOnline(pr === "true");
      const l = localStorage.getItem(LANG_KEY) as Lang | null;
      if (l === "PT" || l === "EN") setLang(l);
      const t = localStorage.getItem(THEME_KEY) as Theme | null;
      if (t === "DARK" || t === "AUTO") setTheme(t);
    } catch {
      /* ignore */
    }
  }, []);

  function persist(key: string, value: boolean | string) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      /* ignore */
    }
  }

  function toggleSound(v: boolean) {
    setSound(v);
    persist(SOUND_KEY, v);
    if (v) playClick();
    toast.info(v ? "Sons ativados" : "Sons desativados", v ? "Efeitos sonoros vão tocar." : "Modo silencioso.");
  }

  function toggleVibrate(v: boolean) {
    setVibrate(v);
    persist(VIBRATE_KEY, v);
    if (v && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate?.(40);
    }
  }

  function togglePush(v: boolean) {
    setPush(v);
    persist(PUSH_KEY, v);
    toast.info(v ? "Notificações ativadas" : "Notificações desativadas");
  }

  function toggleOnline(v: boolean) {
    setShowOnline(v);
    persist(PRIVACY_KEY, v);
  }

  function changeLang(l: Lang) {
    setLang(l);
    persist(LANG_KEY, l);
    toast.info("Idioma", l === "PT" ? "Português (Angola)" : "Inglês");
  }

  function changeTheme(t: Theme) {
    setTheme(t);
    persist(THEME_KEY, t);
    toast.info("Tema", t === "DARK" ? "Modo escuro" : "Automático (sistema)");
  }

  function handleLogout() {
    api("/api/auth/logout", { method: "POST" }).catch(() => {});
    logout();
    reset("login");
    toast.info("Sessão terminada", "Até já!");
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Definições</h1>
      </header>

      {/* Account */}
      <Section title="Conta">
        <Row
          icon={<ShieldCheck className="h-4 w-4 text-emerald" />}
          label="Estado da conta"
          hint={user?.kycStatus === "VERIFIED" ? "Verificada (KYC)" : "Verificação pendente"}
        >
          <Button
            size="sm"
            variant="outline"
            className="border-emerald/40 text-emerald"
            onClick={() => useNavStore.getState().navigate("kyc")}
          >
            Ver
          </Button>
        </Row>
        <Row icon={<Mail className="h-4 w-4 text-blue-400" />} label="Email" hint={user?.email || "—"} />
      </Section>

      {/* Audio & Haptics */}
      <Section title="Áudio & Vibracão">
        <Row
          icon={sound ? <Volume2 className="h-4 w-4 text-gold" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}
          label="Som"
          hint="Efeitos sonoros do jogo"
        >
          <Switch checked={sound} onCheckedChange={toggleSound} />
        </Row>
        <Row
          icon={<Vibrate className="h-4 w-4 text-purple-400" />}
          label="Vibração"
          hint="Resposta tátil ao jogar"
        >
          <Switch checked={vibrate} onCheckedChange={toggleVibrate} />
        </Row>
        <Row
          icon={<Bell className="h-4 w-4 text-amber-400" />}
          label="Notificações Push"
          hint="Bónus, torneios e amigos online"
        >
          <Switch checked={push} onCheckedChange={togglePush} />
        </Row>
      </Section>

      {/* Appearance */}
      <Section title="Aparência & Idioma">
        <Row icon={<Globe className="h-4 w-4 text-emerald" />} label="Idioma" hint="Português / Inglês">
          <Segmented
            options={[
              { value: "PT", label: "PT" },
              { value: "EN", label: "EN" },
            ]}
            value={lang}
            onChange={(v) => changeLang(v as Lang)}
          />
        </Row>
        <Row icon={theme === "DARK" ? <Moon className="h-4 w-4 text-blue-400" /> : <Sun className="h-4 w-4 text-amber-400" />} label="Tema" hint="Escuro / Automático">
          <Segmented
            options={[
              { value: "DARK", label: "Dark" },
              { value: "AUTO", label: "Auto" },
            ]}
            value={theme}
            onChange={(v) => changeTheme(v as Theme)}
          />
        </Row>
      </Section>

      {/* Privacy */}
      <Section title="Privacidade">
        <Row
          icon={<Eye className="h-4 w-4 text-purple-400" />}
          label="Mostrar status online"
          hint="Os amigos podem ver quando estás online"
        >
          <Switch checked={showOnline} onCheckedChange={toggleOnline} />
        </Row>
      </Section>

      {/* About */}
      <Section title="Sobre">
        <Row icon={<Info className="h-4 w-4 text-blue-400" />} label="Versão" hint="Não Te Irritas v1.2.0" />
        <Row icon={<FileText className="h-4 w-4 text-muted-foreground" />} label="Termos e Condições" hint="Atualizado a Janeiro 2025">
          <Button
            size="sm"
            variant="ghost"
            className="text-xs text-gold"
            onClick={() => toast.info("Termos", "Documento abre numa nova janela.")}
          >
            Ver
          </Button>
        </Row>
        <Row icon={<Mail className="h-4 w-4 text-emerald" />} label="Contacto" hint="suporte@naoteirritas.ao" />
      </Section>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="card-press mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
      >
        <LogOut className="h-4 w-4" /> Terminar Sessão
      </button>

      <p className="mt-4 text-center text-[10px] text-muted-foreground">
        Feito em Angola 🇦🇴 • Não Te Irritas © 2025
      </p>
    </div>
  );
}

// =====================================================================
// Helpers
// =====================================================================
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4"
    >
      <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <div className="glass overflow-hidden rounded-2xl">
        {Array.isArray(children) ? (
          children.map((c, i, arr) => (
            <div key={i} className={cn(i < arr.length - 1 && "border-b border-white/5")}>
              {c}
            </div>
          ))
        ) : (
          children
        )}
      </div>
    </motion.div>
  );
}

function Row({
  icon,
  label,
  hint,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5">
        {icon}
      </span>
      <div className="flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Segmented({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex rounded-lg bg-white/5 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-3 py-1 text-xs font-bold transition-colors",
            value === o.value ? "bg-gold text-black" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
