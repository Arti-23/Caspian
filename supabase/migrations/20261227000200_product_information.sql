alter table public.products add column product_information jsonb not null default '{}'
  check (jsonb_typeof(product_information) = 'object');

create function public.save_catalog_product_information(
  target uuid, expected_revision integer, product_slug text, product_name text,
  product_description text, should_publish boolean, simple boolean, category_ids uuid[],
  variants jsonb, media_ids uuid[], information jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  saved uuid;
begin
  if target is null then
    saved := public.create_catalog_product_with_photos(product_slug, product_name, product_description,
      should_publish, simple, category_ids, variants, media_ids);
  else
    saved := public.save_catalog_product(target, expected_revision, product_slug, product_name, product_description,
      should_publish, simple, category_ids, variants);

    if media_ids is distinct from (
      select coalesce(array_agg(media_id order by position, media_id), array[]::uuid[])
      from public.product_media where product_id = saved
    ) then
      perform public.replace_ordered_product_media(saved, expected_revision + 1, media_ids);
    end if;
  end if;

  update public.products set product_information = information where id = saved;
  return saved;
end;
$$;

revoke execute on function public.save_catalog_product_information(uuid, integer, text, text, text, boolean, boolean, uuid[], jsonb, uuid[], jsonb)
  from public, anon;
grant execute on function public.save_catalog_product_information(uuid, integer, text, text, text, boolean, boolean, uuid[], jsonb, uuid[], jsonb)
  to authenticated;

create or replace function public.catalog_product(product_slug text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'id', product.id,
    'slug', product.slug,
    'name', product.name,
    'description', product.description,
    'summary', product.product_information ->> 'summary',
    'care', product.product_information ->> 'care',
    'delivery', product.product_information ->> 'delivery',
    'specifications', product.product_information -> 'specifications',
    'variants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', variant.id,
        'name', variant.name,
        'is_default', variant.is_default,
        'attributes', variant.attributes,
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
create or replace function public.duplicate_catalog_product(source uuid, expected_revision integer, request_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  original public.products%rowtype;
  recorded private.product_duplications%rowtype;
  copied uuid := gen_random_uuid();
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if request_id is null or source is null or expected_revision is null or expected_revision < 0 then
    raise exception using errcode = '22023', message = 'Duplicate request and source revision required';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 0));
  select * into recorded from private.product_duplications as entry where entry.request_id = duplicate_catalog_product.request_id;
  if found then
    if recorded.source_id <> source or not exists (select 1 from public.products where id = recorded.duplicate_id) then
      raise exception using errcode = '22023', message = 'Duplicate request cannot be reused';
    end if;
    return recorded.duplicate_id;
  end if;

  select * into original from public.products where id = source and revision = expected_revision for share;
  if not found then
    raise exception using errcode = '40001', message = 'Product has changed since it was opened';
  end if;
  insert into public.products (id, slug, name, description, published, product_information)
  values (copied, rtrim(left(original.slug, 120 - length('-copia-' || copied::text)), '-') || '-copia-' || copied::text,
    left(original.name, 160 - length(' (copia)')) || ' (copia)', original.description, false, original.product_information);

  insert into public.variants (product_id, name, is_default, attributes, price_cents, available)
  select copied, name, is_default, attributes, price_cents, available
  from public.variants where product_id = source order by created_at, id;

  insert into public.product_categories (product_id, category_id)
  select copied, category_id from public.product_categories where product_id = source;

  insert into public.product_media (product_id, media_id, position)
  select copied, media_id, position from public.product_media where product_id = source order by media_id;

  insert into private.product_duplications (request_id, source_id, duplicate_id)
  values (request_id, source, copied);
  return copied;
end;
$$;

revoke execute on function public.duplicate_catalog_product(uuid, integer, uuid) from public, anon;
grant execute on function public.duplicate_catalog_product(uuid, integer, uuid) to authenticated;
