/**
 * Web Worker untuk analisis teks (analyzer + dictionary ±32 KB).
 * Dijalankan lewat `new Worker(new URL("./analyzer.worker", import.meta.url))`
 * dari use-analysis.ts, sehingga kamus tidak ikut bundle utama /humanizer.
 */
import { analyze } from "./analyzer";
import type { AnalysisResult } from "./types";

export interface PesanMasuk {
  id: number;
  teks: string;
}

export interface PesanKeluar {
  id: number;
  hasil: AnalysisResult | null;
}

const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<PesanMasuk>) => void) | null;
  postMessage: (m: PesanKeluar) => void;
};

ctx.onmessage = (e) => {
  let hasil: AnalysisResult | null = null;
  try {
    hasil = analyze(e.data.teks);
  } catch {
    hasil = null;
  }
  ctx.postMessage({ id: e.data.id, hasil });
};
