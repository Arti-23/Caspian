alter table public.media_assets
  add column deleting boolean not null default false,
  add column deleted_at timestamptz;

revoke update, delete on public.media_assets from authenticated;
grant update (alt_text) on public.media_assets to authenticated;
revoke insert on public.media_assets from authenticated;
grant insert (id, object_name, kind, alt_text) on public.media_assets to authenticated;
drop policy store_media_management_read on storage.objects;

alter policy media_assets_public_read on public.media_assets using (not deleting and (
  exists (select 1 from public.product_media as pm join public.products as p on p.id = pm.product_id
    where pm.media_id = media_assets.id and p.published)
  or exists (select 1 from public.banners as b where b.media_id = media_assets.id and b.published)
  or exists (select 1 from public.store_settings as settings where settings.logo_media_id = media_assets.id)
));

create function private.lock_active_media()
returns trigger language plpgsql security definer set search_path = '' as $$
declare asset uuid;
begin
  if tg_table_name = 'store_settings' then
    asset := new.logo_media_id;
  else
    asset := new.media_id;
  end if;
  if asset is not null then
    -- Version the asset row so concurrent deletion also fails closed at repeatable read.
    update public.media_assets set alt_text = alt_text where id = asset and not deleting;
    if not found then
      raise exception using errcode = '23503', message = 'Media is missing or being deleted';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.lock_active_media() from public;
create trigger product_media_active_asset before insert or update of media_id on public.product_media
for each row execute function private.lock_active_media();
create trigger banner_active_asset before insert or update of media_id on public.banners
for each row execute function private.lock_active_media();
create trigger store_logo_active_asset before insert or update of logo_media_id on public.store_settings
for each row execute function private.lock_active_media();

create function public.begin_media_delete(asset_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare object_path text;
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  select object_name into object_path from public.media_assets where id = asset_id for update;
  if not found then return null; end if;
  if exists (select 1 from public.product_media where media_id = asset_id)
    or exists (select 1 from public.banners where media_id = asset_id)
    or exists (select 1 from public.store_settings where logo_media_id = asset_id) then
    raise exception using errcode = '23503', message = 'Media is still in use';
  end if;
  update public.media_assets set deleting = true where id = asset_id;
  return object_path;
end;
$$;

grant execute on function public.begin_media_delete(uuid) to authenticated;
revoke execute on function public.begin_media_delete(uuid) from public, anon;

create function public.reorder_product_media(product uuid, ordered_assets uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_management_member() then
    raise exception using errcode = '42501', message = 'Management membership required';
  end if;
  perform id from public.products where id = product for update;
  if not found then
    raise exception using errcode = '23503', message = 'Product not found';
  end if;
  perform media_id from public.product_media where product_id = product order by media_id for update;
  if ordered_assets is null
    or cardinality(ordered_assets) <> (select count(*) from public.product_media where product_id = product)
    or cardinality(ordered_assets) <> (select count(distinct asset) from unnest(ordered_assets) as asset)
    or exists (
      select asset from unnest(ordered_assets) as asset
      except select media_id from public.product_media where product_id = product
    ) then
    raise exception using errcode = '22023', message = 'Provide the complete current media order';
  end if;
  set constraints public.product_media_product_id_position_key deferred;
  update public.product_media as media
  set position = sequence.ordinality - 1
  from unnest(ordered_assets) with ordinality as sequence(id, ordinality)
  where media.product_id = product and media.media_id = sequence.id;
  set constraints public.product_media_product_id_position_key immediate;
end;
$$;

grant execute on function public.reorder_product_media(uuid, uuid[]) to authenticated;
revoke execute on function public.reorder_product_media(uuid, uuid[]) from public, anon;
