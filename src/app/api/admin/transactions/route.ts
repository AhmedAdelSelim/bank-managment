import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Prisma } from "@prisma/client";

const TxSchema = z.object({
  accountNumber: z.string().min(4),
  type: z.enum(["CREDIT", "DEBIT"]),
  amount: z.number().positive(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  try {
    const body = await req.json();
    const data = TxSchema.parse(body);

    const account = await prisma.account.findUnique({
      where: { accountNumber: data.accountNumber },
    });
    if (!account) {
      await logEvent({ log: "Transaction failed: account not found", haveError: true, userId: session.user.id, type: 2 });
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    if (data.type === "DEBIT") {
      const insufficient = account.balance.toNumber() < data.amount;
      if (insufficient) {
        await logEvent({ log: "Debit rejected: insufficient funds", haveError: true, userId: session.user.id, type: 2 });
        return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
      }
    }

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.account.update({
        where: { id: account.id },
        data:
          data.type === "CREDIT"
            ? { balance: account.balance.plus(data.amount) }
            : { balance: account.balance.minus(data.amount) },
      });

      const txRow = await tx.tx.create({
        data: {
          type: data.type,
          amount: data.amount,
          accountId: account.id,
          createdByUserId: session.user.id,
        },
      });

      return { updated, txRow };
    });

    await logEvent({ log: `Admin ${data.type} ${data.amount} on ${data.accountNumber}`, userId: session.user.id, type: 2 });
    return NextResponse.json({ message: "Transaction successful", balance: result.updated.balance.toNumber() }, { status: 201 });
  } catch (err: any) {
    await logEvent({ log: `Transaction failed: ${err?.message ?? "unknown"}`, haveError: true, userId: session?.user.id, type: 2 });
    return NextResponse.json({ error: "Transaction failed" }, { status: 400 });
  }
}