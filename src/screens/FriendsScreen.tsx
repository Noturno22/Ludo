"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Search,
  UserPlus,
  Swords,
  Check,
  X,
  UserCheck,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useNavStore, useToast } from "@/lib/stores";
import { cn } from "@/lib/utils";
import type { WalletInfo } from "@/lib/types";

interface Friend {
  id: string;
  username: string;
  avatar: string;
  online: boolean;
  city: string;
  wins: number;
  color: "red" | "green" | "yellow" | "blue";
}

interface PendingRequest {
  id: string;
  username: string;
  avatar: string;
  city: string;
  mutual: number;
}

const FRIENDS: Friend[] = [
  { id: "f1", username: "AnabelaP", avatar: "🦊", online: true, city: "Luanda", wins: 124, color: "red" },
  { id: "f2", username: "xandao", avatar: "🐉", online: true, city: "Viana", wins: 88, color: "yellow" },
  { id: "f3", username: "DonaMarta", avatar: "👑", online: false, city: "Benguela", wins: 210, color: "green" },
  { id: "f4", username: "kikuxo", avatar: "🎲", online: true, city: "Lobito", wins: 67, color: "blue" },
  { id: "f5", username: "tobias", avatar: "🦁", online: false, city: "Huambo", wins: 33, color: "red" },
  { id: "f6", username: "zefera", avatar: "🦅", online: true, city: "Luanda", wins: 152, color: "yellow" },
];

const PENDING: PendingRequest[] = [
  { id: "p1", username: "lu_bnf", avatar: "🐯", city: "Luanda", mutual: 4 },
  { id: "p2", username: "mc_vivo", avatar: "🎤", city: "Cabinda", mutual: 1 },
];

const SUGGESTED: Friend[] = [
  { id: "s1", username: "joana_t", avatar: "🌸", online: true, city: "Luanda", wins: 41, color: "green" },
  { id: "s2", username: "bruninh0", avatar: "🚀", online: false, city: "Sumbe", wins: 19, color: "blue" },
  { id: "s3", username: "nany_q", avatar: "🦋", online: true, city: "Malanje", wins: 77, color: "yellow" },
  { id: "s4", username: "dj_marco", avatar: "🎧", online: false, city: "Lubango", wins: 12, color: "red" },
];

type Tab = "friends" | "pending" | "add";

const TABS: { key: Tab; label: string; icon: any }[] = [
  { key: "friends", label: "Amigos", icon: UserCheck },
  { key: "pending", label: "Pedidos", icon: UserPlus },
  { key: "add", label: "Adicionar", icon: Search },
];

