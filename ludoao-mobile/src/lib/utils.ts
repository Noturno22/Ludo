import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatKz(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return `${n.toLocaleString("pt-AO")} Kz`;
}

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

export function colorText(color: string): string {
  switch (color) {
    case "red":
      return "text-red-500";
    case "green":
      return "text-emerald-500";
    case "yellow":
      return "text-yellow-500";
    case "blue":
      return "text-blue-500";
    default:
      return "text-gray-500";
  }
}
