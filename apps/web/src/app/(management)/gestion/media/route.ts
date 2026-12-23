import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { createMediaStorage } from "../../../../shared/media/storage";
import { hasSameMediaOrigin } from "../../../../shared/media/response";
import { maxUploadBytes, validateMedia } from "../../../../shared/media/validate";
import { createManagementClient } from "../../../../shared/supabase/server";
import { managementAccess } from "../access";

function json(payload: object, status: number) {
  return NextResponse.json(payload, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function readUpload(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  try {
    const chunks: Buffer[] = [];
    let length = 0;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return Buffer.concat(chunks, length);
      length += chunk.value.byteLength;
      if (length > maxUploadBytes) {
        await reader.cancel();
        return;
      }
      chunks.push(Buffer.from(chunk.value));
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameMediaOrigin(request)) return json({ error: "origen" }, 403);
  const client = await createManagementClient();
  const access = await managementAccess(client);
  if (access === "unavailable") return json({ error: "servicio" }, 503);
  if (access !== "member" || !client) return json({ error: "acceso" }, access === "anonymous" ? 401 : 403);
  const storage = createMediaStorage();
  if (!storage) return json({ error: "servicio" }, 503);
  if (!request.body) return json({ error: "archivo" }, 400);
  if (Number(request.headers.get("content-length")) > maxUploadBytes) return json({ error: "size" }, 413);
  const bytes = await readUpload(request.body);
  if (!bytes) return json({ error: "size" }, 413);
  const media = validateMedia(bytes, request.headers.get("content-type") ?? "");
  if (!media.ok) return json({ error: media.reason }, media.reason === "size" ? 413 : 415);
  let content = bytes;
  if (media.kind === "image") {
    try {
      content = await sharp(bytes, { limitInputPixels: 16_000_000, failOn: "warning" })
        .rotate().toFormat(media.extension === "jpg" ? "jpeg" : media.extension).toBuffer();
    } catch {
      return json({ error: "type" }, 415);
    }
    if (content.length > maxUploadBytes) return json({ error: "size" }, 413);
  }
  const id = randomUUID();
  const objectName = id + "." + media.extension;
  const { error: uploadError } = await storage.upload(objectName, content, { contentType: media.type, upsert: false });
  if (uploadError) return json({ error: "almacenamiento" }, 502);
  const { error: insertError } = await client.from("media_assets").insert({
    id, object_name: objectName, kind: media.kind,
  });
  if (insertError) {
    // A network error may hide a successful insert. Only undo a definitive denial.
    if (insertError.code === "42501") await storage.remove([objectName]);
    return json({ error: "registro" }, 409);
  }
  return json({ id, kind: media.kind }, 201);
}
