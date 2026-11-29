"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { SERVICES, type ServiceId } from "@/lib/services";

type Mode = "hitung" | "penawaran";

export interface EstimasiRingkas {
  total: number;
  label: string;
  qtyLabel?: string;
}

interface CalculatorState {
  serviceId: ServiceId;
  mode: Mode;
  setMode: (mode: Mode) => void;
  setServiceId: (id: ServiceId) => void;
  /** Pilih layanan dari daftar harga, lalu antar ke kalkulator. */
  pilihLayanan: (id: ServiceId, qty?: number, deadlineId?: string) => void;
  estimasiRingkas: EstimasiRingkas | null;
  setEstimasiRingkas: (est: EstimasiRingkas | null) => void;
  preselectedQty: number | null;
  preselectedDeadline: string | null;
  clearPreselected: () => void;
}

/**
 * Katalog utama memakai id `"jurnal"`, sedangkan kalkulator memisahkan layanan
 * jurnal menjadi `"artikel_ilmiah"` (Tugas Kuliah) dan `"jurnal_submit"` (Siap Submit).
 */
export function normalisasiLayananKalkulator(id: ServiceId): ServiceId {
  return id === "jurnal" ? "artikel_ilmiah" : id;
}

const CalculatorContext = createContext<CalculatorState | null>(null);

export function scrollKeKalkulator(
  id?: ServiceId,
  qty?: number,
  deadlineId?: string,
) {
  const target =
    document.getElementById("hitung") ||
    document.getElementById("kalkulator-area");

  if (target) {
    const kurangiGerak = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    target.scrollIntoView({
      behavior: kurangiGerak ? "auto" : "smooth",
      block: "start",
    });
    document.getElementById("judul-hitung")?.focus({ preventScroll: true });
  } else if (typeof window !== "undefined") {
    const params = new URLSearchParams();
    if (id) params.set("layanan", normalisasiLayananKalkulator(id));
    if (qty !== undefined) params.set("jumlah", String(qty));
    if (deadlineId !== undefined) params.set("tenggat", deadlineId);
    const queryString = params.toString();
    window.location.href = queryString ? `/hitung?${queryString}` : "/hitung";
  }
}

export function CalculatorProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [serviceId, setServiceId] = useState<ServiceId>("parafrase");
  const [mode, setMode] = useState<Mode>("hitung");
  const [estimasiRingkas, setEstimasiRingkas] = useState<EstimasiRingkas | null>(
    null,
  );
  const [preselectedQty, setPreselectedQty] = useState<number | null>(null);
  const [preselectedDeadline, setPreselectedDeadline] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const layanan = params.get("layanan");
    const validLayanan =
      layanan && SERVICES.some((service) => service.id === layanan)
        ? normalisasiLayananKalkulator(layanan as ServiceId)
        : null;

    if (validLayanan) {
      setServiceId(validLayanan);
      if (validLayanan === "turnitin_ai") {
        setMode("penawaran");
      } else if (!params.get("mode") && !params.get("tab")) {
        setMode("hitung");
      }
    }

    if (params.get("mode") === "penawaran" || params.get("tab") === "penawaran") {
      setMode("penawaran");
    }

    const jumlah = params.get("jumlah") || params.get("qty");
    if (jumlah) {
      const nilai = Number(jumlah);
      // Batas atas sama dengan orderSchema: tautan ?jumlah= tidak boleh
      // menampilkan nominal absurd (zod akan menolak saat submit).
      if (Number.isInteger(nilai) && nilai > 0 && nilai <= 100_000) {
        setPreselectedQty(nilai);
      }
    }

    const tenggat = params.get("tenggat") || params.get("deadline");
    if (tenggat) {
      setPreselectedDeadline(tenggat);
    }
  }, [pathname]);

  const clearPreselected = useCallback(() => {
    setPreselectedQty(null);
    setPreselectedDeadline(null);
  }, []);

  const pilihLayanan = useCallback(
    (id: ServiceId, qty?: number, deadlineId?: string) => {
      const targetId = normalisasiLayananKalkulator(id);
      setServiceId(targetId);
      if (targetId === "turnitin_ai") {
        setMode("penawaran");
      } else {
        setMode("hitung");
      }
      if (qty !== undefined) {
        setPreselectedQty(qty);
      }
      if (deadlineId !== undefined) {
        setPreselectedDeadline(deadlineId);
      }
      scrollKeKalkulator(targetId, qty, deadlineId);
    },
    [],
  );

  const value = useMemo(
    () => ({
      serviceId,
      mode,
      setMode,
      setServiceId,
      pilihLayanan,
      estimasiRingkas,
      setEstimasiRingkas,
      preselectedQty,
      preselectedDeadline,
      clearPreselected,
    }),
    [
      serviceId,
      mode,
      pilihLayanan,
      estimasiRingkas,
      preselectedQty,
      preselectedDeadline,
      clearPreselected,
    ],
  );

  return (
    <CalculatorContext.Provider value={value}>
      {children}
    </CalculatorContext.Provider>
  );
}

export function useOptionalCalculator(): CalculatorState | null {
  return useContext(CalculatorContext);
}

export function useCalculator(): CalculatorState {
  const context = useContext(CalculatorContext);
  if (!context) {
    throw new Error("useCalculator harus dipakai di dalam CalculatorProvider");
  }
  return context;
}
