-- Список «Я приду» виден всем, не только автору.
-- Имя берётся из профиля. Запись без профиля показывается как «Гость», без выдуманного имени.
-- events_delete и авторский delete не трогаем.

create table if not exists public.event_guest_signups (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  guest_token text not null,
  created_at timestamptz not null default now(),
  constraint event_guest_signups_token_len check (char_length(guest_token) between 16 and 80),
  unique (event_id, guest_token)
);

alter table public.event_guest_signups enable row level security;
revoke all on table public.event_guest_signups from public, anon, authenticated;

drop function if exists public.event_roster(uuid);

create function public.event_roster(target uuid)
returns table (
  participant_id uuid,
  user_id uuid,
  display_name text,
  response_status text,
  signed_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select roster.participant_id, roster.user_id, roster.display_name, roster.response_status, roster.signed_at
  from (
    select ep.id as participant_id,
      ep.user_id,
      coalesce(nullif(btrim(p.display_name), ''), 'Сосед') as display_name,
      ep.response_status,
      ep.created_at as signed_at
    from public.event_participants ep
    join public.profiles p on p.id = ep.user_id
    where ep.event_id = target
      and ep.response_status = 'going'
    union all
    select g.id,
      null,
      'Гость',
      'going',
      g.created_at
    from public.event_guest_signups g
    where g.event_id = target
  ) as roster
  order by roster.signed_at;
$$;

create or replace function public.guest_event_rsvp(target uuid, guest_token text, seen_ip text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  signup_id uuid;
  token text;
begin
  if auth.uid() is not null then
    return null;
  end if;
  token := nullif(btrim(coalesce(guest_token, '')), '');
  if token is null or char_length(token) < 16 then
    return null;
  end if;
  if not exists (
    select 1 from public.events
    where id = target and status = 'published'
  ) then
    return null;
  end if;
  insert into public.event_guest_signups (event_id, guest_token)
  values (target, token)
  on conflict (event_id, guest_token) do nothing;
  select id into signup_id
  from public.event_guest_signups
  where event_id = target and guest_token = token;
  return signup_id;
end;
$$;

create or replace function public.guest_cancel_rsvp(target uuid, guest_token text, seen_ip text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  token text;
begin
  if auth.uid() is not null then
    return false;
  end if;
  token := nullif(btrim(coalesce(guest_token, '')), '');
  if token is null then
    return false;
  end if;
  delete from public.event_guest_signups
  where event_id = target and guest_token = token;
  return found;
end;
$$;

revoke all on function public.event_roster(uuid) from public;
revoke all on function public.guest_event_rsvp(uuid, text, text) from public;
revoke all on function public.guest_cancel_rsvp(uuid, text, text) from public;
grant execute on function public.event_roster(uuid) to anon, authenticated;
grant execute on function public.guest_event_rsvp(uuid, text, text) to anon, authenticated;
grant execute on function public.guest_cancel_rsvp(uuid, text, text) to anon, authenticated;

create or replace view public.event_cards
with (security_invoker = false) as
select
  e.id,
  e.author_id,
  coalesce(nullif(btrim(e.author_display_name), ''), 'Сосед') as author_name,
  e.author_street_label,
  e.title,
  e.description,
  e.category,
  e.street_id,
  s.name as street_name,
  coalesce(e.place_lat, s.label_lat) as street_lat,
  coalesce(e.place_lng, s.label_lng) as street_lng,
  e.location_text,
  e.event_date,
  e.event_time,
  e.date_is_confirmed,
  e.capacity,
  e.cover_url,
  e.status,
  e.created_at,
  e.updated_at,
  (
    select count(*)::integer
    from (
      select p.id
      from public.event_participants p
      where p.event_id = e.id and p.response_status = 'going'
      union all
      select g.id
      from public.event_guest_signups g
      where g.event_id = e.id
    ) as signed_up
  ) as going_count,
  (
    select count(*)::integer
    from public.event_participants p
    where p.event_id = e.id and p.response_status = 'interested'
  ) as interested_count,
  e.price
from public.events e
left join public.streets s on s.id = e.street_id
where e.status in ('published', 'completed');
