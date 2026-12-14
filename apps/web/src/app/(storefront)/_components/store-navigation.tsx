"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../../../shared/cart/use-cart";
import { DialogTrigger } from "../../../shared/ui/dialog";

const links = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo", href: "/catalogo" },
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
          </Link>
        );
      })}
      <DialogTrigger className="gap-2 rounded-full! px-3 text-sm"
        aria-label={`Abrir carrito, ${count} ${count === 1 ? "producto" : "productos"}`}>
        <span aria-hidden="true" className="relative mt-1 h-3.5 w-4 rounded-xs border-[1.5px] border-current before:absolute before:start-1/2 before:-top-1.5 before:h-1.5 before:w-2 before:-translate-x-1/2 before:rounded-t-full before:border-[1.5px] before:border-b-0 before:border-current" />
        <span aria-hidden="true">Carrito</span>
        {count > 0 && <span aria-hidden="true" className="min-w-6 rounded-full bg-primary px-1.5 py-0.5 text-center text-xs tabular-nums text-primary-foreground">{count > 99 ? "99+" : count}</span>}
      </DialogTrigger>
    </nav>
  );
}
