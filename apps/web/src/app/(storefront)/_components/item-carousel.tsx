"use client";

import { Children, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "../../../shared/ui/button";

export function ItemCarousel({ title, children, wide = false }: { title: string; children: ReactNode; wide?: boolean }) {
  const titleId = useId();
  const trackId = useId();
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    function measure() {
      if (!list) return;
      const start = list.scrollLeft <= 1;
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
      setEdges((current) => current.start === start && current.end === end ? current : { start, end });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const item of list.children) observer.observe(item);
    list.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", measure);
    };
  }, [children]);

  function move(direction: -1 | 1) {
    const list = track.current;
    if (!list) return;
    const first = list.children[0]?.getBoundingClientRect();
    const second = list.children[1]?.getBoundingClientRect();
    if (first && second) list.scrollBy({ left: direction * (second.left - first.left) });
  }

  function navigate(event: KeyboardEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  const items = Children.toArray(children);
  const showControls = items.length > 1 && !(edges.start && edges.end);
  return (
    <section aria-labelledby={titleId} className="grid min-w-0 gap-4 sm:gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={titleId} className="theme-heading text-3xl leading-tight sm:text-4xl">{title}</h2>
        <div className="flex items-center gap-3">
          {!wide && <Link href="/catalogo" className="ui-link text-sm font-semibold">Ver todo</Link>}
          {showControls && <div className="flex gap-2">
            <Button variant="secondary" className="rounded-full! px-0 text-xl aria-disabled:opacity-45" aria-controls={trackId}
              aria-label={"Anterior en " + title} aria-disabled={edges.start} onClick={() => { if (!edges.start) move(-1); }}>‹</Button>
            <Button variant="secondary" className="rounded-full! px-0 text-xl aria-disabled:opacity-45" aria-controls={trackId}
              aria-label={"Siguiente en " + title} aria-disabled={edges.end} onClick={() => { if (!edges.end) move(1); }}>›</Button>
          </div>}
        </div>
      </div>
      <ul ref={track} id={trackId} aria-labelledby={titleId} tabIndex={items.length > 1 ? 0 : undefined}
        onKeyDown={navigate}
        className="flex min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-3 [scroll-padding-inline:0.25rem] focus-visible:outline-2 focus-visible:outline-primary motion-safe:scroll-smooth">
        {items.map((item, index) => (
          <li key={index} className={wide ? "min-w-0 shrink-0 basis-[86%] snap-start sm:basis-[calc((100%_-_1rem)/2)]"
            : "min-w-0 shrink-0 basis-[77%] snap-start sm:basis-[calc((100%_-_1rem)/2)] lg:basis-[calc((100%_-_2rem)/3)]"}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
