import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword, setSessionCookie, toSafeUser, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// POST /api/auth/register
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, username, password, avatar } = body;

    if (!email || !username || !password) {
      return NextResponse.json({ error: "Email, usuário e senha são obrigatórios" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Senha deve ter no mínimo 6 caracteres" }, { status: 400 });
    }

    const existing = await db.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      return NextResponse.json({ error: "Email ou usuário já existe" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await db.user.create({
      data: {
        email,
        username,
        passwordHash,
        avatar: avatar || "🎲",
        country: "Angola",
        city: "Luanda",
        kycStatus: "PENDING",
        kycLevel: 0,
        wallet: {
          create: {
            balance: 25000,
            totalDeposited: 0,
          },
        },
        gameProfiles: {
          create: [
            { gameMode: "CLASSIC", rating: 1000 },
            { gameMode: "TOURNAMENT", rating: 1000 },
            { gameMode: "QUICK", rating: 1000 },
          ],
        },
      },
      include: { wallet: true },
    });

    if (user.wallet) {
      await db.transaction.create({
        data: {
          walletId: user.wallet.id,
          userId: user.id,
          type: "BONUS",
          amount: 25000,
          balanceBefore: 0,
          balanceAfter: 25000,
          method: null,
          reference: "WELCOME_BONUS",
          status: "COMPLETED",
        },
      });
      await db.notification.create({
        data: {
          userId: user.id,
          title: "Bem-vindo ao Não Te Irritas! 🎉",
          message: "Recebeste 25.000 Kz de bónus de boas-vindas. Boa sorte nas mesas!",
          type: "SUCCESS",
        },
      });
    }

    await setSessionCookie(user.id);
    return NextResponse.json({ user: toSafeUser(user) });
  } catch (e: any) {
    console.error("Register error:", e);
    return NextResponse.json({ error: e.message || "Erro ao registar" }, { status: 500 });
  }
}

// GET /api/auth/me
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });
  return NextResponse.json({ user });
}
