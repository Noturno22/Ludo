import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    // Accepted friendships where I am either the requester or addressee
    const accepted = await db.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ requesterId: user.id }, { addresseeId: user.id }],
      },
    });

    // Resolve the "other" user in each friendship
    const friendIds = new Set<string>();
    for (const f of accepted) {
      const otherId = f.requesterId === user.id ? f.addresseeId : f.requesterId;
      friendIds.add(otherId);
    }
    const friendUsers = friendIds.size
      ? await db.user.findMany({
          where: { id: { in: Array.from(friendIds) } },
          select: {
            id: true,
            username: true,
            avatar: true,
            city: true,
            totalWins: true,
            isOnline: true,
          },
        })
      : [];

    // Pending requests where I am the addressee
    const pending = await db.friendship.findMany({
      where: { addresseeId: user.id, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    const pendingUserIds = pending.map((p) => p.requesterId);
    const pendingUsers = pendingUserIds.length
      ? await db.user.findMany({
          where: { id: { in: pendingUserIds } },
          select: { id: true, username: true, avatar: true, city: true },
        })
      : [];
    const pendingMap = new Map(pendingUsers.map((u) => [u.id, u]));

    // Suggested users (not friends, not pending, not me) — limited to 8
    const excludeIds = new Set<string>([user.id, ...friendIds, ...pendingUserIds]);
    const suggestedUsers = await db.user.findMany({
      where: { id: { notIn: Array.from(excludeIds) } },
      select: {
        id: true,
        username: true,
        avatar: true,
        city: true,
        totalWins: true,
        isOnline: true,
      },
      take: 8,
    });

    return NextResponse.json({
      friends: friendUsers.map((u) => ({
        id: u.id,
        username: u.username,
        avatar: u.avatar,
        online: !!u.isOnline,
        city: u.city,
        wins: u.totalWins,
      })),
      pending: pending
        .map((p) => {
          const u = pendingMap.get(p.requesterId);
          if (!u) return null;
          return {
            id: p.id,
            username: u.username,
            avatar: u.avatar,
            city: u.city,
          };
        })
        .filter(Boolean),
      suggested: suggestedUsers.map((u) => ({
        id: u.id,
        username: u.username,
        avatar: u.avatar,
        online: !!u.isOnline,
        city: u.city,
        wins: u.totalWins,
      })),
    });
  } catch (err: any) {
    console.error("[api/friends] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
