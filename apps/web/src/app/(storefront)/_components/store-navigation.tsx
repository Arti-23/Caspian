"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../../../shared/cart/use-cart";
import { DialogTrigger } from "../../../shared/ui/dialog";
import s from "./store-navigation.module.css";

function WovenCatalogLink() {
  const pathname = usePathname();
  return (
    <Link href="/catalogo" aria-current={pathname === "/catalogo" ? "page" : undefined} className={s.catalog}>
      <span className={s.label}>Catálogo <span className={s.arrow} aria-hidden="true">↗</span></span>
    </Link>
  );
}

function BoutiqueBag() {
  return (
    <svg className={s.bag} viewBox="0 0 34 34" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path className={s.paper} d="M7 11H27L29 31H5Z" fillOpacity=".43" />
      <path className={s.handle} d="M12 14V9a5 5 0 0 1 10 0v5" />
      <path d="M7 15H27M10 16 9 30M24 16l1 14" opacity=".65" />
    </svg>
  );
}

function CartButton() {
  const count = useCart((cart) => cart.lines.reduce((sum, line) => sum + line.quantity, 0));
  return (
    <DialogTrigger className={s.cart} aria-label={`Abrir carrito, ${count} ${count === 1 ? "producto" : "productos"}`}>
      <BoutiqueBag />
      {count > 0 && <span key={count} className={s.badge} aria-hidden="true">{count > 99 ? "99+" : count}</span>}
    </DialogTrigger>
  );
}

export function StoreNavigation() {
  return (
    <>
      <nav aria-label="Navegación de la tienda"><WovenCatalogLink /></nav>
      <CartButton />
    </>
  );
}
