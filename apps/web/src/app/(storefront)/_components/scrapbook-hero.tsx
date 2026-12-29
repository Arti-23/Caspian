"use client";

import type { HeroCopy } from "../../../shared/catalog/hero-copy";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { replacePhoto, timing, type HeroPhoto } from "./scrapbook-deck";
import { desktopThread, shapes } from "./scrapbook-art";
import s from "./scrapbook.module.css";

const mobileThread = "M-10 45 C88 0 219 15 204 101 C196 144 145 116 171 83 S347 49 365 160 C377 223 290 175 329 159 S399 320 355 417 C312 495 212 546 220 580 C229 620 278 572 211 564 S36 645 27 508 C19 430 94 466 54 489 S-10 420 23 313 Q45 246 -7 209";
const drawings = [
  ["flower", 33, 13, 7, 32, 1], ["sprig", 68, 15, 92, 67, 1.05],
  ["spark", 50, 8, 50, 7, .74], ["heart", 33, 80, 8, 65, .76],
  ["button", 8, 49, 51, 93, .93], ["scissors", 69, 82, 49, 82, 1.1],
  ["needle", 91, 48, 93, 31, .94], ["sprig", 30, 61, 7, 48, .72],
  ["spark", 70, 40, 93, 51, .66],
] as const;

function Background({ note }: { note: string }) {
  return <div aria-hidden="true" className={s.art}>
    {[desktopThread, mobileThread].map((path, i) =>
      <svg key={path} className={i ? s.mobile : s.desktop} viewBox={i ? "0 0 390 625" : "0 0 1000 600"} preserveAspectRatio="none">
        <path d={path} pathLength="1" className={s.thread} />
        <path d={path} className={s.running} />
      </svg>)}
    <span className={s.fabric} />
    {note && <span className={s.note}>{note}</span>}
    {drawings.map(([shape, x, y, mx, my, scale], i) =>
      <svg key={i} className={s.sketch} viewBox="-46 -46 92 100" style={{
        "--x": x + "%", "--y": y + "%", "--mx": mx + "%", "--my": my + "%",
        "--scale": scale, "--delay": (-1 - i * .57) + "s",
      } as CSSProperties}>
        <path pathLength="1" d={shapes[shape]} />
      </svg>)}
  </div>;
}

function Heading({ copy, id }: { copy: HeroCopy; id: string }) {
  const { title, stitched } = copy;
  const width = Math.max(400, stitched.length * 52);
  return <h1 id={id} className={s.heading} data-long={title.length > 8 || undefined}>
    {title}
    {stitched && <>
      <span className="sr-only"> {stitched}</span>
      <svg viewBox={`0 0 ${width} 108`} aria-hidden="true">
        <text x="50%" y="80" textAnchor="middle">{stitched}</text>
      </svg>
    </>}
  </h1>;
}

function Gallery({ photos, playing }: {
  photos: readonly HeroPhoto[]; playing: boolean;
}) {
  const [deck, setDeck] = useState(photos);
  const focusSlot = useRef<number | null>(null);
  const [slide, setSlide] = useState<{ slot: number; entering: boolean } | null>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const canChange = deck.length > 4;

  function swap(slot: number) {
    if (gallery.current?.children[slot] === document.activeElement) focusSlot.current = slot;
    setDeck(current => replacePhoto(current, slot));
  }

  useLayoutEffect(() => {
    if (focusSlot.current === null) return;
    gallery.current?.querySelectorAll("button")[focusSlot.current]?.focus({ preventScroll: true });
    focusSlot.current = null;
  }, [deck]);

  function advance(slot: number) {
    const next = gallery.current?.querySelectorAll("img")[4];
    if (slide || !canChange || !next?.complete || !next.naturalWidth) return;
    turn.current = (slot + 1) % 4;
    if (!playing) swap(slot);
    else setSlide({ slot, entering: false });
  }

  useEffect(() => {
    if (!playing) setSlide(null);
  }, [playing]);

  const tick = useEffectEvent(() => {
    const buttons = gallery.current;
    if (buttons?.querySelector(":focus-visible")) return;
    if (matchMedia("(hover: hover)").matches && buttons?.querySelector(":hover")) return;
    advance(turn.current);
  });
  useEffect(() => {
    if (!playing || !canChange) return;
    const timer = window.setInterval(tick, timing.photo);
    return () => window.clearInterval(timer);
  }, [playing, canChange]);

  return <div ref={gallery} className={s.gallery}>
    {deck.slice(0, 5).map(({ src, alt }, slot) => {
      const spare = slot === 4;
      const changing = slide?.slot === slot;
      const label = alt || ["Del taller", "Textiles", "Detalles", "Caspian Deco"][slot] || "Foto";
      return <button type="button" key={src} className={s.print} data-slot={slot}
        aria-hidden={spare || undefined} tabIndex={spare || !canChange ? -1 : 0}
        aria-label={canChange ? "Cambiar foto · " + label : label} disabled={!canChange}
        data-slide={changing ? slide.entering ? "in" : "out" : undefined}
        onClick={() => advance(slot)}
        onAnimationEnd={() => {
          if (!changing) return;
          if (!slide.entering) swap(slot);
          setSlide(slide.entering ? null : { slot, entering: true });
        }}>
        <span className={s.picture}>
          <Image src={src} alt="" fill unoptimized loading="eager" fetchPriority={spare ? "low" : "auto"}
            onError={() => setDeck(current => current.filter(item => item.src !== src))} />
        </span>
        <span className={s.caption}>{label}</span>
      </button>;
    })}
  </div>;
}

export function ScrapbookHero({ copy, photos, previewId }: {
  copy: HeroCopy; photos: readonly HeroPhoto[]; previewId?: string;
}) {
  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [palette, setPalette] = useState(0);
  const still = reduced || Boolean(previewId);
  const playing = visible && !still;
  const id = previewId ?? "storefront-hero";

  useEffect(() => {
    if (!root.current || previewId) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let inside = false;
    function sync() {
      setVisible(inside && !document.hidden);
      setReduced(media.matches);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inside = entry.isIntersecting;
      sync();
    });
    observer.observe(root.current);
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [previewId]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setPalette(value => (value + 1) % 4), timing.palette);
    return () => window.clearInterval(timer);
  }, [playing]);

  return <section ref={root} data-preview={Boolean(previewId) || undefined} className={s.frame} aria-labelledby={id}>
    <div className={s.hero} data-palette={palette} data-paused={!playing || undefined}
      data-static={still || undefined} style={{ "--half-slide": timing.slide / 2 + "ms" } as CSSProperties}>
      <Background note={copy.note} />
      <Gallery key={photos.map(item => item.src).join("|")} photos={photos} playing={playing} />
      <div className={s.copy}>
        {copy.eyebrow && <span className={s.eyebrow}>{copy.eyebrow}</span>}
        <Heading id={id} copy={copy} />
        {copy.description && <p>{copy.description}</p>}
        <Link className={s.cta} href="/catalogo">{copy.button} <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
    {previewId && copy.note && <p className={s.notePreview}>{copy.note}</p>}
  </section>;
}
