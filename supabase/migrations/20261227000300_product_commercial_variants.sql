alter table public.variants
  add column commercial_enabled boolean not null default true,
  add column photo_id uuid references public.media_assets(id) on delete set null;

alter policy variants_public_read on public.variants
  using (commercial_enabled and exists (select 1 from public.products where id = product_id and published));

create or replace function public.save_catalog_product(
  target uuid,
  expected_revision integer,
  product_slug text,
  product_name text,
  product_description text,
  should_publish boolean,
  simple boolean,
  category_ids uuid[],
  variants jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  saved uuid;
  variant record;
  kept uuid[] := '{}';
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if should_publish is null or simple is null or category_ids is null or
    variants is null or jsonb_typeof(variants) <> 'array' then
    raise exception using errcode = '22023', message = 'Invalid product form';
  end if;
  if (simple and jsonb_array_length(variants) <> 1)
    or (should_publish and jsonb_array_length(variants) = 0) then
    raise exception using errcode = '22023', message = 'Invalid variant count';
  end if;

  if target is null then
    insert into public.products (slug, name, description, published)
    values (product_slug, product_name, product_description, should_publish)
    returning id into saved;
  else
    update public.products
    set slug = product_slug, name = product_name, description = product_description,
        published = should_publish, revision = revision + 1
    where id = target and revision = expected_revision
    returning id into saved;
    if not found then
      raise exception using errcode = '40001', message = 'Product has changed since it was opened';
    end if;
  end if;

  -- Clear the previous default before setting a new one under the unique index.
  update public.variants set is_default = false where product_id = saved and is_default;
  for variant in select * from jsonb_to_recordset(variants)
    as v(id uuid, name text, attributes jsonb, price_cents integer, available boolean, commercial_enabled boolean, photo_id uuid)
  loop
    if variant.id is null then
      insert into public.variants (product_id, name, attributes, price_cents, available, is_default, commercial_enabled, photo_id)
      values (saved, variant.name, variant.attributes, variant.price_cents, variant.available, simple, coalesce(variant.commercial_enabled, true), variant.photo_id)
      returning id into variant.id;
    else
      if variant.id = any(kept) then
        raise exception using errcode = '22023', message = 'Duplicate variant';
      end if;
      update public.variants
      set name = variant.name, attributes = variant.attributes, price_cents = variant.price_cents,
          available = variant.available, is_default = simple,
          commercial_enabled = coalesce(variant.commercial_enabled, commercial_enabled), photo_id = variant.photo_id
      where id = variant.id and product_id = saved;
      if not found then
        raise exception using errcode = '23503', message = 'Variant does not belong to product';
      end if;
    end if;
    kept := array_append(kept, variant.id);
  end loop;
  delete from public.variants where product_id = saved and not (id = any(kept));

  delete from public.product_categories where product_id = saved and not (category_id = any(category_ids));
  insert into public.product_categories (product_id, category_id)
  select saved, category_id from unnest(category_ids) as category_id
  on conflict do nothing;
  return saved;
end;
$$;

revoke execute on function public.save_catalog_product(uuid, integer, text, text, text, boolean, boolean, uuid[], jsonb)
from public, anon;
grant execute on function public.save_catalog_product(uuid, integer, text, text, text, boolean, boolean, uuid[], jsonb)
to authenticated;
-- Published products are made to order. Keep the availability column in the public RPC contract.
create or replace function public.catalog_variant_prices(target_product uuid)
returns table (
  variant_id uuid, original_price_cents integer, price_cents integer, available boolean, promotion_id uuid
)
language sql stable security invoker set search_path = '' as $$
  select variant.id, variant.price_cents, variant.price_cents - coalesce(best.savings, 0), true, best.id
  from public.variants as variant
  join public.products as product on product.id = variant.product_id and product.published
  left join lateral (
    select offer.id, value.savings
    from public.promotions as offer
    cross join lateral (
      select public.catalog_discount_cents(variant.price_cents, offer.discount_kind, offer.discount_value) as savings
    ) as value
    where offer.active and value.savings > 0 and (
      offer.product_id = product.id or exists (
        select 1 from public.product_categories as link
        join public.categories as category on category.id = link.category_id and category.published
        where link.product_id = product.id and link.category_id = offer.category_id
      )
    )
    order by value.savings desc, (offer.product_id is not null) desc, offer.id
    limit 1
  ) as best on true
  where product.id = target_product and variant.commercial_enabled;
$$;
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

  insert into public.variants (product_id, name, is_default, attributes, price_cents, available, commercial_enabled, photo_id)
  select copied, name, is_default, attributes, price_cents, available, commercial_enabled, photo_id
  from public.variants where product_id = source order by created_at, id;

  insert into public.product_categories (product_id, category_id)
  select copied, category_id from public.product_categories where product_id = source;

  insert into public.product_media (product_id, media_id, position)
  select copied, media_id, position from public.product_media where product_id = source order by media_id;

  insert into public.promotions (name, product_id, discount_kind, discount_value, active)
  select name, copied, discount_kind, discount_value, active
  from public.promotions where product_id = source;

  insert into private.product_duplications (request_id, source_id, duplicate_id)
  values (request_id, source, copied);
  return copied;
end;
$$;

revoke execute on function public.duplicate_catalog_product(uuid, integer, uuid) from public, anon;
grant execute on function public.duplicate_catalog_product(uuid, integer, uuid) to authenticated;
