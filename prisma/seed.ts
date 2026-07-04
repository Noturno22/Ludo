import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

const AVATARS = ["🎲", "🎯", "🏆", "👑", "🦁", "🐯", "🦊", "🐺", "🦅", "🐉", "🎮", "👾"];
const CITIES = ["Luanda", "Benguela", "Huambo", "Lubango", "Cabinda", "Malanje", "Sumbe", "Namibe"];

function randomCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

async function main() {
  console.log("🌱 Seeding Não Te Irritas database...");

  // Create demo users
  const users = [];
  const demoUsers = [
    { username: "MestreLudo", email: "mestre@nti.com", country: "Angola", city: "Luanda", avatar: "👑" },
    { username: "RainhaDice", email: "rainha@nti.com", country: "Angola", city: "Benguela", avatar: "🦅" },
    { username: "TigreForte", email: "tigre@nti.com", country: "Angola", city: "Huambo", avatar: "🐯" },
    { username: "LeaoDourado", email: "leao@nti.com", country: "Angola", city: "Luanda", avatar: "🦁" },
    { username: "RapidoFox", email: "fox@nti.com", country: "Angola", city: "Lubango", avatar: "🦊" },
    { username: "LoboSolitario", email: "lobo@nti.com", country: "Angola", city: "Cabinda", avatar: "🐺" },
    { username: "DragaoFogo", email: "dragao@nti.com", country: "Angola", city: "Malanje", avatar: "🐉" },
    { username: "GameMaster", email: "game@nti.com", country: "Angola", city: "Sumbe", avatar: "🎮" },
    { username: "PixelQueen", email: "pixel@nti.com", country: "Angola", city: "Namibe", avatar: "👾" },
    { username: "DiceRoller", email: "dice@nti.com", country: "Angola", city: "Luanda", avatar: "🎲" },
  ];

  const passwordHash = await bcrypt.hash("demo1234", 10);

  for (const u of demoUsers) {
    const user = await db.user.create({
      data: {
        username: u.username,
        email: u.email,
        passwordHash,
        avatar: u.avatar,
        country: u.country,
        city: u.city,
        kycStatus: Math.random() > 0.4 ? "VERIFIED" : "PENDING",
        kycLevel: Math.random() > 0.4 ? 2 : 0,
        totalWins: Math.floor(Math.random() * 80) + 5,
        totalLosses: Math.floor(Math.random() * 40) + 2,
        totalEarnings: Math.floor(Math.random() * 500000) + 5000,
        isOnline: Math.random() > 0.5,
        wallet: {
          create: {
            balance: Math.floor(Math.random() * 100000) + 5000,
            totalDeposited: Math.floor(Math.random() * 200000),
          },
        },
        gameProfiles: {
          create: [
            { gameMode: "CLASSIC", rating: 1000 + Math.floor(Math.random() * 800), wins: Math.floor(Math.random() * 50), losses: Math.floor(Math.random() * 30), totalEarnings: Math.floor(Math.random() * 200000) },
            { gameMode: "TOURNAMENT", rating: 1000 + Math.floor(Math.random() * 600), wins: Math.floor(Math.random() * 20), losses: Math.floor(Math.random() * 15), totalEarnings: Math.floor(Math.random() * 100000) },
          ],
        },
      },
      include: { wallet: true },
    });
    users.push(user);
  }

  console.log(`✅ Created ${users.length} demo users`);

  // Create demo game rooms
  const roomTypes = ["CLASSIC", "TOURNAMENT", "QUICK", "PRIVATE"];
  const roomNames = [
    "Sala dos Campeões",
    "Torneio Dourado",
    "Quick Match Pro",
    "Sala Privada VIP",
    "Batalha Real",
    "Luanda Kings",
    "Dice Masters",
    "Noite de Glória",
  ];

  for (let i = 0; i < 8; i++) {
    const creator = users[i % users.length];
    const betAmount = [500, 1000, 2500, 5000, 10000][i % 5];
    const maxPlayers = 4;
    const status = i < 5 ? "WAITING" : i < 7 ? "PLAYING" : "FINISHED";

    const room = await db.gameRoom.create({
      data: {
        code: randomCode(),
        name: roomNames[i],
        type: roomTypes[i % roomTypes.length],
        betAmount,
        maxPlayers,
        status,
        creatorId: creator.id,
        isPrivate: i % 4 === 3,
        password: i % 4 === 3 ? "vip123" : null,
        region: creator.city,
        prizePool: betAmount * maxPlayers,
        startedAt: status === "PLAYING" || status === "FINISHED" ? new Date(Date.now() - 600000) : null,
        finishedAt: status === "FINISHED" ? new Date(Date.now() - 60000) : null,
        winnerId: status === "FINISHED" ? users[(i + 1) % users.length].id : null,
      },
    });

    // Add players to room
    const playerCount = status === "WAITING" ? (i % 3) + 1 : maxPlayers;
    const colors = ["red", "green", "yellow", "blue"];
    for (let p = 0; p < playerCount; p++) {
      const player = users[(i + p) % users.length];
      await db.roomPlayer.create({
        data: {
          roomId: room.id,
          userId: player.id,
          color: colors[p],
          isReady: status !== "WAITING" || p === 0,
          isHost: p === 0,
          position: status === "PLAYING" ? Math.floor(Math.random() * 52) : 0,
        },
      });
    }

    // Add some chat messages
    const sampleMessages = [
      "Vamos jogar! 🎲",
      "Boa sorte a todos!",
      "Quem vai ganhar hoje?",
      "Essa partida vai ser épica 🔥",
      "Já estou pronto!",
    ];
    for (let m = 0; m < 3; m++) {
      const msgUser = users[(i + m) % users.length];
      await db.chatMessage.create({
        data: {
          roomId: room.id,
          userId: msgUser.id,
          content: sampleMessages[m % sampleMessages.length],
          type: "USER",
        },
      });
    }
  }

  console.log("✅ Created 8 demo game rooms with players & chat");

  // Create live streams
  const streamTitles = [
    "🏆 Torneio dos Campeões - Final ao vivo!",
    "🔥 Estreamer Pro - Buscando o Top 1",
    "🎲 Sessão de Dice Mastery",
    "👑 Rainha dos Dados em ação",
  ];
  for (let i = 0; i < 4; i++) {
    const streamer = users[i];
    await db.liveStream.create({
      data: {
        title: streamTitles[i],
        streamerId: streamer.id,
        viewers: Math.floor(Math.random() * 2000) + 50,
        isLive: true,
        thumbnail: streamer.avatar,
        category: "LUDO",
        tags: ["Competitivo", "Apostas", "Torneio"].join(","),
      },
    });
  }
  console.log("✅ Created 4 live streams");

  // Notifications for first user
  const firstUser = users[0];
  const notifications = [
    { title: "Bem-vindo ao Não Te Irritas! 🎉", message: "Ganhas 25.000 Kz de bónus de boas-vindas.", type: "SUCCESS" },
    { title: "Torneio começou! 🏆", message: "O Torneio Dourado com prémio de 50.000 Kz começou.", type: "GAME" },
    { title: "Aposta ganha 💰", message: "Ganhaste 2.500 Kz na tua última aposta.", type: "BET" },
    { title: "Novo amigo online 🟢", message: "RainhaDice está online agora.", type: "SOCIAL" },
  ];
  for (const n of notifications) {
    await db.notification.create({
      data: { userId: firstUser.id, ...n, isRead: false },
    });
  }
  console.log("✅ Created notifications for demo user");

  // Transactions for first user
  if (firstUser.wallet) {
    const txTypes = ["DEPOSIT", "WITHDRAWAL", "BET_PLACEMENT", "BET_SETTLEMENT", "BONUS"];
    const methods = ["UNITEL", "AFRICELL", "BANK", "VISA", null];
    let balance = 25000;
    for (let i = 0; i < 8; i++) {
      const type = txTypes[i % txTypes.length];
      const amount = Math.floor(Math.random() * 10000) + 500;
      const before = balance;
      if (type === "DEPOSIT" || type === "BET_SETTLEMENT" || type === "BONUS") {
        balance += amount;
      } else {
        balance -= amount;
      }
      await db.transaction.create({
        data: {
          walletId: firstUser.wallet.id,
          userId: firstUser.id,
          type,
          amount,
          balanceBefore: before,
          balanceAfter: balance,
          method: methods[i % methods.length],
          reference: `TX${Date.now()}${i}`,
          status: "COMPLETED",
        },
      });
    }
    // Sync wallet balance
    await db.wallet.update({
      where: { id: firstUser.wallet.id },
      data: { balance },
    });
  }
  console.log("✅ Created transactions for demo user");

  console.log("🌱 Seed completed successfully!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Demo login: mestre@nti.com / demo1234");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
