import { NextResponse, type NextRequest } from "next/server";
import { hasSameMediaOrigin, isMediaId } from "../../../../../shared/media/response";
import { createManagementClient } from "../../../../../shared/supabase/server";
import { managementAccess } from "../../access";

export async function POST(request: NextRequest) {
  const json = (error: string, status: number) => NextResponse.json({ error }, {
    status, headers: { "Cache-Control": "private, no-store" },
  });
  if (!hasSameMediaOrigin(request)) return json("origen", 403);
  const client = await createManagementClient();
  if (!client || await managementAccess(client) !== "member") return json("acceso", 403);
  const value: unknown = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || !("product" in value) || !("assets" in value) ||
    typeof value.product !== "string" || !isMediaId(value.product) || !Array.isArray(value.assets) ||
    value.assets.length > 100 || !value.assets.every((id) => typeof id === "string" && isMediaId(id))) {
    return json("orden", 400);
  }
  const { error } = await client.rpc("reorder_product_media", { product: value.product, ordered_assets: value.assets });
  if (error) return json("orden", error.code === "22023" ? 409 : 403);
  return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
}
