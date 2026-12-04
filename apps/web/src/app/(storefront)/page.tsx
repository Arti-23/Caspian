import Image from "next/image";
import { BrandLogo } from "../../shared/ui/brand-logo";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { TextLink } from "../../shared/ui/text-link";

export default async function HomePage() {
  const { theme, logoId, banners } = await loadPublicStore();
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      {logoId ? <Image src={"/media/" + logoId} width={128} height={128} unoptimized alt="" className="h-auto w-32" /> :
        <BrandLogo logo={theme.logo} alt="" />}
      <h1 className="theme-heading text-4xl">{theme.name}</h1>
      <TextLink href="/catalogo" className="mt-3 inline-block">Ver catálogo</TextLink>
      {banners.length > 0 && <div className="mt-8 grid gap-6">
        {banners.map((banner) => (
          <section key={banner.id} className="grid gap-3">
            <h2 className="theme-heading text-2xl">{banner.heading}</h2>
            <div className="relative aspect-video">
              <Image src={"/media/" + banner.media_id} alt="" fill unoptimized sizes="(max-width: 768px) 100vw, 720px" className="rounded-card object-cover" />
            </div>
          </section>
        ))}
      </div>}
    </main>
  );
}
