import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const COLORS = ["red", "green", "yellow", "blue"];

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { roomId, code, password } = await req.json();

  let room;
  if (roomId) {
    room = await db.gameRoom.findUnique({
      where: { id: roomId },
      include: { players: true },
    });
  } else if (code) {
    room = await db.gameRoom.findUnique({
      where: { code: code.toUpperCase() },
      include: { players: true },
    });
  }
  if (!room) return NextResponse.json({ error: "Sala não encontrada" }, { status: 404 });
  if (room.status !== "WAITING") return NextResponse.json({ error: "Sala não está aberta" }, { status: 400 });
  if (room.isPrivate && room.password !== password) {
    return NextResponse.json({ error: "Senha incorreta" }, { status: 403 });
  }
  const existing = room.players.find((p) => p.userId === user.id);
  if (existing) return NextResponse.json({ error: "Já estás na sala", roomId: room.id });

  if (room.players.length >= room.maxPlayers) {
    return NextResponse.json({ error: "Sala cheia" }, { status: 400 });
  }

  const wallet = await db.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) return NextResponse.json({ error: "Carteira não encontrada" }, { status: 404 });
  if (wallet.balance - wallet.lockedBalance < room.betAmount) {
    return NextResponse.json({ error: "Saldo insuficiente" }, { status: 400 });
  }

  const usedColors = room.players.map((p) => p.color);
  const color = COLORS.find((c) => !usedColors.includes(c)) || COLORS[room.players.length];

  await db.roomPlayer.create({
    data: { roomId: room.id, userId: user.id, color, isReady: false, isHost: false },
  });
  await db.wallet.update({
    where: { id: wallet.id },
    data: { lockedBalance: { increment: room.betAmount } },
  });

  return NextResponse.json({ roomId: room.id });
}