export default function FriendsScreen() {
  const back = useNavStore((s) => s.back);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("friends");
  const [query, setQuery] = useState("");
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [sent, setSent] = useState<Set<string>>(new Set());

  async function challengeFriend(f: Friend) {
    try {
      const res = await api<{ roomId: string }>("/api/rooms/create", {
        method: "POST",
        body: {
          name: `Desafio: ${f.username}`,
          type: "PRIVATE",
          betAmount: 500,
          maxPlayers: 2,
        },
      });
      toast.success("Sala privada criada", `Convida ${f.username} com o código.`);
      // navigate to the game room — the friend can join with the code
      void res;
    } catch (err: any) {
      toast.error("Erro ao criar desafio", err.message);
    }
  }

  function accept(id: string, name: string) {
    setAccepted((s) => new Set(s).add(id));
    toast.success("Pedido aceite", `${name} é agora teu amigo!`);
  }

  function reject(id: string) {
    setRejected((s) => new Set(s).add(id));
  }

  function sendRequest(id: string, name: string) {
    setSent((s) => new Set(s).add(id));
    toast.info("Pedido enviado", `Convite enviado a ${name}.`);
  }

  const visiblePending = PENDING.filter((p) => !accepted.has(p.id) && !rejected.has(p.id));
  const filteredFriends = useMemo(
    () => FRIENDS.filter((f) => f.username.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  const filteredSuggested = useMemo(
    () => SUGGESTED.filter((f) => f.username.toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  return (
    <div className="min-h-screen px-4 py-4">
      <header className="flex items-center gap-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold">Amigos</h1>
      </header>

      {/* Tabs */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const count =
            t.key === "friends"
              ? FRIENDS.length
              : t.key === "pending"
              ? visiblePending.length
              : SUGGESTED.length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                tab === t.key ? "bg-gold text-black" : "glass text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
              <span
                className={cn(
                  "ml-1 rounded-full px-1.5 text-[10px] font-bold",
                  tab === t.key ? "bg-black/20" : "bg-white/10",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search (only on add tab) */}
      {tab === "add" && (
        <div className="glass mt-3 flex items-center gap-2 rounded-2xl p-2">
          <Search className="pointer-events-none ml-2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar jogadores..."
            className="border-transparent bg-white/5"
          />
        </div>
      )}

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="mt-4 space-y-2"
        >
          {tab === "friends" &&
            (filteredFriends.length === 0 ? (
              <EmptyState
                emoji="👥"
                title="Sem amigos para mostrar"
                hint="Adiciona jogadores para os desafiar em privado."
              />
            ) : (
              filteredFriends.map((f) => (
                <FriendRow
                  key={f.id}
                  friend={f}
                  action={
                    <Button
                      size="sm"
                      onClick={() => challengeFriend(f)}
                      className="bg-gold text-black hover:bg-amber-400"
                    >
                      <Swords className="h-3.5 w-3.5" /> Desafiar
                    </Button>
                  }
                />
              ))
            ))}

          {tab === "pending" &&
            (visiblePending.length === 0 ? (
              <EmptyState
                emoji="📨"
                title="Sem pedidos pendentes"
                hint="Quando alguém te enviar um pedido de amizade, aparece aqui."
              />
            ) : (
              visiblePending.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="glass flex items-center gap-3 rounded-2xl p-3"
                >
                  <Avatar className="h-10 w-10 bg-purple/40 text-lg">
                    <AvatarFallback>{p.avatar}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{p.username}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.city} • {p.mutual} amigos em comum
                    </p>
                  </div>
                  <button
                    onClick={() => reject(p.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/15 text-destructive hover:bg-destructive/25"
                    aria-label="Rejeitar"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => accept(p.id, p.username)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald/15 text-emerald hover:bg-emerald/25"
                    aria-label="Aceitar"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </motion.div>
              ))
            ))}

          {tab === "add" &&
            (filteredSuggested.length === 0 ? (
              <EmptyState
                emoji="🔍"
                title="Nenhum jogador encontrado"
                hint="Tenta outro nome ou volta mais tarde."
              />
            ) : (
              filteredSuggested.map((f) => (
                <FriendRow
                  key={f.id}
                  friend={f}
                  action={
                    <Button
                      size="sm"
                      onClick={() => sendRequest(f.id, f.username)}
                      disabled={sent.has(f.id)}
                      variant="outline"
                      className={
                        sent.has(f.id)
                          ? "border-emerald/40 text-emerald"
                          : "border-gold/40 text-gold"
                      }
                    >
                      {sent.has(f.id) ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Enviado
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" /> Adicionar
                        </>
                      )}
                    </Button>
                  }
                />
              ))
            ))}
        </motion.div>
      </AnimatePresence>

      <p className="mt-6 text-center text-[10px] text-muted-foreground">
        Desafia amigos para partidas privadas e ganha o dobro em torneios.
      </p>
    </div>
  );
}

function FriendRow({ friend: f, action }: { friend: Friend; action: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass flex items-center gap-3 rounded-2xl p-3"
    >
      <div className="relative">
        <Avatar className="h-10 w-10 bg-purple/40 text-lg">
          <AvatarFallback>{f.avatar}</AvatarFallback>
        </Avatar>
        <span
          className={cn(
            "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background",
            f.online ? "bg-emerald" : "bg-white/20",
          )}
        />
      </div>
      <div className="flex-1">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          {f.username}
          {!f.online && (
            <span className="text-[9px] font-normal text-muted-foreground">offline</span>
          )}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {f.city} • {f.wins} vitórias
        </p>
      </div>
      <button
        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-muted-foreground hover:bg-white/10"
        aria-label="Mensagem"
      >
        <MessageSquare className="h-3.5 w-3.5" />
      </button>
      {action}
    </motion.div>
  );
}

function EmptyState({ emoji, title, hint }: { emoji: string; title: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center">
      <p className="text-4xl">{emoji}</p>
      <p className="mt-2 text-sm font-semibold text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
