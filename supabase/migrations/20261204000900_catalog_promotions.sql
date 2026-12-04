create function public.catalog_discount_cents(price integer, discount_kind text, discount_value integer)
returns integer language sql immutable security invoker set search_path = '' as $$
  select case
    when price is null or price < 0 or discount_value is null or discount_value <= 0 then 0
    when discount_kind = 'fixed_amount' then least(price, discount_value)
    when discount_kind = 'percentage' and discount_value <= 100
      then ((price::bigint * discount_value + 50) / 100)::integer
    else 0
  end;
$$;

create function public.catalog_variant_prices(target_product uuid)
returns table (
  variant_id uuid, original_price_cents integer, price_cents integer, available boolean, promotion_id uuid
)
language sql stable security invoker set search_path = '' as $$
  select variant.id, variant.price_cents, variant.price_cents - coalesce(best.savings, 0), variant.available, best.id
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
  where product.id = target_product;
$$;

revoke execute on function public.catalog_discount_cents(integer, text, integer) from public;
grant execute on function public.catalog_discount_cents(integer, text, integer) to anon, authenticated;
revoke execute on function public.catalog_variant_prices(uuid) from public;
grant execute on function public.catalog_variant_prices(uuid) to anon, authenticated;

create or replace function public.catalog_page(
  search_text text default '',
  category_slug text default '',
  only_available boolean default false,
  sort_by text default 'recent',
  page_number integer default 1
)
returns table (
  id uuid, slug text, name text, description text,
  price_cents integer, available boolean, image_id uuid, image_alt text
)
language sql stable security invoker set search_path = '' as $$
  select product.id, product.slug, product.name, product.description, price.amount, price.in_stock,
    cover.id, cover.alt_text
  from public.products as product
  cross join lateral (
    select coalesce(min(variant.price_cents) filter (where variant.available), min(variant.price_cents)) as amount,
      coalesce(bool_or(variant.available), false) as in_stock
    from public.catalog_variant_prices(product.id) as variant
  ) as price
  left join lateral (
    select asset.id, asset.alt_text
    from public.product_media as placement
    join public.media_assets as asset on asset.id = placement.media_id
    where placement.product_id = product.id and asset.kind = 'image' and not asset.deleting
    order by placement.position limit 1
  ) as cover on true
  where product.published and price.amount is not null
    and (not coalesce(only_available, false) or price.in_stock)
    and (
      strpos(lower(product.name), lower(left(coalesce(search_text, ''), 100))) > 0
      or strpos(lower(product.description), lower(left(coalesce(search_text, ''), 100))) > 0
    )
    and (coalesce(category_slug, '') = '' or exists (
      select 1 from public.product_categories as link
      join public.categories as category on category.id = link.category_id
      where link.product_id = product.id and category.slug = category_slug and category.published
    ))
  order by
    case when sort_by = 'price-low' then price.amount end asc,
    case when sort_by = 'price-high' then price.amount end desc,
    case when sort_by = 'name' then lower(product.name) end asc,
    product.created_at desc, product.id
  limit 25 offset (least(greatest(coalesce(page_number, 1), 1), 10000) - 1) * 24;
$$;
