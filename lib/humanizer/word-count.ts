/**
 * Penghitung kata — modul mandiri TANPA import dictionary, supaya bisa dipakai
 * di bundle klien awal (mis. penghitung kata di editor) tanpa menarik kamus.
 */
export function countWords(s: string): number {
  if (!s) return 0;
  const m = s.match(/\b[\w'-]+\b/g);
  return m ? m.length : 0;
}
