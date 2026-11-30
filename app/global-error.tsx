"use client";

import Link from "next/link";
import { useEffect } from "react";
import "./globals.css";

/**
 * Batas kesalahan level root. Dipakai Next.js kalau root layout sendiri
 * gagal (kasus langka, mis. font/CSS rusak). Wajib memuat <html> dan <body>
 * karena file ini MENGGANTIKAN root layout saat aktif — makanya globals.css
 * diimpor manual di atas.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Kesalahan root:", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="min-h-dvh bg-paper font-sans text-ink antialiased">
        <main
          id="konten"
          tabIndex={-1}
          className="flex min-h-dvh flex-col items-center justify-center px-5 text-center"
        >
          <p className="text-[0.8rem] font-bold tracking-[0.2em] text-muted uppercase">
            Mas Joki
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            Terjadi gangguan saat memuat situs.
          </h1>
          <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-muted">
            Coba muat ulang halaman. Kalau tetap gagal, chat Mas Joki lewat
            WhatsApp dan sebutkan halaman yang kamu buka.
          </p>
          {error.digest && (
            <p className="mt-3 font-mono text-[0.7rem] text-muted">
              Kode laporan: {error.digest}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={reset}
              className="rounded-2xl bg-brand px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-dark"
            >
              Coba muat ulang
            </button>
            <Link
              href="/"
              className="rounded-2xl border border-line bg-card px-6 py-3.5 text-sm font-bold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Kembali ke beranda
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
