create table private.product_duplications (
  request_id uuid primary key,
  source_id uuid not null,
  duplicate_id uuid not null unique
);

alter table private.product_duplications enable row level security;
revoke all on private.product_duplications from anon, authenticated;

create function public.duplicate_catalog_product(source uuid, expected_revision integer, request_id uuid)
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
  insert into public.products (id, slug, name, description, published)
  values (copied, rtrim(left(original.slug, 120 - length('-copia-' || copied::text)), '-') || '-copia-' || copied::text,
    left(original.name, 160 - length(' (copia)')) || ' (copia)', original.description, false);

  insert into public.variants (product_id, name, is_default, attributes, price_cents, available)
  select copied, name, is_default, attributes, price_cents, available
  from public.variants where product_id = source order by created_at, id;

  insert into public.product_categories (product_id, category_id)
  select copied, category_id from public.product_categories where product_id = source;

  insert into public.product_media (product_id, media_id, position)
  select copied, media_id, position from public.product_media where product_id = source order by media_id;

  insert into private.product_duplications (request_id, source_id, duplicate_id)
  values (request_id, source, copied);
  return copied;
end;
$$;

revoke execute on function public.duplicate_catalog_product(uuid, integer, uuid) from public, anon;
grant execute on function public.duplicate_catalog_product(uuid, integer, uuid) to authenticated;
