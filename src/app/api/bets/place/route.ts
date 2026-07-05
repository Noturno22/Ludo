import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { roomId, selection, stake, odds } = await req.json();
  const amt = Number(stake);
  if (!amt || amt <= 0) return NextResponse.json({ error: "Aposta inválida" }, { status: 400 });

  const wallet = await db.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) return NextResponse.json({ error: "Carteira não encontrada" }, { status: 404 });
  if (wallet.balance - wallet.lockedBalance < amt) {
    return NextResponse.json({ error: "Saldo insuficiente" }, { status: 400 });
  }

  const o = Number(odds) || 1.5;
  const potentialWin = amt * o;

  const bet = await db.bet.create({
    data: {
      userId: user.id,
      roomId: roomId || null,
      selection,
      odds: o,
      stake: amt,
      potentialWin,
      status: "PENDING",
    },
  });

  const before = wallet.balance;
  const after = before - amt;
  await db.wallet.update({
    where: { id: wallet.id },
    data: { balance: after, lockedBalance: { increment: amt } },
  });
  await db.transaction.create({
    data: {
      walletId: wallet.id,
      userId: user.id,
      type: "BET_PLACEMENT",
      amount: amt,
      balanceBefore: before,
      balanceAfter: after,
      method: null,
      reference: `BET${bet.id.slice(0, 8)}`,
      status: "COMPLETED",
      metadata: JSON.stringify({ betId: bet.id }),
    },
  });

  return NextResponse.json({
    bet: {
      id: bet.id,
      selection: bet.selection,
      odds: bet.odds,
      stake: bet.stake,
      potentialWin: bet.potentialWin,
      status: bet.status,
      createdAt: bet.createdAt instanceof Date ? bet.createdAt.toISOString() : String(bet.createdAt),
    },
    balance: after,
  });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const bets = await db.bet.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({
    bets: bets.map((b) => ({
      id: b.id,
      roomId: b.roomId,
      selection: b.selection,
      odds: b.odds,
      stake: b.stake,
      potentialWin: b.potentialWin,
      actualWin: b.actualWin,
      status: b.status,
      settledAt: b.settledAt ? (b.settledAt instanceof Date ? b.settledAt.toISOString() : String(b.settledAt)) : null,
      createdAt: b.createdAt instanceof Date ? b.createdAt.toISOString() : String(b.createdAt),
    })),
  });
}
