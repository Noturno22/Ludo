import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Format a number as Angolan Kwanza currency. */
export function formatKz(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return `${n.toLocaleString("pt-AO")} Kz`;
}

/** Build a relative-time label from an ISO date string. */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diff = Date.now() - then;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "agora";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  return new Date(iso).toLocaleDateString("pt-AO");
}

/** Player color → CSS gradient class. */
export function colorClass(color: string): string {
  switch (color) {
    case "red":
      return "ludo-red";
    case "green":
      return "ludo-green";
    case "yellow":
      return "ludo-yellow";
    case "blue":
      return "ludo-blue";
    default:
      return "bg-muted";
  }
}

/** Player color → glow box-shadow class. */
export function glowClass(color: string): string {
  switch (color) {
    case "red":
      return "glow-red";
    case "green":
      return "glow-green";
    case "yellow":
      return "glow-yellow";
    case "blue":
      return "glow-blue";
    default:
      return "";
  }
}

/** Player color → solid hex (for inline styles / SVG). */
export function colorHex(color: string): string {
  switch (color) {
    case "red":
      return "#DC2626";
    case "green":
      return "#16A34A";
    case "yellow":
      return "#D97706";
    case "blue":
      return "#2563EB";
    default:
      return "#6A0DAD";
  }
}

/** Player color → text helper. */
export function colorText(color: string): string {
  switch (color) {
    case "red":
      return "text-red-400";
    case "green":
      return "text-emerald-400";
    case "yellow":
      return "text-yellow-400";
    case "blue":
      return "text-blue-400";
    default:
      return "text-muted-foreground";
  }
}
