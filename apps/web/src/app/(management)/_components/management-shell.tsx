"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { managementLogo } from "../../../shared/theme/presets";
import { ManagementIcon } from "./management-icon";

function guardManagementNavigation(event: { preventDefault: () => void }) {
  if (!window.dispatchEvent(new Event("management:navigate", { cancelable: true }))) event.preventDefault();
}

const sections = [
  { href: "/gestion", label: "Inicio", icon: "home" },
  { href: "/gestion/portada", label: "Portada", icon: "layout" },
  { href: "/gestion/catalogo", label: "Productos", icon: "product" },
  { href: "/gestion/categorias", label: "Categorías", icon: "category" },
  { href: "/gestion/promociones", label: "Promociones", icon: "promotion" },
  { href: "/gestion/ajustes", label: "Ajustes", icon: "settings" },
] as const;

export function ManagementShell({ children, sessionAction }: { children: ReactNode; sessionAction: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState(false);
  if (pathname === "/gestion/ingresar") return <>{children}</>;

  return <div className="group/management min-h-dvh" data-sidebar-compact={sidebarCompact || undefined}>
    <a href="#gestion-contenido" className="ui-link sr-only bg-card px-4 py-3 focus:not-sr-only focus:absolute focus:z-30">
      Saltar al contenido
    </a>
    <header className="h-16 border-b border-border bg-card lg:sticky lg:top-0 lg:z-20">
      <div className="flex h-full items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <button type="button" aria-expanded={menuOpen} aria-controls="gestion-sidebar"
            className="grid size-11 shrink-0 place-items-center rounded-control text-primary transition-colors hover:bg-info aria-expanded:bg-info focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
            aria-label={menuOpen ? "Cerrar menú de gestión" : "Abrir menú de gestión"}
            onClick={() => setMenuOpen((open) => !open)}>
            <ManagementIcon name={menuOpen ? "close" : "menu"} />
          </button>
          <Link href="/gestion" onNavigate={guardManagementNavigation} aria-label="Caspian · Inicio de Gestión" onClick={() => setMenuOpen(false)}
            className="ui-link inline-flex min-h-11 min-w-0 items-center rounded-control px-1">
            <Image {...managementLogo} alt="" className="h-auto w-[clamp(7.5rem,36vw,11rem)]" loading="eager" unoptimized />
          </Link>
        </div>
        <a href="/" target="_blank" rel="noopener noreferrer" aria-label="Ver tienda (abre en otra pestaña)"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-primary transition-colors hover:bg-info focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-3">
          Ver tienda <ManagementIcon name="external" className="size-4!" />
        </a>
      </div>
    </header>
    <div className={`lg:grid lg:min-h-[calc(100dvh-4rem)] ${sidebarCompact
      ? "lg:grid-cols-[4.5rem_minmax(0,1fr)]" : "lg:grid-cols-[13rem_minmax(0,1fr)]"}`}>
      <aside id="gestion-sidebar" className={`${menuOpen ? "block" : "hidden"} min-w-0 border-b border-border bg-card lg:block lg:border-e lg:border-b-0`}>
        <div className="flex flex-col lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto">
          <div className="hidden pt-2 lg:block">
            <button type="button" aria-expanded={!sidebarCompact} aria-controls="gestion-secciones"
              aria-label={sidebarCompact ? "Expandir barra lateral" : "Contraer barra lateral"}
              title={sidebarCompact ? "Expandir barra lateral" : "Contraer barra lateral"}
              className="grid h-11 w-full place-items-center rounded-control text-muted-foreground hover:bg-info hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              onClick={() => setSidebarCompact((value) => !value)}>
              <ManagementIcon name="doubleChevron" className={sidebarCompact ? "size-4!" : "size-4! rotate-180"} />
            </button>
          </div>
          <nav id="gestion-secciones" aria-label="Secciones de gestión"
            className={`grid grid-cols-2 gap-1 p-3 sm:grid-cols-3 lg:grid-cols-1 lg:pt-1 ${sidebarCompact ? "lg:px-3" : "lg:px-4"}`}>
            {sections.map(({ href, label, icon }) => {
              const current = pathname === href;
              const within = href !== "/gestion" && pathname.startsWith(href + "/");
              return <Link key={href} href={href} onNavigate={guardManagementNavigation} onClick={() => setMenuOpen(false)}
                title={sidebarCompact ? label : undefined} aria-current={current ? "page" : within ? "location" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-medium text-muted-foreground hover:bg-info hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-[current]:bg-info aria-[current]:font-semibold aria-[current]:text-primary ${sidebarCompact ? "lg:justify-center lg:px-0" : ""}`}>
                <ManagementIcon name={icon} className="size-4!" />
                <span className={sidebarCompact ? "lg:sr-only" : undefined}>{label}</span>
              </Link>;
            })}
          </nav>
          <div className={`mt-auto border-t border-border p-3 ${sidebarCompact ? "" : "lg:p-4"}`}>{sessionAction}</div>
        </div>
      </aside>
      <div id="gestion-contenido" tabIndex={-1} className="min-w-0">{children}</div>
    </div>
  </div>;
}
