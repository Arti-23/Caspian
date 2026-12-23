create schema if not exists private;

create table public.management_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create function private.is_management_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.management_members where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_management_member() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_management_member() to authenticated;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  description text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);

create index product_categories_by_category on public.product_categories (category_id);

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  is_default boolean not null default false,
  attributes jsonb not null default '{}' check (jsonb_typeof(attributes) = 'object'),
  price_cents integer not null check (price_cents >= 0),
  available boolean not null default false,
  created_at timestamptz not null default now()
);

create index variants_by_product on public.variants (product_id);
create unique index variants_one_default on public.variants (product_id) where is_default;

alter table public.management_members enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_categories enable row level security;
alter table public.variants enable row level security;

revoke all on public.management_members from anon, authenticated;
revoke all on public.categories, public.products, public.product_categories, public.variants from anon, authenticated;
grant select on public.categories, public.products, public.product_categories, public.variants to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_categories, public.variants to authenticated;

create policy categories_public_read on public.categories for select
to anon, authenticated using (published);
create policy products_public_read on public.products for select
to anon, authenticated using (published);
create policy product_categories_public_read on public.product_categories for select
to anon, authenticated using (
  exists (select 1 from public.products where id = product_id and published)
  and exists (select 1 from public.categories where id = category_id and published)
);
create policy variants_public_read on public.variants for select
to anon, authenticated using (exists (select 1 from public.products where id = product_id and published));

create policy categories_management on public.categories for all
to authenticated using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy products_management on public.products for all
to authenticated using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy product_categories_management on public.product_categories for all
to authenticated using ((select private.is_management_member())) with check ((select private.is_management_member()));
create policy variants_management on public.variants for all
to authenticated using ((select private.is_management_member())) with check ((select private.is_management_member()));
