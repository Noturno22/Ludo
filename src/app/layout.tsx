import type { Metadata, Viewport } from "next";
import { Poppins, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

const poppins = Poppins({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Não Te Irritas — Joga, Apuesta, Conquista",
  description: "Plataforma de gaming competitivo LUDO com apostas em tempo real. Jogos multiplayer, torneios, ranking ao vivo e muito mais.",
  keywords: ["Ludo", "Não Te Irritas", "gaming", "apostas", "multiplayer", "torneio", "ranking", "Angola"],
  authors: [{ name: "Não Te Irritas Team" }],
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎲</text></svg>",
  },
  openGraph: {
    title: "Não Te Irritas",
    description: "Mais que um jogo, uma comunidade!",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Não Te Irritas",
    description: "Joga, Apuesta, Conquista",
  },
};

export const viewport: Viewport = {
  themeColor: "#121217",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <body
        className={`${poppins.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
        <SonnerToaster position="top-center" richColors theme="dark" />
      </body>
    </html>
  );
}
