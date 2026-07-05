/**
 * Seed Tournament table with 6 tournaments.
 * Run with: `bun run prisma/seed-tournaments.ts`
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  await db.tournament.deleteMany({});

  const now = Date.now();
  const HOUR = 3600 * 1000;
  const DAY = 24 * HOUR;

  const tournaments = [
    {
      name: "Torneio Dourado",
      description: "O torneio mensal mais quente de Angola. Apenas para os melhores.",
      prizePool: 500_000,
      entryFee: 5_000,
      maxPlayers: 64,
      status: "UPCOMING",
      startsAt: new Date(now + 6 * HOUR),
      participants: 47,
    },
    {
      name: "Copa Luanda",
      description: "Campeonato provincial de Luanda. Prova a tua cor na capital.",
      prizePool: 250_000,
      entryFee: 2_500,
      maxPlayers: 32,
      status: "ACTIVE",
      startsAt: new Date(now - 1 * HOUR),
      participants: 32,
    },
    {
      name: "Liga Nacional",
      description: "A grande liga nacional. Só os campeões regionais passam à final.",
      prizePool: 1_000_000,
      entryFee: 10_000,
      maxPlayers: 64,
      status: "UPCOMING",
      startsAt: new Date(now + 2 * DAY),
      participants: 18,
    },
    {
      name: "Desafio Benguela",
      description: "O clássico do sul. Tradição, rivalidade e prémios.",
      prizePool: 150_000,
      entryFee: 1_500,
      maxPlayers: 64,
      status: "FINISHED",
      startsAt: new Date(now - 7 * DAY),
      participants: 64,
    },
    {
      name: "Torneio Relâmpago",
      description: "15 minutos de inscrição, partidas rápidas, prémio imediato.",
      prizePool: 80_000,
      entryFee: 800,
      maxPlayers: 16,
      status: "UPCOMING",
      startsAt: new Date(now + 0.25 * HOUR),
      participants: 12,
    },
    {
      name: "Copa dos Campeões",
      description: "Apenas vencedores de torneios anteriores podem participar.",
      prizePool: 750_000,
      entryFee: 7_500,
      maxPlayers: 32,
      status: "UPCOMING",
      startsAt: new Date(now + 5 * DAY),
      participants: 24,
    },
  ];

  for (const t of tournaments) {
    // Pre-fill participants with fake IDs to make the counts visible
    const fakeIds = Array.from(
      { length: t.participants },
      (_, i) => `seed-player-${t.name}-${i}`,
    );
    await db.tournament.create({
      data: {
        name: t.name,
        description: t.description,
        prizePool: t.prizePool,
        entryFee: t.entryFee,
        maxPlayers: t.maxPlayers,
        status: t.status,
        startsAt: t.startsAt,
        participants: fakeIds.join(","),
      },
    });
  }

  console.log(`✓ Seeded ${tournaments.length} tournaments`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
