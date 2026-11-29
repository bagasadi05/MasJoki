"use client";

import { useEffect, useRef } from "react";

/**
 * Garis progres baca di tepi atas halaman. Hanya mengubah scaleX, tidak
 * memicu layout. Tinggi dokumen di-cache (dihitung ulang saat resize /
 * tinggi berubah), jadi handler scroll tidak membaca `scrollHeight` tiap tick.
 */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const terakhir = useRef(0);
  const sisa = useRef(0);

  useEffect(() => {
    const perbarui = () => {
      const sisaTersimpan = sisa.current;
      const progres =
        sisaTersimpan > 0 ? Math.min(1, Math.max(0, window.scrollY / sisaTersimpan)) : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progres.toFixed(4)})`;
      }
    };

    const hitungTinggi = () => {
      sisa.current = document.documentElement.scrollHeight - window.innerHeight;
      perbarui();
    };

    const onScroll = () => {
      const sekarang = performance.now();
      if (sekarang - terakhir.current < 16) return;
      terakhir.current = sekarang;
      perbarui();
    };

    hitungTinggi();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", hitungTinggi);

    // Tinggi dokumen bisa berubah tanpa resize (panel sukses, FAQ dibuka).
    let pengamat: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      pengamat = new ResizeObserver(hitungTinggi);
      pengamat.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", hitungTinggi);
      pengamat?.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent print:hidden"
    >
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-brand"
        style={{ willChange: "transform" }}
      />
    </div>
  );
}
