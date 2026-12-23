"use server";

import { createClient } from "@supabase/supabase-js";
import { checkoutResult, parseCheckoutRequest, type CheckoutResult } from "../../../shared/cart/checkout";
import { supabaseConfig } from "../../../shared/supabase/config";

export async function prepareCheckout(input: unknown): Promise<CheckoutResult> {
  const request = parseCheckoutRequest(input);
  if (!request) return { status: "error", message: "Revisá los productos del carrito antes de continuar." };

  const config = supabaseConfig();
  const failure: CheckoutResult = { status: "error", message: "No pudimos revisar el carrito. Intentá de nuevo." };
  if (!config) return failure;
  const client = createClient(config.url, config.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const variantIds = request.map((line) => line.variantId);
  const [quotes, contact] = await Promise.all([
    client.rpc("catalog_checkout_quotes_with_original_prices", { variant_ids: variantIds }),
    client.from("store_settings").select("whatsapp_number").eq("id", true).maybeSingle(),
  ]);
  if (quotes.error || contact.error) return failure;
  return checkoutResult(request, quotes.data, contact.data?.whatsapp_number ?? null);
}
