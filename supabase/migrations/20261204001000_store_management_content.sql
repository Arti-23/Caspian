create function public.set_product_media(product uuid, expected_revision integer, media_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if media_ids is null or cardinality(media_ids) > 100
    or cardinality(media_ids) <> (select count(distinct asset) from unnest(media_ids) as asset) then
    raise exception using errcode = '22023', message = 'Invalid product media selection';
  end if;
  update public.products set revision = revision + 1 where id = product and revision = expected_revision;
  if not found then raise exception using errcode = '40001', message = 'Product revision changed'; end if;

  delete from public.product_media where product_id = product and not (media_id = any(media_ids));
  insert into public.product_media (product_id, media_id, position)
  select product, incoming.asset, coalesce(
    (select max(position) from public.product_media where product_id = product), -1
  ) + row_number() over (order by incoming.ordinality)
  from unnest(media_ids) with ordinality as incoming(asset, ordinality)
  where not exists (select 1 from public.product_media where product_id = product and media_id = incoming.asset);
end;
$$;

revoke execute on function public.set_product_media(uuid, integer, uuid[]) from public, anon;
grant execute on function public.set_product_media(uuid, integer, uuid[]) to authenticated;
