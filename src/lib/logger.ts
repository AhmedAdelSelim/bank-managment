import { prisma } from "./prisma";

type LogPayload = {
  log: string;
  haveError?: boolean;
  userId?: string | null;
  type: number; // 1 -> Web, 2 -> Backend REST API
};

export async function logEvent({ log, haveError = false, userId, type }: LogPayload) {
  try {
    await prisma.log.create({
      data: {
        log,
        haveError,
        userId: userId ?? undefined,
        type,
      },
    });
  } catch {
    // avoid throwing from logger
  }
}