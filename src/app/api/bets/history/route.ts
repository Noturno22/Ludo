import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const bets = await db.bet.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { room: { select: { name: true } } },
  });
  return NextResponse.json({
    bets: bets.map((b) => ({
      id: b.id,
      roomId: b.roomId,
      roomName: b.room?.name || null,
      selection: b.selection,
      odds: b.odds,
      stake: b.stake,
      potentialWin: b.potentialWin,
      actualWin: b.actualWin,
      status: b.status,
      settledAt: b.settledAt ? (b.settledAt instanceof Date ? b.settledAt.toISOString() : String(b.settledAt)) : null,
      createdAt: b.createdAt instanceof Date ? b.createdAt.toISOString() : String(b.createdAt),
    })),
  });
}
