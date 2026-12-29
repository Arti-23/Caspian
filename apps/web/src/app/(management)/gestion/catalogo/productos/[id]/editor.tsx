"use client";

import { SpecificationFields } from "./specification-fields";
import { ProductCategoryField } from "./product-category-field";
import { HighlightFields } from "./highlight-fields";
import { AttributeDisplayFields } from "./attribute-display-fields";
import { attributeGroups } from "../../../../../../shared/catalog/attribute-display";
import styles from "./editor.module.css";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { parseVariantAttributes, priceCents } from "../../../../../../shared/catalog/management-form";
import { affectsPrice, inheritSharedPrices, sharedPricing, withPriceRules } from "../../../../../../shared/catalog/product-pricing";
import { PriceField, VariantMatrix } from "./variant-matrix";
import { ProductLivePreview } from "./product-live-preview";
import { EditorNavigation, ProductReview, reviewStep, type ReviewItem } from "./editor-navigation";
import { blankVariant, draftAttributeGroups, inspectAttributeDrafts, reconcileVariants, type AttributeDraft, type VariantRow } from "../../../../../../shared/catalog/product-combinations";
import type { CatalogItem } from "../../../../../../shared/catalog/public-catalog";
import type { Theme } from "../../../../../../shared/theme/presets";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { DialogClose, DialogContent, DialogRoot } from "../../../../../../shared/ui/dialog";
import { ManagementIcon } from "../../../../_components/management-icon";
import { ManagementFields, ManagementSection } from "../../../../_components/management-page";
import type { StorefrontProduct } from "../../../../../../shared/catalog/storefront-products";
import { saveProduct } from "../../actions";
import { ProductMediaFields, type ProductAsset } from "./product-media-form";

type Variant = { id: string; name: string; attributes: Record<string, unknown>; price_cents: number; commercial_enabled: boolean; photo_id: string | null };
type Product = { id: string; name: string; description: string; published: boolean; revision: number; product_information?: Pick<StorefrontProduct, "attribute_display" | "summary" | "highlights" | "specifications" | "care" | "delivery"> & { detailed_description?: boolean } };
type Category = { id: string; name: string; published: boolean };
type Promotion = { product_id: string | null; category_id: string | null; discount_kind: string; discount_value: number };

function serializeAttributes(row: VariantRow) {
  const options = Object.entries(row.attributes).map(([key, value]) => key + ": " + value);
  if (row.specifics) options.push(row.specifics);
  return options.join("\n");
}

function variantCount(count: number) {
  return count + (count === 1 ? " variante" : " variantes");
}

