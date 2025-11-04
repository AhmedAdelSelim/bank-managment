import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { account: true },
  });
  const accountId = user?.account?.id;
  if (!accountId) return NextResponse.json({ error: "Account not found" }, { status: 404 });

  const [balance, transactions] = await Promise.all([
    prisma.account.findUnique({ where: { id: accountId }, select: { balance: true } }),
    prisma.tx.findMany({
      where: { accountId },
      orderBy: { id: "desc" },
      take: 50,
    }),
  ]);

  await logEvent({ log: "User fetched transactions", userId: session.user.id, type: 2 });
  return NextResponse.json({
    balance: balance?.balance?.toNumber() ?? 0,
    transactions,
  });
}