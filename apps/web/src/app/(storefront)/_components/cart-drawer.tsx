"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { DialogClose, DialogContent, DialogRoot } from "../../../shared/ui/dialog";
import { CartContents } from "../carrito/cart-contents";

const OpenCart = createContext<(() => void) | null>(null);

export function useOpenCart() {
  return useContext(OpenCart);
}

export function CartDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [checkoutSession, setCheckoutSession] = useState(0);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setCheckoutSession((session) => session + 1);
  }
  return (
    <DialogRoot open={open} onOpenChange={changeOpen}>
      <OpenCart.Provider value={() => changeOpen(true)}>{children}</OpenCart.Provider>
      <DialogContent placement="right" title="Tu carrito" className="bg-background! sm:max-w-120!"
        dismissOnOutside initialFocus="title"
        headerAction={<DialogClose variant="secondary" className="shrink-0 rounded-full! px-0 text-2xl leading-none"
          aria-label="Cerrar carrito">×</DialogClose>}>
        <CartContents checkoutSession={checkoutSession} onNavigate={() => changeOpen(false)} />
      </DialogContent>
    </DialogRoot>
  );
}
