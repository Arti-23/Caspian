import Image from "next/image";
import Link from "next/link";
import { Icon } from "./storefront-icons";
import s from "./storefront-hero.module.css";

export const heroPhotoSlots = ["Principal derecha", "Principal izquierda", "Detalle izquierdo", "Detalle derecho"] as const;
type HeroPhoto = { src: string; alt: string };

const defaultPhotos: readonly HeroPhoto[] = [
  { src: "/storefront/neceseres.webp", alt: "Neceser Arcilla junto al espejo" },
  { src: "/storefront/bolsas.webp", alt: "Bolsa Cuadritos al hombro" },
  { src: "/storefront/rayitas-detalle.webp", alt: "Lona amarilla a rayas azules" },
  { src: "/storefront/reticula-detalle.webp", alt: "Bordado sobre algodón crudo" },
];

function Needle() {
  return <svg aria-hidden="true" className={s.needle} fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" viewBox="0 0 136 47">
    <path d="M3 30C20 38 40 7 51 17c13 12-11 20-7 8 4-11 25 29 45 6 6-7 6-18 13-20" />
    <path d="M56 43 100 8c8-6 12 0 5 5L56 43Z" />
    <path d="M101 11c10-3 20 11 32 4" />
  </svg>;
}

function Print({ src, alt }: { src: string; alt: string }) {
  return <div><Image src={src} alt={alt} fill unoptimized loading="eager" className="object-cover"
    sizes="(max-width: 740px) 45vw, 28vw" /></div>;
}

export function StorefrontHero({ heading, description, photos = [], caspian, previewId }: {
  heading: string; description?: string | null; photos?: readonly (HeroPhoto | undefined)[]; caspian: boolean; previewId?: string;
}) {
  const [right, left, leftDetail, rightDetail] = heroPhotoSlots.map((_, index) =>
    photos[index] ?? (caspian ? defaultPhotos[index] : undefined));
  const defaultCopy = caspian && !photos.some(Boolean);
  const collage = Boolean(left);
  const headingId = previewId ?? "storefront-hero";
  return <section className={[s.hero, collage ? "" : right ? s.custom : s.generic].join(" ")}
    data-preview={Boolean(previewId) || undefined} aria-labelledby={headingId}>
    {left && <div className={s.leftMount} data-hero-side="left">
      <Print {...left} />
      {leftDetail && <Print {...leftDetail} />}
    </div>}
    <div className={s.intro}>
      {caspian && <Needle />}
      <h1 id={headingId}>{defaultCopy ? <>Hecho a mano,<br /><em>para llevar.</em></> : heading}</h1>
      {(description || defaultCopy) && <p>{description || "Cartucheras, neceseres y bolsas de tela."}</p>}
      <Link href="/catalogo" className={s.cta}>Ver catálogo <Icon name="arrow" /></Link>
    </div>
    {right && <div className={s.rightMount} data-hero-side="right">
      <Print {...right} />
      {rightDetail && <Print {...rightDetail} />}
    </div>}
  </section>;
}
