import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getPenggunaAuth, isEmailAdmin } from "@/lib/admin-auth";

/**
 * Halaman admin tidak untuk diindeks: berisi alat internal pengelola dan tidak
 * punya nilai pencarian. `follow: false` mencegah crawler menelusuri tautan
 * balik dari halaman ini.
 */
export const metadata: Metadata = {
  title: { default: "Mas Joki", template: "%s — Mas Joki" },
  robots: { index: false, follow: false },
};

// Layout membaca session (cookies) untuk guard admin → tidak bisa di-prerender.
export const instant = false;

/**
 * Guard dua lapis: seluruh subtree /admin dijaga di sini (fail-closed), lalu
 * setiap halaman/route memeriksa lagi. Menambah halaman admin baru tidak akan
 * otomatis terbuka.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pengguna = await getPenggunaAuth();
  if (!pengguna) redirect("/auth/sign-in");
  if (!isEmailAdmin(pengguna.email)) notFound();

  return children;
}
