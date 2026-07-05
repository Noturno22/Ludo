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
    const friendshipId = String(body.friendshipId || "");
    const action = String(body.action || "").toLowerCase();

    if (!friendshipId || (action !== "accept" && action !== "reject")) {
      return NextResponse.json({ error: "Parâmetros inválidos" }, { status: 400 });
    }

    const f = await db.friendship.findUnique({ where: { id: friendshipId } });
    if (!f || f.addresseeId !== user.id) {
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 });
    }

    if (action === "accept") {
      await db.friendship.update({
        where: { id: friendshipId },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
      });
      return NextResponse.json({ ok: true, status: "ACCEPTED" });
    } else {
      await db.friendship.update({
        where: { id: friendshipId },
        data: { status: "REJECTED" },
      });
      return NextResponse.json({ ok: true, status: "REJECTED" });
    }
  } catch (err: any) {
    console.error("[api/friends/respond] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
