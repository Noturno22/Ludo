import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function randomCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json();
  const { name, type, betAmount, maxPlayers, isPrivate, password, region } = body;
  const amt = Number(betAmount) || 1000;
  const max = Number(maxPlayers) || 4;

  if (amt < 100) return NextResponse.json({ error: "Aposta mínima: 100 Kz" }, { status: 400 });
  if (max < 2 || max > 4) return NextResponse.json({ error: "Jogadores: entre 2 e 4" }, { status: 400 });

  const wallet = await db.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) return NextResponse.json({ error: "Carteira não encontrada" }, { status: 404 });
  if (wallet.balance - wallet.lockedBalance < amt) {
    return NextResponse.json({ error: "Saldo insuficiente para criar sala" }, { status: 400 });
  }

  const code = randomCode();
  const room = await db.gameRoom.create({
    data: {
      code,
      name: name || `Sala de ${user.username}`,
      type: type || "CLASSIC",
      betAmount: amt,
      maxPlayers: max,
      status: "WAITING",
      creatorId: user.id,
      isPrivate: !!isPrivate,
      password: isPrivate ? password : null,
      region: region || user.city,
      prizePool: amt * max,
      players: {
        create: {
          userId: user.id,
          color: "red",
          isReady: true,
          isHost: true,
        },
      },
    },
    include: {
      creator: { select: { id: true, username: true, avatar: true } },
      players: { include: { user: { select: { id: true, username: true, avatar: true } } } },
    },
  });

  // Lock the entry bet
  await db.wallet.update({
    where: { id: wallet.id },
    data: { lockedBalance: { increment: amt } },
  });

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
      players: room.players.map((p) => ({
        id: p.id,
        userId: p.userId,
        username: p.user.username,
        avatar: p.user.avatar,
        color: p.color,
        isReady: p.isReady,
        isHost: p.isHost,
        position: p.position,
      })),
      createdAt: room.createdAt instanceof Date ? room.createdAt.toISOString() : String(room.createdAt),
      startedAt: null,
    },
  });
}
