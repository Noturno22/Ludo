"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface Props {
  onDone: () => void;
}

const FLOAT_DICE = [
  { emoji: "🎲", x: 10, y: 20, dur: 4.5, delay: 0 },
  { emoji: "🎲", x: 85, y: 15, dur: 5.2, delay: 0.7 },
  { emoji: "🎲", x: 15, y: 70, dur: 4.8, delay: 1.4 },
  { emoji: "🎲", x: 80, y: 75, dur: 5.5, delay: 0.3 },
  { emoji: "🎲", x: 50, y: 10, dur: 4.2, delay: 1.1 },
  { emoji: "🎲", x: 92, y: 45, dur: 5.8, delay: 0.5 },
];

export default function SplashScreen({ onDone }: Props) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 2000;
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(id);
        setTimeout(onDone, 250);
      }
    }, 30);
    return () => clearInterval(id);
  }, [onDone]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#2a0a4a] via-[#1a0828] to-[#0c0414] px-6">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-purple/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />

      {/* Floating dice emojis around the main logo */}
      {FLOAT_DICE.map((d, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute select-none text-3xl sm:text-4xl"
          style={{ left: `${d.x}%`, top: `${d.y}%` }}
          initial={{ opacity: 0 }}
          animate={{ y: [0, -40, 0], rotate: [0, 360], opacity: [0, 0.7, 0] }}
          transition={{
            duration: d.dur,
            delay: d.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {d.emoji}
        </motion.span>
      ))}

      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: "backOut" }}
        className="relative z-10 mb-6 flex h-32 w-32 items-center justify-center rounded-3xl bg-gradient-to-br from-gold to-amber-600 text-7xl shadow-2xl glow-gold"
      >
        <motion.span
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          🎲
        </motion.span>
      </motion.div>

      <motion.h1
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="relative z-10 text-center text-4xl font-extrabold tracking-tight text-gradient-gold"
      >
        NÃO TE IRRITAS
      </motion.h1>

      <motion.p
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.45 }}
        className="relative z-10 mt-2 text-sm font-medium uppercase tracking-[0.3em] text-white/70"
      >
        JOGA, APOSTA, CONQUISTA
      </motion.p>

      <div className="relative z-10 mt-12 h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-gold to-amber-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="relative z-10 mt-3 text-xs text-white/50">
        A carregar... {Math.round(progress)}%
      </p>
    </div>
  );
}
