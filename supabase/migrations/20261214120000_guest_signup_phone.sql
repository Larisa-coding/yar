-- Номер гостя хранится на записи и отдаётся всем в списке «Записались».
-- Без этого запроса номер в базу не попадает: старая guest_event_rsvp его не принимает.
-- Телефон и почта входа сюда не входят. events_delete не трогаем.

alter table public.event_guest_signups
  add column if not exists phone text;

alter table public.event_guest_signups drop constraint if exists event_guest_signups_phone_len;
alter table public.event_guest_signups
  add constraint event_guest_signups_phone_len
  check (phone is null or char_length(btrim(phone)) between 5 and 32);

drop function if exists public.guest_event_rsvp(uuid, text, text);
drop function if exists public.guest_event_rsvp(uuid, text, text, text);

create function public.guest_event_rsvp(
  target uuid,
  guest_token text,
  seen_ip text default null,
  guest_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  signup_id uuid;
  token text;
  phone_text text;
begin
  if auth.uid() is not null then
    return null;
  end if;
  token := nullif(btrim(coalesce(guest_token, '')), '');
  phone_text := nullif(btrim(coalesce(guest_phone, '')), '');
  if token is null or char_length(token) < 16 then
    return null;
  end if;
  if phone_text is null
    or char_length(phone_text) < 5
    or char_length(phone_text) > 32
    or char_length(regexp_replace(phone_text, '\D', '', 'g')) < 10
  then
    return null;
  end if;
  if not exists (
    select 1 from public.events
    where id = target and status = 'published'
  ) then
    return null;
  end if;
  execute
    'insert into public.event_guest_signups (event_id, guest_token, phone) values ($1, $2, $3)
     on conflict (event_id, guest_token) do update set phone = excluded.phone'
    using target, token, phone_text;
  execute
    'select id from public.event_guest_signups where event_id = $1 and guest_token = $2'
    into signup_id
    using target, token;
  return signup_id;
end;
$$;

revoke all on function public.guest_event_rsvp(uuid, text, text, text) from public;
grant execute on function public.guest_event_rsvp(uuid, text, text, text) to anon, authenticated;

drop function if exists public.event_roster(uuid);

create function public.event_roster(target uuid)
returns table (
  participant_id uuid,
  user_id uuid,
  display_name text,
  response_status text,
  signed_at timestamptz,
  phone text
)
language sql
stable
security definer
set search_path = public
as $$
  select roster.participant_id, roster.user_id, roster.display_name, roster.response_status, roster.signed_at, roster.phone
  from (
    select ep.id as participant_id,
      ep.user_id,
      coalesce(nullif(btrim(p.display_name), ''), 'Сосед') as display_name,
      ep.response_status,
      ep.created_at as signed_at,
      null::text as phone
    from public.event_participants ep
    join public.profiles p on p.id = ep.user_id
    where ep.event_id = target
      and ep.response_status = 'going'
    union all
    select g.id,
      null,
      'Гость',
      'going',
      g.created_at,
      nullif(btrim(g.phone), '')
    from public.event_guest_signups g
    where g.event_id = target
  ) as roster
  order by roster.signed_at;
$$;

revoke all on function public.event_roster(uuid) from public;
grant execute on function public.event_roster(uuid) to anon, authenticated;
