"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loading } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ROLE } from "@/lib/format";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/calendario", label: "Calendario" },
  { href: "/alquileres", label: "Alquileres" },
  { href: "/clientes", label: "Clientes" },
  { href: "/vehiculos", label: "Vehículos" },
  { href: "/reportes", label: "Reportes" },
];

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (loading || !user) return <Loading />;

  const items = isAdmin ? [...NAV, { href: "/usuarios", label: "Usuarios" }] : NAV;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 z-30 border-b border-slate-200 bg-white md:fixed md:inset-y-0 md:w-56 md:border-b-0 md:border-r print:hidden">
        <div className="flex items-center justify-between px-4 py-2 md:py-4">
          <Link href="/" className="text-lg font-semibold">
            Gema
          </Link>
          <button className="min-h-10 rounded-md border border-slate-300 px-4 text-sm font-medium md:hidden" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            {menuOpen ? "Cerrar" : "Menú"}
          </button>
        </div>
        <nav className={`${menuOpen ? "block" : "hidden"} max-h-[calc(100dvh-4rem)] overflow-y-auto px-2 pb-4 md:block md:max-h-none md:overflow-visible`}>
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-md px-3 py-3 text-base md:py-2 md:text-sm ${isActive(item.href) ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-6 border-t border-slate-100 px-3 pt-4 text-sm md:absolute md:inset-x-2 md:bottom-4">
            <p className="font-medium">{user.name}</p>
            <p className="text-xs text-slate-500">{ROLE[user.role]}</p>
            <div className="mt-2 flex gap-6 text-sm md:gap-3 md:text-xs">
              <Link href="/cuenta" className="text-slate-600 hover:underline">
                Mi cuenta
              </Link>
              <button onClick={logout} className="text-slate-600 hover:underline">
                Salir
              </button>
            </div>
          </div>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-3 sm:p-4 md:ml-56 md:p-8 print:m-0 print:p-0">{children}</main>
    </div>
  );
}
