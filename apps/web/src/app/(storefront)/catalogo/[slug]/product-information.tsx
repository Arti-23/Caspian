"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import type { PublicVariant } from "../../../../shared/catalog/product-selection";
import type { StorefrontProduct } from "../../../../shared/catalog/storefront-products";
import s from "../../_components/product.module.css";

export function ProductInformation({ product, variant }: {
  product: StorefrontProduct;
  variant?: PublicVariant;
}) {
  const id = useId();
  const [chosen, setChosen] = useState<string>();
  const specifications = Object.entries({ ...product.specifications, ...variant?.attributes }).flatMap(([label, value]) => {
    if (!label.trim()) return [];
    if (typeof value === "number") return [[label, String(value)]];
    return typeof value === "string" && value.trim() ? [[label, value.trim()]] : [];
  });
  const tabs: { key: string; label: string; content: ReactNode }[] = [];
  if (specifications.length) tabs.push({
    key: "spec", label: "Ficha",
    content: <dl className={s.specifications}>{specifications.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>,
  });
  for (const [key, label, content] of [
    ["description", "Descripción", product.description],
    ["care", "Cuidados", product.care],
    ["delivery", "Entrega", product.delivery],
  ] as const) {
    if (key === "description" || content?.trim()) tabs.push({ key, label, content: <p className="whitespace-pre-line">{content}</p> });
  }
  if (!tabs.length) return null;
  const selected = tabs.find((tab) => tab.key === chosen) ?? tabs[0];

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1;
    const positions: Record<string, number> = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + last) % tabs.length,
      Home: 0,
      End: last,
    };
    const next = tabs[positions[event.key]];
    if (!next) return;
    event.preventDefault();
    setChosen(next.key);
    document.getElementById(id + "-" + next.key)?.focus();
  }

  return <div className={s.productInformation}>
    <div role="tablist" aria-label="Información del producto" className={s.informationTabs}>
      {tabs.map(({ key, label }, index) => <button key={key} type="button" role="tab"
        id={id + "-" + key} aria-selected={selected.key === key} aria-controls={id + "-panel-" + key}
        tabIndex={selected.key === key ? 0 : -1} onKeyDown={(event) => navigate(event, index)}
        onClick={() => setChosen(key)}>{label}</button>)}
    </div>
    {tabs.map(({ key, content }) => <div key={key} id={id + "-panel-" + key} role="tabpanel"
      aria-labelledby={id + "-" + key} hidden={selected.key !== key} tabIndex={0} className={s.informationPanel}>
      {content}
    </div>)}
  </div>;
}
