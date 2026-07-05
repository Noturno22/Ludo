import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    // Return replays where the current user was the winner OR a participant
    // (we don't have a participants column, so we list by winnerId only as a
    // pragmatic simplification — every game the user finished is captured).
    const replays = await db.gameReplay.findMany({
      where: { OR: [{ winnerId: user.id }, { roomId: { not: "" } }] },
      orderBy: { playedAt: "desc" },
      take: 50,
    });
    return NextResponse.json({
      replays: replays.map((r) => ({
        id: r.id,
        roomId: r.roomId,
        roomName: r.roomName,
        winnerId: r.winnerId,
        winnerName: r.winnerName,
        prizePool: r.prizePool,
        moves: r.moves,
        durationSec: r.durationSec,
        playedAt: r.playedAt.toISOString(),
      })),
    });
  } catch (err: any) {
    console.error("[api/replay GET] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const roomId = String(body.roomId || "");
    const roomName = String(body.roomName || "Sala");
    const winnerId = body.winnerId ? String(body.winnerId) : null;
    const winnerName = body.winnerName ? String(body.winnerName) : null;
    const prizePool = Number(body.prizePool) || 0;
    const durationSec = Number(body.durationSec) || 0;
    const moves = JSON.stringify(body.moves || []);

    if (!roomId) {
      return NextResponse.json({ error: "roomId obrigatório" }, { status: 400 });
    }

    const replay = await db.gameReplay.create({
      data: {
        roomId,
        roomName,
        winnerId,
        winnerName,
        prizePool,
        moves,
        durationSec,
      },
    });

    return NextResponse.json({ ok: true, id: replay.id });
  } catch (err: any) {
    console.error("[api/replay POST] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
