"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import { useNavStore, useToast } from "@/lib/stores";
import { cn } from "@/lib/utils";

interface Friend {
  id: string;
  username: string;
  avatar: string;
  online: boolean;
  city: string;
  wins: number;
  friendStatus?: string | null;
}

interface PendingRequest {
  id: string;
  username: string;
  avatar: string;
  city: string;
}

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

  const [friends, setFriends] = useState<Friend[]>([]);
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [suggested, setSuggested] = useState<Friend[]>([]);
  const [searchResults, setSearchResults] = useState<Friend[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [sent, setSent] = useState<Set<string>>(new Set());

  async function fetchFriends() {
    setLoading(true);
    try {
      const res = await api<{
        friends: Friend[];
        pending: PendingRequest[];
        suggested: Friend[];
      }>("/api/friends");
      setFriends(res.friends);
      setPending(res.pending);
      setSuggested(res.suggested);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFriends();
  }, []);

  // Debounced search for the "Adicionar" tab — fetches from /api/users/search.
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchSearch = useCallback(
    async (q: string) => {
      setSearchLoading(true);
      try {
        const url = q
          ? `/api/users/search?q=${encodeURIComponent(q)}`
          : `/api/users/search`;
        const res = await api<{ users: any[]; count: number }>(url);
        setSearchResults(
          (res.users || []).map((u) => ({
            id: u.id,
            username: u.username,
            avatar: u.avatar,
            online: !!u.isOnline,
            city: u.city,
            wins: u.totalWins,
            friendStatus: u.friendStatus,
          })),
        );
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (tab !== "add") return;
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      fetchSearch(query);
    }, query ? 250 : 0);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [query, tab, fetchSearch]);

  async function challengeFriend(f: Friend) {
    try {
      await api<{ roomId: string }>("/api/rooms/create", {
        method: "POST",
        body: {
          name: `Desafio: ${f.username}`,
          type: "PRIVATE",
          betAmount: 500,
          maxPlayers: 2,
        },
      });
      toast.success("Sala privada criada", `Convida ${f.username} com o código.`);
    } catch (err: any) {
      toast.error("Erro ao criar desafio", err.message);
    }
  }

  async function accept(id: string, name: string) {
    setAccepted((s) => new Set(s).add(id));
    try {
      await api("/api/friends/respond", {
        method: "POST",
        body: { friendshipId: id, action: "accept" },
      });
      toast.success("Pedido aceite", `${name} é agora teu amigo!`);
      // Refresh lists so the new friend appears under Amigos
      fetchFriends();
    } catch (err: any) {
      toast.error("Erro", err.message);
      setAccepted((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  }

  async function reject(id: string) {
    setRejected((s) => new Set(s).add(id));
    try {
      await api("/api/friends/respond", {
        method: "POST",
        body: { friendshipId: id, action: "reject" },
      });
      // Remove from list
      setPending((p) => p.filter((x) => x.id !== id));
    } catch (err: any) {
      toast.error("Erro", err.message);
      setRejected((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  }

  async function sendRequest(f: Friend) {
    if (sent.has(f.id)) return;
    setSent((s) => new Set(s).add(f.id));
    try {
      await api("/api/friends/add", {
        method: "POST",
        body: { username: f.username },
      });
      toast.info("Pedido enviado", `Convite enviado a ${f.username}.`);
    } catch (err: any) {
      toast.error("Erro", err.message);
      setSent((s) => {
        const n = new Set(s);
        n.delete(f.id);
        return n;
      });
    }
  }

  const visiblePending = pending.filter(
    (p) => !accepted.has(p.id) && !rejected.has(p.id),
  );
  const filteredFriends = useMemo(
    () => friends.filter((f) => f.username.toLowerCase().includes(query.toLowerCase())),
    [friends, query],
  );
  const filteredSuggested = useMemo(
    () =>
      tab === "add"
        ? searchResults
        : suggested.filter((f) =>
            f.username.toLowerCase().includes(query.toLowerCase()),
          ),
    [suggested, query, tab, searchResults],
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
              ? friends.length
              : t.key === "pending"
              ? visiblePending.length
              : tab === "add"
              ? searchResults.length || suggested.length
              : suggested.length;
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
      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass flex items-center gap-3 rounded-2xl p-3">
              <div className="skeleton h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton h-3 w-28 rounded" />
                <div className="skeleton h-2 w-24 rounded" />
              </div>
              <div className="skeleton h-7 w-16 rounded-md" />
            </div>
          ))}
        </div>
      ) : (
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
                        {p.city}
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
              (searchLoading && filteredSuggested.length === 0 ? (
                <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-gold" /> A procurar jogadores...
                </div>
              ) : filteredSuggested.length === 0 ? (
                <EmptyState
                  emoji="🔍"
                  title="Nenhum jogador encontrado"
                  hint="Tenta outro nome ou volta mais tarde."
                />
              ) : (
                <>
                  <p className="mb-1 px-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                    {query
                      ? `Resultados para "${query}" (${filteredSuggested.length})`
                      : `Jogadores ativos (${filteredSuggested.length})`}
                  </p>
                  {filteredSuggested.map((f) => {
                    const isFriend = f.friendStatus === "ACCEPTED";
                    const isPending = f.friendStatus === "PENDING" || sent.has(f.id);
                    return (
                      <FriendRow
                        key={f.id}
                        friend={f}
                        action={
                          isFriend ? (
                            <span className="flex items-center gap-1 rounded-full bg-emerald/15 px-2.5 py-1 text-[11px] font-semibold text-emerald">
                              <Check className="h-3 w-3" /> Amigo
                            </span>
                          ) : isPending ? (
                            <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-400">
                              <Loader2 className="h-3 w-3" /> Pendente
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => sendRequest(f)}
                              disabled={sent.has(f.id)}
                              variant="outline"
                              className="border-gold/40 text-gold hover:bg-gold/10"
                            >
                              <UserPlus className="h-3.5 w-3.5" /> Adicionar
                            </Button>
                          )
                        }
                      />
                    );
                  })}
                </>
              ))}
          </motion.div>
        </AnimatePresence>
      )}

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
