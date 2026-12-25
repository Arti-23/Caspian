"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import styles from "./category-accordion.module.css";

const horizontalQuery = "(min-width: 52rem) and (hover: hover) and (pointer: fine)";

function subscribeToLayout(onChange: () => void) {
  const media = window.matchMedia(horizontalQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

type Category = {
  id: string;
  title: string;
  description?: string;
  image: { src: string; alt: string };
  href: string;
  order: number;
};

export function CategoryAccordion({ categories, preview = false }: { categories: readonly Category[]; preview?: boolean }) {
  const [touchLayout, setTouchLayout] = useState(false);
  const widePointer = useSyncExternalStore(subscribeToLayout, () => window.matchMedia(horizontalQuery).matches, () => false);
  const horizontal = widePointer && !touchLayout && !preview;
  const prefix = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  const [keyboard, setKeyboard] = useState<string | null>(null);
  const [tapped, setTapped] = useState<string | null>(null);
  const ordered = [...categories].sort((a, b) => a.order - b.order);
  const currentTap = ordered.some(({ id }) => id === tapped) ? tapped : ordered[0]?.id;
  const open = horizontal ? keyboard ?? hovered : currentTap;

  if (!ordered.length) return null;

  return <section className={styles.section} data-preview={preview || undefined} aria-labelledby={prefix + "-title"}>
    <h2 id={prefix + "-title"}>En cada momento</h2>
    <div className={styles.panels} data-touch={touchLayout || preview} onPointerLeave={(event) => {
      if (event.pointerType === "mouse") setHovered(null);
    }}>
      {ordered.map(({ id, title, description, image, href }) => {
        const expanded = id === open;
        const detailsId = prefix + "-panel-" + id;
        return <article key={id} className={styles.panel} data-expanded={expanded}
          onPointerEnter={(event) => {
            if (horizontal && event.pointerType === "mouse") setHovered(id);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setKeyboard((active) => active === id ? null : active);
            }
          }}
          onKeyDown={(event) => {
            if (!horizontal || !expanded || event.key !== "Escape") return;
            event.preventDefault();
            event.currentTarget.querySelector("button")?.focus();
            setKeyboard(null);
            setHovered(null);
          }}>
          <Image {...image} fill unoptimized sizes="(min-width: 832px) 60vw, 100vw" className={styles.image} />
          <div className={styles.shade} aria-hidden="true" />
          <div className={styles.content}>
            <h3>
              <button type="button" className={styles.trigger} aria-controls={detailsId} aria-expanded={expanded}
                onClick={(event) => {
                  if (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === "touch") {
                    setTouchLayout(true);
                    setTapped(id);
                  } else if (!horizontal) {
                    setTapped(id);
                  } else if (event.detail === 0) {
                    setKeyboard(expanded ? null : id);
                    setHovered(null);
                  }
                }}>
                {title}<span aria-hidden="true" className={styles.indicator} />
              </button>
            </h3>
            <div id={detailsId} className={styles.details} inert={!expanded}
              onFocus={() => { if (horizontal) setKeyboard(id); }}>
              <div className={styles.detailsInner}>
                {description && <p>{description}</p>}
                <Link href={href} aria-label={"Explorar " + title} className={styles.cta}>
                  Explorar colección <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
