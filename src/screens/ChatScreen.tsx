"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthStore, useNavStore } from "@/lib/stores";
import { getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";

interface ChatMsg {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  type: "USER" | "SYSTEM" | "EMOTE";
  timestamp: number;
}

const EMOTES = ["🎉", "🔥", "🎲", "💪", "😂"];

export default function ChatScreen() {
  const back = useNavStore((s) => s.back);
  const { user } = useAuthStore();
  const roomId = useNavStore((s) => s.params.roomId as string | undefined);

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const sockRef = useRef<ReturnType<typeof getSocket> | null>(null);

  useEffect(() => {
    const sock = getSocket();
    if (!sock || !user || !roomId) return;
    sockRef.current = sock;
    if (!sock.connected) sock.connect();

    const emitJoin = () => {
      sock.emit("room:join", {
        roomId,
        userId: user.id,
        username: user.username,
        avatar: user.avatar,
      });
    };
    if (sock.connected) {
      emitJoin();
      setConnected(true);
    }
    sock.on("connect", () => {
      emitJoin();
      setConnected(true);
    });

    const onChat = (m: ChatMsg) => setMessages((prev) => [...prev, m]);
    const onState = (s: { chatMessages?: ChatMsg[] }) => {
      if (s.chatMessages) setMessages(s.chatMessages);
    };
    sock.on("chat:message", onChat);
    sock.on("room:state", onState);

    return () => {
      sock.off("connect");
      sock.off("chat:message", onChat);
      sock.off("room:state", onState);
    };
     
  }, [roomId, user?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function send() {
    const v = input.trim();
    if (!v) return;
    sockRef.current?.emit("chat:send", { content: v });
    setInput("");
  }

  function sendEmote(emoji: string) {
    sockRef.current?.emit("chat:emote", { emote: emoji });
  }

  return (
    <div className="flex h-screen flex-col px-4 py-3">
      <header className="flex items-center gap-3 pb-3">
        <button onClick={back} className="rounded-full p-1.5 hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-base font-bold">Chat da Sala</h1>
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <span className={cn("h-2 w-2 rounded-full", connected ? "bg-emerald" : "bg-muted-foreground")} />
            {connected ? "Conectado" : "A ligar..."}
          </p>
        </div>
      </header>

      <div className="nice-scroll flex-1 space-y-2 overflow-y-auto rounded-2xl bg-white/[0.02] p-3">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
            <p className="text-4xl">💬</p>
            <p className="mt-2 text-sm">Sem mensagens ainda.</p>
            <p className="text-xs">Diz olá aos outros jogadores!</p>
          </div>
        ) : (
          messages.map((m) => <Bubble key={m.id} m={m} mine={m.userId === user?.id} />)
        )}
        <div ref={endRef} />
      </div>

      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
        {EMOTES.map((e) => (
          <button
            key={e}
            onClick={() => sendEmote(e)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-lg hover:bg-white/10"
          >
            {e}
          </button>
        ))}
      </div>

      <div className="mt-2 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Escreve uma mensagem..."
          className="bg-white/5"
        />
        <Button onClick={send} size="icon" className="bg-gold text-black">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function Bubble({ m, mine }: { m: ChatMsg; mine: boolean }) {
  if (m.type === "SYSTEM") {
    return (
      <div className="text-center">
        <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] italic text-muted-foreground">
          {m.content}
        </span>
      </div>
    );
  }
  if (m.type === "EMOTE") {
    return (
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={cn("flex", mine ? "justify-end" : "justify-start")}
      >
        <span className="rounded-full bg-white/5 px-3 py-1 text-2xl">{m.content}</span>
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex gap-2", mine ? "flex-row-reverse" : "")}
    >
      <Avatar className="h-7 w-7 shrink-0 bg-purple/40 text-xs">
        <AvatarFallback>{m.avatar}</AvatarFallback>
      </Avatar>
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-3 py-2 text-sm",
          mine ? "bg-gold/20 text-gold" : "bg-white/5"
        )}
      >
        {!mine && <p className="text-[10px] font-semibold text-muted-foreground">{m.username}</p>}
        <p className="break-words">{m.content}</p>
      </div>
    </motion.div>
  );
}
