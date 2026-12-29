export type HeroPhoto = { src: string; alt: string };

export const timing = { photo: 5000, palette: 7000, slide: 950 };

export function uniquePhotos(photos: readonly (HeroPhoto | undefined)[]) {
  const unique = new Map<string, HeroPhoto>();
  for (const photo of photos) {
    if (photo?.src && !unique.get(photo.src)?.alt) unique.set(photo.src, photo);
  }
  return [...unique.values()];
}

export function replacePhoto(deck: readonly HeroPhoto[], slot: number) {
  if (deck.length <= 4 || slot < 0 || slot >= 4) return deck;
  const [incoming, ...waiting] = deck.slice(4);
  const visible = deck.slice(0, 4);
  waiting.push(visible[slot]);
  visible[slot] = incoming;
  return [...visible, ...waiting];
}
