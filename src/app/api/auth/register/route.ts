import { prisma } from "@/lib/prisma";
import { generateAccountNumber } from "@/lib/account";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";

const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  mobile: z.string().min(8),
  password: z.string().min(6),
  image: z.string().url().optional(),
});

export async function POST(req: Request) {
  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const data = RegisterSchema.parse(body);

    const exists = await prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { mobile: data.mobile }] },
      select: { id: true },
    });
    if (exists) {
      await logEvent({ log: "Register conflict: email/mobile exists", haveError: true, userId: null, type: 2 });
      return NextResponse.json({ error: "Email or mobile already registered" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const accountNumber = generateAccountNumber();

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        mobile: data.mobile,
        passwordHash,
        role: "USER",
        image: data.image,
        account: {
          create: {
            accountNumber,
            status: "INACTIVE",
            balance: "0",
          },
        },
      },
      include: { account: true },
    });

    await logEvent({ log: `User registered: ${user.id}`, userId: user.id, type: 2 });

    return NextResponse.json(
      { message: "Registered. Account pending activation.", userId: user.id, accountNumber: user.account?.accountNumber },
      { status: 201 }
    );
  } catch (err: any) {
    await logEvent({ log: `Register failed: ${err?.message ?? "unknown"}`, haveError: true, userId: null, type: 2 });
    return NextResponse.json({ error: "Registration failed" }, { status: 400 });
  }
}