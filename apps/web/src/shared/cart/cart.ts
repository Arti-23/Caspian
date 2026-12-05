import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

type CartProduct = {
  variantId: string;
  slug: string;
  productName: string;
  variantName: string | null;
  unitPriceCents: number;
};

export type CartLine = CartProduct & { quantity: number };

type Cart = {
  lines: CartLine[];
  add: (product: CartProduct) => boolean;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  acceptQuote: (lines: CartLine[]) => void;
};

export const estimatedTotal = (lines: readonly CartLine[]) =>
  lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0);

export function createCart(storage?: StateStorage) {
  return createStore<Cart>()(persist((set, get) => ({
    lines: [],
    add: (product) => {
      const current = get().lines;
      const index = current.findIndex((line) => line.variantId === product.variantId);
      const lines = [...current];
      const line = { ...product, quantity: (current[index]?.quantity ?? 0) + 1 };
      if (index === -1) lines.push(line);
      else lines[index] = line;
      if (!Number.isSafeInteger(line.quantity) || !Number.isSafeInteger(estimatedTotal(lines))) return false;
      set({ lines });
      return true;
    },
    setQuantity: (variantId, quantity) => {
      if (!Number.isSafeInteger(quantity) || quantity < 1) return;
      const lines = get().lines.map((line) => line.variantId === variantId ? { ...line, quantity } : line);
      if (Number.isSafeInteger(estimatedTotal(lines))) set({ lines });
    },
    remove: (variantId) => set({ lines: get().lines.filter((line) => line.variantId !== variantId) }),
    acceptQuote: (lines) => set({ lines }),
  }), {
    name: "caspian-cart",
    storage: createJSONStorage(() => storage ?? localStorage),
    partialize: ({ lines }) => ({ lines }),
  }));
}
