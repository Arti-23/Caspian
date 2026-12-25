begin;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values
  ('aa130000-0000-4000-8000-000000000001', 'manager-test@example.invalid',
   '{"caspian_provision_management": true, "provider": "email"}', '{}'),
  ('aa130000-0000-4000-8000-000000000002', 'regular-test@example.invalid',
   '{}', '{"caspian_provision_management": true}');

insert into auth.users (id, email)
values ('aa130000-0000-4000-8000-000000000004', 'manager-update-test@example.invalid');

update auth.users
set raw_app_meta_data = '{"caspian_provision_management": true}'
where id = 'aa130000-0000-4000-8000-000000000004';

do $$
begin
  if not exists (
    select 1 from public.management_members where user_id = 'aa130000-0000-4000-8000-000000000001'
  ) or not exists (
    select 1 from auth.users where id = 'aa130000-0000-4000-8000-000000000001'
      and raw_app_meta_data = '{"provider": "email"}'::jsonb
  ) then
    raise exception 'Expected one management membership and a consumed provisioning request';
  end if;

  if exists (
    select 1 from public.management_members where user_id = 'aa130000-0000-4000-8000-000000000002'
  ) then
    raise exception 'User-controlled metadata must not grant access';
  end if;

  if not exists (
    select 1 from public.management_members where user_id = 'aa130000-0000-4000-8000-000000000004'
  ) then
    raise exception 'Expected Auth metadata updates during creation to provision membership';
  end if;
end;
$$;

alter table public.management_members add constraint reject_test_membership
  check (user_id <> 'aa130000-0000-4000-8000-000000000003');

do $$
begin
  begin
    insert into auth.users (id, email, raw_app_meta_data)
    values ('aa130000-0000-4000-8000-000000000003', 'rollback-test@example.invalid',
      '{"caspian_provision_management": true}');
    raise exception 'Expected the membership insert to fail';
  exception when check_violation then
    if exists (select 1 from auth.users where id = 'aa130000-0000-4000-8000-000000000003') then
      raise exception 'The failed membership insert must roll back user creation';
    end if;
  end;
end;
$$;

rollback;
