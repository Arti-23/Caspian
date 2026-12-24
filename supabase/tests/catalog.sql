begin;

insert into auth.users (id, email) values
  ('40000000-0000-4000-8000-000000000001', 'member@example.invalid'),
  ('40000000-0000-4000-8000-000000000002', 'visitor@example.invalid'),
  ('40000000-0000-4000-8000-000000000003', 'other-member@example.invalid');

insert into public.management_members (user_id) values
  ('40000000-0000-4000-8000-000000000001'), ('40000000-0000-4000-8000-000000000003');
insert into storage.objects (bucket_id, name) values
  ('store-media', 'fixtures/cartuchera.jpg'), ('store-media', 'fixtures/neceser.jpg');

set local role anon;
do $$
begin
  if (select count(*) from public.products) <> 1
    or (select count(*) from public.categories) <> 1
    or (select count(*) from public.product_categories) <> 1
    or (select count(*) from public.variants) <> 2
    or (select count(*) from public.promotions) <> 2
    or (select count(*) from public.media_assets) <> 1
    or (select count(*) from public.product_media) <> 1
    or (select count(*) from public.banners) <> 1
    or (select count(*) from public.store_settings) <> 1
    or exists (select 1 from storage.objects where bucket_id = 'store-media') then
    raise exception 'Unexpected public catalog visibility';
  end if;
  begin
    perform user_id from public.management_members;
    raise exception 'Anonymous role can read membership';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '40000000-0000-4000-8000-000000000002';
do $$
begin
  if (select count(*) from public.products) <> 1
    or exists (select user_id from public.management_members)
    or exists (select 1 from storage.objects where bucket_id = 'store-media') then
    raise exception 'Authenticated visitor has unexpected access';
  end if;
  begin
    insert into public.categories (slug, name) values ('forbidden', 'Forbidden');
    raise exception 'Visitor could write to categories';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.duplicate_catalog_product('20000000-0000-4000-8000-000000000001', 0, gen_random_uuid());
    raise exception 'Visitor could duplicate a product';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.set_product_media('20000000-0000-4000-8000-000000000001', 0, '{}');
    raise exception 'Visitor could change product media';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

set local request.jwt.claim.sub = '40000000-0000-4000-8000-000000000001';
do $$
begin
  if (select count(*) from public.products) <> 2
    or (select count(user_id) from public.management_members) <> 1
    or not exists (select user_id from public.management_members where user_id = '40000000-0000-4000-8000-000000000001')
    or (select count(*) from public.media_assets where deleted_at is null) <> 2
    or exists (select 1 from storage.objects where bucket_id = 'store-media') then
    raise exception 'Management could not access draft data';
  end if;
  update storage.objects set name = 'fixtures/renamed.jpg'
  where bucket_id = 'store-media' and name = 'fixtures/cartuchera.jpg';
  if found or exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
      and policyname like 'store_media_management%' and cmd in ('DELETE', 'ALL')
  ) then
    raise exception 'Management can modify or delete stored assets directly';
  end if;
  insert into public.categories (slug, name) values ('prueba-local', 'Prueba local');
  begin
    insert into public.management_members (user_id) values ('40000000-0000-4000-8000-000000000002');
    raise exception 'A management user could grant access';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.variants (product_id, name, price_cents)
    values ('20000000-0000-4000-8000-000000000001', 'Invalid negative price', -1);
    raise exception 'Negative price was accepted';
  exception when check_violation then
    null;
  end;
  begin
    insert into public.promotions (name, discount_kind, discount_value)
    values ('Invalid missing target', 'percentage', 10);
    raise exception 'Promotion with no target was accepted';
  exception when check_violation then
    null;
  end;
  begin
    insert into public.promotions (name, product_id, discount_kind, discount_value)
    values ('Invalid percentage', '20000000-0000-4000-8000-000000000001', 'percentage', 101);
    raise exception 'Promotion above 100 percent was accepted';
  exception when check_violation then
    null;
  end;
end;
$$;

set constraints all immediate;
do $$
declare
  product constant uuid := '20000000-0000-4000-8000-000000000001';
  first_asset constant uuid := '30000000-0000-4000-8000-000000000001';
  next_asset constant uuid := '30000000-0000-4000-8000-000000000002';
  unused_asset constant uuid := '30000000-0000-4000-8000-000000000003';
