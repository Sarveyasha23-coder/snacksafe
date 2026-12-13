import { NextRequest, NextResponse } from "next/server";

type Bucket = "search" | "barcode" | "analyze";
const limits: Record<Bucket, { requests: number; windowMs: number }> = {
  search: { requests: 30, windowMs: 60_000 },
  barcode: { requests: 30, windowMs: 60_000 },
  analyze: { requests: 20, windowMs: 60_000 }
};

const hits = new Map<string, number[]>();
const MAX_IDENTITIES = 5_000;

function getClientKey(request: NextRequest): string {
  // Vercel overwrites this header at its edge. On other hosts configure a
  // trusted reverse proxy; never use arbitrary query/body values as identity.
  const forwarded = request.headers.get("x-vercel-forwarded-for")
    ?? request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  return ip.slice(0, 64);
}

/**
 * Lightweight per-process abuse guard. It deliberately uses no Redis or
 * database. Limits are best-effort across serverless instances, not global.
 */
export async function enforceRateLimit(request: NextRequest, bucket: Bucket): Promise<NextResponse | null> {
  const now = Date.now();
  const key = `${bucket}:${getClientKey(request)}`;
  const config = limits[bucket];
  const recent = (hits.get(key) ?? []).filter(timestamp => now - timestamp < config.windowMs);

  if (recent.length >= config.requests) {
    const retryAfter = Math.max(1, Math.ceil((recent[0] + config.windowMs - now) / 1000));
    hits.set(key, recent);
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  recent.push(now);
  hits.delete(key);
  if (hits.size >= MAX_IDENTITIES) {
    const oldest = hits.keys().next().value;
    if (oldest) hits.delete(oldest);
  }
  hits.set(key, recent);
  return null;
}
