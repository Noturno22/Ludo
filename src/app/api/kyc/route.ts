import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { action } = await req.json();

  if (action === "submit") {
    await db.user.update({
      where: { id: user.id },
      data: { kycStatus: "SUBMITTED" },
    });
    // Auto-approve after submission (demo)
    await db.user.update({
      where: { id: user.id },
      data: { kycStatus: "VERIFIED", kycLevel: 2 },
    });
    await db.notification.create({
      data: {
        userId: user.id,
        title: "KYC Verificado ✅",
        message: "A tua identidade foi verificada. Já podes levantar montantes superiores a 5.000 Kz.",
        type: "SUCCESS",
      },
    });
    return NextResponse.json({ kycStatus: "VERIFIED", kycLevel: 2 });
  }
  return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
}
