create function public.save_store_banners(expected jsonb, desired jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  current_banners jsonb;
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  if jsonb_typeof(expected) is distinct from 'array' or jsonb_typeof(desired) is distinct from 'array'
    or jsonb_array_length(desired) > 1000 then
    raise exception using errcode = '22023', message = 'Invalid banner list';
  end if;

  lock table public.banners in share row exclusive mode;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'heading', heading, 'description', description,
    'media_id', media_id, 'published', published) order by position, id), '[]')
  into current_banners from public.banners as banner;
  if current_banners <> expected then
    raise exception using errcode = '40001', message = 'Banners changed since they were opened';
  end if;
  if jsonb_array_length(desired) <> (select count(distinct item->>'id') from jsonb_array_elements(desired) as item)
    or exists (select id::text from public.banners except select item->>'id' from jsonb_array_elements(desired) as item)
    or exists (select 1 from jsonb_array_elements(desired) as item where
      char_length(btrim(item->>'heading')) not between 1 and 160 or char_length(item->>'description') > 500
      or not exists (select 1 from public.media_assets where id = (item->>'media_id')::uuid and kind = 'image' and not deleting)) then
    raise exception using errcode = '22023', message = 'Invalid banner or cover';
  end if;

  insert into public.banners as banner (id, heading, description, media_id, published, position)
  select (item->>'id')::uuid, item->>'heading', item->>'description', (item->>'media_id')::uuid,
    (item->>'published')::boolean, ordinality - 1
  from jsonb_array_elements(desired) with ordinality as rows(item, ordinality)
  on conflict (id) do update set heading = excluded.heading, description = excluded.description,
    media_id = excluded.media_id, published = excluded.published, position = excluded.position
  where (banner.heading, banner.description, banner.media_id, banner.published, banner.position)
    is distinct from (excluded.heading, excluded.description, excluded.media_id, excluded.published, excluded.position);
end;
$$;

revoke execute on function public.save_store_banners(jsonb, jsonb) from public, anon;
grant execute on function public.save_store_banners(jsonb, jsonb) to authenticated;
