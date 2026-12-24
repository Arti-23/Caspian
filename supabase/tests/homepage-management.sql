begin;

insert into auth.users (id, email) values ('aa110000-0000-4000-8000-000000000001', 'homepage-test@example.invalid');
insert into public.management_members (user_id) values ('aa110000-0000-4000-8000-000000000001');
insert into public.media_assets (id, object_name, kind) values
  ('aa110000-0000-4000-8000-000000000002', 'tests/homepage-cover.jpg', 'image');
insert into public.categories (id, slug, name, published) values
  ('aa110000-0000-4000-8000-000000000003', 'test-home-category-a', 'Primera', true),
  ('aa110000-0000-4000-8000-000000000004', 'test-home-category-b', 'Segunda', true);
insert into public.products (id, slug, name, published) values
  ('aa110000-0000-4000-8000-000000000005', 'test-home-product-a', 'Destacado', true),
  ('aa110000-0000-4000-8000-000000000006', 'test-home-product-b', 'Borrador', false);
insert into public.variants (product_id, name, price_cents) values
  ('aa110000-0000-4000-8000-000000000005', 'Estándar', 100);
set constraints all immediate;

set local role authenticated;
set local request.jwt.claim.sub = 'aa110000-0000-4000-8000-000000000001';
do $$
declare
  original_categories jsonb;
  original_products jsonb;
  first jsonb := '{"id":"aa110000-0000-4000-8000-000000000003","image_id":"aa110000-0000-4000-8000-000000000002"}';
  second jsonb := '{"id":"aa110000-0000-4000-8000-000000000004","image_id":"aa110000-0000-4000-8000-000000000002"}';
  featured jsonb := '{"id":"aa110000-0000-4000-8000-000000000005"}';
  draft jsonb := '{"id":"aa110000-0000-4000-8000-000000000006"}';
  missing_cover jsonb := '{"id":"aa110000-0000-4000-8000-000000000003","image_id":"aa110000-0000-4000-8000-000000000099"}';
  placed jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'image_id', home_media_id) order by home_position, id), '[]')
  into original_categories from public.categories where published and home_position is not null;
  select coalesce(jsonb_agg(jsonb_build_object('id', id) order by home_position, created_at desc, id), '[]')
  into original_products from public.products where published and home_position is not null;
  placed := jsonb_build_array(second, first) || original_categories;
  perform public.save_homepage_block('category', original_categories, placed);
  perform public.save_homepage_block('product', original_products, jsonb_build_array(featured) || original_products);

  if not exists (select 1 from public.categories where id = (second->>'id')::uuid and home_position = 0)
    or not exists (select 1 from public.categories where id = (first->>'id')::uuid and home_position = 1)
    or not exists (select 1 from public.products where id = (featured->>'id')::uuid and home_position = 0) then
    raise exception 'Homepage blocks did not retain their saved order';
  end if;

  begin
    perform public.save_homepage_block('category', original_categories, '[]');
    raise exception 'A stale homepage order was accepted';
  exception when serialization_failure then null;
  end;
  begin
    perform public.save_homepage_block('product', jsonb_build_array(featured) || original_products, jsonb_build_array(draft));
    raise exception 'An unpublished product was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.save_homepage_block('category', placed, jsonb_build_array(missing_cover));
    raise exception 'A missing cover was accepted';
  exception when foreign_key_violation then null;
  end;
  if not exists (select 1 from public.categories where id = (second->>'id')::uuid and home_position = 0) then
    raise exception 'A failed update removed a category';
  end if;

  perform public.save_homepage_block('category', placed, jsonb_build_array(first) || original_categories);
  if not exists (select 1 from public.categories where id = (second->>'id')::uuid and home_position is null and home_media_id is null)
    or not exists (select 1 from public.categories where id = (first->>'id')::uuid and home_position = 0) then
    raise exception 'Removing a category did not keep the remaining order';
  end if;
end;
$$;

do $$
declare
  original jsonb;
  first jsonb := '{"id":"aa110000-0000-4000-8000-000000000007","heading":"Portada de prueba","description":null,"media_id":"aa110000-0000-4000-8000-000000000002","published":true}';
  second jsonb := '{"id":"aa110000-0000-4000-8000-000000000008","heading":"Colección de prueba","description":null,"media_id":"aa110000-0000-4000-8000-000000000002","published":true}';
  ordered jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'heading', heading, 'description', description,
    'media_id', media_id, 'published', published) order by position, id), '[]')
  into original from public.banners;
  ordered := jsonb_build_array(first, second) || original;
  perform public.save_store_banners(original, ordered);
  if not exists (select 1 from public.banners where id = (first->>'id')::uuid and position = 0)
    or not exists (select 1 from public.banners where id = (second->>'id')::uuid and position = 1) then
    raise exception 'Banners did not retain their saved order';
  end if;
  begin
    perform public.save_store_banners(original, ordered);
    raise exception 'A stale banner edit was accepted';
  exception when serialization_failure then null;
  end;
  begin
    perform public.save_store_banners(ordered, original ||
      jsonb_build_array(first || '{"media_id":"aa110000-0000-4000-8000-000000000099"}', second));
    raise exception 'A missing banner cover was accepted';
  exception when invalid_parameter_value then null;
  end;
  perform public.save_store_banners(ordered, jsonb_build_array(second) || original ||
    jsonb_build_array(first || '{"published":false}'));
  ordered := jsonb_build_array(second) || original || jsonb_build_array(first || '{"published":false}');
  if not exists (select 1 from public.banners where id = (second->>'id')::uuid and position = 0 and published)
    or not exists (select 1 from public.banners where id = (first->>'id')::uuid and not published) then
    raise exception 'Promoting a banner and moving the old hero to draft failed';
  end if;
  begin
    perform public.save_store_banners(ordered, original || jsonb_build_array(first || '{"published":false}'), array[(second->>'id')::uuid]);
    raise exception 'A published hero photo was deleted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.save_store_banners(ordered, original, array[(first->>'id')::uuid]);
    raise exception 'A save that omitted a published photo was accepted';
  exception when invalid_parameter_value then null;
  end;
  if not exists (select 1 from public.banners where id = (first->>'id')::uuid and not published) then
    raise exception 'A failed save deleted a draft';
  end if;
  perform public.save_store_banners(ordered, jsonb_build_array(second) || original, array[(first->>'id')::uuid]);
  if exists (select 1 from public.banners where id = (first->>'id')::uuid)
    or not exists (select 1 from public.media_assets where id = (first->>'media_id')::uuid)
    or not exists (select 1 from public.banners where id = (second->>'id')::uuid and published and position = 0) then
    raise exception 'Deleting a draft affected the shared image or the active hero';
  end if;
end;
$$;

rollback;
