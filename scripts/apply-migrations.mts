/**
 * apply-migrations — menjalankan skema + migrasi Supabase lewat Management API.
 *
 *   npm run migrasi
 *
 * Membutuhkan di environment (atau .env.local):
 *   SUPABASE_ACCESS_TOKEN   — personal access token Supabase (Settings → Access Tokens)
 *   SUPABASE_PROJECT_REF    — ref project, mis. fddvcyqbfqydvsfujcxd
 *
 * Urutan: supabase/schema.sql lebih dulu, lalu semua berkas di
 * supabase/migrations/ según urutan nama. Semua statement memakai
 * `create ... if not exists` / `create or replace`, jadi aman dijalankan ulang.
 */

import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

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
  // Tidak ada .env.local — lanjut pakai env yang sudah ada.
}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;

if (!token || !ref) {
  console.error(
    "SUPABASE_ACCESS_TOKEN / SUPABASE_PROJECT_REF belum ada.\n" +
      "Buat token di Supabase Dashboard → Settings → Access Tokens, lalu:\n" +
      "  SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... npm run migrasi",
  );
  process.exit(1);
}

const sudah = new Set<string>();

async function jalankanSql(nama: string, sql: string): Promise<void> {
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${ref}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: sql }),
    },
  );
  const teks = await res.text();
  if (!res.ok) {
    throw new Error(`${nama}: HTTP ${res.status} — ${teks.slice(0, 500)}`);
  }
  sudah.add(nama);
  console.log(`  ok  ${nama}`);
}

async function main() {
  const root = resolve(process.cwd(), "supabase");
  const berkas: Array<[string, string]> = [
    ["schema.sql", readFileSync(join(root, "schema.sql"), "utf8")],
    ...readdirSync(join(root, "migrations"))
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => [`migrations/${f}`, readFileSync(join(root, "migrations", f), "utf8")] as [string, string]),
  ];

  console.log(`Menerapkan ${berkas.length} berkas SQL ke project ${ref}…\n`);
  for (const [nama, sql] of berkas) {
    await jalankanSql(nama, sql);
  }

  // Verifikasi: semua RPC yang dipakai kode harus ada setelah migrasi.
  const verifikasi = await fetch(
    `https://api.supabase.com/v1/projects/${ref}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query:
          "select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace " +
          "where n.nspname='public' and proname in ('claim_promo','hit_rate_limit','mutate_wallet_balance','redeem_license') order by 1;",
      }),
    },
  );
  const hasil = (await verifikasi.json()) as Array<{ proname: string }>;
  const ada = new Set(hasil.map((h) => h.proname));
  const wajib = ["claim_promo", "hit_rate_limit", "mutate_wallet_balance", "redeem_license"];
  const kurang = wajib.filter((f) => !ada.has(f));

  console.log("\nVerifikasi RPC:");
  for (const f of wajib) console.log(`  ${ada.has(f) ? "ok" : "KURANG"}  ${f}`);
  if (kurang.length > 0) {
    console.error(`\nMasih kurang: ${kurang.join(", ")}`);
    process.exit(1);
  }
  console.log("\nSemua migrasi terpasang dan terverifikasi.");
}

main().catch((err) => {
  console.error("\nGagal menerapkan migrasi:", err instanceof Error ? err.message : err);
  process.exit(1);
});
