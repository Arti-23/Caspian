import { ManagementFeedback, ManagementPage, ManagementSection } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { MediaLibrary } from "./library";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const client = await requireManagementAccess();
  const [assets, products, links] = await Promise.all([
    client.from("media_assets").select("id, kind, alt_text, deleting, deleted_at")
      .is("deleted_at", null).order("created_at", { ascending: false }),
    client.from("products").select("id, name").order("name"),
    client.from("product_media").select("product_id, media_id, position").order("position"),
  ]);
  const productMedia = (products.data ?? []).map((product) => ({
    ...product,
    assets: (links.data ?? []).filter((link) => link.product_id === product.id).map((link) => link.media_id),
  })).filter((product) => product.assets.length > 1);
  return (
    <ManagementPage title="Archivos">
      {assets.error || products.error || links.error ? <ManagementFeedback error="No pudimos cargar la biblioteca." /> :
        <ManagementSection title="Biblioteca de archivos">
          <MediaLibrary assets={assets.data ?? []} productMedia={productMedia} />
        </ManagementSection>}
    </ManagementPage>
  );
}
