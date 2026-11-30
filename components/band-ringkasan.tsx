"use client";

import { useState } from "react";
import { CreditCard, Pause, Play, RefreshCcw, Tag, Zap } from "lucide-react";

const ITEM = [
  { icon: Tag, label: "Mulai Rp 15.000" },
  { icon: Zap, label: "Pengerjaan mulai 6 jam" },
  { icon: CreditCard, label: "DP 50% dulu, lunas setelah selesai" },
  { icon: RefreshCcw, label: "Revisi 2× gratis" },
] as const;

/**
 * Strip ringkasan keunggulan di bawah hero. Animasi berjalan terus-menerus,
 * tapi selalu bisa dijeda: lewat hover, fokus keyboard, tombol "Jeda"
 * (aria-pressed), atau otomatis saat prefers-reduced-motion (lihat globals.css).
 */
export function BandRingkasan() {
  const [dijeda, setDijeda] = useState(false);

  return (
    <section
      aria-label="Ringkasan keunggulan layanan Mas Joki"
      className="relative overflow-hidden border-b border-ink/15 bg-stabilo py-3.5 sm:py-4"
    >
      <div className="[mask-image:linear-gradient(to_right,transparent,#000_4%,#000_96%,transparent)]">
        <div
          className="band-berjalan"
          style={dijeda ? { animationPlayState: "paused" } : undefined}
        >
          {[0, 1].map((salinan) => (
            <ul
              key={salinan}
              aria-hidden={salinan > 0 ? true : undefined}
              data-duplikat={salinan > 0 ? "" : undefined}
              className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12"
            >
              {ITEM.map((item) => (
                <li
                  key={item.label}
                  className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-black/10 text-[#101a33]">
                    <item.icon className="size-3.5" aria-hidden />
                  </span>
                  <span className="text-xs font-bold leading-snug text-ink sm:text-sm">
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-pressed={dijeda}
        onClick={() => setDijeda((v) => !v)}
        className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ink/10 text-ink transition-colors hover:bg-ink/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:right-5"
      >
        {dijeda ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
        <span className="sr-only">{dijeda ? "Lanjutkan animasi ringkasan" : "Jeda animasi ringkasan"}</span>
      </button>
    </section>
  );
}
