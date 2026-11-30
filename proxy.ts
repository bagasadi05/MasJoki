import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  // /admin ikut supaya sesi Supabase di-refresh juga di halaman admin.
  matcher: ["/humanizer/:path*", "/auth/:path*", "/admin/:path*"],
};
