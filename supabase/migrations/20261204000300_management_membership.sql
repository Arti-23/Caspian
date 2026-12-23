grant select (user_id) on public.management_members to authenticated;

create policy management_members_read_own on public.management_members for select
to authenticated using (user_id = (select auth.uid()));