export function ProductEditor({ product, initialVariants, initialAssets, categories, categoryIds, promotions, theme }: {
  product?: Product; initialVariants: (Variant & { is_default: boolean })[];
  initialAssets: ProductAsset[]; categories: Category[]; categoryIds: string[]; promotions: Promotion[]; theme: Theme;
}) {
  const [message, action, pending] = useActionState(saveProduct, "");
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message && !pending) feedback.current?.focus();
  }, [message, pending]);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<ProductAsset[]>(initialAssets);
  const [showPreview, setShowPreview] = useState(false);
  const [section, setSection] = useState(0);
  const [reviewed, setReviewed] = useState(false);
  const editor = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [summaryText, setSummary] = useState(product?.product_information?.summary ?? "");
  const [detailedDescription, setDetailedDescription] = useState(() =>
    product?.product_information?.detailed_description ?? Boolean(product?.product_information?.summary?.trim()));
  const descriptionId = useId();
  const summaryHintId = useId();
  const summary = detailedDescription ? summaryText : "";
  const [highlights, setHighlights] = useState(product?.product_information?.highlights ?? "");
  const [care, setCare] = useState(product?.product_information?.care ?? "");
  const [delivery, setDelivery] = useState(product?.product_information?.delivery ?? "");
  const [specifications, setSpecifications] = useState(Object.entries(product?.product_information?.specifications ?? {})
    .map(([key, value]) => key + ": " + String(value)).join("\n"));
  const [published, setPublished] = useState(product?.published ?? false);
  const [selected, setSelected] = useState(categoryIds);
  const [simple, setSimple] = useState(!initialVariants.length || initialVariants.some((variant) => variant.is_default));
  const display = product?.product_information?.attribute_display;
  const configured = new Set(display?.map(({ key }) => key));
  const hasOption = (key: string) => display ? configured.has(key) :
    initialVariants.every((variant) => Object.hasOwn(variant.attributes, key));
  const [rows, setRows] = useState<VariantRow[]>(() => initialVariants.length ? initialVariants.map((variant, key) => ({
    key, id: variant.id, name: variant.name, enabled: variant.commercial_enabled, photo: variant.photo_id ?? "",
    price: (variant.price_cents / 100).toFixed(2).replace(".", ","),
    attributes: Object.fromEntries(Object.entries(variant.attributes).filter(([label]) => hasOption(label))
      .map(([label, value]) => [label.trim().toLowerCase(), String(value)])),
    specifics: Object.entries(variant.attributes).filter(([label]) => !hasOption(label))
      .map(([label, value]) => label + ": " + String(value)).join("\n"),
  })) : [blankVariant(0)]);
  const [attributeDrafts, setAttributeDrafts] = useState(() => draftAttributeGroups(
    withPriceRules(attributeGroups(initialVariants, display).filter(({ key }) => hasOption(key)), rows),
  ));
  const [replacement, setReplacement] = useState<ReturnType<typeof reconcileVariants>>();
  const [confirmSimple, setConfirmSimple] = useState(false);
  const attributeError = inspectAttributeDrafts(attributeDrafts).error;
  const imageOptions = images.filter((image) => image.kind === "image");
  const imageIds = new Set(imageOptions.map(({ id }) => id));
  const offeredRows = rows.filter((row) => simple || row.enabled);
  const primaryPrice = rows[0]?.price ?? "";

  function updatePrice(price: string) {
    setRows(rows.map((row) => ({ ...row, price })));
  }

  function useSinglePrice() {
    setRows([{ ...blankVariant(0), id: rows[0]?.id, price: primaryPrice }]);
    setSimple(true);
    setAttributeDrafts([]);
  }

  function applyVariants(next: ReturnType<typeof reconcileVariants>) {
    setSimple(false);
    setRows(next.rows);
    setAttributeDrafts(next.groups);
    setReplacement(undefined);
  }

  function changeAttributes(next: AttributeDraft[]) {
    if (!next.length) {
      if (attributeDrafts.some((group) => group.sourceKey)) useSinglePrice();
      else setAttributeDrafts([]);
      return;
    }
    const plan = inspectAttributeDrafts(next);
    if (!plan.combinations) {
      setAttributeDrafts(next);
      return;
    }
    const sameOptions = next.length === attributeDrafts.length && next.every((group) => {
      const stored = attributeDrafts.find(({ uid }) => uid === group.uid);
      return stored && group.key === stored.key && stored.options.length === group.options.length &&
        group.options.every((option, index) => stored.options[index].uid === option.uid && stored.options[index].value === option.value);
    });
    if (sameOptions) {
      if (next.some((group, index) => affectsPrice(group) !== affectsPrice(attributeDrafts[index]))) {
        setRows(inheritSharedPrices(next, rows));
      }
      setAttributeDrafts(next);
      return;
    }
    const result = reconcileVariants(next, plan.combinations, rows, simple);
    // Removing a group or option has its own confirmation. Also protect older, manually named rows.
    const removedOption = next.length < attributeDrafts.length || next.some((group) =>
      group.options.length < (attributeDrafts.find((current) => current.uid === group.uid)?.options.length ?? 0));
    if (!removedOption && !simple && result.removed.length) setReplacement(result);
    else applyVariants(result);
  }

  function goTo(index: number) {
    setShowPreview(false);
    setSection(index);
    if (index === reviewStep) setReviewed(true);
    requestAnimationFrame(() => {
      const panel = editor.current?.querySelector<HTMLElement>('[data-editor-section="' + index + '"]');
      panel?.focus({ preventScroll: true });
      const top = editor.current?.getBoundingClientRect().top ?? 0;
      if (top < 64) editor.current?.scrollIntoView({ block: "start" });
    });
  }

  function togglePreview(open: boolean) {
    setShowPreview(open);
    requestAnimationFrame(() => editor.current?.scrollIntoView({ block: "start" }));
  }

  const snapshot = JSON.stringify({ name, description, summary, detailedDescription, highlights, care, delivery, specifications, published,
    selected, simple, rows, attributeDrafts, images: images.map(({ id }) => id) });
  const initialSnapshot = useRef(snapshot);
  const dirty = initialSnapshot.current !== snapshot;

  useEffect(() => {
    if (!dirty || pending) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    function warnNavigation(event: Event) {
      if (!window.confirm("Hay cambios sin guardar. ¿Querés salir del editor?")) event.preventDefault();
    }
    function warnSubmit(event: Event) {
      if (event.target instanceof HTMLFormElement && event.target.hasAttribute("data-editor-exit")) warnNavigation(event);
    }
    window.addEventListener("beforeunload", warn);
    window.addEventListener("management:navigate", warnNavigation);
    document.addEventListener("submit", warnSubmit, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("management:navigate", warnNavigation);
      document.removeEventListener("submit", warnSubmit, true);
    };
  }, [dirty, pending]);
  const activePromotions = promotions.filter(({ product_id, category_id }) =>
    (product_id && product_id === product?.id) ||
    (category_id && selected.includes(category_id) && categories.some(({ id, published }) => id === category_id && published)));
  const parsedAttributes = new Map(rows.map((row) => [row.key, parseVariantAttributes(serializeAttributes(row))]));
  const invalidDetails = new Set(rows.filter((row) => !parsedAttributes.get(row.key)).map((row) => row.key));
  const previewAttributeDisplay = attributeGroups(simple ? [] : rows, attributeDrafts.map((group) => ({
    key: group.key.trim().toLowerCase(), label: group.label || group.key.trim(), kind: group.kind, affectsPrice: affectsPrice(group),
    options: group.options.map(({ value, description, swatch, imageId }) => ({
      value: value.trim(), description, swatch: group.kind === "color" ? swatch : undefined,
      imageId: group.kind === "pattern" && imageId && imageIds.has(imageId) ? imageId : undefined,
    })),
  })));
  const attributeDisplay = JSON.stringify(previewAttributeDisplay);
  const pricing = sharedPricing(previewAttributeDisplay, rows);
  const conflicts = new Set(pricing?.fields.flatMap((field) => field.conflicts.length ? field.keys : []));
  const priceCount = pricing?.fields.length ?? rows.length;
  const priceSummary = priceCount === 1 ? "1 precio" : priceCount + " precios";
  const specs = parseVariantAttributes(specifications);
  const preview: CatalogItem = {
    id: "preview", slug: "vista-previa", name: name.trim() || "Nombre del producto", description, summary, highlights, care, delivery,
    specifications: specs ?? {}, attribute_display: previewAttributeDisplay,
    variants: offeredRows.flatMap((row, index) => {
      const cents = conflicts.has(row.key) ? undefined : priceCents(row.price.trim());
      if (simple && cents === undefined) return [];
      const price = cents ?? 0;
      const discount = Math.max(0, ...activePromotions.map(({ discount_kind, discount_value }) =>
        discount_kind === "percentage" ? Math.round(price * discount_value / 100) : Math.min(price, discount_value)));
      return [{
        id: String(row.key), name: simple ? "Estándar" : row.name.trim() || "Variante " + (index + 1),
        attributes: simple ? {} : parsedAttributes.get(row.key) ?? {},
        price_cents: price - discount, original_price_cents: price, is_default: simple, available: true,
        previewPricePending: cents === undefined, photo_id: imageIds.has(row.photo) ? row.photo : null,
      }];
    }),
    media: images.flatMap(({ id, kind, alt_text }) =>
      kind ? [{ id, kind, alt_text, src: "/gestion/media/" + id }] : []),
  };

  const prices = pricing ? pricing.fields.map(({ value }) => value) : rows.map(({ price }) => price);
  const invalidPrices = prices.filter((value) => priceCents(value.trim()) === undefined).length;
  const priceError = conflicts.size ? "Elegí un precio común para las variantes con importes distintos."
    : invalidPrices ? (simple ? "Ingresá el precio del producto." :
      invalidPrices === 1 ? "Revisá el precio pendiente." : "Revisá " + invalidPrices + " precios.")
    : !simple && rows.some((row) => !row.name.trim()) ? "Hay variantes sin nombre."
    : invalidDetails.size ? "Revisá los nombres y valores de las características."
    : published && !offeredRows.length ? "Elegí al menos una variante para ofrecer." : undefined;
  const specsError = !specs || Object.keys(specs).length > 50 ? "Completá cada característica con un nombre único y un valor." : undefined;
  const highlightsError = highlights.length > 1200 ? "Las características destacadas superan los 1200 caracteres." : undefined;
  const review: ReviewItem[] = [
    { section: 0, summary: [name, ...categories.filter(({ id }) => selected.includes(id)).map(({ name }) => name)].join(" · "),
      error: name.trim() ? highlightsError : "Escribí el nombre del producto." },
    { section: 1, summary: imageOptions.length ? imageOptions.length + (imageOptions.length === 1 ? " foto" : " fotos") : "Sin foto",
      error: uploading ? "Subiendo imágenes…" : !product && !imageOptions.length ? "Subí una foto principal." : undefined,
      optional: !imageOptions.length },
    { section: 2, summary: attributeDrafts.map(({ key, label }) => label || key).join(" · ") || "Sin atributos",
      error: attributeError?.message ?? (attributeDisplay.length > 160000 ? "Reducí los textos de las opciones." : undefined),
      optional: !attributeDrafts.length },
    { section: 3, summary: simple ? "Precio único · $ " + primaryPrice :
      offeredRows.length + " de " + variantCount(rows.length) + " para ofrecer · " + priceSummary, error: priceError },
    { section: 4, summary: [specifications.trim() && "Características", care.trim() && "Cuidados", delivery.trim() && "Entrega"]
      .filter(Boolean).join(" · ") || "Opcional", error: specsError, optional: !specifications.trim() && !care.trim() && !delivery.trim() },
  ];
  const canSave = !review.some((item) => item.error) && !pending;
  const nextLabel = section === 2 && !simple && !attributeError ? "Ver " + variantCount(rows.length)
    : section === 4 ? "Revisar producto" : "Siguiente";

  return (
    <div ref={editor} className={styles.editor} data-preview-open={showPreview}>
      <EditorNavigation items={review} reviewed={reviewed} section={section} goTo={goTo}
        dirty={dirty} preview={showPreview} onPreview={togglePreview} />
      <form action={action} aria-busy={pending} className={styles.form} noValidate onSubmit={(event) => {
        if (section !== reviewStep || !canSave) event.preventDefault();
      }}>
        {product && <><input type="hidden" name="id" value={product.id} /><input type="hidden" name="revision" value={product.revision} /></>}
        <input type="hidden" name="mode" value={simple ? "simple" : "variants"} />
        <input type="hidden" name="variantCount" value={rows.length} />
        <input type="hidden" name="attributeDisplay" value={attributeDisplay} />
        {rows.map((row, index) => {
          const prefix = "variant-" + index + "-";
          return <div hidden key={row.key}>
            <input type="hidden" name={prefix + "id"} value={row.id ?? ""} />
            <input type="hidden" name={prefix + "price"} value={conflicts.has(row.key) ? "" : row.price} />
            {!simple && <>
              <input type="hidden" name={prefix + "name"} value={row.name} />
              <input type="hidden" name={prefix + "offer"} value={row.enabled ? "enabled" : "disabled"} />
              <input type="hidden" name={prefix + "attributes"} value={serializeAttributes(row)} />
              <input type="hidden" name={prefix + "photo"} value={imageIds.has(row.photo) ? row.photo : ""} />
            </>}
          </div>;
        })}
        <div data-editor-section="0" tabIndex={-1} hidden={section !== 0}>
          <ManagementSection title="Información general">
            <div className={styles.essentials}>
              <label className="grid min-w-0 gap-1">Nombre del producto
                <Input name="name" required maxLength={160} placeholder="Ej. Bolsa de lino" value={name}
                  aria-invalid={reviewed && !name.trim()} onChange={(event) => setName(event.target.value)} />
              </label>
              {simple || (pricing && !pricing.axes.length && !conflicts.size) ? <PriceField value={primaryPrice} onChange={updatePrice} reviewed={reviewed} /> :
                <button type="button" className={styles.link + " self-end"} onClick={() => goTo(3)}>
                  {variantCount(rows.length)} <ManagementIcon name="chevron" className="size-4!" />
                </button>}
            </div>
            {reviewed && !name.trim() && <p role="status" className="text-sm text-danger-foreground">Escribí el nombre del producto.</p>}
            {categories.length > 0 && <ProductCategoryField categories={categories} selected={selected} onChange={setSelected} />}
            <div className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <label htmlFor={descriptionId}>{detailedDescription ? "Descripción completa" : "Descripción"}</label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" name="detailedDescription" checked={detailedDescription}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      if (!checked && !description.trim()) setDescription(summaryText);
                      setDetailedDescription(checked);
                    }} />
                  Descripción detallada
                </label>
              </div>
              <textarea id={descriptionId} className="ui-field min-h-24 w-full px-3 py-2" name="description" maxLength={8000}
                value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
              {detailedDescription && <div className="grid gap-1">
                <label className="grid gap-1">Descripción resumida
                  <textarea aria-describedby={summaryHintId} className="ui-field px-3 py-2" name="summary" maxLength={500}
                    value={summaryText} onChange={(event) => setSummary(event.currentTarget.value)} />
                </label>
                <p id={summaryHintId} className="text-sm text-muted-foreground">Se muestra debajo del nombre en la ficha.</p>
              </div>}
            </div>
            <input type="hidden" name="highlights" value={highlights} />
            <HighlightFields initialValue={product?.product_information?.highlights ?? ""} onChange={setHighlights} />
            {highlightsError && <p role="status" className="text-sm text-danger-foreground">{highlightsError}</p>}
          </ManagementSection>
        </div>
        <div data-editor-section="1" tabIndex={-1} hidden={section !== 1}>
          <ManagementSection id="fotos-producto" title="Fotografías" description="La primera foto se usa como portada.">
            <ProductMediaFields items={images} setItems={setImages} onPending={setUploading} allowVideos={Boolean(product)} />
          </ManagementSection>
        </div>
        <div data-editor-section="2" tabIndex={-1} hidden={section !== 2}>
          <ManagementSection title="Atributos y opciones" description={attributeDrafts.length ?
            "Cada combinación de opciones genera una variante." : "Si el cliente puede elegir entre varias opciones, agregalas acá."}>
            <AttributeDisplayFields groups={attributeDrafts} images={imageOptions} onChange={changeAttributes} error={attributeError} />
            <div className={styles.attributeSummary} role="status">
              {attributeError ? <span>Al completar las opciones, las variantes se actualizan automáticamente.</span>
                : simple ? <span>El producto se ofrece con un solo precio.</span>
                : <><span>{attributeDrafts.map((group) =>
                  (group.label || group.key) + " (" + group.options.filter(({ value }) => value.trim()).length + ")").join(" × ")}</span>
                  <strong>{variantCount(rows.length)} · {priceSummary}</strong></>}
              {!attributeError && conflicts.size > 0 && <span className="text-danger-foreground">
                Hay precios distintos para la misma opción. Elegí el importe en Variantes y precios.
              </span>}
            </div>
          </ManagementSection>
        </div>
        <div data-editor-section="3" tabIndex={-1} hidden={section !== 3}>
          <ManagementSection title="Variantes y precios">
            {attributeError && <button type="button" className="rounded-control bg-danger p-3 text-start text-sm text-danger-foreground"
              onClick={() => goTo(2)}>{attributeError.message} Volver a Atributos</button>}
            {simple ? <>
              <PriceField value={primaryPrice} onChange={updatePrice} reviewed={reviewed} />
              <button type="button" className={styles.link} onClick={() => goTo(2)}>
                <ManagementIcon name="plus" className="size-4!" /> Configurar atributos y variantes
              </button>
              {!attributeDrafts.length && <button type="button" className={styles.link} onClick={() => {
                setRows([{ ...rows[0], name: "" }]);
                setSimple(false);
              }}>Crear variantes manualmente</button>}
            </> : <>
              <VariantMatrix key={rows.map(({ key }) => key).join("-")} rows={rows} images={imageOptions} setRows={setRows} reviewed={reviewed}
                invalidDetails={invalidDetails} generated={!!attributeDrafts.length} pricing={pricing}
                onAdd={() => {
                  if (attributeDrafts.length) goTo(2);
                  else if (rows.length < 99) setRows([...rows, blankVariant(Math.max(...rows.map(({ key }) => key)) + 1)]);
                }}
                onRemove={(key) => {
                  if (rows.length === 1) useSinglePrice();
                  else setRows(rows.filter((row) => row.key !== key));
                }} />
              <button type="button" className={styles.link} onClick={() => setConfirmSimple(true)}>Quitar todas las variantes</button>
            </>}
          </ManagementSection>
        </div>
        <div data-editor-section="4" tabIndex={-1} hidden={section !== 4}>
          <ManagementSection title="Ficha técnica">
            <input type="hidden" name="specifications" value={specifications} />
            <SpecificationFields initial={product?.product_information?.specifications} onChange={setSpecifications} />
            {specsError && <p role="status" className="text-sm text-danger-foreground">{specsError}</p>}
            <ManagementFields>
              <label className="grid gap-1">Cuidados
                <textarea className="ui-field min-h-20 px-3 py-2" name="care" maxLength={4000} value={care}
                  onChange={(event) => setCare(event.target.value)} />
              </label>
              <label className="grid gap-1">Entrega
                <textarea className="ui-field min-h-20 px-3 py-2" name="delivery" maxLength={4000} value={delivery}
                  onChange={(event) => setDelivery(event.target.value)} />
              </label>
            </ManagementFields>
          </ManagementSection>
        </div>
        <div data-editor-section="5" tabIndex={-1} hidden={section !== reviewStep}>
          <ProductReview items={review} goTo={goTo} published={published} setPublished={setPublished} creating={!product} />
          {message && <p role="alert" ref={feedback} tabIndex={-1} className="mt-3 rounded-control bg-danger p-3 text-sm text-danger-foreground">{message}</p>}
        </div>
        <div className={styles.footer}>
          {section > 0 && <button type="button" className={styles.link} onClick={() => goTo(section - 1)}>
            <ManagementIcon name="chevron" className="size-4! rotate-180" /> Anterior
          </button>}
          {section === 1 && simple && !attributeDrafts.length &&
            <button type="button" className={styles.link} onClick={() => goTo(reviewStep)}>Ir a revisión</button>}
          {section === reviewStep ?
            <Button key="save" type="submit" className="ms-auto gap-2" disabled={!canSave}>
              <ManagementIcon name="save" className="size-4!" />
              {pending ? "Guardando…" : product ? "Guardar cambios" : published ? "Publicar producto" : "Guardar borrador"}
            </Button> :
            <Button key="next" className="ms-auto gap-2" onClick={() => goTo(section + 1)}>
              {nextLabel} <ManagementIcon name="arrow" className="size-4!" />
            </Button>}
        </div>
      </form>
      <ProductLivePreview theme={theme} entry={preview} />
      <DialogRoot open={Boolean(replacement)} onOpenChange={(open) => { if (!open) setReplacement(undefined); }}>
        <DialogContent title="Actualizar variantes" initialFocus="title"
          description="Al guardar se quitarán las variantes que no coincidan con estas opciones. Las demás conservarán sus precios y fotos.">
          <div className="flex flex-wrap gap-2">
            <DialogClose variant="secondary">Cancelar</DialogClose>
            <DialogClose onClick={() => { if (replacement) applyVariants(replacement); }}>Actualizar variantes</DialogClose>
          </div>
        </DialogContent>
      </DialogRoot>
      <DialogRoot open={confirmSimple} onOpenChange={setConfirmSimple}>
        <DialogContent title="Quitar todas las variantes" initialFocus="title"
          description="Se conservará el primer precio y se quitarán los atributos y variantes al guardar.">
          <div className="flex flex-wrap gap-2">
            <DialogClose variant="secondary">Cancelar</DialogClose>
            <DialogClose variant="destructive" onClick={useSinglePrice}>Quitar variantes</DialogClose>
          </div>
        </DialogContent>
      </DialogRoot>
    </div>
  );
}
