/**
 * Seed GameHistory for the demo user (mestre@nti.com).
 * Inserts 10–15 entries with varied results / amounts / dates.
 *
 * Run with: `bun run prisma/seed-history.ts`
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const user = await db.user.findUnique({ where: { email: "mestre@nti.com" } });
  if (!user) {
    console.error("Demo user mestre@nti.com not found. Aborting.");
    process.exit(1);
  }

  // Clear old seed entries for clean idempotency
  await db.gameHistory.deleteMany({ where: { userId: user.id } });

  const opponents = [
    { name: "xandao",    avatar: "🐉" },
    { name: "kikuxo",    avatar: "🎲" },
    { name: "AnabelaP",  avatar: "🦊" },
    { name: "tobias",    avatar: "🦁" },
    { name: "zefera",    avatar: "🦅" },
    { name: "DonaMarta", avatar: "👑" },
    { name: "lu_bnf",    avatar: "🐯" },
    { name: "mc_vivo",   avatar: "🎤" },
    { name: "nany_q",    avatar: "🦋" },
    { name: "bruninh0",  avatar: "🚀" },
  ];

  const now = Date.now();
  const entries = [
    { daysAgo: 0,  hoursAgo: 0.5, opp: 0, result: "WIN",  amount: 2000,  durationSec: 480,  room: "Sala K9X82Z" },
    { daysAgo: 0,  hoursAgo: 2,   opp: 1, result: "WIN",  amount: 1500,  durationSec: 360,  room: "Sala RPQ7L1" },
    { daysAgo: 1,  hoursAgo: 3,   opp: 2, result: "LOSS", amount: -5000, durationSec: 840,  room: "Torneio Dourado" },
    { daysAgo: 1,  hoursAgo: 5,   opp: 3, result: "WIN",  amount: 1000,  durationSec: 300,  room: "Sala 4M9XPL" },
    { daysAgo: 1,  hoursAgo: 8,   opp: 4, result: "LOSS", amount: -800,  durationSec: 240,  room: "Sala 8Z2VBN" },
    { daysAgo: 2,  hoursAgo: 2,   opp: 5, result: "WIN",  amount: 12000, durationSec: 1080, room: "Copa Luanda" },
    { daysAgo: 3,  hoursAgo: 6,   opp: 6, result: "WIN",  amount: 2500,  durationSec: 540,  room: "Sala T5R2EW" },
    { daysAgo: 4,  hoursAgo: 7,   opp: 7, result: "LOSS", amount: -1200, durationSec: 420,  room: "Sala Q8W1ER" },
    { daysAgo: 5,  hoursAgo: 9,   opp: 8, result: "WIN",  amount: 3000,  durationSec: 660,  room: "Sala Y3U9IO" },
    { daysAgo: 6,  hoursAgo: 2,   opp: 9, result: "LOSS", amount: -500,  durationSec: 180,  room: "Sala J4H6KP" },
    { daysAgo: 7,  hoursAgo: 4,   opp: 0, result: "WIN",  amount: 4000,  durationSec: 720,  room: "Sala Z1X2C3" },
    { daysAgo: 8,  hoursAgo: 8,   opp: 1, result: "LOSS", amount: -2000, durationSec: 540,  room: "Sala P9L0OK" },
    { daysAgo: 10, hoursAgo: 6,   opp: 2, result: "WIN",  amount: 5500,  durationSec: 900,  room: "Liga Nacional" },
    { daysAgo: 12, hoursAgo: 3,   opp: 5, result: "WIN",  amount: 8000,  durationSec: 1020, room: "Desafio Benguela" },
  ];

  for (const e of entries) {
    const opp = opponents[e.opp];
    const playedAt = new Date(now - e.daysAgo * 24 * 3600 * 1000 - e.hoursAgo * 3600 * 1000);
    await db.gameHistory.create({
      data: {
        userId: user.id,
        roomName: e.room,
        opponent: opp.name,
        result: e.result,
        amount: e.amount,
        durationSec: e.durationSec,
        playedAt,
      },
    });
  }

  console.log(`✓ Seeded ${entries.length} GameHistory entries for ${user.username}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
