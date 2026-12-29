import { formatCatalogPrice } from "../../../../shared/catalog/product-selection";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { StatusBadge } from "../../../../shared/ui/status-badge";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementDeleteDialog } from "../../_components/management-delete-dialog";
import { ManagementFeedback, ManagementFields, ManagementPage } from "../../_components/management-page";
import { ManagementCreateCard, ManagementEditActions, ManagementRecordCard } from "../../_components/management-record-card";
import { requireManagementAccess } from "../access";
import { deletePromotion, savePromotion } from "./actions";

export const dynamic = "force-dynamic";

type Target = { id: string; name: string };
type Offer = { id: string; name: string; product_id: string | null; category_id: string | null;
  discount_kind: string; discount_value: number; active: boolean };

function PromotionForm({ products, categories, offer }: { products: Target[]; categories: Target[]; offer?: Offer }) {
  const value = offer?.discount_kind === "fixed_amount" ? (offer.discount_value / 100).toFixed(2).replace(".", ",") :
    offer?.discount_value;
  const target = offer?.product_id ? "product:" + offer.product_id : offer?.category_id ? "category:" + offer.category_id : "";
  const formId = offer ? `promocion-${offer.id}` : "promocion-nueva";
  return (
    <div className="grid min-w-0 gap-3">
      <form id={formId} action={savePromotion} className="grid gap-3">
        {offer && <input type="hidden" name="id" value={offer.id} />}
        <ManagementFields>
          <label className="grid gap-1">Nombre<Input name="name" maxLength={160} required defaultValue={offer?.name} /></label>
          <label className="grid gap-1">Aplicar a
            <select className="ui-field min-h-11 w-full min-w-0 px-3 py-2" name="target" required defaultValue={target}>
              <option value="">Elegí un producto o categoría</option>
              <optgroup label="Productos">{products.map(({ id, name }) => <option key={id} value={"product:" + id}>{name}</option>)}</optgroup>
              <optgroup label="Categorías">{categories.map(({ id, name }) => <option key={id} value={"category:" + id}>{name}</option>)}</optgroup>
            </select>
          </label>
          <label className="grid gap-1">Tipo
            <select className="ui-field min-h-11 px-3 py-2" name="kind" defaultValue={offer?.discount_kind ?? "percentage"}>
              <option value="percentage">Porcentaje entero</option><option value="fixed_amount">Monto fijo en ARS</option>
            </select>
          </label>
          <label className="grid gap-1">Valor del descuento
            <Input name="value" inputMode="decimal" maxLength={12} required defaultValue={value} />
          </label>
        </ManagementFields>
        <label className="flex min-h-11 items-center gap-2"><input name="active" type="checkbox" defaultChecked={offer?.active} />Activa</label>
      </form>
      {offer ? <ManagementEditActions formId={formId} label="Guardar promoción" recordName={offer.name}>
        <ManagementDeleteDialog label={`Eliminar promoción ${offer.name}`} title="Eliminar promoción"
          description={`Se eliminará «${offer.name}» y dejará de aplicarse su descuento.`}
          confirmLabel="Eliminar definitivamente" action={deletePromotion}
          fields={<input type="hidden" name="id" value={offer.id} />} />
      </ManagementEditActions> : <Button form={formId} type="submit" className="w-fit gap-2">
        <ManagementIcon name="plus" /> Crear promoción
      </Button>}
    </div>
  );
}

export default async function PromotionsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const client = await requireManagementAccess();
  const [params, offers, products, categories] = await Promise.all([
    searchParams,
    client.from("promotions").select("id,name,product_id,category_id,discount_kind,discount_value,active").order("name"),
    client.from("products").select("id,name").order("name"),
    client.from("categories").select("id,name").order("name"),
  ]);
  const productNames = new Map(products.data?.map(({ id, name }) => [id, name]));
  const categoryNames = new Map(categories.data?.map(({ id, name }) => [id, name]));
  return (
    <ManagementPage title="Promociones">
      <ManagementFeedback success={params.ok === "borrado" ? "Promoción eliminada." : params.ok === "1" && "Promoción guardada."}
        error={params.error === "datos" ? "Revisá el destino y el valor del descuento."
          : params.error === "borrado" ? "No pudimos eliminar la promoción. Revisá la lista y volvé a intentar."
            : params.error ? "No pudimos guardar la promoción." : undefined} />
      {offers.error || products.error || categories.error ? <ManagementFeedback error="No pudimos cargar las promociones." /> : (
        <>
          <ManagementCreateCard title="Nueva promoción" description="Aplicá un descuento a un producto o una categoría.">
            <PromotionForm products={products.data} categories={categories.data} />
          </ManagementCreateCard>
          <section aria-labelledby="promociones-descuentos" className="grid gap-3">
            <h2 id="promociones-descuentos" className="text-lg font-semibold">Descuentos</h2>
            {offers.data.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay promociones.</p> :
              <ul className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {offers.data.map((offer) => {
                  const target = offer.product_id ? productNames.get(offer.product_id) : categoryNames.get(offer.category_id);
                  const metric = offer.discount_kind === "percentage" ? `${offer.discount_value}% de descuento`
                    : `${formatCatalogPrice(offer.discount_value)} de descuento`;
                  return <li key={offer.id} className="min-w-0">
                    <ManagementRecordCard title={offer.name}
                      subtitle={`${offer.product_id ? "Producto" : "Categoría"} · ${target ?? "Sin nombre"}`}
                      visual={<span className="grid size-12 shrink-0 place-items-center rounded-control bg-accent-subtle text-accent-subtle-foreground">
                        <ManagementIcon name="promotion" />
                      </span>}
                      metric={metric}
                      status={<StatusBadge tone={offer.active ? "success" : "neutral"}>{offer.active ? "Activa" : "Inactiva"}</StatusBadge>}>
                      <PromotionForm offer={offer} products={products.data} categories={categories.data} />
                    </ManagementRecordCard>
                  </li>;
                })}
              </ul>}
          </section>
        </>
      )}
    </ManagementPage>
  );
}
