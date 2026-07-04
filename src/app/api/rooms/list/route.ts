import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "WAITING";
  const type = searchParams.get("type");

  const where: any = {};
  if (status && status !== "ALL") where.status = status;
  if (type && type !== "ALL") where.type = type;

  const rooms = await db.gameRoom.findMany({
    where,
    include: {
      creator: { select: { id: true, username: true, avatar: true } },
      players: { include: { user: { select: { id: true, username: true, avatar: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const result = rooms.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    type: r.type,
    betAmount: r.betAmount,
    maxPlayers: r.maxPlayers,
    status: r.status,
    creatorId: r.creatorId,
    creatorUsername: r.creator.username,
    creatorAvatar: r.creator.avatar,
    isPrivate: r.isPrivate,
    region: r.region,
    prizePool: r.prizePool,
    playerCount: r.players.length,
    players: r.players.map((p) => ({
      id: p.id,
      userId: p.userId,
      username: p.user.username,
      avatar: p.user.avatar,
      color: p.color,
      isReady: p.isReady,
      isHost: p.isHost,
      position: p.position,
    })),
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    startedAt: r.startedAt ? (r.startedAt instanceof Date ? r.startedAt.toISOString() : String(r.startedAt)) : null,
  }));

  return NextResponse.json({ rooms: result });
}
