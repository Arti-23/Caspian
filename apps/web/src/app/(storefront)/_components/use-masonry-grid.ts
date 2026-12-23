import { useLayoutEffect, useRef } from "react";

export function useMasonryGrid(order: string, enabled: boolean, animateOnReorder = false) {
  const grid = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<HTMLElement, { x: number; y: number }>());

  useLayoutEffect(() => {
    const container = grid.current;
    if (!container) return;
    if (!enabled) {
      delete container.dataset.packed;
      positions.current.clear();
      return;
    }
    const cards = [...container.querySelectorAll<HTMLElement>(":scope > article")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animations: Animation[] = [];
    container.dataset.packed = "true";
    const step = Number.parseFloat(getComputedStyle(container).gridAutoRows);

    function pack(animate: boolean) {
      const spans = cards.map((card) => Math.ceil(card.offsetHeight / step));
      cards.forEach((card, index) => {
        const rows = String(spans[index]);
        if (card.style.getPropertyValue("--piece-rows") !== rows) card.style.setProperty("--piece-rows", rows);
      });

      const layout = new Map<HTMLElement, { x: number; y: number }>();
      for (const card of cards) {
        const before = positions.current.get(card);
        const x = card.offsetLeft;
        const y = card.offsetTop;
        layout.set(card, { x, y });
        if (animate && !reduce && before && (before.x !== x || before.y !== y)) {
          animations.push(card.animate([
            { transform: "translate(" + (before.x - x) + "px, " + (before.y - y) + "px)", opacity: .65 },
            { transform: "none", opacity: 1 },
          ], { duration: 200, easing: "ease-out" }));
        }
      }
      positions.current = layout;
    }

    pack(animateOnReorder);
    const observer = new ResizeObserver(() => pack(false));
    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [order, enabled, animateOnReorder]);

  return grid;
}
