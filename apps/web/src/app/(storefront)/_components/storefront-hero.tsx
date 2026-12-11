import Image from "next/image";
import Link from "next/link";

export function StorefrontHero({ heading, description, imageId }: {
  heading: string; description?: string | null; imageId?: string;
}) {
  return (
    <section className="relative isolate grid min-w-0 items-center overflow-hidden rounded-overlay border border-border bg-muted shadow-raised md:min-h-[25rem] md:p-8 lg:min-h-[31rem] lg:p-12">
      {imageId && <Image src={"/media/" + imageId} alt="" fill unoptimized preload
        sizes="(max-width: 1279px) 100vw, 1200px"
        className="-z-10 object-cover object-[58%_center] md:object-right" />}
      <div className={imageId
        ? "mt-48 grid min-w-0 max-w-[29rem] justify-items-start gap-4 bg-card p-6 sm:mt-72 sm:p-8 md:mt-0 md:rounded-card lg:p-10"
        : "grid min-w-0 max-w-[35rem] justify-items-start gap-4 p-6 sm:p-10"}>
        <h1 className="theme-heading max-w-[15ch] text-4xl leading-[1.1] tracking-tight [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">
          {heading}
        </h1>
        {description && <p className="max-w-[42ch] whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">{description}</p>}
        <Link href="/catalogo" className="ui-button inline-flex min-h-11 items-center gap-3 px-5 py-2.5">
          Explorar catálogo <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
