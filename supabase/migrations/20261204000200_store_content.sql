create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  product_id uuid references public.products (id) on delete cascade,
  category_id uuid references public.categories (id) on delete cascade,
  discount_kind text not null check (discount_kind in ('percentage', 'fixed_amount')),
  discount_value integer not null check (discount_value > 0),
  active boolean not null default false,
  check (num_nonnulls(product_id, category_id) = 1),
  check (discount_kind <> 'percentage' or discount_value <= 100)
);

create index promotions_by_product on public.promotions (product_id) where product_id is not null;
create index promotions_by_category on public.promotions (category_id) where category_id is not null;

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  object_name text not null unique check (length(btrim(object_name)) > 0),
  kind text not null check (kind in ('image', 'video')),
  alt_text text not null default '',
  created_at timestamptz not null default now()
);

create table public.product_media (
  product_id uuid not null references public.products (id) on delete cascade,
  media_id uuid not null references public.media_assets (id) on delete restrict,
  position integer not null check (position >= 0),
  primary key (product_id, media_id),
  unique (product_id, position) deferrable initially immediate
);

create index product_media_by_asset on public.product_media (media_id);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media_assets (id) on delete restrict,
  heading text not null check (length(btrim(heading)) > 0),
  position integer not null default 0 check (position >= 0),
  published boolean not null default false
);

create table public.store_settings (
  id boolean primary key default true check (id),
  display_name text not null check (length(btrim(display_name)) > 0),
  whatsapp_number text check (whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
  logo_media_id uuid references public.media_assets (id) on delete restrict,
  branding jsonb not null default '{}' check (jsonb_typeof(branding) = 'object')
);

alter table public.promotions enable row level security;
alter table public.media_assets enable row level security;
alter table public.product_media enable row level security;
alter table public.banners enable row level security;
alter table public.store_settings enable row level security;

revoke all on public.promotions, public.media_assets, public.product_media, public.banners, public.store_settings
from anon, authenticated;
grant select on public.promotions, public.media_assets, public.product_media, public.banners, public.store_settings
to anon, authenticated;
grant insert, update, delete on public.promotions, public.media_assets, public.product_media, public.banners, public.store_settings
to authenticated;

create policy promotions_public_read on public.promotions for select to anon, authenticated
using (active and (
  exists (select 1 from public.products where id = product_id and published)
  or exists (select 1 from public.categories where id = category_id and published)
));

create policy product_media_public_read on public.product_media for select to anon, authenticated
using (exists (select 1 from public.products where id = product_id and published));
create policy banners_public_read on public.banners for select to anon, authenticated using (published);
create policy store_settings_public_read on public.store_settings for select to anon, authenticated using (true);

create policy media_assets_public_read on public.media_assets for select to anon, authenticated
using (
  exists (select 1 from public.product_media as pm join public.products as p on p.id = pm.product_id
    where pm.media_id = media_assets.id and p.published)
  or exists (select 1 from public.banners as b where b.media_id = media_assets.id and b.published)
  or exists (select 1 from public.store_settings as settings where settings.logo_media_id = media_assets.id)
);

create policy promotions_management on public.promotions for all to authenticated
using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy media_assets_management on public.media_assets for all to authenticated
using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy product_media_management on public.product_media for all to authenticated
using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy banners_management on public.banners for all to authenticated
using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy store_settings_management on public.store_settings for all to authenticated
using ((select private.is_management_member())) with check ((select private.is_management_member()));

insert into storage.buckets (id, name, public) values ('store-media', 'store-media', false);

-- The storefront resolves published media through the server. Direct object
-- access stays private so visitors cannot mint reusable URLs from Storage.
create policy store_media_management_read on storage.objects for select to authenticated
using (bucket_id = 'store-media' and (select private.is_management_member()));
create policy store_media_management_insert on storage.objects for insert to authenticated
with check (bucket_id = 'store-media' and (select private.is_management_member()));

create function private.require_published_variants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected uuid[];
begin
  if tg_table_name = 'products' then
    affected := array[new.id];
  elsif tg_op = 'INSERT' then
    affected := array[new.product_id];
  elsif tg_op = 'DELETE' then
    affected := array[old.product_id];
  else
    affected := array[old.product_id, new.product_id];
  end if;

  -- Serialize validation against competing deletes or moves of variants.
  -- A row version also makes stale repeatable-read snapshots fail safely.
  perform product.id from public.products as product
  where product.id = any(affected)
  order by product.id for no key update;

  update public.products set created_at = created_at
  where id = any(affected);

  if exists (
    select 1
    from public.products as product
    where product.id = any(affected) and product.published
      and not exists (select 1 from public.variants as variant where variant.product_id = product.id)
  ) then
    raise exception using errcode = '23514', message = 'A published product requires a variant';
  end if;
  return null;
end;
$$;

revoke all on function private.require_published_variants() from public;

create constraint trigger products_require_variant
after insert or update of published on public.products
deferrable initially deferred for each row execute function private.require_published_variants();

create constraint trigger variants_keep_published_product_sellable
after update of product_id or delete on public.variants
deferrable initially deferred for each row execute function private.require_published_variants();
