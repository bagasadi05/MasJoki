"use client";

import { useEffect, useState } from "react";
import type { AnalysisResult } from "./types";

/**
 * Analisis teks dijalankan di Web Worker (lihat analyzer.worker.ts) supaya
 * analyzer + dictionary tidak ikut bundle utama halaman. Kalau Worker tidak
 * tersedia (browser lama / gagal membuat), fallback ke dynamic import —
 * hasilnya sama, hanya saja kamus ikut chunk cadangan.
 */

let worker: Worker | null = null;
let workerTidakDidukung = false;

function getWorker(): Worker | null {
  if (workerTidakDidukung) return null;
  if (worker) return worker;
  if (typeof Worker === "undefined") {
    workerTidakDidukung = true;
    return null;
  }
  try {
    worker = new Worker(new URL("./analyzer.worker", import.meta.url));
    worker.onerror = () => {
      // Sekali error, jangan coba lagi di sesi ini; fallback dipakai terus.
      workerTidakDidukung = true;
      worker = null;
    };
    return worker;
  } catch {
    workerTidakDidukung = true;
    return null;
  }
}

let seq = 0;

/** Analisis satu teks (dipakai usai humanize). hasil null kalau gagal. */
export function analisisSekali(teks: string): Promise<AnalysisResult | null> {
  const w = getWorker();
  if (!w) {
    return import("./analyzer").then((m) => m.analyze(teks));
  }
  const id = ++seq;
  return new Promise((resolve) => {
    const onMsg = (e: MessageEvent) => {
      if (e.data && e.data.id === id) {
        w.removeEventListener("message", onMsg);
        resolve((e.data.hasil as AnalysisResult | null) ?? null);
      }
    };
    w.addEventListener("message", onMsg);
    w.postMessage({ id, teks });
  });
}

/** Analisis live mengikuti perubahan teks (dipakai panel diagnostik). */
export function useAnalysis(teks: string): AnalysisResult | null {
  const [hasil, setHasil] = useState<AnalysisResult | null>(null);

  useEffect(() => {
    if (!teks.trim()) {
      setHasil(null);
      return;
    }
    let hidup = true;
    analisisSekali(teks).then((h) => {
      if (hidup) setHasil(h);
    });
    return () => {
      hidup = false;
    };
  }, [teks]);

  return hasil;
}
