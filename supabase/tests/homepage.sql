begin;

do $$
begin
  if exists (select 1 from public.catalog_page(sort_by => 'featured')) then
    raise exception 'An unconfigured storefront should have no featured products';
  end if;
end;
$$;

insert into public.media_assets (id, object_name, kind) values
  ('31000000-0000-4000-8000-000000000001', 'fixtures/category-home.jpg', 'image'),
  ('31000000-0000-4000-8000-000000000002', 'fixtures/category-draft.jpg', 'image'),
  ('31000000-0000-4000-8000-000000000003', 'fixtures/category-hidden.jpg', 'image'),
  ('31000000-0000-4000-8000-000000000004', 'fixtures/category-video.mp4', 'video');

update public.categories set home_position = 3, home_media_id = '31000000-0000-4000-8000-000000000001'
where slug = 'cartucheras';
update public.categories set home_position = 0, home_media_id = '31000000-0000-4000-8000-000000000002'
where slug = 'coleccion-en-preparacion';
insert into public.categories (slug, name, published)
values ('categoria-sin-portada', 'Categoría sin portada', true);
do $$
begin
  begin
    update public.categories set home_media_id = '31000000-0000-4000-8000-000000000003'
    where slug = 'categoria-sin-portada';
    raise exception 'A hidden category accepted an image link';
  exception when check_violation then null;
  end;
end;
$$;
insert into public.products (id, slug, name, published, home_position)
values ('21000000-0000-4000-8000-000000000001', 'primero-destacado', 'Primero destacado', true, 1);
insert into public.variants (product_id, name, is_default, price_cents, available)
values ('21000000-0000-4000-8000-000000000001', 'Estándar', true, 123450, false);
update public.products set home_position = 2 where slug = 'cartuchera-lienzo';
update public.products set home_position = 0 where slug = 'neceser-de-muestra';

set local role anon;
do $$
declare
  ordered_slugs text[];
begin
  select array_agg(entry.slug order by entry.ordinality) into ordered_slugs
  from public.catalog_page(sort_by => 'featured') with ordinality as entry;
  if ordered_slugs is distinct from array['primero-destacado', 'cartuchera-lienzo'] then
    raise exception 'Featured order or draft exclusion is incorrect: %', ordered_slugs;
  end if;
  if not exists (select 1 from public.catalog_page(sort_by => 'featured')
    where slug = 'cartuchera-lienzo' and price_cents = 1100000 and available)
    or not exists (select 1 from public.catalog_page(sort_by => 'featured')
      where slug = 'primero-destacado' and price_cents = 123450 and not available) then
    raise exception 'Featured product pricing or availability differs from catalog rules';
  end if;
  if (select count(*) from public.media_assets where object_name like 'fixtures/category-%') <> 1
    or not exists (select 1 from public.media_assets where object_name = 'fixtures/category-home.jpg')
    or exists (select 1 from storage.objects where bucket_id = 'store-media') then
    raise exception 'Unexpected category cover visibility';
  end if;
end;
$$;
reset role;

insert into auth.users (id, email) values
  ('41000000-0000-4000-8000-000000000001', 'homepage-member@example.invalid'),
  ('41000000-0000-4000-8000-000000000002', 'homepage-visitor@example.invalid');
insert into public.management_members (user_id) values ('41000000-0000-4000-8000-000000000001');

set local role authenticated;
set local request.jwt.claim.sub = '41000000-0000-4000-8000-000000000002';
do $$
begin
  update public.categories set home_position = null, home_media_id = null where slug = 'cartucheras';
  if found then raise exception 'A visitor changed category placement'; end if;
  update public.products set home_position = null where slug = 'cartuchera-lienzo';
  if found then raise exception 'A visitor changed product placement'; end if;
end;
$$;

set local request.jwt.claim.sub = '41000000-0000-4000-8000-000000000001';
do $$
begin
  begin
    update public.categories set home_media_id = '31000000-0000-4000-8000-000000000004'
    where slug = 'cartucheras';
    raise exception 'A video was accepted as a category cover';
  exception when foreign_key_violation then null;
  end;
  begin
    perform public.begin_media_delete('31000000-0000-4000-8000-000000000001');
    raise exception 'A referenced category cover could be deleted';
  exception when foreign_key_violation then null;
  end;
  update public.categories set home_position = null, home_media_id = null where slug = 'cartucheras';
  if not found then raise exception 'Manager could not remove category from home'; end if;
end;
$$;
reset role;

set local role anon;
do $$
begin
  if exists (select 1 from public.media_assets where object_name = 'fixtures/category-home.jpg')
    or exists (select 1 from public.categories where slug = 'cartucheras' and home_media_id is not null) then
    raise exception 'Cover data remained public after removing a category from home';
  end if;
end;
$$;
reset role;

with added as (
  insert into public.products (slug, name, published, home_position)
  select 'destacado-' || seq, 'Destacado ' || seq, true, 10 + seq
  from generate_series(1, 24) as seq returning id
)
insert into public.variants (product_id, name, is_default, price_cents, available)
select id, 'Estándar', true, 1000, true from added;

set local role anon;
do $$
begin
  if (select count(*) from public.catalog_page(sort_by => 'featured')) <> 26
    or (select count(*) from public.catalog_page()) <> 25 then
    raise exception 'Featured selection and catalog pagination should be independent';
  end if;
end;
$$;

rollback;
