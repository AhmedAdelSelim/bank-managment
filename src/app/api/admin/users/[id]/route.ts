import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { Prisma } from "@prisma/client";

const UpdateSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  mobile: z.string().min(8).optional(),
  image: z.string().url().optional(),
  address: z.string().min(4).optional(),
  role: z.enum(["ADMIN", "USER"]).optional(),
  accountStatus: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  try {
    const body = await req.json();
    const data = UpdateSchema.parse(body);

    if (data.email) {
      const emailTaken = await prisma.user.findFirst({
        where: { email: data.email, NOT: { id } },
        select: { id: true },
      });
      if (emailTaken) {
        return NextResponse.json({ error: "Email already in use" }, { status: 409 });
      }
    }
    if (data.mobile) {
      const mobileTaken = await prisma.user.findFirst({
        where: { mobile: data.mobile, NOT: { id } },
        select: { id: true },
      });
      if (mobileTaken) {
        return NextResponse.json({ error: "Mobile already in use" }, { status: 409 });
      }
    }

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          image: data.image,
          address: data.address,
          role: data.role,
        },
        include: { account: true },
      });

      if (data.accountStatus && user.account) {
        await tx.account.update({
          where: { id: user.account.id },
          data: { status: data.accountStatus },
        });
      }

      return user;
    });

    await logEvent({ log: `Admin updated user ${id}`, userId: session.user.id, type: 2 });
    return NextResponse.json({ user: updated });
  } catch (err: any) {
    await logEvent({ log: `Admin update user failed: ${err?.message ?? "unknown"}`, haveError: true, userId: session.user.id, type: 2 });
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}