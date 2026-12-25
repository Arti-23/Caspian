-- The original two-argument action remains available during application deploys.
create function public.save_store_banners(expected jsonb, desired jsonb, removed uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
declare
  current_banners jsonb;
  remaining jsonb;
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if jsonb_typeof(expected) is distinct from 'array' or jsonb_typeof(desired) is distinct from 'array'
    or removed is null or cardinality(removed) > 1000 then
    raise exception using errcode = '22023', message = 'Invalid banner list';
  end if;
  if cardinality(removed) = 0 then
    perform public.save_store_banners(expected, desired);
    return;
  end if;

  lock table public.banners in share row exclusive mode;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'heading', heading, 'description', description,
    'media_id', media_id, 'published', published) order by position, id), '[]')
  into current_banners from public.banners;
  if current_banners <> expected then
    raise exception using errcode = '40001', message = 'Banners changed since they were opened';
  end if;
  if cardinality(removed) <> (select count(*) from public.banners where not published and id = any(removed))
    or exists (select 1 from jsonb_array_elements(desired) as item where (item->>'id')::uuid = any(removed)) then
    raise exception using errcode = '22023', message = 'Only existing draft banners can be removed';
  end if;

  select coalesce(jsonb_agg(item order by ordinality), '[]') into remaining
  from jsonb_array_elements(current_banners) with ordinality as entries(item, ordinality)
  where not ((item->>'id')::uuid = any(removed));

  delete from public.banners where not published and id = any(removed);
  perform public.save_store_banners(remaining, desired);
end;
$$;

revoke execute on function public.save_store_banners(jsonb, jsonb, uuid[]) from public, anon;
grant execute on function public.save_store_banners(jsonb, jsonb, uuid[]) to authenticated;
