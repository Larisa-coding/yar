-- Личная переписка с соседом. Не общая болталка.
-- И цвет события для точки на карте.

alter table public.events add column if not exists accent text default 'plaster';

alter table public.events drop constraint if exists event_accent_key;
alter table public.events
  add constraint event_accent_key check (
    accent is null or accent in ('plaster', 'knit', 'honey', 'clay', 'moss', 'dusk')
  );

create table if not exists public.direct_threads (
  id uuid primary key default gen_random_uuid(),
  low_id uuid not null references public.profiles (id) on delete cascade,
  high_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (low_id, high_id),
  constraint direct_pair check (low_id < high_id)
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.direct_threads (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint direct_body_len check (char_length(btrim(body)) between 1 and 500)
);

create index if not exists direct_messages_thread_idx on public.direct_messages (thread_id, created_at);

create or replace function public.guard_direct_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.direct_messages where thread_id = new.thread_id) >= 30 then
    raise exception 'chat_full';
  end if;
  if not exists (
    select 1 from public.direct_threads
    where id = new.thread_id
      and (low_id = new.author_id or high_id = new.author_id)
  ) then
    raise exception 'forbidden';
  end if;
  return new;
end;
$$;

drop trigger if exists direct_messages_cap on public.direct_messages;
create trigger direct_messages_cap
  before insert on public.direct_messages
  for each row execute function public.guard_direct_message();

alter table public.direct_threads enable row level security;
alter table public.direct_messages enable row level security;

drop policy if exists direct_threads_select on public.direct_threads;
create policy direct_threads_select on public.direct_threads
  for select to authenticated
  using (low_id = public.my_profile_id() or high_id = public.my_profile_id() or public.is_admin());

drop policy if exists direct_threads_insert on public.direct_threads;
create policy direct_threads_insert on public.direct_threads
  for insert to authenticated
  with check (low_id = public.my_profile_id() or high_id = public.my_profile_id());

drop policy if exists direct_messages_select on public.direct_messages;
create policy direct_messages_select on public.direct_messages
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.direct_threads t
      where t.id = thread_id
        and (t.low_id = public.my_profile_id() or t.high_id = public.my_profile_id())
    )
  );

drop policy if exists direct_messages_insert on public.direct_messages;
create policy direct_messages_insert on public.direct_messages
  for insert to authenticated
  with check (author_id = public.my_profile_id());

grant select, insert on public.direct_threads to authenticated;
grant select, insert on public.direct_messages to authenticated;
revoke all on function public.guard_direct_message() from public, anon, authenticated;
