import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get("roomId");
  if (!roomId) return NextResponse.json({ error: "roomId required" }, { status: 400 });

  const room = await db.gameRoom.findUnique({
    where: { id: roomId },
    include: {
      creator: { select: { id: true, username: true, avatar: true } },
      players: { include: { user: { select: { id: true, username: true, avatar: true, totalWins: true, totalLosses: true } } } },
      chatMessages: {
        include: { user: { select: { id: true, username: true, avatar: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });
  if (!room) return NextResponse.json({ error: "Sala não encontrada" }, { status: 404 });

  return NextResponse.json({
    room: {
      id: room.id,
      code: room.code,
      name: room.name,
      type: room.type,
      betAmount: room.betAmount,
      maxPlayers: room.maxPlayers,
      status: room.status,
      creatorId: room.creatorId,
      creatorUsername: room.creator.username,
      creatorAvatar: room.creator.avatar,
      isPrivate: room.isPrivate,
      region: room.region,
      prizePool: room.prizePool,
      playerCount: room.players.length,
      winnerId: room.winnerId,
      startedAt: room.startedAt ? (room.startedAt instanceof Date ? room.startedAt.toISOString() : String(room.startedAt)) : null,
      finishedAt: room.finishedAt ? (room.finishedAt instanceof Date ? room.finishedAt.toISOString() : String(room.finishedAt)) : null,
      createdAt: room.createdAt instanceof Date ? room.createdAt.toISOString() : String(room.createdAt),
      players: room.players.map((p) => ({
        id: p.id,
        userId: p.userId,
        username: p.user.username,
        avatar: p.user.avatar,
        color: p.color,
        isReady: p.isReady,
        isHost: p.isHost,
        position: p.position,
        totalWins: p.user.totalWins,
        totalLosses: p.user.totalLosses,
      })),
      chatMessages: room.chatMessages.reverse().map((m) => ({
        id: m.id,
        roomId: m.roomId,
        userId: m.userId,
        username: m.user.username,
        avatar: m.user.avatar,
        content: m.content,
        type: m.type,
        createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : String(m.createdAt),
      })),
    },
  });
}
