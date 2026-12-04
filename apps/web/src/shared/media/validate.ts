export const maxUploadBytes = 4_000_000;
const maxVideoSeconds = 30;

const imageTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

type ImageType = keyof typeof imageTypes;

type MediaValidation =
  | { ok: true; kind: "image"; type: ImageType; extension: (typeof imageTypes)[ImageType] }
  | { ok: true; kind: "video"; type: "video/mp4"; extension: "mp4"; seconds: number }
  | { ok: false; reason: "size" | "type" | "video-duration" };

function* boxes(bytes: Buffer, start: number, end: number) {
  let offset = start;
  while (offset + 8 <= end) {
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const header = size === 1 ? 16 : 8;
    if (end - offset < header) return;
    const length = size === 1 ? Number(bytes.readBigUInt64BE(offset + 8)) : size || end - offset;
    if (!Number.isSafeInteger(length) || length < header || length > end - offset) return;
    yield { type, start: offset + header, end: offset + length };
    offset += length;
  }
}

function mp4Seconds(bytes: Buffer): number | undefined {
  const top = [...boxes(bytes, 0, bytes.length)];
  if (top.at(-1)?.end !== bytes.length || top[0]?.type !== "ftyp" ||
    top[0].end - top[0].start < 8 || !top.some((box) => box.type === "mdat" && box.end > box.start)) return;
  const movie = top.find((box) => box.type === "moov");
  if (!movie) return;
  const children = [...boxes(bytes, movie.start, movie.end)];
  const header = children.find((box) => box.type === "mvhd");
  if (children.at(-1)?.end !== movie.end || !header || header.end <= header.start) return;
  const hasVideo = children.some((track) => track.type === "trak" &&
    [...boxes(bytes, track.start, track.end)].some((media) => media.type === "mdia" &&
      [...boxes(bytes, media.start, media.end)].some((handler) => handler.type === "hdlr" &&
        handler.end - handler.start >= 12 && bytes.toString("ascii", handler.start + 8, handler.start + 12) === "vide")));
  if (!hasVideo) return;
  const version = bytes[header.start];
  if (version !== 0 && version !== 1) return;
  const count = version === 0 ? 20 : 32;
  if (header.end - header.start < count) return;
  const scale = bytes.readUInt32BE(header.start + (version === 0 ? 12 : 20));
  const duration = version === 0 ? bytes.readUInt32BE(header.start + 16) : Number(bytes.readBigUInt64BE(header.start + 24));
  if (scale > 0 && Number.isSafeInteger(duration) && duration > 0) return duration / scale;
}

export function validateMedia(bytes: Buffer, declaredType: string): MediaValidation {
  if (bytes.length === 0 || bytes.length > maxUploadBytes) return { ok: false, reason: "size" };
  if (declaredType === "video/mp4") {
    const seconds = mp4Seconds(bytes);
    if (seconds === undefined) return { ok: false, reason: "type" };
    return seconds <= maxVideoSeconds
      ? { ok: true, kind: "video", type: declaredType, extension: "mp4", seconds }
      : { ok: false, reason: "video-duration" };
  }
  const isJpeg = bytes.length > 4 && bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) &&
    bytes.subarray(-2).equals(Buffer.from([255, 217]));
  const isPng = bytes.length >= 45 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    bytes.toString("ascii", 12, 16) === "IHDR" && bytes.toString("ascii", bytes.length - 8, bytes.length - 4) === "IEND";
  const isWebp = bytes.length >= 20 && bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.readUInt32LE(4) === bytes.length - 8 && bytes.toString("ascii", 8, 12) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16));
  const type = isJpeg ? "image/jpeg" : isPng ? "image/png" : isWebp ? "image/webp" : undefined;
  return type && type === declaredType ? { ok: true, kind: "image", type, extension: imageTypes[type] }
    : { ok: false, reason: "type" };
}
