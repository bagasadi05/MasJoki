/**
 * cek-env — memeriksa variabel environment yang dipakai kode.
 *
 *   npm run cek:env          → mode lokal: semua yang kurang hanya peringatan
 *   npm run cek:env:prod     → mode produksi: yang wajib hilang = exit code 1
 *
 * Jalankan `cek:env:prod` di CI sebelum deploy. Saat mode lokal, `.env.local`
 * dibaca lebih dulu (kalau ada) supaya hasil sama dengan env yang dipakai
 * `next dev`.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Isi env yang hilang dari .env.local (format KEY=value, abaikan komentar).
try {
  const berkas = resolve(process.cwd(), ".env.local");
  for (const baris of readFileSync(berkas, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(baris);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {
  // Tidak ada .env.local — tidak masalah.
}

const Wajib = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "HUMANIZER_VOUCHER_SECRET",
  "ADMIN_EMAILS",
] as const;

// Salah satu dari dua ini harus ada untuk fitur humanizer AI.
const AI_SALAH_SATU = ["GEMINI_API_KEY", "GEMINI_API_KEYS"] as const;

const PERINGATAN_OPSIONAL: ReadonlyArray<[string, string]> = [
  [
    "NEXT_PUBLIC_SITE_URL",
    "Masih default masjoki.vercel.app — set ke domain kanonis produksi (mis. https://masjoki.id) agar canonical/sitemap/OG benar.",
  ],
  [
    "NEXT_PUBLIC_WHATSAPP",
    "Masih nomor bawaan — ganti dengan nomor WhatsApp admin yang aktif.",
  ],
  ["TRUST_X_REAL_IP", "Hanya perlu =1 kalau self-host di belakang proxy yang mengisi X-Real-IP. Di Vercel tidak perlu (x-vercel-forwarded-for otomatis)."],
];

const modeProd = process.argv.includes("--prod") || process.env.NODE_ENV === "production";

let gagal = 0;

console.log(`cek-env (mode ${modeProd ? "PRODUKSI — wajib lengkap" : "lokal — peringatan saja"})\n`);

for (const nama of Wajib) {
  const nilai = process.env[nama];
  if (!nilai || nilai.startsWith("ganti-") || nilai.includes("your-")) {
    gagal += 1;
    console.log(`  KURANG  ${nama}`);
  } else {
    console.log(`  ok      ${nama}`);
  }
}

if (!AI_SALAH_SATU.some((n) => process.env[n]?.trim())) {
  gagal += 1;
  console.log(`  KURANG  ${AI_SALAH_SATU.join(" atau ")} (humanizer AI tidak bisa jalan tanpanya)`);
} else {
  console.log(`  ok      ${AI_SALAH_SATU.join(" / ")}`);
}

console.log("");
for (const [nama, pesan] of PERINGATAN_OPSIONAL) {
  const nilai = process.env[nama];
  const bawaan =
    nama === "NEXT_PUBLIC_SITE_URL"
      ? !nilai || nilai.includes("masjoki.vercel.app")
      : nama === "NEXT_PUBLIC_WHATSAPP"
        ? !nilai || nilai === "6289619774116"
        : false;
  if (bawaan) console.log(`  PERINGATAN  ${nama}: ${pesan}`);
}

if (gagal > 0) {
  console.error(`\n${gagal} variabel wajib belum terisi.`);
  process.exit(modeProd ? 1 : 0);
}
console.log("\nSemua variabel wajib terisi.");
