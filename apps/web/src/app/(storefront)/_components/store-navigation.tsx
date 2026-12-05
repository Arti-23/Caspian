"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../../../shared/cart/use-cart";

const links = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo", href: "/catalogo" },
  { label: "Carrito", href: "/carrito" },
];

export function StoreNavigation() {
  const pathname = usePathname();
  const count = useCart((cart) => cart.lines.reduce((sum, line) => sum + line.quantity, 0));

  return (
    <nav aria-label="Navegación de la tienda" className="flex flex-wrap items-center gap-x-2 sm:gap-x-4">
      {links.map(({ label, href }) => {
        const active = href === "/" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-foreground decoration-2 underline-offset-4 hover:bg-accent-subtle focus-visible:outline-2 focus-visible:outline-primary aria-[current=page]:underline">
            {label}
            {href === "/carrito" && count > 0 && <>
              <span aria-hidden="true" className="min-w-6 rounded-full bg-primary px-1.5 py-0.5 text-center text-xs tabular-nums text-primary-foreground">{count > 99 ? "99+" : count}</span>
              <span className="sr-only">{count} {count === 1 ? "unidad" : "unidades"}</span>
            </>}
          </Link>
        );
      })}
    </nav>
  );
}
