create function public.catalog_checkout_quotes_with_original_prices(variant_ids uuid[])
returns table (
  variant_id uuid, slug text, product_name text, variant_name text,
  price_cents integer, original_price_cents integer, available boolean
)
language sql stable security invoker set search_path = '' as $$
  select variant.id, product.slug, product.name,
    case when variant.is_default then null else variant.name end,
    quote.price_cents, quote.original_price_cents, quote.available
  from public.variants as variant
  join public.products as product on product.id = variant.product_id and product.published
  join lateral public.catalog_variant_prices(product.id) as quote on quote.variant_id = variant.id
  where cardinality(variant_ids) <= 500 and variant.id = any(variant_ids);
$$;

revoke execute on function public.catalog_checkout_quotes_with_original_prices(uuid[]) from public;
grant execute on function public.catalog_checkout_quotes_with_original_prices(uuid[]) to anon, authenticated;
