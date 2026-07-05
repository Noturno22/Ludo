import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { amount, method, phone } = await req.json();
  const amt = Number(amount);
  if (!amt || amt <= 0) return NextResponse.json({ error: "Valor inválido" }, { status: 400 });

  const wallet = await db.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) return NextResponse.json({ error: "Carteira não encontrada" }, { status: 404 });
  const available = wallet.balance - wallet.lockedBalance;
  if (amt > available) return NextResponse.json({ error: "Saldo insuficiente" }, { status: 400 });

  // KYC required for withdrawals > 5000
  if (amt > 5000 && user.kycStatus !== "VERIFIED") {
    return NextResponse.json({ error: "Verificação KYC necessária para levantamentos acima de 5.000 Kz" }, { status: 403 });
  }

  const before = wallet.balance;
  const after = before - amt;

  const [updatedWallet, tx] = await db.$transaction([
    db.wallet.update({
      where: { id: wallet.id },
      data: { balance: after, totalWithdrawn: { increment: amt } },
    }),
    db.transaction.create({
      data: {
        walletId: wallet.id,
        userId: user.id,
        type: "WITHDRAWAL",
        amount: amt,
        balanceBefore: before,
        balanceAfter: after,
        method: method || "UNITEL",
        reference: `WD${Date.now()}`,
        status: "COMPLETED",
      },
    }),
  ]);

  await db.notification.create({
    data: {
      userId: user.id,
      title: "Levantamento processado 💸",
      message: `Levantaste ${amt.toLocaleString("pt-AO")} Kz via ${method || "UNITEL"}. Novo saldo: ${after.toLocaleString("pt-AO")} Kz`,
      type: "INFO",
      metadata: JSON.stringify({ txId: tx.id }),
    },
  });

  return NextResponse.json({
    balance: updatedWallet.balance,
    transaction: {
      id: tx.id,
      type: tx.type,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      method: tx.method,
      createdAt: tx.createdAt instanceof Date ? tx.createdAt.toISOString() : String(tx.createdAt),
    },
  });
}