begin
  insert into public.product_media values (product, next_asset, 1);
  perform public.reorder_product_media(product, array[next_asset, first_asset]);
  if (select media_id from public.product_media where product_id = product and position = 0) <> next_asset then
    raise exception 'Media order did not change';
  end if;
  begin
    perform public.reorder_product_media(product, array[first_asset, first_asset]);
    raise exception 'Repeated media was accepted';
  exception when invalid_parameter_value then
    null;
  end;
  begin
    perform public.begin_media_delete(next_asset);
    raise exception 'Shared media could be reserved for deletion';
  exception when foreign_key_violation then
    null;
  end;
  insert into public.media_assets (id, object_name, kind) values (unused_asset, 'fixtures/unused.jpg', 'image');
  if public.begin_media_delete(unused_asset) <> 'fixtures/unused.jpg' then
    raise exception 'Unused media could not be reserved for deletion';
  end if;
  begin
    insert into public.product_media values (product, unused_asset, 2);
    raise exception 'A file pending deletion could be attached';
  exception when foreign_key_violation then
    null;
  end;
end;
$$;

do $$
begin
  begin
    insert into public.products (slug, name, published)
    values ('publicado-sin-variante', 'Publicado sin variante', true);
    raise exception 'A published product without variants was accepted';
  exception when check_violation then
    null;
  end;
  begin
    delete from public.variants where product_id = '20000000-0000-4000-8000-000000000001';
    raise exception 'The last variants of a published product were removed';
  exception when check_violation then
    null;
  end;
end;
$$;

do $$
declare
  product uuid;
  variant uuid;
  category constant uuid := '10000000-0000-4000-8000-000000000001';
begin
  product := public.save_catalog_product(null, null, 'prueba-cms', 'Prueba CMS', '', false, true,
    array[category], '[{"name":"Estándar","attributes":{},"price_cents":100,"available":true}]');
  select id into variant from public.variants where product_id = product;
  if variant is null or not exists (
    select 1 from public.product_categories where product_id = product and category_id = category
  ) then
    raise exception 'The initial product and related records were not saved';
  end if;
  perform public.save_catalog_product(product, 0, 'prueba-cms', 'Prueba CMS', '', true, false,
    array[category], jsonb_build_array(
      jsonb_build_object('id', variant, 'name', 'Azul', 'attributes', '{"color":"azul"}'::jsonb, 'price_cents', 200, 'available', true),
      jsonb_build_object('name', 'Natural', 'attributes', '{"color":"natural"}'::jsonb, 'price_cents', 300, 'available', false)
    ));
  if not exists (select 1 from public.products where id = product and published and revision = 1)
    or not exists (select 1 from public.variants where id = variant and price_cents = 200 and not is_default)
    or (select count(*) from public.variants where product_id = product) <> 2 then
    raise exception 'Product publication lost its identity or variant state';
  end if;
  begin
    perform public.save_catalog_product(product, 0, 'prueba-cms', 'Stale', '', false, false, array[category], '[]');
    raise exception 'A stale edit was accepted';
  exception when serialization_failure then
    null;
  end;
  begin
    perform public.save_catalog_product(product, 1, 'prueba-cms', 'Invalid', '', true, false, array[category],
      '[{"name":"Inválida","attributes":{},"price_cents":-1,"available":true}]');
    raise exception 'An invalid variant was accepted';
  exception when check_violation then
    null;
  end;
  if not exists (select 1 from public.products where id = product and published and revision = 1)
    or (select count(*) from public.variants where product_id = product) <> 2 then
    raise exception 'Failed edit changed previously committed catalog data';
  end if;
end;
$$;

do $$
declare
  source constant uuid := '20000000-0000-4000-8000-000000000001';
  retry_id constant uuid := '70000000-0000-4000-8000-000000000001';
  copied uuid;
begin
  copied := public.duplicate_catalog_product(source, 0, retry_id);
  if copied = source or not exists (select 1 from public.products where id = copied and not published and revision = 0)
    or (select count(*) from public.variants where product_id = copied) <> 2
    or (select count(*) from public.product_categories where product_id = copied) <> 1
    or (select count(*) from public.product_media where product_id = copied) <> 2 then
    raise exception 'Duplicate is missing independent draft data or shared references';
  end if;
  if copied <> public.duplicate_catalog_product(source, 0, retry_id) then
    raise exception 'Duplicate replay created a second product';
  end if;
  if exists (
    select id from public.variants where product_id = source
    intersect select id from public.variants where product_id = copied
  ) then raise exception 'Duplicate reused variant identity'; end if;
  update public.variants set price_cents = 1 where product_id = copied;
  if exists (select 1 from public.variants where product_id = source and price_cents = 1) then
    raise exception 'Editing the duplicate affected the source';
  end if;
  begin
    perform public.duplicate_catalog_product(source, 9, gen_random_uuid());
    raise exception 'A stale source revision was accepted';
  exception when serialization_failure then null;
  end;
