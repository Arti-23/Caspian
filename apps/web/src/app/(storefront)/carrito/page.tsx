import { TextLink } from "../../../shared/ui/text-link";
import { privateMetadata } from "../../../shared/catalog/seo";
import { CartContents } from "./cart-contents";

export const metadata = { title: "Carrito", ...privateMetadata };

export default function CartPage() {
  return (
    <main className="mx-auto grid max-w-4xl gap-6 px-4 pt-6 sm:px-8 sm:pt-9">
      <header className="grid gap-3 rounded-overlay border border-border bg-linear-to-br from-card to-accent-subtle px-5 py-7 sm:px-9">
        <TextLink href="/catalogo" className="w-fit text-sm">← Volver al catálogo</TextLink>
        <h1 className="theme-heading text-4xl sm:text-5xl">Carrito</h1>
      </header>
      <CartContents />
    </main>
  );
}
