import { prisma } from "@/lib/prisma";
import { generateAccountNumber } from "@/lib/account";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const CreateSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  mobile: z.string().min(8),
  image: z.string().url().optional(),
});

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const accounts = await prisma.account.findMany({
    include: {
      user: {
        select: { id: true, name: true, email: true, mobile: true, role: true, image: true, address: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  await logEvent({ log: `Admin listed ${accounts.length} accounts`, userId: session.user.id, type: 2 });
  return NextResponse.json({ accounts });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  try {
    const body = await req.json();
    const data = CreateSchema.parse(body);

    const exists = await prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { mobile: data.mobile }] },
      select: { id: true },
    });
    if (exists) {
      await logEvent({ log: "Admin create conflict: email/mobile exists", haveError: true, userId: session.user.id, type: 2 });
      return NextResponse.json({ error: "Email or mobile already registered" }, { status: 409 });
    }

    const accountNumber = generateAccountNumber();
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        mobile: data.mobile,
        passwordHash: "", // admin-created; user should set password via separate flow
        role: "USER",
        image: data.image,
        account: {
          create: {
            accountNumber,
            status: "ACTIVE",
            balance: "0",
          },
        },
      },
      include: { account: true },
    });

    await logEvent({ log: `Admin created account: ${user.account?.id}`, userId: session.user.id, type: 2 });
    return NextResponse.json({ message: "Account created", userId: user.id, accountNumber }, { status: 201 });
  } catch (err: any) {
    await logEvent({ log: `Admin create failed: ${err?.message ?? "unknown"}`, haveError: true, userId: session?.user.id, type: 2 });
    return NextResponse.json({ error: "Create failed" }, { status: 400 });
  }
}