end;
$$;

set constraints all deferred;
do $$
declare
  product constant uuid := '20000000-0000-4000-8000-000000000001';
  asset constant uuid := '30000000-0000-4000-8000-000000000002';
begin
  perform public.set_product_media(product, 0, array[asset]);
  if (select count(*) from public.product_media where product_id = product) <> 1
    or not exists (select 1 from public.product_media where product_id = product and media_id = asset)
    or (select revision from public.products where id = product) <> 1 then
    raise exception 'Product media or revision was not saved';
  end if;
  begin
    perform public.set_product_media(product, 0, '{}');
    raise exception 'A stale media edit was accepted';
  exception when serialization_failure then
    null;
  end;
end;
$$;
select public.save_catalog_product(null, null, 'bolsa-prueba', 'Bolsa de prueba', 'Oferta sintética', true, true,
  array['10000000-0000-4000-8000-000000000001'::uuid],
  '[{"name":"Estándar","attributes":{},"price_cents":500000,"available":false}]');
set constraints all immediate;
insert into public.product_media (product_id, media_id, position)
values ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 2);

set local role anon;
do $$
declare
  first_slug text;
  detail jsonb;
  cart_variant_ids uuid[];
begin
  if not exists (select 1 from public.catalog_page('LIENZO', 'cartucheras', true)
      where slug = 'cartuchera-lienzo' and price_cents = 1100000 and available)
    or exists (select 1 from public.catalog_page('neceser-de-muestra'))
    or exists (select 1 from public.catalog_page('', 'coleccion-en-preparacion'))
    or not exists (select 1 from public.catalog_page('oferta', '', true) where slug = 'bolsa-prueba' and available) then
    raise exception 'Unexpected storefront search, filters or publication visibility';
  end if;
  select slug into first_slug from public.catalog_page('', '', false, 'price-low') limit 1;
  if first_slug is distinct from 'prueba-cms' then
    raise exception 'Ascending price sorting failed';
  end if;
  select slug into first_slug from public.catalog_page('', '', false, 'price-high') limit 1;
  if first_slug is distinct from 'cartuchera-lienzo' then
    raise exception 'Descending price sorting failed';
  end if;
  if exists (select 1 from public.catalog_page('', '', false, 'name', 2)) then
    raise exception 'Unexpected second page of the synthetic catalog';
  end if;
  detail := public.catalog_product('cartuchera-lienzo');
  if detail is null or jsonb_array_length(detail->'variants') <> 2
    or not exists (select 1 from jsonb_array_elements(detail->'variants') v
      where v->>'name' = 'Natural' and (v->>'available')::boolean
        and (v->>'original_price_cents')::integer = 1250000 and (v->>'price_cents')::integer = 1100000)
    or detail->'media'->0->>'id' is distinct from '30000000-0000-4000-8000-000000000002'
    or detail->'media'->1->>'id' is distinct from '30000000-0000-4000-8000-000000000001'
    or public.catalog_product('neceser-de-muestra') is not null then
    raise exception 'Incorrect detail variants, gallery order, price or draft visibility';
  end if;
  select array_agg((variant->>'id')::uuid) into cart_variant_ids from jsonb_array_elements(detail->'variants') as variant;
  if (select count(*) from public.catalog_checkout_quotes(cart_variant_ids)) <> 2
    or not exists (select 1 from public.catalog_checkout_quotes(cart_variant_ids)
      where variant_name = 'Natural' and price_cents = 1100000 and available)
    or not exists (select 1 from public.catalog_checkout_quotes(cart_variant_ids)
      where variant_name = 'Azul' and available) then
    raise exception 'Checkout did not quote the current price and availability';
  end if;
end;
$$;

reset role;
select set_config('caspian.test_draft_variant', id::text, true)
from public.variants where product_id = '20000000-0000-4000-8000-000000000002';
set local role anon;
do $$
begin
  if exists (select 1 from public.catalog_checkout_quotes(array[current_setting('caspian.test_draft_variant')::uuid]))
    or exists (select 1 from public.catalog_checkout_quotes_with_original_prices(array[current_setting('caspian.test_draft_variant')::uuid])) then
    raise exception 'Checkout exposed an unpublished variant';
  end if;
end;
$$;

rollback;
