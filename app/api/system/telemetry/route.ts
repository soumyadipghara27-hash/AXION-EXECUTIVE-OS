import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  let database: "connected" | "configured" | "unconfigured" | "unavailable" = "unconfigured";
  if (url && anonKey) {
    database = "configured";
    if (token) {
      try {
        const client = createClient(url, anonKey, {
          db: { schema: "a3" },
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { error } = await client.from("users").select("id").limit(1);
        database = error ? "unavailable" : "connected";
      } catch (error) {
        console.error("Supabase telemetry check failed:", error);
        database = "unavailable";
      }
    } else if (serviceRoleKey) {
      try {
        const client = createClient(url, serviceRoleKey, {
          db: { schema: "a3" },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { error } = await client.from("users").select("id").limit(1);
        database = error ? "unavailable" : "connected";
      } catch (error) {
        console.error("Supabase telemetry check failed:", error);
        database = "unavailable";
      }
    }
  }

  const gemini = process.env.GEMINI_API_KEY?.trim() ? "configured" : "unconfigured";
  const automation = url && anonKey && serviceRoleKey && process.env.CRON_SECRET?.trim()
    ? "configured"
    : "unconfigured";

  return NextResponse.json(
    { database, gemini, automation, checkedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
