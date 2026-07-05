import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { roomId } = await req.json();
  const room = await db.gameRoom.findUnique({
    where: { id: roomId },
    include: { players: true },
  });
  if (!room) return NextResponse.json({ error: "Sala não encontrada" }, { status: 404 });

  const player = room.players.find((p) => p.userId === user.id);
  if (!player) return NextResponse.json({ error: "Não estás na sala" }, { status: 400 });

  // Refund locked bet if room still waiting
  if (room.status === "WAITING") {
    const wallet = await db.wallet.findUnique({ where: { userId: user.id } });
    if (wallet) {
      await db.wallet.update({
        where: { id: wallet.id },
        data: { lockedBalance: { decrement: room.betAmount } },
      });
    }
  }

  await db.roomPlayer.delete({ where: { id: player.id } });

  // If host leaves & room still waiting, assign new host or close room
  if (player.isHost && room.status === "WAITING") {
    const remaining = await db.roomPlayer.findMany({ where: { roomId } });
    if (remaining.length === 0) {
      await db.gameRoom.update({ where: { id: roomId }, data: { status: "ABANDONED" } });
    } else {
      const newHost = remaining[0];
      await db.roomPlayer.update({ where: { id: newHost.id }, data: { isHost: true } });
      await db.gameRoom.update({ where: { id: roomId }, data: { creatorId: newHost.userId } });
    }
  }

  return NextResponse.json({ ok: true });
}
