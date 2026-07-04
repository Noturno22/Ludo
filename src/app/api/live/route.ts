import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const streams = await db.liveStream.findMany({
    where: { isLive: true },
    orderBy: { viewers: "desc" },
    take: 20,
    include: { streamer: { select: { id: true, username: true, avatar: true, city: true } } },
  });
  return NextResponse.json({
    streams: streams.map((s) => ({
      id: s.id,
      title: s.title,
      streamerId: s.streamerId,
      streamerUsername: s.streamer.username,
      streamerAvatar: s.streamer.avatar,
      streamerCity: s.streamer.city,
      viewers: s.viewers,
      isLive: s.isLive,
      thumbnail: s.thumbnail,
      category: s.category,
      tags: s.tags,
      createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
    })),
  });
}
