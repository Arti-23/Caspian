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

type Box = { type: string; start: number; end: number };

function* boxes(bytes: Buffer, start: number, end: number): Generator<Box> {
  let offset = start;
  while (offset + 8 <= end) {
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    const header = size === 1 ? 16 : 8;
    if (end - offset < header) return;
    const length = size === 1 ? Number(bytes.readBigUInt64BE(offset + 8)) : size || end - offset;
    if (!Number.isSafeInteger(length) || length < header || length > end - offset) return;
    yield { type, start: offset + header, end: offset + length };
    offset += length;
  }
}

function childrenOf(bytes: Buffer, parent: Box) {
  const children = [...boxes(bytes, parent.start, parent.end)];
  return children.at(-1)?.end === parent.end ? children : [];
}

function timeHeader(bytes: Buffer, header: Box) {
  if (header.end <= header.start) return;
  const version = bytes[header.start];
  if (version !== 0 && version !== 1) return;
  const count = version === 0 ? 20 : 32;
  if (header.end - header.start < count) return;
  const scale = bytes.readUInt32BE(header.start + (version === 0 ? 12 : 20));
  const duration = version === 0 ? bytes.readUInt32BE(header.start + 16) : Number(bytes.readBigUInt64BE(header.start + 24));
  if (scale > 0 && Number.isSafeInteger(duration) && duration > 0) return { scale, seconds: duration / scale };
}

function trackTimeline(bytes: Buffer, track: Box) {
  const entries = childrenOf(bytes, track);
  const trackHeader = entries.find((entry) => entry.type === "tkhd");
  const media = entries.find((entry) => entry.type === "mdia");
  if (!trackHeader || trackHeader.end - trackHeader.start < 84 || !media) return;
  const mediaEntries = childrenOf(bytes, media);
  const handler = mediaEntries.find((entry) => entry.type === "hdlr");
  const header = mediaEntries.find((entry) => entry.type === "mdhd");
  const info = mediaEntries.find((entry) => entry.type === "minf");
  if (!handler || handler.end - handler.start < 12 || !header || !info) return;
  const kind = bytes.toString("latin1", handler.start + 8, handler.start + 12);
  if (kind !== "vide" && kind !== "soun") return;
  const time = timeHeader(bytes, header);
  const table = childrenOf(bytes, info).find((entry) => entry.type === "stbl");
  if (!time || !table) return;
  const samples = childrenOf(bytes, table);
  const descriptions = samples.find((entry) => entry.type === "stsd");
  const timing = samples.find((entry) => entry.type === "stts");
  const sizes = samples.find((entry) => entry.type === "stsz");
  if (!descriptions || descriptions.end - descriptions.start < 16 ||
    bytes.readUInt32BE(descriptions.start + 4) === 0 || !timing || !sizes || sizes.end - sizes.start < 12 ||
    timing.end - timing.start < 16) return;
  const entriesCount = bytes.readUInt32BE(timing.start + 4);
  if (entriesCount === 0 || timing.end - timing.start !== 8 + entriesCount * 8) return;
  let count = 0;
  let ticks = 0;
  for (let at = timing.start + 8; at < timing.end; at += 8) {
    const samplesCount = bytes.readUInt32BE(at);
    const delta = bytes.readUInt32BE(at + 4);
    if (samplesCount === 0 || delta === 0) return;
    count += samplesCount;
    ticks += samplesCount * delta;
  }
  const defaultSize = bytes.readUInt32BE(sizes.start + 4);
  if (!Number.isSafeInteger(ticks) || count !== bytes.readUInt32BE(sizes.start + 8) ||
    sizes.end - sizes.start !== 12 + (defaultSize === 0 ? count * 4 : 0)) return;
  return { kind, seconds: Math.max(time.seconds, ticks / time.scale) };
}

function mp4Seconds(bytes: Buffer): number | undefined {
  const top = childrenOf(bytes, { type: "", start: 0, end: bytes.length });
  if (top[0]?.type !== "ftyp" || top[0].end - top[0].start < 8 ||
    !top.some((box) => box.type === "mdat" && box.end > box.start) || top.some((box) => box.type === "moof")) return;
  const movie = top.find((box) => box.type === "moov");
  if (!movie) return;
  const children = childrenOf(bytes, movie);
  const header = children.find((box) => box.type === "mvhd");
  if (!header || children.some((box) => box.type === "mvex")) return;
  const time = timeHeader(bytes, header);
  const tracks = children.filter((box) => box.type === "trak").map((track) => trackTimeline(bytes, track));
  if (time && tracks.every((track) => track !== undefined) && tracks.some((track) => track.kind === "vide")) {
    return tracks.reduce((longest, track) => Math.max(longest, track.seconds), time.seconds);
  }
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
