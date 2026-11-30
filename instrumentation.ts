/**
 * instrumentation.register() — dijalankan sekali saat server produksi nyala.
 * Memeriksa variabel environment wajib dan menulis peringatan keras ke log
 * server (Vercel → Logs) kalau masih ada yang kosong, supaya salah konfigurasi
 * tidak diam-diam membuat fitur penting (auth, humanizer, admin) fail-closed
 * tanpa penjelasan. Pelengkap dari `npm run cek:env:prod` (cek saat build/CI).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;

  const wajib = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "HUMANIZER_VOUCHER_SECRET",
    "ADMIN_EMAILS",
  ];
  const kurang = wajib.filter((n) => !process.env[n]?.trim());

  if (!process.env.GEMINI_API_KEY?.trim() && !process.env.GEMINI_API_KEYS?.trim()) {
    kurang.push("GEMINI_API_KEY / GEMINI_API_KEYS");
  }

  if (kurang.length > 0) {
    console.error(
      `[env] PRODUKSI: variabel berikut belum terisi — fitur terkait akan nonaktif/fail-closed: ${kurang.join(", ")}. Isi di Vercel → Settings → Environment Variables.`,
    );
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  if (!siteUrl || siteUrl.includes("masjoki.vercel.app")) {
    console.error(
      "[env] NEXT_PUBLIC_SITE_URL masih default (masjoki.vercel.app). Kalau domain produksi sudah diarahkan (mis. masjoki.id), set env ini agar canonical/sitemap/OG tidak menunjuk domain lama.",
    );
  }
}
