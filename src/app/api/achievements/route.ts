import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/**
 * Achievement definitions — code, target, tier, and a mock progress
 * generator that combines real user stats (totalWins/totalEarnings)
 * with light-weight mock counters (dice sixes, captures, streaks)
 * so the demo feels alive without requiring per-roll audit data.
 */
interface AchDef {
  code: string;
  tier: string;
  target: number;
  progress: (u: { totalWins: number; totalLosses: number; totalEarnings: number }) => number;
}

const ACHIEVEMENT_DEFS: AchDef[] = [
  { code: "FIRST_WIN",     tier: "BRONZE",  target: 1,        progress: (u) => (u.totalWins > 0 ? 1 : 0) },
  { code: "HUNDRED_GAMES", tier: "SILVER",  target: 100,      progress: (u) => u.totalWins + u.totalLosses },
  { code: "DICE_MASTER",   tier: "SILVER",  target: 10,       progress: () => 4 },
  { code: "CAPTURE_KING",  tier: "GOLD",    target: 50,       progress: () => 38 },
  { code: "MILLIONAIRE",   tier: "DIAMOND", target: 1_000_000, progress: (u) => Math.round(u.totalEarnings) },
  { code: "UNDEFEATED",    tier: "GOLD",    target: 10,       progress: () => 6 },
  { code: "SOCIAL",        tier: "BRONZE",  target: 100,      progress: () => 100 },
  { code: "STREAMER",      tier: "SILVER",  target: 1,        progress: () => 0 },
];

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    // Fetch existing rows for the user
    const existing = await db.achievement.findMany({ where: { userId: user.id } });
    const existingMap = new Map(existing.map((a) => [a.code, a]));

    // Auto-create / update each achievement based on user stats
    const ops: Promise<unknown>[] = [];
    for (const def of ACHIEVEMENT_DEFS) {
      const current = existingMap.get(def.code);
      const newProgress = def.progress(user);
      const shouldUnlock = !current?.unlocked && newProgress >= def.target;

      if (!current) {
        ops.push(
          db.achievement.create({
            data: {
              userId: user.id,
              code: def.code,
              tier: def.tier,
              target: def.target,
              progress: newProgress,
              unlocked: newProgress >= def.target,
              unlockedAt: newProgress >= def.target ? new Date() : null,
            },
          }),
        );
      } else if (current.progress !== newProgress || (shouldUnlock && !current.unlocked)) {
        ops.push(
          db.achievement.update({
            where: { id: current.id },
            data: {
              progress: Math.max(current.progress, newProgress),
              unlocked: current.unlocked || shouldUnlock,
              unlockedAt: current.unlocked ? current.unlockedAt : shouldUnlock ? new Date() : null,
            },
          }),
        );
      }
    }
    if (ops.length > 0) await Promise.all(ops);

    // Re-fetch and return sorted in definition order
    const rows = await db.achievement.findMany({ where: { userId: user.id } });
    const rowMap = new Map(rows.map((r) => [r.code, r]));
    const ordered = ACHIEVEMENT_DEFS.map((d) => rowMap.get(d.code)).filter(Boolean);

    return NextResponse.json({ achievements: ordered });
  } catch (err: any) {
    console.error("[api/achievements] error", err);
    return NextResponse.json({ error: err.message || "INTERNAL" }, { status: 500 });
  }
}
