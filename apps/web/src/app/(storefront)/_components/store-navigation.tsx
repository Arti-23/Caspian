"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../../../shared/cart/use-cart";
import { DialogTrigger } from "../../../shared/ui/dialog";
import s from "./storefront.module.css";

export function StoreNavigation() {
  const pathname = usePathname();
  const count = useCart((cart) => cart.lines.reduce((sum, line) => sum + line.quantity, 0));

  return (
    <>
      <nav aria-label="Navegación de la tienda">
        <Link href="/catalogo" aria-current={pathname === "/catalogo" ? "page" : undefined} className={s.navLink}>Catálogo</Link>
      </nav>
      <DialogTrigger className={s.cartButton + " gap-2 border-0! bg-transparent! px-1! sm:px-2! text-sm"}
        aria-label={`Abrir carrito, ${count} ${count === 1 ? "producto" : "productos"}`}>
        <span aria-hidden="true" className="relative mt-1 h-3.5 w-4 rounded-xs border-[1.5px] border-current before:absolute before:start-1/2 before:-top-1.5 before:h-1.5 before:w-2 before:-translate-x-1/2 before:rounded-t-full before:border-[1.5px] before:border-b-0 before:border-current" />
        <span aria-hidden="true" className="tabular-nums">({count > 99 ? "99+" : count})</span>
      </DialogTrigger>
    </>
  );
}
