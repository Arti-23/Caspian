create function private.provision_management_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.management_members (user_id) values (new.id);

  -- Consume the admin-only request in the same transaction as user creation.
  update auth.users
  set raw_app_meta_data = raw_app_meta_data - 'caspian_provision_management'
  where id = new.id;

  return null;
end;
$$;

revoke execute on function private.provision_management_membership() from public, anon, authenticated;

-- Supabase Auth can set app metadata with an update during its create-user transaction.
create trigger provision_management_membership
after insert or update of raw_app_meta_data on auth.users
for each row
when (new.raw_app_meta_data -> 'caspian_provision_management' = 'true'::jsonb)
execute function private.provision_management_membership();
