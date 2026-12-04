import assert from "node:assert/strict";
import { test } from "node:test";
import { validateMedia } from "../apps/web/src/shared/media/validate.ts";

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
  assert.equal(validateMedia(mp4(30), "video/mp4").seconds, 30);
  assert.deepEqual(validateMedia(mp4(31), "video/mp4"), { ok: false, reason: "video-duration" });
  assert.deepEqual(validateMedia(mp4(5).subarray(0, -1), "video/mp4"), { ok: false, reason: "type" });
});
