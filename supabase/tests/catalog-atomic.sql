begin;

insert into auth.users (id, email)
values ('aa120000-0000-4000-8000-000000000001', 'atomic-product@example.invalid');
insert into public.management_members (user_id) values ('aa120000-0000-4000-8000-000000000001');
insert into public.media_assets (id, object_name, kind) values
  ('aa120000-0000-4000-8000-000000000002', 'tests/atomic-first.jpg', 'image'),
  ('aa120000-0000-4000-8000-000000000003', 'tests/atomic-second.jpg', 'image');

set local role authenticated;
set local request.jwt.claim.sub = 'aa120000-0000-4000-8000-000000000001';
do $$
declare
  first uuid := 'aa120000-0000-4000-8000-000000000002';
  second uuid := 'aa120000-0000-4000-8000-000000000003';
  missing uuid := 'aa120000-0000-4000-8000-000000000099';
  variants jsonb := '[{"name":"Estándar","attributes":{},"price_cents":100,"available":true}]';
  product uuid;
begin
  begin
    perform public.create_catalog_product_with_photos('test-atomic-product', 'Prueba', '', true, true,
      '{}', variants, array[missing]);
    raise exception 'A product was created with a missing photo';
  exception when foreign_key_violation then null;
  end;

  product := public.create_catalog_product_with_photos('test-atomic-product', 'Prueba', '', true, true,
    '{}', variants, array[first, second]);
  if not exists (select 1 from public.products where id = product and published and revision = 1)
    or (select array_agg(media_id order by position) from public.product_media where product_id = product)
      is distinct from array[first, second] then
    raise exception 'The product and its photos were not saved together';
  end if;
  begin
    perform public.replace_ordered_product_media(product, 1, array[second, missing]);
    raise exception 'A gallery was saved with a missing photo';
  exception when foreign_key_violation then null;
  end;
  perform public.replace_ordered_product_media(product, 1, array[second, first]);
  begin
    perform public.replace_ordered_product_media(product, 1, array[first, second]);
    raise exception 'A stale gallery edit was accepted';
  exception when serialization_failure then null;
  end;
  if not exists (select 1 from public.products where id = product and revision = 2)
    or (select array_agg(media_id order by position) from public.product_media where product_id = product)
      is distinct from array[second, first] then
    raise exception 'The last saved gallery order was not preserved';
  end if;
end;
$$;

rollback;
