import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";



export async function POST(req: Request) {
  const rate = checkRateLimit(req.headers);
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const session = await getServerSession(authOptions);
  let userId = session?.user.id;

  try {
    const body = await req.json();
    const { log, haveError = false, type = 1 } = body || {};
    if (!log || typeof log !== "string") {
      return NextResponse.json({ error: "Invalid log payload" }, { status: 400 });
    }

    if (userId) {
      const exists = await prisma.user.findUnique({ where: { id: userId } });
      if (!exists) userId = undefined as any;
    }

    await prisma.log.create({
      data: { log, haveError, userId: userId ?? undefined, type },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to write log" }, { status: 500 });
  }
}