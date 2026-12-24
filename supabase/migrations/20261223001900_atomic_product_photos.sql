create function public.create_catalog_product_with_photos(
  product_slug text, product_name text, product_description text, should_publish boolean,
  simple boolean, category_ids uuid[], variants jsonb, media_ids uuid[]
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  saved uuid;
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if media_ids is null or cardinality(media_ids) not between 1 and 100 or cardinality(media_ids) <>
    (select count(*) from public.media_assets where id = any(media_ids) and kind = 'image' and not deleting) then
    raise exception using errcode = '23503', message = 'Choose at least one valid product photo';
  end if;

  saved := public.save_catalog_product(null, null, product_slug, product_name, product_description,
    should_publish, simple, category_ids, variants);
  perform public.set_product_media(saved, 0, media_ids);
  return saved;
end;
$$;

create function public.replace_ordered_product_media(product uuid, expected_revision integer, media_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  -- The revision update in set_product_media holds the product lock through both steps.
  perform public.set_product_media(product, expected_revision, media_ids);
  if cardinality(media_ids) > 1 then
    perform public.reorder_product_media(product, media_ids);
  end if;
end;
$$;

revoke execute on function public.create_catalog_product_with_photos(text, text, text, boolean, boolean, uuid[], jsonb, uuid[])
  from public, anon;
grant execute on function public.create_catalog_product_with_photos(text, text, text, boolean, boolean, uuid[], jsonb, uuid[])
  to authenticated;
revoke execute on function public.replace_ordered_product_media(uuid, integer, uuid[]) from public, anon;
grant execute on function public.replace_ordered_product_media(uuid, integer, uuid[]) to authenticated;
