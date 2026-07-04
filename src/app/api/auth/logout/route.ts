import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await db.user.update({ where: { id: user.id }, data: { isOnline: false, lastActiveAt: new Date() } }).catch(() => {});
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
