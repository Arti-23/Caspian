alter table public.banners
  add column description text check (char_length(description) <= 500);

alter table public.categories
  add column home_position integer check (home_position between 0 and 999999),
  add column home_media_id uuid references public.media_assets (id) on delete restrict,
  add constraint homepage_category_placement_complete check ((home_position is null) = (home_media_id is null));

alter table public.products
  add column home_position integer check (home_position between 0 and 999999);

create index homepage_category_media on public.categories (home_media_id) where home_media_id is not null;

-- A category cover is public only while the category is published and on the homepage.
alter policy media_assets_public_read on public.media_assets using (not deleting and (
  exists (select 1 from public.product_media as pm join public.products as p on p.id = pm.product_id
    where pm.media_id = media_assets.id and p.published)
  or exists (select 1 from public.banners as b where b.media_id = media_assets.id and b.published)
  or exists (select 1 from public.store_settings as settings where settings.logo_media_id = media_assets.id)
  or exists (select 1 from public.categories as category where category.home_media_id = media_assets.id
    and category.published and category.home_position is not null)
));

create or replace function private.lock_active_media()
returns trigger language plpgsql security definer set search_path = '' as $$
declare asset uuid;
begin
  if tg_table_name = 'store_settings' then
    asset := new.logo_media_id;
  elsif tg_table_name = 'categories' then
    asset := new.home_media_id;
  else
    asset := new.media_id;
  end if;
  if asset is not null then
    update public.media_assets set alt_text = alt_text
    where id = asset and not deleting and (tg_table_name <> 'categories' or kind = 'image');
    if not found then
      raise exception using errcode = '23503', message = 'Media is missing, incompatible or being deleted';
    end if;
  end if;
  return new;
end;
$$;

create trigger homepage_category_active_asset before insert or update of home_media_id on public.categories
for each row execute function private.lock_active_media();

create or replace function public.begin_media_delete(asset_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare object_path text;
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  select object_name into object_path from public.media_assets where id = asset_id for update;
  if not found then return null; end if;
  if exists (select 1 from public.product_media where media_id = asset_id)
    or exists (select 1 from public.banners where media_id = asset_id)
    or exists (select 1 from public.store_settings where logo_media_id = asset_id)
    or exists (select 1 from public.categories where home_media_id = asset_id) then
    raise exception using errcode = '23503', message = 'Media is still in use';
  end if;
  update public.media_assets set deleting = true where id = asset_id;
  return object_path;
end;
$$;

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
    and (sort_by is distinct from 'featured' or product.home_position is not null)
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
    case when sort_by = 'featured' then product.home_position end asc,
    case when sort_by = 'price-low' then price.amount end asc,
    case when sort_by = 'price-high' then price.amount end desc,
    case when sort_by = 'name' then lower(product.name) end asc,
    product.created_at desc, product.id
  limit case when sort_by = 'featured' then null else 25 end
  offset case when sort_by = 'featured' then 0 else (least(greatest(coalesce(page_number, 1), 1), 10000) - 1) * 24 end;
$$;
