import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const tournaments = await db.tournament.findMany({
      orderBy: [{ status: "asc" }, { startsAt: "asc" }],
    });

    return NextResponse.json({
      tournaments: tournaments.map((t) => {
        const participantIds = t.participants
          ? t.participants.split(",").filter(Boolean)
          : [];
        return {
          id: t.id,
          name: t.name,
          description: t.description,
          prizePool: t.prizePool,
          entryFee: t.entryFee,
          maxPlayers: t.maxPlayers,
          status: t.status,
          startsAt: t.startsAt.toISOString(),
          participants: participantIds.length,
          participantIds,
          createdAt: t.createdAt.toISOString(),
        };
      }),
    });
  } catch (err: any) {
    console.error("[api/tournaments GET] error", err);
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
    const tournamentId = String(body.tournamentId || "");
    if (!tournamentId) {
      return NextResponse.json({ error: "tournamentId obrigatório" }, { status: 400 });
    }

    const t = await db.tournament.findUnique({ where: { id: tournamentId } });
    if (!t) {
      return NextResponse.json({ error: "Torneio não encontrado" }, { status: 404 });
    }
    if (t.status === "FINISHED") {
      return NextResponse.json({ error: "Torneio terminado" }, { status: 400 });
    }
    const participantIds = t.participants ? t.participants.split(",").filter(Boolean) : [];
    if (participantIds.includes(user.id)) {
      return NextResponse.json({ ok: true, alreadyRegistered: true });
    }
    if (participantIds.length >= t.maxPlayers) {
      return NextResponse.json({ error: "Torneio lotado" }, { status: 400 });
    }
    participantIds.push(user.id);
    await db.tournament.update({
      where: { id: tournamentId },
      data: { participants: participantIds.join(",") },
    });

    return NextResponse.json({ ok: true, participants: participantIds.length });
  } catch (err: any) {
    console.error("[api/tournaments POST] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
