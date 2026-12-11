"use client";

import { useStore } from "zustand";
import { createCart } from "./cart";

const cart = createCart();

export function useCart<T>(selector: (state: ReturnType<typeof cart.getState>) => T): T {
  return useStore(cart, selector);
}
