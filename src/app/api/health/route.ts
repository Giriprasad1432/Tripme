import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isAIConfigured } from "@/lib/ai/providers";

export async function GET() {
  const supabaseConfigured = isSupabaseServerConfigured();
  const aiConfigured = isAIConfigured();
  const orsConfigured = Boolean(process.env.OPENROUTESERVICE_API_KEY);

  let dbConnected = false;
  let dbError: string | null = null;

  if (process.env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
    } catch (error) {
      dbError =
        error instanceof Error ? error.message : "Database connection failed";
    }
  } else {
    dbError = "DATABASE_URL is not set";
  }

  const healthy = dbConnected && supabaseConfigured;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      services: {
        database: { connected: dbConnected, error: dbError },
        supabaseAuth: { configured: supabaseConfigured },
        ai: { configured: aiConfigured },
        openRouteService: {
          configured: orsConfigured,
          fallback: "OSRM / Nominatim",
        },
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
