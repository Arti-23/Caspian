create or replace function public.catalog_product(product_slug text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'id', product.id,
    'slug', product.slug,
    'name', product.name,
    'description', product.description,
    'summary', product.product_information ->> 'summary',
    'highlights', product.product_information ->> 'highlights',
    'care', product.product_information ->> 'care',
    'delivery', product.product_information ->> 'delivery',
    'specifications', product.product_information -> 'specifications',
    'attribute_display', product.product_information -> 'attribute_display',
    'variants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', variant.id,
        'name', variant.name,
        'is_default', variant.is_default,
        'attributes', variant.attributes,
        'photo_id', variant.photo_id,
        'price_cents', quote.price_cents,
        'original_price_cents', quote.original_price_cents,
        'available', quote.available
      ) order by variant.is_default desc, variant.created_at, variant.id)
      from public.catalog_variant_prices(product.id) as quote
      join public.variants as variant on variant.id = quote.variant_id
    ), '[]'::jsonb),
    'media', coalesce((
      select jsonb_agg(jsonb_build_object('id', asset.id, 'kind', asset.kind, 'alt_text', asset.alt_text)
        order by placement.position, asset.id)
      from public.product_media as placement
      join public.media_assets as asset on asset.id = placement.media_id and not asset.deleting
      where placement.product_id = product.id
    ), '[]'::jsonb)
  )
  from public.products as product
  where product.slug = product_slug and product.published;
$$;

revoke execute on function public.catalog_product(text) from public;
grant execute on function public.catalog_product(text) to anon, authenticated;
