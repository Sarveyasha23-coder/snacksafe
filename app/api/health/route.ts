import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Database-free readiness endpoint. A healthy response means the Next.js
 * application is running; product lookups additionally require network
 * access to Open Food Facts.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ready",
      architecture: "database-free",
      storage: "none",
      productCatalog: "Open Food Facts API",
      timestamp: new Date().toISOString()
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
