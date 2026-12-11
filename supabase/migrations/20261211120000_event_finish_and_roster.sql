-- Прошедшее событие само становится завершённым. Список «Я приду» виден всем.

create or replace function public.guard_event_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  trusted boolean;
  author_status text;
begin
  if tg_op = 'UPDATE'
     and current_setting('yar.completing', true) = '1'
     and old.status = 'published'
     and new.status = 'completed'
     and new.author_id is not distinct from old.author_id
  then
    return new;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.moderation_note := null;
    elsif new.moderation_note is distinct from old.moderation_note then
      raise exception 'forbidden';
    end if;
  end if;

  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.author_id is distinct from public.my_profile_id() then
    raise exception 'forbidden';
  end if;
  select trusted_publisher, status into trusted, author_status
  from public.profiles
  where id = new.author_id;
  if author_status is distinct from 'active' then
    raise exception 'blocked';
  end if;

  if tg_op = 'INSERT' then
    if new.status is null or new.status in ('pending', 'published') then
      new.status := 'published';
      return new;
    end if;
    raise exception 'moderation_required';
  end if;

  if new.author_id is distinct from old.author_id then
    raise exception 'forbidden';
  end if;
  if old.status in ('cancelled', 'completed') then
    raise exception 'forbidden';
  end if;
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'cancelled' and old.status in ('pending', 'published') then
    return new;
  end if;
  if new.status = 'completed' and old.status = 'published' then
    return new;
  end if;
  if new.status = 'pending' and old.status = 'rejected' then
    return new;
  end if;
  if new.status = 'published' and old.status in ('pending', 'rejected') then
    return new;
  end if;
  raise exception 'moderation_required';
end;
$$;

create or replace function public.complete_elapsed_events()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('yar.completing', '1', true);
  update public.events
  set status = 'completed'
  where status = 'published'
    and date_is_confirmed
    and event_date is not null
    and (event_date + coalesce(event_time, time '23:59:59')) at time zone 'Asia/Irkutsk' <= now();
end;
$$;

revoke all on function public.complete_elapsed_events() from public, anon, authenticated;
grant execute on function public.complete_elapsed_events() to anon, authenticated;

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
  select ep.id,
    ep.user_id,
    coalesce(nullif(btrim(p.display_name), ''), 'Сосед'),
    ep.response_status,
    ep.created_at
  from public.event_participants ep
  join public.profiles p on p.id = ep.user_id
  where ep.event_id = target
    and ep.response_status = 'going';
$$;

revoke all on function public.event_roster(uuid) from public, anon, authenticated;
grant execute on function public.event_roster(uuid) to anon, authenticated;
