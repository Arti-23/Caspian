import { NextResponse, type NextRequest } from "next/server";
import { createMediaService } from "../../../../../shared/media/storage";
import { hasSameMediaOrigin, isMediaId, mediaResponse } from "../../../../../shared/media/response";
import { createManagementClient } from "../../../../../shared/supabase/server";
import { managementAccess } from "../../access";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;
  const client = await createManagementClient();
  if (!isMediaId(id) || !client || await managementAccess(client) !== "member") return new Response(null, { status: 404 });
  return mediaResponse(request, async () => {
    if (await managementAccess(client) !== "member") return;
    const { data } = await client.from("media_assets").select("object_name").eq("id", id).eq("deleting", false).maybeSingle();
    return data?.object_name;
  });
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const json = (error: string, status: number) => NextResponse.json({ error }, {
    status, headers: { "Cache-Control": "private, no-store" },
  });
  if (!hasSameMediaOrigin(request)) return json("origen", 403);
  const { id } = await params;
  if (!isMediaId(id)) return json("archivo", 404);
  const client = await createManagementClient();
  if (!client || await managementAccess(client) !== "member") return json("acceso", 403);
  const service = createMediaService();
  if (!service) return json("servicio", 503);
  const { data: name, error } = await client.rpc("begin_media_delete", { asset_id: id });
  if (error) return json(error.code === "23503" ? "en-uso" : "registro", error.code === "23503" ? 409 : 403);
  if (typeof name !== "string") return json("archivo", 404);
  const { error: removalError } = await service.storage.from("store-media").remove([name]);
  if (removalError) return json("almacenamiento", 502);
  const { error: completionError } = await service.from("media_assets")
    .update({ deleted_at: new Date().toISOString() }).eq("id", id).eq("deleting", true);
  if (completionError) return json("registro", 502);
  return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
}
