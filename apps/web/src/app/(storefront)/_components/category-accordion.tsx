"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { advanceExpansion } from "./category-accordion-motion";
import { defaultHomepageTitles } from "../../../shared/catalog/homepage-titles";
import { Icon } from "./storefront-icons";
import styles from "./category-accordion.module.css";

type Category = {
  id: string;
  title: string;
  description?: string;
  image: { src: string; alt: string };
  href: string;
  order: number;
};

type Selection = { id: string; via: "hover" | "keyboard" | "tap" };
const horizontalQuery = "(min-width: 52rem) and (hover: hover) and (pointer: fine)";

function usePanelLayout(count: number, preview: boolean) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [narrow, setNarrow] = useState(false);

  useLayoutEffect(() => {
    const element = heading.current;
    if (!element || preview) return;
    // The heading spans the same width as the row and never resizes during a tap.
    // Reserve 22rem for readable copy, plus one 44px target per sibling.
    const minimum = 22 + (count - 1) * 2.75;
    function fit(width: number) {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      setNarrow(width < minimum * rem);
    }
    fit(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [count, preview]);

  return { heading, stacked: preview || narrow };
}

function useAccordion(categories: readonly Category[], stacked: boolean) {
  const [selection, setActive] = useState<Selection | null>(null);
  const active = selection && categories.some((item) => item.id === selection.id) ? selection : null;

  useEffect(() => {
    if (selection && !active) {
      setActive(null);
      return;
    }
    if (active?.via !== "hover") return;
    const media = window.matchMedia(horizontalQuery);
    if (stacked || !media.matches) {
      setActive(null);
      return;
    }
    // A hovered panel can be dismissed without moving focus into the accordion.
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) setActive(null);
    }
    function reset() { setActive(null); }
    media.addEventListener("change", reset);
    window.addEventListener("keydown", dismiss);
    return () => {
      media.removeEventListener("change", reset);
      window.removeEventListener("keydown", dismiss);
    };
  }, [active, selection, stacked]);

  const actions = useMemo(() => {
    const canHover = () => !stacked && window.matchMedia(horizontalQuery).matches;

    function hover(id: string, pointerType: string) {
      if (pointerType !== "mouse" || !canHover()) return;
      setActive((current) => current?.via === "keyboard" ? current : { id, via: "hover" });
    }

    function toggle(id: string, event: MouseEvent<HTMLButtonElement>) {
      const keyboard = event.detail === 0;
      const touch = event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType !== "mouse";
      if (!keyboard && !touch && canHover()) {
        setActive({ id, via: "hover" });
        return;
      }
      setActive((current) => current?.id === id ? null : { id, via: keyboard ? "keyboard" : "tap" });
    }

    return { setActive, hover, toggle };
  }, [stacked]);

  return { active, actions };
}

function usePanelSpring(expanded: boolean) {
  const panel = useRef<HTMLElement>(null);
  const spring = useRef({ position: 0, velocity: 0 });

  useLayoutEffect(() => {
    const element = panel.current;
    const target = expanded ? 1 : 0;
    if (!element || (spring.current.position === target && !spring.current.velocity)) return;
    let previous = performance.now();
    let frame: number | undefined;

    function update(now: number) {
      spring.current = advanceExpansion(spring.current, target, Math.max(0, now - previous) / 1000);
      previous = now;
      element?.style.setProperty("--progress", String(spring.current.position));
      if (spring.current.position !== target || spring.current.velocity) frame = requestAnimationFrame(update);
    }

    update(previous);
    return () => { if (frame !== undefined) cancelAnimationFrame(frame); };
  }, [expanded]);

  return panel;
}

const CategoryPanel = memo(function CategoryPanel({ item, index, via, actions }: {
  item: Category;
  index: number;
  via?: Selection["via"];
  actions: ReturnType<typeof useAccordion>["actions"];
}) {
  const { setActive, hover, toggle } = actions;
  const { id, title, description, image, href } = item;
  const detailsId = useId();
  const expanded = !!via;
  const panel = usePanelSpring(expanded);
  const trigger = useRef<HTMLButtonElement>(null);

  return <article ref={panel} className={styles.panel} data-expanded={expanded}
    // Moving edges can fire pointerenter under a stationary cursor. Only follow real movement.
    onPointerMove={expanded ? undefined : (event) => hover(id, event.pointerType)}
    onBlur={(event) => {
      if (via === "keyboard" && !event.currentTarget.contains(event.relatedTarget)) setActive(null);
    }}
    onKeyDown={(event) => {
      if (expanded && event.key === "Escape") {
        event.preventDefault();
        trigger.current?.focus({ preventScroll: true });
        setActive(null);
      }
    }}>
    <div className={styles.photo}>
      <Image {...image} fill unoptimized sizes="(min-width: 832px) 60vw, 100vw" className={styles.image} />
    </div>
    <div className={styles.shade} aria-hidden="true" />
    <h3>
      <button ref={trigger} type="button" className={styles.trigger} aria-expanded={expanded}
        aria-controls={detailsId} onClick={(event) => toggle(id, event)}>
        <span className={styles.compact}>
          <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className={styles.label}>{title}</span>
        </span>
        <span className={styles.disclosure} aria-hidden="true" />
      </button>
    </h3>
    <div id={detailsId} className={styles.details} inert={!expanded}
      onFocus={() => setActive({ id, via: "keyboard" })}>
      <div className={styles.content}>
        <span aria-hidden="true" className={styles.title}>{title}</span>
        <span aria-hidden="true" className={styles.divider} />
        <div className={styles.copy}>
          {description && <p className={styles.description}>{description}</p>}
          <Link href={href} prefetch={false} aria-label={"Explorar " + title} className={styles.cta}>
            Explorar <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </div>
  </article>;
});

export function CategoryAccordion({ categories, preview = false, headingText = defaultHomepageTitles.categories }: {
  categories: readonly Category[]; preview?: boolean; headingText?: string;
}) {
  const { heading, stacked } = usePanelLayout(categories.length, preview);
  const ordered = useMemo(() => [...categories].sort((a, b) => a.order - b.order), [categories]);
  const { active, actions } = useAccordion(ordered, stacked);
  const titleId = useId();
  if (!categories.length) return null;

  return <section className={styles.section} data-preview={preview || undefined} aria-labelledby={titleId}>
    <h2 ref={heading} id={titleId}>{headingText}</h2>
    <div className={styles.panels} data-stacked={stacked} data-active={!!active}
      style={{ "--count": categories.length } as CSSProperties}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && active?.via === "hover") actions.setActive(null);
      }}>
      {ordered.map((item, index) =>
        <CategoryPanel key={item.id} item={item} index={index}
          via={active?.id === item.id ? active.via : undefined} actions={actions} />)}
    </div>
  </section>;
}
