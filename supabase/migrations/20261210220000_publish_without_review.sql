-- Публикация сразу. Короткий текст. Уведомление внутри сайта при записи.

alter table public.events drop constraint if exists event_description_len;
alter table public.events
  add constraint event_description_len check (char_length(description) <= 280);

alter table public.events drop constraint if exists event_location_len;
alter table public.events
  add constraint event_location_len check (char_length(location_text) <= 160);

alter table public.events drop constraint if exists event_author_street_len;
alter table public.events
  add constraint event_author_street_len check (char_length(author_street_label) <= 120);

alter table public.events drop constraint if exists event_title_len;
alter table public.events
  add constraint event_title_len check (char_length(btrim(title)) between 1 and 120);

alter table public.listings drop constraint if exists listing_description_len;
alter table public.listings
  add constraint listing_description_len check (char_length(description) <= 200);

alter table public.listings drop constraint if exists listing_contact_len;
alter table public.listings
  add constraint listing_contact_len check (char_length(contact_method) <= 160);

alter table public.listings drop constraint if exists listing_title_len;
alter table public.listings
  add constraint listing_title_len check (char_length(btrim(title)) between 1 and 120);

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

create or replace function public.guard_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  author_status text;
begin
  if tg_op = 'INSERT' and new.expires_at is null then
    new.expires_at := now() + make_interval(days => public.listing_ttl_days());
  end if;

  if tg_op = 'UPDATE'
    and old.status = 'published'
    and new.status = 'expired'
    and old.expires_at is not null
    and old.expires_at < now()
  then
    new.expires_at := old.expires_at;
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
  select status into author_status from public.profiles where id = new.author_id;
  if author_status is distinct from 'active' then
    raise exception 'blocked';
  end if;
  if tg_op = 'INSERT' then
    if new.status is null or new.status in ('pending', 'published') then
      new.status := 'published';
      new.expires_at := now() + make_interval(days => public.listing_ttl_days());
      return new;
    end if;
    raise exception 'moderation_required';
  end if;
  if new.author_id is distinct from old.author_id then
    raise exception 'forbidden';
  end if;
  new.expires_at := old.expires_at;
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'closed' and old.status in ('pending', 'published', 'expired') then
    return new;
  end if;
  if new.status = 'published' and old.status in ('pending', 'rejected', 'closed') then
    new.expires_at := now() + make_interval(days => public.listing_ttl_days());
    return new;
  end if;
  if new.status = 'pending' and old.status in ('rejected', 'closed') then
    new.expires_at := now() + make_interval(days => public.listing_ttl_days());
    return new;
  end if;
  raise exception 'moderation_required';
end;
$$;

create or replace function public.notify_event_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  place text;
begin
  if (tg_op = 'INSERT' and new.status = 'published')
    or (tg_op = 'UPDATE' and old.status is distinct from 'published' and new.status = 'published')
  then
    select s.name into place from public.streets s where s.id = new.street_id;
    place := coalesce(place, nullif(new.location_text, ''), 'территория посёлка');
    insert into public.notifications (user_id, title, message, type, related_event_id)
    select np.user_id,
      'В Светлом Яре новое событие!',
      left(format('%s: %s', place, new.title), 500),
      'event_published',
      new.id
    from public.notification_preferences np
    join public.profiles p on p.id = np.user_id
    where np.new_events
      and p.status = 'active'
      and np.user_id is distinct from new.author_id;

    insert into public.notifications (user_id, title, message, type, related_event_id)
    values (
      new.author_id,
      'Событие опубликовано',
      left(format('«%s» теперь видно соседям.', new.title), 500),
      'event_published',
      new.id
    );
  end if;

  if tg_op = 'UPDATE'
    and old.status = 'published'
    and new.status = 'published'
    and (
      old.event_date is distinct from new.event_date
      or old.event_time is distinct from new.event_time
      or old.location_text is distinct from new.location_text
      or old.street_id is distinct from new.street_id
      or old.date_is_confirmed is distinct from new.date_is_confirmed
    )
  then
    insert into public.notifications (user_id, title, message, type, related_event_id)
    select ep.user_id,
      'Событие изменилось',
      left(format('У «%s» изменились дата, время или место.', new.title), 500),
      'event_changed',
      new.id
    from public.event_participants ep
    join public.notification_preferences np on np.user_id = ep.user_id
    where ep.event_id = new.id
      and ep.response_status in ('going', 'interested')
      and np.event_changes
      and ep.user_id is distinct from new.author_id;
  end if;

  if tg_op = 'UPDATE' and old.status = 'published' and new.status = 'cancelled' then
    insert into public.notifications (user_id, title, message, type, related_event_id)
    select ep.user_id,
      'Событие отменено',
      left(format('«%s» отменено.', new.title), 500),
      'event_cancelled',
      new.id
    from public.event_participants ep
    where ep.event_id = new.id
      and ep.response_status in ('going', 'interested')
      and ep.user_id is distinct from new.author_id;
  end if;
  return null;
end;
$$;

drop trigger if exists events_notify on public.events;
create trigger events_notify
  after insert or update on public.events
  for each row execute function public.notify_event_changes();

create or replace function public.notify_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT' and new.status = 'published')
    or (tg_op = 'UPDATE' and old.status is distinct from 'published' and new.status = 'published')
  then
    insert into public.notifications (user_id, title, message, type, related_listing_id)
    values (
      new.author_id,
      'Объявление опубликовано',
      left(format('«%s» теперь в барахолке.', new.title), 500),
      'listing',
      new.id
    );
    insert into public.notifications (user_id, title, message, type, related_listing_id)
    select np.user_id,
      'Новое объявление соседей',
      left(new.title, 500),
      'listing',
      new.id
    from public.notification_preferences np
    join public.profiles p on p.id = np.user_id
    where np.listings
      and p.status = 'active'
      and np.user_id is distinct from new.author_id;
  end if;
  return null;
end;
$$;

drop trigger if exists listings_notify on public.listings;
create trigger listings_notify
  after insert or update on public.listings
  for each row execute function public.notify_listing();

alter table public.events disable trigger events_notify;
update public.events set status = 'published' where status = 'pending';
alter table public.events enable trigger events_notify;

alter table public.listings disable trigger listings_notify;
update public.listings set status = 'published' where status = 'pending';
alter table public.listings enable trigger listings_notify;
