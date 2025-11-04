import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const UpdateSchema = z.object({
  name: z.string().min(2).optional(),
  image: z.string().url().optional(),
  address: z.string().min(4).optional(),
});

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { account: true },
  });

  await logEvent({ log: "User fetched profile", userId: session.user.id, type: 2 });
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  try {
    const body = await req.json();
    const data = UpdateSchema.parse(body);

    // Email, mobile, and accountNumber are immutable for users
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: data.name,
        image: data.image,
        address: data.address,
      },
      include: { account: true },
    });

    await logEvent({ log: "User updated profile", userId: session.user.id, type: 2 });
    return NextResponse.json({ user });
  } catch (err: any) {
    await logEvent({ log: `User update failed: ${err?.message ?? "unknown"}`, haveError: true, userId: session.user.id, type: 2 });
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}