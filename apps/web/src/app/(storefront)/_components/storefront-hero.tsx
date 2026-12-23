import Image from "next/image";
import Link from "next/link";
import { Icon } from "./storefront-icons";
import s from "./storefront-hero.module.css";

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

export function StorefrontHero({ heading, description, imageId, caspian }: {
  heading: string; description?: string | null; imageId?: string; caspian: boolean;
}) {
  const collage = caspian && !imageId;
  return <section className={[s.hero, imageId ? s.custom : collage ? "" : s.generic].join(" ")} aria-labelledby="storefront-hero">
    {collage && <div className={s.leftMount}>
      <Print src="/storefront/bolsas.webp" alt="Bolsa Cuadritos al hombro" />
      <Print src="/storefront/rayitas-detalle.webp" alt="Lona amarilla a rayas azules" />
    </div>}
    <div className={s.intro}>
      {caspian && <Needle />}
      <h1 id="storefront-hero">{collage ? <>Hecho a mano,<br /><em>para llevar.</em></> : heading}</h1>
      {(description || collage) && <p>{description || "Cartucheras, neceseres y bolsas de tela."}</p>}
      <Link href="/catalogo" className={s.cta}>Ver catálogo <Icon name="arrow" /></Link>
    </div>
    {(imageId || collage) && <div className={s.rightMount}>
      {imageId ? <Print src={"/media/" + imageId} alt="" /> : <>
        <Print src="/storefront/neceseres.webp" alt="Neceser Arcilla junto al espejo" />
        <Print src="/storefront/reticula-detalle.webp" alt="Bordado sobre algodón crudo" />
      </>}
    </div>}
  </section>;
}
