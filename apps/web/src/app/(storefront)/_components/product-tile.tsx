import Image from "next/image";
import Link from "next/link";
import type { PublicCatalogEntry } from "../../../shared/catalog/public-catalog";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";

export function ProductTile({ entry, carousel = false }: { entry: PublicCatalogEntry; carousel?: boolean }) {
  const Heading = carousel ? "h3" : "h2";
  return (
    <Link href={"/catalogo/" + entry.slug}
      className="group grid h-full content-start overflow-hidden rounded-card border border-border bg-card text-foreground shadow-raised transition-colors hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-muted">
        {entry.image_id ? (
          <Image src={"/media/" + entry.image_id} alt={entry.image_alt ?? ""} fill unoptimized
            sizes={carousel ? "(max-width: 639px) 78vw, (max-width: 1023px) 48vw, 290px"
              : "(max-width: 639px) 92vw, (max-width: 1023px) 49vw, 390px"}
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]" />
        ) : <span className="text-sm text-muted-foreground">Sin imagen</span>}
      </div>
      <div className="grid gap-2 p-4 sm:p-5">
        <Heading className="theme-heading text-lg leading-snug [overflow-wrap:anywhere] sm:text-xl">{entry.name}</Heading>
        {!carousel && entry.description && <p className="line-clamp-2 text-sm text-muted-foreground">{entry.description}</p>}
        <p className="font-semibold tabular-nums">{formatCatalogPrice(entry.price_cents)}</p>
        {!entry.available && <p className="text-sm text-muted-foreground">Sin disponibilidad</p>}
      </div>
    </Link>
  );
}
