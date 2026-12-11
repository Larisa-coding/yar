-- Гость удаляет своё событие только с того же IP.
-- events_delete не трогаем: аккаунт по-прежнему удаляет своё по author_id.
-- IP лежит в отдельной таблице без прав anon и authenticated, чтобы его не было в выборке событий.

create table if not exists public.event_guest_ips (
  event_id uuid primary key references public.events (id) on delete cascade,
  guest_ip text not null
);

alter table public.event_guest_ips enable row level security;
revoke all on table public.event_guest_ips from public, anon, authenticated;

create or replace function public.request_client_ip()
returns text
language plpgsql
stable
as $$
declare
  headers jsonb;
  raw text;
begin
  begin
    headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception
    when others then
      headers := null;
  end;
  if headers is null then
    return null;
  end if;
  raw := coalesce(headers->>'cf-connecting-ip', headers->>'x-real-ip', headers->>'x-forwarded-for');
  if raw is null or btrim(raw) = '' then
    return null;
  end if;
  return nullif(btrim(split_part(raw, ',', 1)), '');
end;
$$;

create or replace function public.stamp_guest_event_ip()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  seen text;
begin
  if auth.uid() is not null then
    return new;
  end if;
  seen := public.request_client_ip();
  if seen is null then
    return new;
  end if;
  insert into public.event_guest_ips (event_id, guest_ip)
  values (new.id, seen)
  on conflict (event_id) do nothing;
  return new;
end;
$$;

drop trigger if exists events_stamp_guest_ip on public.events;
create trigger events_stamp_guest_ip
  after insert on public.events
  for each row
  execute function public.stamp_guest_event_ip();

-- claimed: IP записан сейчас. match: тот же IP. deny: чужой или не гостевое.
create or replace function public.guest_event_access(target uuid, seen_ip text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.events%rowtype;
  stored text;
  ip text;
begin
  if auth.uid() is not null then
    return 'deny';
  end if;
  ip := coalesce(public.request_client_ip(), nullif(btrim(coalesce(seen_ip, '')), ''));
  if ip is null then
    return 'deny';
  end if;
  select * into row from public.events where id = target;
  if not found or row.author_id is not null or row.status not in ('pending', 'published') then
    return 'deny';
  end if;
  select guest_ip into stored from public.event_guest_ips where event_id = target;
  if stored is null then
    insert into public.event_guest_ips (event_id, guest_ip)
    values (target, ip)
    on conflict (event_id) do nothing;
    select guest_ip into stored from public.event_guest_ips where event_id = target;
    if stored = ip then
      return 'claimed';
    end if;
    return 'deny';
  end if;
  if stored = ip then
    return 'match';
  end if;
  return 'deny';
end;
$$;

create or replace function public.delete_guest_event(target uuid, seen_ip text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ip text;
begin
  if auth.uid() is not null then
    return false;
  end if;
  ip := coalesce(public.request_client_ip(), nullif(btrim(coalesce(seen_ip, '')), ''));
  if ip is null then
    return false;
  end if;
  delete from public.events as event
  using public.event_guest_ips as mark
  where event.id = target
    and mark.event_id = event.id
    and event.author_id is null
    and event.status in ('pending', 'published')
    and mark.guest_ip = ip;
  return found;
end;
$$;

revoke all on function public.request_client_ip() from public;
revoke all on function public.guest_event_access(uuid, text) from public;
revoke all on function public.delete_guest_event(uuid, text) from public;
grant execute on function public.request_client_ip() to anon, authenticated;
grant execute on function public.guest_event_access(uuid, text) to anon, authenticated;
grant execute on function public.delete_guest_event(uuid, text) to anon, authenticated;

-- Широкая политика «любой гость удаляет любое событие без автора» больше не нужна.
-- Удаление гостя идёт через delete_guest_event и сверяет IP.
drop policy if exists events_delete_guest on public.events;
