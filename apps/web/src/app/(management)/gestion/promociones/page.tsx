import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { StatusBadge } from "../../../../shared/ui/status-badge";
import { ManagementDisclosure, ManagementFeedback, ManagementPage, ManagementSection } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { savePromotion } from "./actions";

export const dynamic = "force-dynamic";

type Target = { id: string; name: string };
type Offer = { id: string; name: string; product_id: string | null; category_id: string | null;
  discount_kind: string; discount_value: number; active: boolean };

function PromotionForm({ products, categories, offer }: { products: Target[]; categories: Target[]; offer?: Offer }) {
  const value = offer?.discount_kind === "fixed_amount" ? (offer.discount_value / 100).toFixed(2).replace(".", ",") :
    offer?.discount_value;
  const target = offer?.product_id ? "product:" + offer.product_id : offer?.category_id ? "category:" + offer.category_id : "";
  return (
    <form action={savePromotion} className="grid max-w-lg gap-3">
      {offer && <input type="hidden" name="id" value={offer.id} />}
      <label className="grid gap-1">Nombre<Input name="name" maxLength={160} required defaultValue={offer?.name} /></label>
      <label className="grid gap-1">Aplicar a
        <select className="ui-field min-h-11 px-3 py-2" name="target" required defaultValue={target}>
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
      <label className="flex min-h-11 items-center gap-2"><input name="active" type="checkbox" defaultChecked={offer?.active} />Activa</label>
      <Button type="submit">{offer ? "Guardar promoción" : "Crear promoción"}</Button>
    </form>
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
  return (
    <ManagementPage title="Promociones">
      <ManagementFeedback success={Boolean(params.ok) && "Promoción guardada."}
        error={params.error === "datos" ? "Revisá el destino y el valor del descuento."
          : params.error ? "No pudimos guardar la promoción." : undefined} />
      {offers.error || products.error || categories.error ? <ManagementFeedback error="No pudimos cargar las promociones." /> : (
        <ManagementSection title="Descuentos">
          <ManagementDisclosure label="Nueva promoción"><PromotionForm products={products.data} categories={categories.data} /></ManagementDisclosure>
          {offers.data.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay promociones.</p>}
          {offers.data.map((offer) => (
            <ManagementDisclosure key={offer.id} label={offer.name}
              status={<StatusBadge tone={offer.active ? "success" : "neutral"}>{offer.active ? "Activa" : "Inactiva"}</StatusBadge>}>
              <PromotionForm offer={offer} products={products.data} categories={categories.data} />
            </ManagementDisclosure>
          ))}
        </ManagementSection>
      )}
    </ManagementPage>
  );
}
