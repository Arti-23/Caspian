"use client";

import { useState, type ReactNode } from "react";
import { useCart } from "../../../shared/cart/use-cart";
import { DialogClose, DialogContent, DialogRoot } from "../../../shared/ui/dialog";
import { CartContents } from "../carrito/cart-contents";

export function CartDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [checkoutSession, setCheckoutSession] = useState(0);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setCheckoutSession((session) => session + 1);
  }
  const count = useCart((cart) => cart.lines.reduce((sum, line) => sum + line.quantity, 0));

  return (
    <DialogRoot open={open} onOpenChange={changeOpen}>
      {children}
      <DialogContent placement="right" title="Tu carrito" description={`${count} ${count === 1 ? "producto" : "productos"}`}
        dismissOnOutside initialFocus="title"
        headerAction={<DialogClose variant="secondary" className="shrink-0 rounded-full! px-0 text-2xl leading-none"
          aria-label="Cerrar carrito">×</DialogClose>}>
        <CartContents checkoutSession={checkoutSession} onNavigate={() => changeOpen(false)} />
      </DialogContent>
    </DialogRoot>
  );
}
