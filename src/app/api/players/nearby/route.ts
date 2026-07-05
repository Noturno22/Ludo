import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  // Group players by city (mock geo)
  const players = await db.user.findMany({
    where: { id: { not: user.id }, isOnline: true },
    take: 30,
    orderBy: { totalWins: "desc" },
    select: {
      id: true,
      username: true,
      avatar: true,
      country: true,
      city: true,
      totalWins: true,
      totalLosses: true,
      totalEarnings: true,
      isOnline: true,
      lastActiveAt: true,
    },
  });

  // Mock coordinates per city (Angola provinces)
  const cityCoords: Record<string, { x: number; y: number }> = {
    "Luanda": { x: 38, y: 28 },
    "Benguela": { x: 22, y: 60 },
    "Huambo": { x: 40, y: 62 },
    "Lubango": { x: 28, y: 78 },
    "Cabinda": { x: 55, y: 8 },
    "Malanje": { x: 52, y: 30 },
    "Sumbe": { x: 32, y: 45 },
    "Namibe": { x: 22, y: 82 },
  };

  const result = players.map((p, idx) => {
    const c = cityCoords[p.city] || { x: 50, y: 50 };
    // Add slight random offset
    const jitter = (n: number) => (n + ((idx * 7) % 6) - 3);
    return {
      ...p,
      lastActiveAt: p.lastActiveAt instanceof Date ? p.lastActiveAt.toISOString() : String(p.lastActiveAt),
      coords: { x: jitter(c.x), y: jitter(c.y) },
      distanceKm: Math.floor(Math.random() * 50) + 1,
    };
  });

  return NextResponse.json({ players: result, myCity: user.city });
}
