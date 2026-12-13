-- guest_token в аргументе и в колонке спорили, запись падала с 42702.
-- Имя аргумента не меняем: клиент шлёт guest_token.
-- events_delete не трогаем.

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
  execute
    'insert into public.event_guest_signups (event_id, guest_token) values ($1, $2) on conflict (event_id, guest_token) do nothing'
    using target, token;
  execute
    'select id from public.event_guest_signups where event_id = $1 and guest_token = $2'
    into signup_id
    using target, token;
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
  removed integer;
begin
  if auth.uid() is not null then
    return false;
  end if;
  token := nullif(btrim(coalesce(guest_token, '')), '');
  if token is null then
    return false;
  end if;
  execute
    'delete from public.event_guest_signups where event_id = $1 and guest_token = $2'
    using target, token;
  get diagnostics removed = row_count;
  return removed > 0;
end;
$$;

revoke all on function public.guest_event_rsvp(uuid, text, text) from public;
revoke all on function public.guest_cancel_rsvp(uuid, text, text) from public;
grant execute on function public.guest_event_rsvp(uuid, text, text) to anon, authenticated;
grant execute on function public.guest_cancel_rsvp(uuid, text, text) to anon, authenticated;
