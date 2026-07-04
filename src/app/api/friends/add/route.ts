import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const username = String(body.username || "").trim();
    if (!username) {
      return NextResponse.json({ error: "Nome de utilizador obrigatório" }, { status: 400 });
    }

    const target = await db.user.findUnique({ where: { username } });
    if (!target) {
      return NextResponse.json({ error: "Utilizador não encontrado" }, { status: 404 });
    }
    if (target.id === user.id) {
      return NextResponse.json({ error: "Não podes adicionar-te a ti mesmo" }, { status: 400 });
    }

    // Already exists?
    const existing = await db.friendship.findFirst({
      where: {
        OR: [
          { requesterId: user.id, addresseeId: target.id },
          { requesterId: target.id, addresseeId: user.id },
        ],
      },
    });
    if (existing) {
      return NextResponse.json({
        ok: true,
        alreadyExists: true,
        status: existing.status,
      });
    }

    const friendship = await db.friendship.create({
      data: { requesterId: user.id, addresseeId: target.id, status: "PENDING" },
    });

    return NextResponse.json({ ok: true, friendship });
  } catch (err: any) {
    console.error("[api/friends/add] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
