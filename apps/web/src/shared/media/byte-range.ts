export function readByteRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/u.exec(header.trim());
  if (!match || size <= 0) return;
  const [, first, last] = match;
  if (!first && !last) return;
  if (!first) {
    const suffix = Number(last);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(first);
  const end = last ? Number(last) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) return;
  return { start, end: Math.min(end, size - 1) };
}
