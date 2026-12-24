create function public.save_homepage_block(block text, expected jsonb, desired jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  current_order jsonb;
  ids uuid[];
  images uuid[];
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if block is null or block not in ('category', 'product') or
    jsonb_typeof(expected) is distinct from 'array' or jsonb_typeof(desired) is distinct from 'array' or
    jsonb_array_length(desired) > 1000 then
    raise exception using errcode = '22023', message = 'Invalid homepage block';
  end if;

  select coalesce(array_agg((entry->>'id')::uuid order by ordinality), '{}'),
    coalesce(array_agg((entry->>'image_id')::uuid order by ordinality), '{}')
  into ids, images from jsonb_array_elements(desired) with ordinality as rows(entry, ordinality);
  if cardinality(ids) <> (select count(distinct id) from unnest(ids) as rows(id)) then
    raise exception using errcode = '22023', message = 'Duplicate or missing homepage item';
  end if;

  -- Serialize edits and publication changes while validating and replacing the visible order.
  if block = 'category' then
    lock table public.categories in share row exclusive mode;
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'image_id', home_media_id) order by home_position, id), '[]')
    into current_order from public.categories where published and home_position is not null;
  else
    lock table public.products in share row exclusive mode;
    select coalesce(jsonb_agg(jsonb_build_object('id', id) order by home_position, created_at desc, id), '[]')
    into current_order from public.products where published and home_position is not null;
  end if;
  if expected <> current_order then
    raise exception using errcode = '40001', message = 'Homepage changed since it was opened';
  end if;

  if block = 'category' then
    if array_position(images, null::uuid) is not null or cardinality(ids) <>
      (select count(*) from public.categories where published and id = any(ids)) then
      raise exception using errcode = '22023', message = 'Select published categories and a cover for each';
    end if;
    update public.categories set home_position = null, home_media_id = null, revision = revision + 1
    where published and home_position is not null and not (id = any(ids));
    update public.categories as category
    set home_position = placement.ordinality - 1, home_media_id = placement.image_id, revision = category.revision + 1
    from unnest(ids, images) with ordinality as placement(id, image_id, ordinality)
    where category.id = placement.id and
      (category.home_position, category.home_media_id) is distinct from (placement.ordinality - 1, placement.image_id);
  else
    if cardinality(ids) <> (select count(*) from public.products where published and id = any(ids)) then
      raise exception using errcode = '22023', message = 'Select published products';
    end if;
    update public.products set home_position = null, revision = revision + 1
    where published and home_position is not null and not (id = any(ids));
    update public.products as product set home_position = placement.ordinality - 1, revision = product.revision + 1
    from unnest(ids) with ordinality as placement(id, ordinality)
    where product.id = placement.id and product.home_position is distinct from placement.ordinality - 1;
  end if;
end;
$$;

revoke execute on function public.save_homepage_block(text, jsonb, jsonb) from public, anon;
grant execute on function public.save_homepage_block(text, jsonb, jsonb) to authenticated;
