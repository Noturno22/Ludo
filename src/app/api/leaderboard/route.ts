import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "global"; // global | country | friends

  const where: any = {};
  if (scope === "country") where.country = user.country;

  const users = await db.user.findMany({
    where,
    orderBy: [{ totalEarnings: "desc" }, { totalWins: "desc" }],
    take: 100,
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
    },
  });

  const leaderboard = users.map((u, idx) => {
    const total = u.totalWins + u.totalLosses;
    const winRate = total > 0 ? Math.round((u.totalWins / total) * 100) : 0;
    return {
      rank: idx + 1,
      userId: u.id,
      username: u.username,
      avatar: u.avatar,
      country: u.country,
      city: u.city,
      totalWins: u.totalWins,
      totalLosses: u.totalLosses,
      totalEarnings: u.totalEarnings,
      winRate,
      isOnline: u.isOnline,
      isMe: u.id === user.id,
    };
  });

  return NextResponse.json({ leaderboard });
}
