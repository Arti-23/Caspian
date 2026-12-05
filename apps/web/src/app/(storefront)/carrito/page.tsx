import { TextLink } from "../../../shared/ui/text-link";
import { privateMetadata } from "../../../shared/catalog/seo";
import { CartContents } from "./cart-contents";

export const metadata = { title: "Carrito", ...privateMetadata };

export default function CartPage() {
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:px-6">
      <header className="grid gap-3">
        <TextLink href="/catalogo">Volver al catálogo</TextLink>
        <h1 className="theme-heading text-4xl">Carrito</h1>
      </header>
      <CartContents />
    </main>
  );
}
