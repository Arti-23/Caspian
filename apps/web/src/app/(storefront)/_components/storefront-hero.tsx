import type { HeroCopy } from "../../../shared/catalog/hero-copy";
import Image from "next/image";
import Link from "next/link";
import { ScrapbookHero } from "./scrapbook-hero";
import { uniquePhotos, type HeroPhoto } from "./scrapbook-deck";
import { Icon } from "./storefront-icons";
import s from "./storefront-hero.module.css";

export const heroPhotoSlots = ["Arriba a la derecha", "Arriba a la izquierda", "Abajo a la izquierda", "Abajo a la derecha"] as const;

const defaultPhotos: readonly HeroPhoto[] = [
  { src: "/storefront/neceseres.webp", alt: "Neceser Arcilla junto al espejo" },
  { src: "/storefront/bolsas.webp", alt: "Bolsa Cuadritos al hombro" },
  { src: "/storefront/rayitas-detalle.webp", alt: "Lona amarilla a rayas azules" },
  { src: "/storefront/reticula-detalle.webp", alt: "Bordado sobre algodón crudo" },
];

function Print({ src, alt }: { src: string; alt: string }) {
  return <div><Image src={src} alt={alt} fill unoptimized loading="eager" className="object-cover"
    sizes="(max-width: 740px) 45vw, 28vw" /></div>;
}

export function StorefrontHero({ copy, heading, description, photos = [], caspian, previewId }: {
  copy: HeroCopy; heading: string; description?: string | null; photos?: readonly (HeroPhoto | undefined)[]; caspian: boolean; previewId?: string;
}) {
  if (caspian) {
    const deck = uniquePhotos(photos);
    const filled = deck.length < 4 ? uniquePhotos([...deck, ...defaultPhotos]).slice(0, 4) : deck;
    return <ScrapbookHero copy={copy} photos={filled} previewId={previewId} />;
  }
  const [right, left, leftDetail, rightDetail] = photos;
  const collage = Boolean(left);
  const headingId = previewId ?? "storefront-hero";
  return <section className={[s.hero, collage ? "" : right ? s.custom : s.generic].join(" ")}
    data-preview={Boolean(previewId) || undefined} aria-labelledby={headingId}>
    {left && <div className={s.leftMount} data-hero-side="left">
      <Print {...left} />
      {leftDetail && <Print {...leftDetail} />}
    </div>}
    <div className={s.intro}>

      <h1 id={headingId}>{heading}</h1>
      {description && <p>{description}</p>}
      <Link href="/catalogo" className={s.cta}>Ver catálogo <Icon name="arrow" /></Link>
    </div>
    {right && <div className={s.rightMount} data-hero-side="right">
      <Print {...right} />
      {rightDetail && <Print {...rightDetail} />}
    </div>}
  </section>;
}
