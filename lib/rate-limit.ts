import { headers } from "next/headers";
import { batasiKunciPersisten } from "./rate-limit-persisten";

/**
 * Rate limit sederhana untuk server action formulir, di memori per pekerja.
 *
 * Batasan yang jujur:
 * - Cocok untuk satu instance dan deploy kecil. Jangan andalkan kalau nanti
 *   dijalankan di banyak instance/edge — ganti dengan penyimpanan bersama
 *   (Upstash/Redis) setelah traffic riil naik.
 * - Reset sehabis restart server. Itu sifat alami in-memory.
 * - Entri lama dibersihkan berkala supaya Map tidak tumbuh tanpa batas.
 *
 * Prinsip: lebih baik menolak pengiriman salah (dan minta coba lagi) daripada
 * menyimpan spam. Gabungan honeypot + limit ini cukup untuk formulir publik
 * tanpa membuat pengguna asli kesulitan.
 */

const RIWAYAT = new Map<string, number[]>();

export const BATAS_DEFAULT = 10; // pengiriman per jendela
export const JENDELA_DETIK_DEFAULT = 60 * 60; // 1 jam
const UMUR_MAKSIMAL_MS = 24 * 60 * 60 * 1000; // entri yang lebih tua dari ini dibuang
const SAPU_SETIAP = 200; // jumlah panggilan sebelum penyapuan berikutnya

let jumlahPanggilan = 0;

export interface HasilLimit {
  ok: boolean;
  /** Detik sebelum boleh mencoba lagi, kalau ditolak. */
  cobaLagiDalamDetik?: number;
}

function sapuEntriBasi(sekarang: number): void {
  for (const [kunci, riwayat] of RIWAYAT) {
    const terakhir = riwayat[riwayat.length - 1] ?? 0;
    if (sekarang - terakhir > UMUR_MAKSIMAL_MS) {
      RIWAYAT.delete(kunci);
    }
  }
}

/**
 * Inti logika, dipecah agar bisa diuji tanpa scope request. `sekarang`
 * diinjeksi supaya boleh memakai jam berbeda.
 */
export function batasiKunci(
  kunci: string,
  sekarang = Date.now(),
  batas = BATAS_DEFAULT,
  jendelaDetik = JENDELA_DETIK_DEFAULT,
): HasilLimit {
  const arr = (RIWAYAT.get(kunci) ?? []).filter(
    (t) => sekarang - t < jendelaDetik * 1000,
  );

  if (arr.length >= batas) {
    const terlama = arr[0] ?? sekarang;
    const sisa = Math.max(
      1,
      Math.ceil((terlama + jendelaDetik * 1000 - sekarang) / 1000),
    );
    return { ok: false, cobaLagiDalamDetik: sisa };
  }

  arr.push(sekarang);
  RIWAYAT.set(kunci, arr);

  jumlahPanggilan += 1;
  if (RIWAYAT.size > 1000 || jumlahPanggilan % SAPU_SETIAP === 0) {
    sapuEntriBasi(sekarang);
  }

  return { ok: true };
}

/**
 * Alamat IP permintaan saat ini, dipakai juga untuk pencatatan klaim voucher.
 *
 * HANYA header yang dijamin diisi platform/edge yang dipakai:
 * - `x-vercel-forwarded-for` (Vercel selalu mengisinya; entri pertama = klien asli)
 * - `cf-connecting-ip` (Cloudflare selalu mengisinya)
 * - `x-real-ip` (proxy yang dikonfigurasi benar, mis. nginx `proxy_set_header X-Real-IP`)
 *
 * `x-forwarded-for` polos SENGAJA tidak dipakai: tanpa proxy tepercaya yang
 * menambahkan entri, nilai itu 100% dikontrol klien sehingga rate limit dan
 * dedup voucher bisa di-bypass dengan header palsu. `x-real-ip` juga hanya
 * dipercaya bila proxy kita sendiri yang mengisinya — aktifkan lewat env
 * `TRUST_X_REAL_IP=1`. Kalau tidak, header itu sama-sama bisa dipalsukan klien
 * dan justru mematikan seluruh batas.
 *
 * Kalau tidak ada header yang bisa dipercaya, kuncinya diturunkan dari sidik
 * jari header permintaan (`lokal:<hash>`), bukan satu kunci bersama: kalau
 * semua klien berbagi satu kunci, satu penyerang bisa mengunci seluruh situs
 * selama satu jam. Sidik jari ini lemah (bisa diputar dengan ganti user-agent)
 * dan hanya jaring pengaman — bukan pengganti alamat IP.
 */
export async function ambilAlamatIp(): Promise<string> {
  try {
    const h = await headers();

    const vercel = h.get("x-vercel-forwarded-for");
    if (vercel?.trim()) return vercel.split(",")[0].trim();

    const cf = h.get("cf-connecting-ip");
    if (cf?.trim()) return cf.trim();

    if (process.env.TRUST_X_REAL_IP === "1") {
      const real = h.get("x-real-ip");
      if (real?.trim()) return real.trim();
    }

    return sidikJariKlien(h);
  } catch {
    return "lokal";
  }
}

/** Hash sederhana (djb2) atas header yang stabil per klien. */
function sidikJariKlien(h: Headers): string {
  const bahan = [
    h.get("user-agent") ?? "",
    h.get("accept-language") ?? "",
    h.get("sec-ch-ua-platform") ?? "",
    h.get("sec-ch-ua-mobile") ?? "",
  ].join("|");

  if (!bahan.replace(/\|/g, "")) {
    // Tidak ada bahan sama sekali: tetap satu keranjang, tetapi tandai jelas
    // supaya kunci ini kelihatan di log/diagnostik.
    return "lokal";
  }

  let hash = 5381;
  for (let i = 0; i < bahan.length; i += 1) {
    hash = ((hash << 5) + hash + bahan.charCodeAt(i)) | 0;
  }
  return `lokal:${(hash >>> 0).toString(36)}`;
}

/**
 * Cek kuota untuk satu kunci bebas. Dipakai bila kunci bukan IP, misalnya
 * gabungan email untuk membatasi tebakan password pada satu akun.
 */
export async function cekRateLimitKunci(
  kunci: string,
  batas = BATAS_DEFAULT,
  jendelaDetik = JENDELA_DETIK_DEFAULT,
): Promise<HasilLimit> {
  const persisten = await batasiKunciPersisten(kunci, batas, jendelaDetik);
  if (persisten) return persisten;

  // Database tidak tersedia: tetap batasi di memori proses ini.
  return batasiKunci(kunci, Date.now(), batas, jendelaDetik);
}

/**
 * Cek kuota per aksi. Setiap aksi punya keranjang sendiri supaya pengguna yang
 * mengirim dua pesanan tidak ikut terkunci saat mencoba klaim voucher.
 */
export async function cekRateLimit(
  aksi = "umum",
  batas = BATAS_DEFAULT,
  jendelaDetik = JENDELA_DETIK_DEFAULT,
): Promise<HasilLimit> {
  const kunci = `${aksi}:${await ambilAlamatIp()}`;
  return cekRateLimitKunci(kunci, batas, jendelaDetik);
}
