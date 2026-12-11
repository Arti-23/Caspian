import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { validateMedia } from "../apps/web/src/shared/media/validate.ts";
import { readByteRange } from "../apps/web/src/shared/media/byte-range.ts";

function box(type, body) {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(body.length + 8);
  header.write(type, 4);
  return Buffer.concat([header, body]);
}

function mp4(seconds) {
  const header = Buffer.alloc(20);
  header.writeUInt32BE(1000, 12);
  header.writeUInt32BE(seconds * 1000, 16);
  const handler = Buffer.alloc(12);
  handler.write("vide", 8);
  const track = box("trak", box("mdia", box("hdlr", handler)));
  return Buffer.concat([
    box("ftyp", Buffer.from("isom\0\0\0\0")),
    box("moov", Buffer.concat([box("mvhd", header), track])),
    box("mdat", Buffer.from([1])),
  ]);
}

test("valida el formato, rechaza tamaños fuera del límite y acota la duración del MP4", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2kAAAAASUVORK5CYII=", "base64",
  );
  assert.deepEqual(validateMedia(png, "image/png"), { ok: true, kind: "image", type: "image/png", extension: "png" });
  assert.deepEqual(validateMedia(png, "image/jpeg"), { ok: false, reason: "type" });
  assert.deepEqual(validateMedia(Buffer.alloc(4_000_001), "image/png"), { ok: false, reason: "size" });
  assert.deepEqual(validateMedia(mp4(30), "video/mp4"), { ok: false, reason: "type" });
  assert.deepEqual(validateMedia(mp4(5).subarray(0, -1), "video/mp4"), { ok: false, reason: "type" });
  const clip = readFileSync(new URL("./fixtures/media-blue-1s.mp4", import.meta.url));
  assert.equal(validateMedia(clip, "video/mp4").seconds, 1);
  const longMovie = Buffer.from(clip);
  const movieHeader = longMovie.indexOf("mvhd") + 4;
  longMovie.writeUInt32BE(31 * longMovie.readUInt32BE(movieHeader + 12), movieHeader + 16);
  assert.deepEqual(validateMedia(longMovie, "video/mp4"), { ok: false, reason: "video-duration" });
  const longTrack = Buffer.from(clip);
  const timing = longTrack.indexOf("stts") + 4;
  longTrack.writeUInt32BE(longTrack.readUInt32BE(timing + 12) * 31, timing + 12);
  assert.deepEqual(validateMedia(longTrack, "video/mp4"), { ok: false, reason: "video-duration" });
});

test("interpreta rangos de video sin admitir posiciones inválidas ni rangos múltiples", () => {
  assert.deepEqual(readByteRange("bytes=4-7", 10), { start: 4, end: 7 });
  assert.deepEqual(readByteRange("bytes=4-", 10), { start: 4, end: 9 });
  assert.deepEqual(readByteRange("bytes=-2", 10), { start: 8, end: 9 });
  assert.deepEqual(readByteRange("bytes=8-14", 10), { start: 8, end: 9 });
  for (const invalid of ["bytes=-", "bytes=10-", "bytes=9-8", "bytes=1-2,4-5", "bytes=-0"]) {
    assert.equal(readByteRange(invalid, 10), undefined);
  }
});
