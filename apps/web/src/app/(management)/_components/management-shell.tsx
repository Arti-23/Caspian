"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const sections = [
  { href: "/gestion", label: "Inicio" },
  { href: "/gestion/catalogo", label: "Catálogo" },
  { href: "/gestion/archivos", label: "Archivos" },
  { href: "/gestion/promociones", label: "Promociones" },
  { href: "/gestion/ajustes", label: "Ajustes" },
];

export function ManagementShell({ children, sessionAction }: { children: ReactNode; sessionAction: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/gestion/ingresar") return <>{children}</>;

  return <div className="min-h-dvh">
    <a href="#gestion-contenido" className="ui-link sr-only bg-card px-4 py-3 focus:not-sr-only focus:absolute focus:z-30">
      Saltar al contenido
    </a>
    <header className="border-b border-border bg-card">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6">
        <Link href="/gestion" className="ui-link inline-flex min-h-11 items-center text-lg font-semibold">Gestión</Link>
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-5">
          <Link href="/" className="ui-link inline-flex min-h-11 items-center text-sm">Ver tienda</Link>
          {sessionAction}
        </div>
      </div>
    </header>
    <div className="lg:grid lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-border bg-card lg:border-e lg:border-b-0">
        <nav aria-label="Secciones de gestión" className="flex flex-wrap gap-1 px-3 py-2 lg:sticky lg:top-0 lg:flex-col lg:p-4">
          {sections.map(({ href, label }) => {
            const current = pathname === href;
            const within = href !== "/gestion" && pathname.startsWith(href + "/");
            return <Link key={href} href={href} aria-current={current ? "page" : within ? "location" : undefined}
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-[current]:bg-selection aria-[current]:font-semibold aria-[current]:text-foreground">
              {label}
            </Link>;
          })}
        </nav>
      </aside>
      <div id="gestion-contenido" tabIndex={-1} className="min-w-0">{children}</div>
    </div>
  </div>;
}
