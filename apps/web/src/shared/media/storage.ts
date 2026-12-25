import "server-only";

import { createSupabaseServiceClient } from "../supabase/server";

export { createSupabaseServiceClient as createMediaService };

export function createMediaStorage() {
  return createSupabaseServiceClient()?.storage.from("store-media");
}
