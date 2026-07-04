import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const limit = Math.min(20, Number(url.searchParams.get("limit") || 20));

    // Build a list of friend ids so we can flag friendship status.
    const friendships = await db.friendship.findMany({
      where: {
        OR: [{ requesterId: user.id }, { addresseeId: user.id }],
      },
      select: {
        requesterId: true,
        addresseeId: true,
        status: true,
      },
    });
    const friendMap = new Map<string, string>();
    for (const f of friendships) {
      const other = f.requesterId === user.id ? f.addresseeId : f.requesterId;
      friendMap.set(other, f.status);
    }

    let users: Awaited<ReturnType<typeof db.user.findMany>>;

    if (q) {
      users = await db.user.findMany({
        where: {
          AND: [
            { id: { not: user.id } },
            {
              OR: [
                { username: { contains: q } },
                { email: { contains: q } },
                { city: { contains: q } },
              ],
            },
          ],
        },
        take: limit,
        orderBy: { totalEarnings: "desc" },
      });
    } else {
      // No query → return ~20 "random" users (highest online/earnings mix).
      // SQLite doesn't have native random(); use a deterministic-ish spread
      // ordered by isOnline + totalWins.
      users = await db.user.findMany({
        where: { id: { not: user.id } },
        take: limit,
        orderBy: [{ isOnline: "desc" }, { totalWins: "desc" }],
      });
      // Shuffle the result a little so the list feels fresh.
      for (let i = users.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [users[i], users[j]] = [users[j], users[i]];
      }
    }

    const result = users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      avatar: u.avatar,
      city: u.city,
      country: u.country,
      totalWins: u.totalWins,
      totalLosses: u.totalLosses,
      isOnline: u.isOnline,
      friendStatus: friendMap.get(u.id) || null, // null | "ACCEPTED" | "PENDING"
    }));

    return NextResponse.json({ users: result, count: result.length });
  } catch (err: any) {
    console.error("[api/users/search] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
