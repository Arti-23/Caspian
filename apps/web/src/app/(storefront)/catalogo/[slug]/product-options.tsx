import Image from "next/image";
import { useState } from "react";
import { attributeGroups, type AttributeDisplay } from "../../../../shared/catalog/attribute-display";
import { storefrontMediaPath, type StorefrontMedia } from "../../../../shared/catalog/storefront-products";
import { formatCatalogPrice, type PublicVariant } from "../../../../shared/catalog/product-selection";
import { Icon } from "../../_components/storefront-icons";
import s from "../../_components/product.module.css";

export function ProductOptions({ variants, selected, onSelect, media, display }: {
  variants: readonly PublicVariant[];
  selected?: PublicVariant;
  media: readonly StorefrontMedia[];
  display?: AttributeDisplay[] | null;
  onSelect: (id: string) => void;
}) {
  const [adjustment, setAdjustment] = useState("");
  if (!selected || (variants.length === 1 && selected.is_default)) return null;

  const configuredKeys = new Set(display?.map(({ key }) => key));
  const groups = attributeGroups(variants, display)
    .filter(({ key, options }) => configuredKeys.size ? configuredKeys.has(key) : options.length > 1);
  const value = (variant: PublicVariant, key: string) => String(variant.attributes[key] ?? "").trim();
  const combinations = new Set(variants.map((variant) => JSON.stringify(groups.map(({ key }) => value(variant, key)))));
  const canGroup = combinations.size === variants.length && groups.length > 0 &&
    variants.every((variant) => groups.every(({ key }) => value(variant, key)));

  if (!canGroup) return <fieldset className={s.optionGroup}>
    <legend>Elegí una opción</legend>
    <div>{variants.map((variant) => <button key={variant.id} type="button" aria-pressed={variant.id === selected.id}
      onClick={() => onSelect(variant.id)}>
      <span>{variant.name}</span>{!variant.previewPricePending && <small>{formatCatalogPrice(variant.price_cents)}</small>}
      {variant.id === selected.id && <Icon name="check" />}
    </button>)}</div>
  </fieldset>;

  const incomplete = groups.some(({ key, options }, index) => options.some((option) => !variants.some((variant) =>
    value(variant, key) === option.value &&
    groups.slice(0, index).every((group) => value(variant, group.key) === value(selected, group.key)),
  )));

  return <div className={s.productOptions}>{groups.map(({ key, label, kind, options, affectsPrice }, index) => <fieldset key={key} className={s.optionGroup} data-kind={kind}>
    <legend>{label || key}</legend>
    <div>{options.map(({ value: option, description, swatch: configuredSwatch, imageId }) => {
      const eligible = variants.filter((variant) => value(variant, key) === option &&
        groups.slice(0, index).every((group) => value(variant, group.key) === value(selected, group.key)));
      const best = eligible.find((variant) => groups.slice(index + 1)
        .every((group) => value(variant, group.key) === value(selected, group.key))) ?? eligible[0];
      const prices = new Set(eligible.map((variant) => variant.price_cents));
      const checked = value(selected, key) === option;
      const photoIds = new Set(eligible.map((variant) => variant.photo_id));
      const inferredPhoto = photoIds.size === 1 ? best?.photo_id : undefined;
      const photo = media.find((item) => item.id === (imageId || inferredPhoto) && item.kind === "image");
      const swatch = kind === "color" ? configuredSwatch || (/^#[0-9a-f]{6}$/i.test(option) ? option : undefined) : undefined;
      return <button key={String(option)} type="button" aria-pressed={checked} disabled={!best}
        onClick={() => {
          if (!best) return;
          const changed = groups.slice(index + 1).filter((group) => value(best, group.key) !== value(selected, group.key))
            .map((group) => (group.label || group.key) + ": " + value(best, group.key));
          setAdjustment(changed.length ? "La combinación se ajustó a " + changed.join(" · ") + "." : "");
          onSelect(best.id);
        }}>
        {photo && kind !== "color" && <Image className={s.optionPhoto} src={storefrontMediaPath(photo)} alt=""
          width={36} height={36} unoptimized />}
        {swatch && <span className={s.optionSwatch} style={{ backgroundColor: swatch }} aria-hidden="true" />}
        <span className={s.optionCopy}>
          <strong>{option}</strong>
          {description && <small>{description}</small>}
          {prices.size === 1 && best && !eligible.some((variant) => variant.previewPricePending) && (affectsPrice ?? kind !== "color") && <small>{formatCatalogPrice(best.price_cents)}</small>}
        </span>
        {checked && <Icon name="check" />}
      </button>;
    })}</div>
  </fieldset>)}
    {incomplete && <p className="text-sm text-muted-foreground">
      Algunas opciones no se ofrecen con la combinación actual. Probá cambiar un atributo anterior.
    </p>}
    <span role="status" className="text-sm text-muted-foreground empty:hidden">{adjustment}</span>
  </div>;
}
