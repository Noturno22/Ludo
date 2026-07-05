"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Eye, Send, Heart, Gift, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useAuthStore, useNavStore, useToast } from "@/lib/stores";
import { getSocket } from "@/lib/socket";
import { cn, formatKz } from "@/lib/utils";
import type { LiveStreamInfo, WalletInfo } from "@/lib/types";

interface StreamChat {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  type: "USER" | "SYSTEM" | "EMOTE";
  timestamp: number;
}

const DONATE_PRESETS = [500, 1000, 2500, 5000];

export default function LiveViewerScreen() {
  const back = useNavStore((s) => s.back);
  const { user, wallet, setWallet } = useAuthStore();
  const streamId = useNavStore((s) => s.params.streamId as string | undefined);
  const toast = useToast();

  const [stream, setStream] = useState<LiveStreamInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState<StreamChat[]>([]);
  const [input, setInput] = useState("");
  const [showDonate, setShowDonate] = useState(false);
  const [donateAmount, setDonateAmount] = useState(1000);
  const [donating, setDonating] = useState(false);
  const sockRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ streams: LiveStreamInfo[] }>("/api/live")
      .then((r) => {
        const s = r.streams.find((x) => x.id === streamId) || r.streams[0];
        setStream(s || null);
        setViewers(s?.viewers || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [streamId]);

  useEffect(() => {
    if (!stream || !user) return;
    const sock = getSocket();
    if (!sock) return;
    sockRef.current = sock;
    if (!sock.connected) sock.connect();

    const emitJoin = () => {
      sock.emit("stream:join", {
        streamId: stream.id,
        userId: user.id,
        username: user.username,
        avatar: user.avatar,
      });
    };
    if (sock.connected) emitJoin();
    sock.on("connect", emitJoin);

    const onState = (s: { viewerCount: number; messages?: StreamChat[] }) => {
      setViewers(s.viewerCount);
      if (s.messages) setMessages(s.messages);
    };
    const onCount = (c: { count: number }) => setViewers(c.count);
    const onChat = (m: StreamChat) => setMessages((prev) => [...prev, m].slice(-100));

    sock.on("stream:state", onState);
    sock.on("stream:viewer-count", onCount);
    sock.on("stream:chat:message", onChat);

    return () => {
      sock.off("connect", emitJoin);
      sock.off("stream:state", onState);
      sock.off("stream:viewer-count", onCount);
      sock.off("stream:chat:message", onChat);
      sock.emit("stream:leave");
    };
     
  }, [stream?.id, user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function sendChat() {
    const v = input.trim();
    if (!v) return;
    sockRef.current?.emit("stream:chat", { content: v });
    setInput("");
  }

  async function handleDonate() {
    if (donating) return;
    if (donateAmount > (wallet?.balance ?? 0)) {
      toast.error("Saldo insuficiente", "Carrega a carteira para doar.");
      return;
    }
    setDonating(true);
    try {
      // Use wallet/withdraw as a stand-in for the donation deduction
      await api("/api/wallet/withdraw", {
        method: "POST",
        body: { amount: donateAmount, method: "DONATION" },
      });
      const w = await api<WalletInfo>("/api/wallet/balance");
      setWallet(w);
      sockRef.current?.emit("stream:donate", { amount: donateAmount });
      toast.success("Doação enviada ❤️", `Doaste ${formatKz(donateAmount)} a ${stream?.streamerUsername}.`);
      setShowDonate(false);
    } catch (err: any) {
      toast.error("Erro na doação", err.message);
    } finally {
      setDonating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-4xl">📡</p>
        <p className="mt-2 text-sm text-muted-foreground">Transmissão não encontrada.</p>
        <Button onClick={back} className="mt-4 bg-gold text-black">
          Voltar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Video placeholder */}
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-gradient-to-br from-purple via-purple/60 to-gold/20">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="text-7xl"
        >
          {stream.streamerAvatar || "🎮"}
        </motion.div>

        <button
          onClick={back}
          className="absolute left-3 top-3 rounded-full bg-black/50 p-1.5 text-white backdrop-blur"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="absolute right-3 top-3 flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-full bg-destructive px-2 py-1 text-[10px] font-bold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" /> LIVE
          </span>
          <span className="flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[10px] text-white backdrop-blur">
            <Eye className="h-3 w-3" /> {viewers}
          </span>
        </div>
      </div>

      {/* Streamer info */}
      <div className="glass flex items-center gap-3 p-3">
        <div className="relative">
          <Avatar className="h-12 w-12 border-2 border-gold/40 bg-purple/40 text-xl">
            <AvatarFallback>{stream.streamerAvatar}</AvatarFallback>
          </Avatar>
          <span className="online-dot" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold">{stream.streamerUsername}</p>
          <p className="line-clamp-1 text-xs text-muted-foreground">{stream.title}</p>
          <Badge variant="secondary" className="mt-1 bg-purple/30 text-[10px] text-white">
            {stream.category || "Ludo"}
          </Badge>
        </div>
        <Button
          onClick={() => setShowDonate(true)}
          size="sm"
          className="bg-gold text-black hover:bg-amber-400"
        >
          <Gift className="h-4 w-4" /> Doar
        </Button>
      </div>

      {/* Chat */}
      <div className="flex flex-1 flex-col px-3 py-2">
        <p className="mb-1 text-xs font-semibold text-muted-foreground">Chat ao vivo</p>
        <div className="nice-scroll flex-1 space-y-2 overflow-y-auto rounded-xl bg-white/[0.02] p-2">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Ainda sem mensagens. Sê o primeiro! 👋
            </p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={cn("flex gap-2", m.userId === user?.id ? "flex-row-reverse" : "")}>
                <Avatar className="h-5 w-5 shrink-0 bg-purple/40 text-[10px]">
                  <AvatarFallback>{m.avatar}</AvatarFallback>
                </Avatar>
                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-2 py-1 text-xs",
                    m.type === "EMOTE"
                      ? "bg-gold/20 text-gold"
                      : m.userId === user?.id
                      ? "bg-gold/20 text-gold"
                      : "bg-white/5"
                  )}
                >
                  {m.type !== "EMOTE" && m.userId !== user?.id && (
                    <p className="text-[9px] font-semibold text-muted-foreground">{m.username}</p>
                  )}
                  <p className="break-words">{m.content}</p>
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>
        <div className="mt-2 flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendChat()}
            placeholder="Mensagem..."
            className="bg-white/5"
          />
          <Button onClick={sendChat} size="icon" className="bg-gold text-black">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Donate dialog */}
      <Dialog open={showDonate} onOpenChange={setShowDonate}>
        <DialogContent className="border-gold/30">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-400" /> Apoiar {stream.streamerUsername}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Saldo: <span className="font-bold text-gold">{formatKz(wallet?.balance)}</span>
            </p>
            <div className="grid grid-cols-4 gap-2">
              {DONATE_PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => setDonateAmount(p)}
                  className={cn(
                    "rounded-lg py-2 text-xs font-bold transition-all",
                    donateAmount === p ? "bg-gold text-black" : "bg-white/5 text-white/70"
                  )}
                >
                  {p / 1000}k
                </button>
              ))}
            </div>
            <Input
              type="number"
              value={donateAmount}
              onChange={(e) => setDonateAmount(Number(e.target.value) || 0)}
              className="bg-white/5"
            />
            <Button
              onClick={handleDonate}
              disabled={donating}
              className="glow-gold w-full bg-gold text-black hover:bg-amber-400"
            >
              {donating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
              Doar {formatKz(donateAmount)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
