import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const history = await db.gameHistory.findMany({
      where: { userId: user.id },
      orderBy: { playedAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ history });
  } catch (err: any) {
    console.error("[api/history] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
