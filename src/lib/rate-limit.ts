const WINDOW_MS = 60_000;
const MAX_RPM = 250;

type Counter = { count: number; resetAt: number };
const bucket = new Map<string, Counter>();

function getClientIp(headers: Headers) {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return headers.get("x-real-ip") || "127.0.0.1";
}

export function checkRateLimit(headers: Headers) {
  const ip = getClientIp(headers);
  const now = Date.now();
  const counter = bucket.get(ip);

  if (!counter || now > counter.resetAt) {
    bucket.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (counter.count >= MAX_RPM) {
    return { allowed: false, retryAfterMs: counter.resetAt - now };
  }

  counter.count += 1;
  return { allowed: true };
}