import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

type CartProduct = {
  variantId: string;
  slug: string;
  productId?: string;
  productName: string;
  variantName: string | null;
  unitPriceCents: number;
  originalUnitPriceCents?: number;
  imageId?: string;
};

export type CartLine = CartProduct & { quantity: number };

type Cart = {
  lines: CartLine[];
  add: (product: CartProduct, quantity?: number) => boolean;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  acceptQuote: (lines: CartLine[]) => CartLine[];
};

export const estimatedTotal = (lines: readonly CartLine[]) =>
  lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0);

export const lineSavings = ({ originalUnitPriceCents, unitPriceCents, quantity }: CartLine) =>
  Math.max(0, (originalUnitPriceCents ?? unitPriceCents) - unitPriceCents) * quantity;

export function createCart(storage?: StateStorage) {
  return createStore<Cart>()(persist((set, get) => ({
    lines: [],
    add: (product, quantity = 1) => {
      if (!Number.isSafeInteger(quantity) || quantity < 1) return false;
      const current = get().lines;
      const index = current.findIndex((line) => line.variantId === product.variantId);
      const lines = [...current];
      const line = { ...product, quantity: (current[index]?.quantity ?? 0) + quantity };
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
    acceptQuote: (quote) => {
      const currentById = new Map(get().lines.map((line) => [line.variantId, line]));
      const lines = quote.map((line) => {
        const current = currentById.get(line.variantId);
        if (!current) return line;
        return {
          ...line,
          variantName: line.variantName ?? current.variantName,
          ...(current.productId && { productId: current.productId }),
          ...(current.imageId && { imageId: current.imageId }),
        };
      });
      set({ lines });
      return lines;
    },
  }), {
    name: "caspian-cart",
    storage: createJSONStorage(() => storage ?? localStorage),
    partialize: ({ lines }) => ({ lines }),
  }));
}
