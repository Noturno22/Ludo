/**
 * Seed Friendship rows for the demo user (mestre@nti.com):
 * 6 accepted friendships + 2 pending requests addressed to the demo user.
 *
 * Run with: `bun run prisma/seed-friends.ts`
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function ensureUser(username: string, avatar: string, city: string) {
  const email = `${username.toLowerCase()}@nti.com`;
  const existing = await db.user.findUnique({ where: { username } });
  if (existing) return existing;
  return db.user.create({
    data: {
      email,
      username,
      avatar,
      city,
      country: "Angola",
      passwordHash: "$2a$10$placeholderhashplaceholderhashplaceholderhashplaceholderhash",
      isOnline: Math.random() > 0.5,
      totalWins: Math.floor(Math.random() * 200) + 5,
      totalLosses: Math.floor(Math.random() * 100) + 5,
      totalEarnings: Math.floor(Math.random() * 200000),
    },
  });
}

async function main() {
  const me = await db.user.findUnique({ where: { email: "mestre@nti.com" } });
  if (!me) {
    console.error("Demo user mestre@nti.com not found. Aborting.");
    process.exit(1);
  }

  // Wipe existing friendship rows involving me for clean idempotency
  await db.friendship.deleteMany({
    where: { OR: [{ requesterId: me.id }, { addresseeId: me.id }] },
  });

  const acceptedSpec = [
    { username: "AnabelaP",  avatar: "🦊", city: "Luanda" },
    { username: "xandao",    avatar: "🐉", city: "Viana" },
    { username: "DonaMarta", avatar: "👑", city: "Benguela" },
    { username: "kikuxo",    avatar: "🎲", city: "Lobito" },
    { username: "tobias",    avatar: "🦁", city: "Huambo" },
    { username: "zefera",    avatar: "🦅", city: "Luanda" },
  ];
  const pendingSpec = [
    { username: "lu_bnf",   avatar: "🐯", city: "Luanda" },
    { username: "mc_vivo",  avatar: "🎤", city: "Cabinda" },
  ];

  for (const spec of acceptedSpec) {
    const u = await ensureUser(spec.username, spec.avatar, spec.city);
    await db.friendship.create({
      data: { requesterId: me.id, addresseeId: u.id, status: "ACCEPTED", acceptedAt: new Date() },
    });
  }
  for (const spec of pendingSpec) {
    const u = await ensureUser(spec.username, spec.avatar, spec.city);
    await db.friendship.create({
      data: { requesterId: u.id, addresseeId: me.id, status: "PENDING" },
    });
  }

  console.log(`✓ Seeded ${acceptedSpec.length} accepted + ${pendingSpec.length} pending friendships for ${me.username}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
