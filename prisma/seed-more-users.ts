import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Seeding 15 additional demo accounts...");
  const passwordHash = await bcrypt.hash("demo1234", 10);

  const newUsers = [
    { username: "PanteraNegra", email: "pantera@nti.com", city: "Luanda", avatar: "🐆" },
    { username: "AguiaReal", email: "aguia@nti.com", city: "Huambo", avatar: "🦅" },
    { username: "TubaraoBranco", email: "tubarao@nti.com", city: "Namibe", avatar: "🦈" },
    { username: "CobraKai", email: "cobra@nti.com", city: "Cabinda", avatar: "🐍" },
    { username: "ElefanteSagaz", email: "elefante@nti.com", city: "Malanje", avatar: "🐘" },
    { username: "FenixLendaria", email: "fenix@nti.com", city: "Lubango", avatar: "🔥" },
    { username: "GuerreiroZ", email: "guerreiro@nti.com", city: "Benguela", avatar: "⚔️" },
    { username: "MagoMerlin", email: "mago@nti.com", city: "Sumbe", avatar: "🧙" },
    { username: "NinjaSilencioso", email: "ninja@nti.com", city: "Luanda", avatar: "🥷" },
    { username: "PirataNegro", email: "pirata@nti.com", city: "Namibe", avatar: "🏴‍☠️" },
    { username: "RainhaDeGelo", email: "gelo@nti.com", city: "Huambo", avatar: "❄️" },
    { username: "TrovaoVermelho", email: "trovao@nti.com", city: "Malanje", avatar: "⚡" },
    { username: "UnicornioMagico", email: "unicornio@nti.com", city: "Lubango", avatar: "🦄" },
    { username: "VampiroNoturno", email: "vampiro@nti.com", city: "Cabinda", avatar: "🦇" },
    { username: "ZebraVeloz", email: "zebra@nti.com", city: "Benguela", avatar: "🦓" },
  ];

  let created = 0;
  for (const u of newUsers) {
    const existing = await db.user.findUnique({ where: { email: u.email } });
    if (existing) {
      console.log(`  ⏭️  ${u.username} already exists`);
      continue;
    }
    const wins = Math.floor(Math.random() * 120) + 10;
    const losses = Math.floor(Math.random() * 60) + 5;
    const earnings = Math.floor(Math.random() * 800000) + 10000;
    const balance = Math.floor(Math.random() * 150000) + 5000;

    await db.user.create({
      data: {
        username: u.username,
        email: u.email,
        passwordHash,
        avatar: u.avatar,
        country: "Angola",
        city: u.city,
        kycStatus: Math.random() > 0.3 ? "VERIFIED" : "PENDING",
        kycLevel: Math.random() > 0.3 ? 2 : 0,
        totalWins: wins,
        totalLosses: losses,
        totalEarnings: earnings,
        isOnline: Math.random() > 0.6,
        wallet: {
          create: {
            balance,
            totalDeposited: Math.floor(Math.random() * 300000),
          },
        },
        gameProfiles: {
          create: [
            { gameMode: "CLASSIC", rating: 1000 + Math.floor(Math.random() * 1000), wins: Math.floor(wins * 0.6), losses: Math.floor(losses * 0.6), totalEarnings: Math.floor(earnings * 0.6) },
            { gameMode: "TOURNAMENT", rating: 1000 + Math.floor(Math.random() * 800), wins: Math.floor(wins * 0.3), losses: Math.floor(losses * 0.3), totalEarnings: Math.floor(earnings * 0.3) },
          ],
        },
      },
    });
    created++;
    console.log(`  ✅ ${u.username} created`);
  }

  // Friendships with MestreLudo
  const mestre = await db.user.findUnique({ where: { email: "mestre@nti.com" } });
  if (mestre) {
    for (const u of newUsers.slice(0, 8)) {
      const friend = await db.user.findUnique({ where: { email: u.email } });
      if (friend) {
        try {
          await db.friendship.create({
            data: {
              requesterId: mestre.id,
              addresseeId: friend.id,
              status: Math.random() > 0.3 ? "ACCEPTED" : "PENDING",
              acceptedAt: Math.random() > 0.3 ? new Date() : null,
            },
          });
        } catch {}
      }
    }
  }

  console.log(`\n✅ Created ${created} new demo accounts (total now ~25)`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("All demo accounts use password: demo1234");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await db.$disconnect(); });
