"use client";

import { usePathname } from "next/navigation";
import { MobileStickyBar } from "./mobile-sticky-bar";
import { WaMelayang } from "./wa-melayang";

/**
 * Pembungkus semua overlay global (sticky bar seluler + tombol WhatsApp
 * melayang). usePathname dipanggil SEKALI di sini, lalu turun sebagai prop,
 * sehingga dua overlay itu tidak membuat subscription route sendiri-sendiri
 * di setiap halaman.
 */
export function ClientOverlays() {
  const pathname = usePathname();

  return (
    <>
      <MobileStickyBar pathname={pathname} />
      <WaMelayang pathname={pathname} />
    </>
  );
}
