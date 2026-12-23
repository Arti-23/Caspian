create function public.catalog_page(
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
    from public.variants as variant where variant.product_id = product.id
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

revoke execute on function public.catalog_page(text, text, boolean, text, integer) from public;
grant execute on function public.catalog_page(text, text, boolean, text, integer) to anon, authenticated;
