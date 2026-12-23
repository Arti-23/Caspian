alter table public.products add column revision integer not null default 0 check (revision >= 0);
alter table public.categories add column revision integer not null default 0 check (revision >= 0);

create function public.save_catalog_product(
  target uuid,
  expected_revision integer,
  product_slug text,
  product_name text,
  product_description text,
  should_publish boolean,
  simple boolean,
  category_ids uuid[],
  variants jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  saved uuid;
  variant record;
  kept uuid[] := '{}';
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if should_publish is null or simple is null or category_ids is null or
    variants is null or jsonb_typeof(variants) <> 'array' then
    raise exception using errcode = '22023', message = 'Invalid product form';
  end if;
  if (simple and jsonb_array_length(variants) <> 1)
    or (should_publish and jsonb_array_length(variants) = 0) then
    raise exception using errcode = '22023', message = 'Invalid variant count';
  end if;

  if target is null then
    insert into public.products (slug, name, description, published)
    values (product_slug, product_name, product_description, should_publish)
    returning id into saved;
  else
    update public.products
    set slug = product_slug, name = product_name, description = product_description,
        published = should_publish, revision = revision + 1
    where id = target and revision = expected_revision
    returning id into saved;
    if not found then
      raise exception using errcode = '40001', message = 'Product has changed since it was opened';
    end if;
  end if;

  -- Clear the previous default before setting a new one under the unique index.
  update public.variants set is_default = false where product_id = saved and is_default;
  for variant in select * from jsonb_to_recordset(variants)
    as v(id uuid, name text, attributes jsonb, price_cents integer, available boolean)
  loop
    if variant.id is null then
      insert into public.variants (product_id, name, attributes, price_cents, available, is_default)
      values (saved, variant.name, variant.attributes, variant.price_cents, variant.available, simple)
      returning id into variant.id;
    else
      if variant.id = any(kept) then
        raise exception using errcode = '22023', message = 'Duplicate variant';
      end if;
      update public.variants
      set name = variant.name, attributes = variant.attributes, price_cents = variant.price_cents,
          available = variant.available, is_default = simple
      where id = variant.id and product_id = saved;
      if not found then
        raise exception using errcode = '23503', message = 'Variant does not belong to product';
      end if;
    end if;
    kept := array_append(kept, variant.id);
  end loop;
  delete from public.variants where product_id = saved and not (id = any(kept));

  delete from public.product_categories where product_id = saved and not (category_id = any(category_ids));
  insert into public.product_categories (product_id, category_id)
  select saved, category_id from unnest(category_ids) as category_id
  on conflict do nothing;
  return saved;
end;
$$;

revoke execute on function public.save_catalog_product(uuid, integer, text, text, text, boolean, boolean, uuid[], jsonb)
from public, anon;
grant execute on function public.save_catalog_product(uuid, integer, text, text, text, boolean, boolean, uuid[], jsonb)
to authenticated;
