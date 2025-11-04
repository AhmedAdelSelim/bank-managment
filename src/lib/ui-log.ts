"use client";

export async function logClientEvent(log: string, haveError = false) {
  try {
    await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ log, haveError, type: 1 }),
    });
  } catch {
    // swallow client logging errors
  }
}