import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ accountNumber: string }> }
) {
  const resolvedParams = await params;
  const accountNumber = resolvedParams.accountNumber;

  const session = await getServerSession(authOptions);
  if (session?.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  try {
    const account = await prisma.account.findUnique({ where: { accountNumber } });
    if (!account) {
      await logEvent({ log: `Admin delete account not found: ${accountNumber}`, haveError: true, userId: session.user.id, type: 2 });
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.tx.deleteMany({ where: { accountId: account.id } });
      await tx.account.delete({ where: { id: account.id } });
    });

    await logEvent({ log: `Admin deleted account ${accountNumber}`, userId: session.user.id, type: 2 });
    return NextResponse.json({ message: "Account deleted" });
  } catch (err: any) {
    await logEvent({ log: `Admin delete account failed: ${err?.message ?? "unknown"}`, haveError: true, userId: session.user.id, type: 2 });
    return NextResponse.json({ error: "Delete failed" }, { status: 400 });
  }
}