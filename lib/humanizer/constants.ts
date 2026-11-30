/**
 * Konstanta ambang analisis ritme — TANPA import dictionary, supaya komponen
 * klien bisa memakainya tanpa ikut menarik kamus ±17 KB ke bundle utama.
 */

/** Ambang SD global yang dianggap "alami" (sinyal ringan, bukan hukuman). */
export const SD_TARGET = 5.0;
/** Batas minimal SD lokal agar blok dianggap aman. */
export const LOCAL_SD_MIN = 4.5;
/** Ukuran jendela geser untuk local burstiness. */
export const LOCAL_WINDOW_SIZE = 8;
/** Rasio kalimat sedang yang baru memicu flag pada satu jendela. */
export const FLAG_MEDIUM_RATIO = 0.85;
/** Kalimat sedang masih wajar bila tidak melebihi proporsi ini. */
export const MEDIUM_SAFE_PERCENTAGE = 75;
