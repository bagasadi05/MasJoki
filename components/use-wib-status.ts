"use client";

import { useEffect, useState } from "react";
import { getEstimatedDateRange, isWibOperational } from "@/lib/time";

/**
 * Satu timer 60 detik untuk SEMUA pemakai status jam operasional (header,
 * tombol WhatsApp melayang, dsb). Timer dibuat sekali di module scope dan
 * hanya berdetak saat tab terlihat.
 */
const pendengar = new Set<(buka: boolean) => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let statusTerakhir: boolean | null = null;

function siarkan() {
  const buka = isWibOperational();
  statusTerakhir = buka;
  for (const dengar of pendengar) dengar(buka);
}

function onVisibilityChange() {
  if (document.visibilityState === "visible") siarkan();
}

function pastikanTimer() {
  if (timer) return;
  timer = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    siarkan();
  }, 60_000);
  document.addEventListener("visibilitychange", onVisibilityChange);
}

function hentikanTimer() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
  document.removeEventListener("visibilitychange", onVisibilityChange);
}

export function useWibStatus() {
  const [isOpen, setIsOpen] = useState(true); // Default optimis (07.00 - 23.00)
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (statusTerakhir === null) siarkan();
    else setIsOpen(statusTerakhir);
    pastikanTimer();

    pendengar.add(setIsOpen);
    return () => {
      pendengar.delete(setIsOpen);
      if (pendengar.size === 0) hentikanTimer();
    };
  }, []);

  return { isOpen, mounted };
}

/**
 * Hook client-side untuk menghitung rentang tanggal kalender target selesai.
 * Menghindari pemanggilan new Date() saat static prerender Next.js.
 */
export function useEstimatedDateRange(deadlineId: string): string {
  const [range, setRange] = useState("");

  useEffect(() => {
    setRange(getEstimatedDateRange(deadlineId));
  }, [deadlineId]);

  return range;
}
