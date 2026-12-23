import { createClient } from "@supabase/supabase-js";
import { isMediaId, mediaResponse } from "../../../shared/media/response";
import { supabaseConfig } from "../../../shared/supabase/config";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const config = supabaseConfig();
  if (!config || !isMediaId(id)) return new Response(null, {
    status: 404, headers: { "Cache-Control": "private, no-store" },
  });
  const client = createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return mediaResponse(request, async () => {
    const { data } = await client.from("media_assets").select("object_name").eq("id", id).eq("deleting", false).maybeSingle();
    return data?.object_name;
  });
}
