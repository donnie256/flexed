create table if not exists public.user_security (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pin_hash text not null,
  created_at timestamptz not null default now()
);

alter table public.user_security enable row level security;

create policy "Users can select their own security row"
on public.user_security
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert their own security row"
on public.user_security
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own security row"
on public.user_security
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
