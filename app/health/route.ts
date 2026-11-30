import { NextResponse } from "next/server";

/**
 * Health check ringan untuk uptime monitor (Vercel Cron, UptimeRobot, dsb).
 * Sengaja TIDAK menyentuh Supabase/Gemini: kalau layanan eksternal sedang
 * gangguan, situs publik tetap harus bisa menjawab 200.
 */
export function GET() {
  return NextResponse.json(
    { ok: true, layanan: "mas-joki" },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
