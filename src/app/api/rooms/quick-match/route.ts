import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function randomCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// POST /api/rooms/quick-match — encontra ou cria sala rápida
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { betAmount } = await req.json();
  const amt = Number(betAmount) || 1000;

  const wallet = await db.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) return NextResponse.json({ error: "Carteira não encontrada" }, { status: 404 });
  if (wallet.balance - wallet.lockedBalance < amt) {
    return NextResponse.json({ error: "Saldo insuficiente" }, { status: 400 });
  }

  // Find an open quick room with space
  const candidates = await db.gameRoom.findMany({
    where: { type: "QUICK", status: "WAITING", betAmount: amt, isPrivate: false },
    include: { players: true },
  });
  const open = candidates.find((r) => r.players.length < r.maxPlayers && !r.players.some((p) => p.userId === user.id));

  if (open) {
    // join
    const COLORS = ["red", "green", "yellow", "blue"];
    const used = open.players.map((p) => p.color);
    const color = COLORS.find((c) => !used.includes(c)) || COLORS[open.players.length];
    await db.roomPlayer.create({
      data: { roomId: open.id, userId: user.id, color, isReady: true, isHost: false },
    });
    await db.wallet.update({
      where: { id: wallet.id },
      data: { lockedBalance: { increment: amt } },
    });
    return NextResponse.json({ roomId: open.id, joined: true });
  }

  // create
  const room = await db.gameRoom.create({
    data: {
      code: randomCode(),
      name: `Quick ${user.username}`,
      type: "QUICK",
      betAmount: amt,
      maxPlayers: 4,
      status: "WAITING",
      creatorId: user.id,
      isPrivate: false,
      region: user.city,
      prizePool: amt * 4,
      players: { create: { userId: user.id, color: "red", isReady: true, isHost: true } },
    },
  });
  await db.wallet.update({
    where: { id: wallet.id },
    data: { lockedBalance: { increment: amt } },
  });
  return NextResponse.json({ roomId: room.id, created: true });
}
