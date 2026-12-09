-- Светлый Яр. Схема сообщества.
-- Применять в SQL Editor Supabase или через CLI. service_role в браузер не попадает.
-- Первый админ назначается только из SQL Editor (auth.uid() там пустой), не из формы сайта.
-- Пример, после регистрации, подставьте свой id из Authentication → Users:
--   update public.profiles set role = 'admin' where auth_user_id = 'UUID';

create table public.streets (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  geometry jsonb,
  label_lat double precision,
  label_lng double precision,
  map_order integer not null default 0,
  is_active boolean not null default true,
  source text not null default 'admin_schema' check (source in ('osm', 'admin_schema')),
  created_at timestamptz not null default now(),
  constraint street_name_len check (char_length(btrim(name)) between 2 and 120),
  constraint street_point_pair check (
    (label_lat is null and label_lng is null)
    or (label_lat between -90 and 90 and label_lng between -180 and 180)
  )
);

comment on table public.streets is
  'Улицы только из схемы администратора или из OSM, если у линии есть имя. Приложение само названия не придумывает.';

create table public.houses (
  id uuid primary key default gen_random_uuid(),
  street_id uuid references public.streets (id) on delete set null,
  house_label text not null,
  approximate_lat double precision not null,
  approximate_lng double precision not null,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  constraint house_label_len check (char_length(btrim(house_label)) between 1 and 40),
  constraint house_point check (
    approximate_lat between -90 and 90 and approximate_lng between -180 and 180
  )
);

comment on table public.houses is
  'Метки схемы посёлка. Это не приватный адрес жителя и не привязка к профилю.';

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null default 'Сосед',
  avatar_url text,
  street_id uuid references public.streets (id) on delete set null,
  about text not null default '',
  occupation text not null default '',
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  services text not null default '',
  free_time text not null default '',
  how_helpful text not null default '',
  contact_methods text not null default '',
  open_to_chat boolean not null default true,
  show_on_map boolean not null default false,
  show_street boolean not null default false,
  show_avatar boolean not null default true,
  show_about boolean not null default true,
  show_services boolean not null default true,
  show_name boolean not null default true,
  show_contacts boolean not null default false,
  approximate_map_lat double precision,
  approximate_map_lng double precision,
  role text not null default 'resident' check (role in ('resident', 'admin')),
  status text not null default 'active' check (status in ('active', 'hidden', 'blocked')),
  profile_published boolean not null default false,
  consent_personal_data boolean not null default false,
  consent_at timestamptz,
  onboarding_completed boolean not null default false,
  trusted_publisher boolean not null default false,
  chat_muted_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_name_len check (char_length(btrim(display_name)) between 1 and 80),
  constraint profile_about_len check (char_length(about) <= 2000),
  constraint profile_occupation_len check (char_length(occupation) <= 160),
  constraint profile_services_len check (char_length(services) <= 1000),
  constraint profile_avatar_https check (avatar_url is null or avatar_url ~ '^https://'),
  constraint profile_map_pair check (
    (approximate_map_lat is null and approximate_map_lng is null)
    or (
      approximate_map_lat between -90 and 90
      and approximate_map_lng between -180 and 180
    )
  ),
  constraint profile_map_needs_consent check (show_on_map = false or profile_published = true)
);

create table public.profile_private (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  house_number text,
  phone text,
  phone_verified boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint private_house_len check (house_number is null or char_length(house_number) between 1 and 20),
  constraint private_phone_len check (phone is null or char_length(phone) between 5 and 32)
);

comment on table public.profile_private is
  'Телефон и номер дома. Читает только владелец. Админу через API эта таблица не открыта.';

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null,
  updated_at timestamptz not null default now(),
  constraint setting_key_len check (char_length(setting_key) between 2 and 80)
);

comment on table public.site_settings is
  'Тексты и переключатели сайта. Секреты сюда класть нельзя.';

create table public.events (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_display_name text not null,
  author_street_label text not null,
  title text not null,
  description text not null,
  category text,
  street_id uuid references public.streets (id) on delete set null,
  location_text text not null,
  event_date date,
  event_time time,
  date_is_confirmed boolean not null default false,
  capacity integer,
  cover_url text,
  status text not null default 'pending' check (
    status in ('pending', 'published', 'rejected', 'cancelled', 'completed')
  ),
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_title_len check (char_length(btrim(title)) between 3 and 120),
  constraint event_description_len check (char_length(btrim(description)) between 10 and 4000),
  constraint event_author_name_len check (char_length(btrim(author_display_name)) between 2 and 80),
  constraint event_author_street_len check (char_length(btrim(author_street_label)) between 2 and 120),
  constraint event_location_len check (char_length(btrim(location_text)) between 2 and 200),
  constraint event_category_len check (category is null or char_length(category) <= 40),
  constraint event_capacity_positive check (capacity is null or capacity > 0),
  constraint event_cover_https check (cover_url is null or cover_url ~ '^https://'),
  constraint event_note_len check (moderation_note is null or char_length(moderation_note) <= 1000),
  constraint event_time_needs_date check (event_time is null or event_date is not null),
  constraint event_undated_not_confirmed check (event_date is not null or date_is_confirmed = false)
);

create table public.event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  response_status text not null check (response_status in ('going', 'interested', 'not_going')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  image_url text not null,
  caption text not null default '',
  created_at timestamptz not null default now(),
  constraint photo_https check (image_url ~ '^https://'),
  constraint photo_caption_len check (char_length(caption) <= 200)
);

create table public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  new_events boolean not null default true,
  rsvp boolean not null default true,
  event_changes boolean not null default true,
  chat boolean not null default false,
  listings boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null,
  category text not null,
  price numeric(12, 2),
  image_url text,
  street_id uuid references public.streets (id) on delete set null,
  street_label text not null default '',
  status text not null default 'pending' check (
    status in ('pending', 'published', 'rejected', 'closed', 'expired')
  ),
  contact_method text not null,
  moderation_note text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listing_title_len check (char_length(btrim(title)) between 3 and 120),
  constraint listing_description_len check (char_length(btrim(description)) between 10 and 4000),
  constraint listing_category_len check (char_length(category) between 2 and 40),
  constraint listing_price_nonnegative check (price is null or price >= 0),
  constraint listing_image_https check (image_url is null or image_url ~ '^https://'),
  constraint listing_contact_len check (char_length(btrim(contact_method)) between 2 and 160),
  constraint listing_note_len check (moderation_note is null or char_length(moderation_note) <= 1000)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  message text not null,
  type text not null check (
    type in (
      'event_published',
      'rsvp',
      'interest',
      'event_changed',
      'event_cancelled',
      'moderation',
      'listing',
      'system'
    )
  ),
  related_event_id uuid references public.events (id) on delete set null,
  related_listing_id uuid references public.listings (id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint notification_title_len check (char_length(title) between 1 and 160),
  constraint notification_message_len check (char_length(message) between 1 and 500)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('webpush', 'fcm')),
  token text not null,
  keys jsonb not null default '{}'::jsonb,
  device_info jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, token)
);

comment on table public.push_subscriptions is
  'Токены устройств. Доступны только владельцу. Рассылка — серверной функцией, не из браузера.';

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  message text not null,
  status text not null default 'visible' check (status in ('visible', 'hidden', 'deleted')),
  hidden_reason text,
  created_at timestamptz not null default now(),
  constraint chat_message_len check (char_length(btrim(message)) between 1 and 1000),
  constraint chat_reason_len check (hidden_reason is null or char_length(hidden_reason) <= 300)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('event', 'listing', 'message', 'profile')),
  target_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  constraint report_reason_len check (char_length(btrim(reason)) between 5 and 1000)
);

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('event', 'listing')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create index events_status_date_idx on public.events (status, event_date);
create index events_author_idx on public.events (author_id);
create index participants_event_idx on public.event_participants (event_id);
create index notifications_user_idx on public.notifications (user_id, is_read, created_at desc);
create index chat_created_idx on public.chat_messages (created_at desc);
create index listings_status_idx on public.listings (status, created_at desc);
create index reports_status_idx on public.reports (status, created_at desc);
create index profiles_role_idx on public.profiles (role);
create index profiles_street_idx on public.profiles (street_id);

-- is_admin и my_profile_id — security definer и обходят RLS.
-- Так политика на profiles может звать is_admin без бесконечной рекурсии.
-- FORCE ROW LEVEL SECURITY на profiles включать нельзя.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where auth_user_id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

create or replace function public.my_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.profiles where auth_user_id = auth.uid();
$$;

create or replace function public.listing_ttl_days()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select (setting_value #>> '{}')::integer
      from public.site_settings
      where setting_key = 'listing_ttl_days'
        and jsonb_typeof(setting_value) = 'number'
    ),
    60
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid;
  name text;
begin
  name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  if name is null then
    name := 'Сосед';
  end if;
  insert into public.profiles (auth_user_id, display_name, role, status)
  values (new.id, left(name, 80), 'resident', 'active')
  returning id into pid;
  insert into public.notification_preferences (user_id) values (pid);
  insert into public.profile_private (profile_id) values (pid);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and auth.uid() is not null and not public.is_admin() then
    new.role := 'resident';
    new.trusted_publisher := false;
    new.status := 'active';
    new.chat_muted_until := null;
  end if;

  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'cannot_self_assign_admin';
    end if;
    if new.trusted_publisher is distinct from old.trusted_publisher
      or new.status is distinct from old.status
      or new.auth_user_id is distinct from old.auth_user_id
      or new.chat_muted_until is distinct from old.chat_muted_until
    then
      raise exception 'forbidden';
    end if;
  end if;

  if new.profile_published and not new.consent_personal_data then
    raise exception 'consent_required';
  end if;
  if new.consent_personal_data and new.consent_at is null then
    new.consent_at := now();
  end if;
  if not new.consent_personal_data then
    new.consent_at := null;
    new.profile_published := false;
    new.show_on_map := false;
  end if;
  if new.profile_published = false then
    new.show_on_map := false;
  end if;
  return new;
end;
$$;

create trigger profiles_guard
  before insert or update on public.profiles
  for each row execute function public.guard_profile();

create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.guard_profile_private()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.phone is distinct from old.phone then
    new.phone_verified := false;
  end if;
  if auth.uid() is not null then
    new.phone_verified := false;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profile_private_guard
  before insert or update on public.profile_private
  for each row execute function public.guard_profile_private();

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
    if new.status = 'published' and coalesce(trusted, false) then
      return new;
    end if;
    if new.status is distinct from 'pending' then
      raise exception 'moderation_required';
    end if;
    return new;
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
  if new.status = 'published' and old.status = 'pending' and coalesce(trusted, false) then
    return new;
  end if;
  raise exception 'moderation_required';
end;
$$;

create trigger events_guard
  before insert or update on public.events
  for each row execute function public.guard_event_write();

create trigger events_touch
  before update on public.events
  for each row execute function public.touch_updated_at();

create or replace function public.notify_event_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  place text;
begin
  if tg_op = 'UPDATE' and old.status is distinct from 'published' and new.status = 'published' then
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
      'moderation',
      new.id
    );
  end if;

  if tg_op = 'UPDATE' and old.status is distinct from 'rejected' and new.status = 'rejected' then
    insert into public.notifications (user_id, title, message, type, related_event_id)
    values (
      new.author_id,
      'Событие пока не опубликовано',
      left(coalesce(nullif(new.moderation_note, ''), 'Председатель пока не опубликовал событие.'), 500),
      'moderation',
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

create trigger events_notify
  after update on public.events
  for each row execute function public.notify_event_changes();

create or replace function public.guard_rsvp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cap integer;
  going integer;
  event_status text;
  person_status text;
begin
  if auth.uid() is not null and not public.is_admin()
    and new.user_id is distinct from public.my_profile_id()
  then
    raise exception 'forbidden';
  end if;

  select e.capacity, e.status into cap, event_status
  from public.events e
  where e.id = new.event_id;
  if event_status is distinct from 'published' and not public.is_admin() then
    raise exception 'forbidden';
  end if;

  select status into person_status from public.profiles where id = new.user_id;
  if person_status is distinct from 'active' then
    raise exception 'blocked';
  end if;

  if new.response_status = 'going' and cap is not null then
    select count(*) into going
    from public.event_participants
    where event_id = new.event_id
      and response_status = 'going'
      and id is distinct from new.id;
    if going >= cap then
      raise exception 'capacity';
    end if;
  end if;
  return new;
end;
$$;

create trigger rsvp_guard
  before insert or update on public.event_participants
  for each row execute function public.guard_rsvp();

create trigger rsvp_touch
  before update on public.event_participants
  for each row execute function public.touch_updated_at();

create or replace function public.notify_rsvp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  author uuid;
  event_title text;
  wants boolean;
begin
  if new.response_status not in ('going', 'interested') then
    return null;
  end if;
  if tg_op = 'UPDATE' and old.response_status = new.response_status then
    return null;
  end if;
  select e.author_id, e.title into author, event_title
  from public.events e
  where e.id = new.event_id;
  if author is null or author = new.user_id then
    return null;
  end if;
  select np.rsvp into wants from public.notification_preferences np where np.user_id = author;
  if wants is false then
    return null;
  end if;
  if new.response_status = 'going' then
    insert into public.notifications (user_id, title, message, type, related_event_id)
    values (
      author,
      'На ваше событие записался новый участник!',
      left(format('Кто-то придёт на «%s». Имена видны в карточке события.', event_title), 500),
      'rsvp',
      new.event_id
    );
  else
    insert into public.notifications (user_id, title, message, type, related_event_id)
    values (
      author,
      'Соседу интересно ваше событие',
      left(format('Есть интерес к «%s».', event_title), 500),
      'interest',
      new.event_id
    );
  end if;
  return null;
end;
$$;

create trigger rsvp_notify
  after insert or update on public.event_participants
  for each row execute function public.notify_rsvp();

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
    if new.status is distinct from 'pending' then
      raise exception 'moderation_required';
    end if;
    new.expires_at := now() + make_interval(days => public.listing_ttl_days());
    return new;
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
  if new.status = 'pending' and old.status in ('rejected', 'closed') then
    new.expires_at := now() + make_interval(days => public.listing_ttl_days());
    return new;
  end if;
  raise exception 'moderation_required';
end;
$$;

create trigger listings_guard
  before insert or update on public.listings
  for each row execute function public.guard_listing();

create trigger listings_touch
  before update on public.listings
  for each row execute function public.touch_updated_at();

create or replace function public.notify_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and old.status is distinct from 'published' and new.status = 'published' then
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
  if tg_op = 'UPDATE' and old.status is distinct from 'rejected' and new.status = 'rejected' then
    insert into public.notifications (user_id, title, message, type, related_listing_id)
    values (
      new.author_id,
      'Объявление не опубликовано',
      left(coalesce(nullif(new.moderation_note, ''), 'Председатель отклонил объявление.'), 500),
      'listing',
      new.id
    );
  end if;
  return null;
end;
$$;

create trigger listings_notify
  after update on public.listings
  for each row execute function public.notify_listing();

create or replace function public.refresh_listing_freshness()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  marked integer;
begin
  update public.listings
  set status = 'expired'
  where status = 'published'
    and expires_at is not null
    and expires_at < now();
  get diagnostics marked = row_count;
  return marked;
end;
$$;

create or replace function public.guard_chat_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  muted timestamptz;
  person_status text;
  recent integer;
begin
  if auth.uid() is null or public.is_admin() then
    if auth.uid() is null then
      return new;
    end if;
  end if;
  if not public.is_admin() then
    if new.author_id is distinct from public.my_profile_id() then
      raise exception 'forbidden';
    end if;
    if new.status is distinct from 'visible' then
      raise exception 'forbidden';
    end if;
    select chat_muted_until, status into muted, person_status
    from public.profiles
    where id = new.author_id;
    if person_status is distinct from 'active' then
      raise exception 'blocked';
    end if;
    if muted is not null and muted > now() then
      raise exception 'muted';
    end if;
    select count(*) into recent
    from public.chat_messages
    where author_id = new.author_id
      and created_at > now() - interval '30 seconds';
    if recent >= 5 then
      raise exception 'too_fast';
    end if;
  end if;
  return new;
end;
$$;

create trigger chat_insert_guard
  before insert on public.chat_messages
  for each row execute function public.guard_chat_insert();

create or replace function public.guard_chat_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if old.author_id is distinct from public.my_profile_id() then
    raise exception 'forbidden';
  end if;
  if new.message is distinct from old.message or new.author_id is distinct from old.author_id then
    raise exception 'forbidden';
  end if;
  if new.status is distinct from 'deleted' then
    raise exception 'forbidden';
  end if;
  return new;
end;
$$;

create trigger chat_update_guard
  before update on public.chat_messages
  for each row execute function public.guard_chat_update();

create or replace function public.guard_notification_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.user_id is distinct from old.user_id
    or new.title is distinct from old.title
    or new.message is distinct from old.message
    or new.type is distinct from old.type
    or new.related_event_id is distinct from old.related_event_id
    or new.related_listing_id is distinct from old.related_listing_id
    or new.created_at is distinct from old.created_at
  then
    raise exception 'forbidden';
  end if;
  return new;
end;
$$;

create trigger notifications_immutable
  before update on public.notifications
  for each row execute function public.guard_notification_update();

create or replace function public.guard_photo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  select author_id into owner from public.events where id = new.event_id;
  if owner is distinct from public.my_profile_id() or new.author_id is distinct from owner then
    raise exception 'forbidden';
  end if;
  return new;
end;
$$;

create trigger photos_guard
  before insert or update on public.event_photos
  for each row execute function public.guard_photo();

create or replace function public.event_roster(target uuid)
returns table (
  participant_id uuid,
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
    coalesce(nullif(btrim(p.display_name), ''), 'Сосед'),
    ep.response_status,
    ep.created_at
  from public.event_participants ep
  join public.profiles p on p.id = ep.user_id
  join public.events e on e.id = ep.event_id
  where ep.event_id = target
    and (e.author_id = public.my_profile_id() or public.is_admin());
$$;

create or replace function public.my_moderation_note(target uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select e.moderation_note
  from public.events e
  where e.id = target
    and (e.author_id = public.my_profile_id() or public.is_admin());
$$;

create or replace function public.delete_my_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  uid := auth.uid();
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  delete from public.profiles where auth_user_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.my_profile_id() from public, anon, authenticated;
revoke all on function public.listing_ttl_days() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.guard_profile() from public, anon, authenticated;
revoke all on function public.guard_profile_private() from public, anon, authenticated;
revoke all on function public.guard_event_write() from public, anon, authenticated;
revoke all on function public.notify_event_changes() from public, anon, authenticated;
revoke all on function public.guard_rsvp() from public, anon, authenticated;
revoke all on function public.notify_rsvp() from public, anon, authenticated;
revoke all on function public.guard_listing() from public, anon, authenticated;
revoke all on function public.notify_listing() from public, anon, authenticated;
revoke all on function public.refresh_listing_freshness() from public, anon, authenticated;
revoke all on function public.guard_chat_insert() from public, anon, authenticated;
revoke all on function public.guard_chat_update() from public, anon, authenticated;
revoke all on function public.guard_notification_update() from public, anon, authenticated;
revoke all on function public.guard_photo() from public, anon, authenticated;
revoke all on function public.event_roster(uuid) from public, anon, authenticated;
revoke all on function public.my_moderation_note(uuid) from public, anon, authenticated;
revoke all on function public.delete_my_data() from public, anon, authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.my_profile_id() to anon, authenticated;
grant execute on function public.listing_ttl_days() to authenticated;
grant execute on function public.refresh_listing_freshness() to anon, authenticated;
grant execute on function public.event_roster(uuid) to authenticated;
grant execute on function public.my_moderation_note(uuid) to authenticated;
grant execute on function public.delete_my_data() to authenticated;

-- Триггеры вызывает сам Postgres от имени владельца. EXECUTE на них ролям API не нужен.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
end $$;

alter table public.streets enable row level security;
alter table public.houses enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.site_settings enable row level security;
alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.event_photos enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.listings enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.reports enable row level security;
alter table public.favorites enable row level security;

grant usage on schema public to anon, authenticated;

grant select on public.streets to anon, authenticated;
grant insert, update, delete on public.streets to authenticated;
grant select on public.houses to anon, authenticated;
grant insert, update, delete on public.houses to authenticated;

revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

revoke all on public.profile_private from anon;
grant select, insert, update, delete on public.profile_private to authenticated;

grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

grant select (
  id, author_id, author_display_name, author_street_label, title, description, category,
  street_id, location_text, event_date, event_time, date_is_confirmed, capacity, cover_url,
  status, created_at, updated_at
) on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

grant select, insert, update, delete on public.event_participants to authenticated;
grant select on public.event_photos to anon, authenticated;
grant insert, update, delete on public.event_photos to authenticated;

grant select, insert, update, delete on public.notification_preferences to authenticated;
grant select (
  id, author_id, title, description, category, price, image_url, street_id, street_label,
  status, contact_method, expires_at, created_at, updated_at
) on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;

grant select, update on public.notifications to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select on public.chat_messages to authenticated;
grant insert, update on public.chat_messages to authenticated;
grant select, insert on public.reports to authenticated;
grant update on public.reports to authenticated;
grant select, insert, delete on public.favorites to authenticated;

create policy streets_read on public.streets
  for select to anon, authenticated
  using (is_active or public.is_admin());
create policy streets_insert on public.streets
  for insert to authenticated
  with check (public.is_admin());
create policy streets_update on public.streets
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy streets_delete on public.streets
  for delete to authenticated
  using (public.is_admin());

create policy houses_read on public.houses
  for select to anon, authenticated
  using (is_visible or public.is_admin());
create policy houses_insert on public.houses
  for insert to authenticated
  with check (public.is_admin());
create policy houses_update on public.houses
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy houses_delete on public.houses
  for delete to authenticated
  using (public.is_admin());

create policy profiles_select on public.profiles
  for select to authenticated
  using (auth_user_id = auth.uid() or public.is_admin());
create policy profiles_insert on public.profiles
  for insert to authenticated
  with check (auth_user_id = auth.uid() and role = 'resident');
create policy profiles_update on public.profiles
  for update to authenticated
  using (auth_user_id = auth.uid() or public.is_admin())
  with check (auth_user_id = auth.uid() or public.is_admin());
create policy profiles_delete on public.profiles
  for delete to authenticated
  using (auth_user_id = auth.uid() or public.is_admin());

create policy private_own on public.profile_private
  for all to authenticated
  using (profile_id = public.my_profile_id())
  with check (profile_id = public.my_profile_id());

create policy settings_read on public.site_settings
  for select to anon, authenticated
  using (true);
create policy settings_write on public.site_settings
  for insert to authenticated
  with check (public.is_admin());
create policy settings_update on public.site_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy settings_delete on public.site_settings
  for delete to authenticated
  using (public.is_admin());

create policy events_select on public.events
  for select to anon, authenticated
  using (
    status in ('published', 'completed')
    or author_id = public.my_profile_id()
    or public.is_admin()
  );
create policy events_insert on public.events
  for insert to authenticated
  with check (author_id = public.my_profile_id());
create policy events_update on public.events
  for update to authenticated
  using (author_id = public.my_profile_id() or public.is_admin())
  with check (author_id = public.my_profile_id() or public.is_admin());
create policy events_delete on public.events
  for delete to authenticated
  using (public.is_admin() or (author_id = public.my_profile_id() and status = 'pending'));

create policy rsvp_select on public.event_participants
  for select to authenticated
  using (
    user_id = public.my_profile_id()
    or public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id and e.author_id = public.my_profile_id()
    )
  );
create policy rsvp_insert on public.event_participants
  for insert to authenticated
  with check (user_id = public.my_profile_id());
create policy rsvp_update on public.event_participants
  for update to authenticated
  using (user_id = public.my_profile_id() or public.is_admin())
  with check (user_id = public.my_profile_id() or public.is_admin());
create policy rsvp_delete on public.event_participants
  for delete to authenticated
  using (user_id = public.my_profile_id() or public.is_admin());

create policy photos_select on public.event_photos
  for select to anon, authenticated
  using (
    public.is_admin()
    or author_id = public.my_profile_id()
    or exists (
      select 1 from public.events e
      where e.id = event_id and e.status in ('published', 'completed')
    )
  );
create policy photos_write on public.event_photos
  for insert to authenticated
  with check (author_id = public.my_profile_id());
create policy photos_delete on public.event_photos
  for delete to authenticated
  using (author_id = public.my_profile_id() or public.is_admin());

create policy prefs_own on public.notification_preferences
  for all to authenticated
  using (user_id = public.my_profile_id())
  with check (user_id = public.my_profile_id());

create policy listings_select on public.listings
  for select to anon, authenticated
  using (
    status in ('published', 'expired')
    or author_id = public.my_profile_id()
    or public.is_admin()
  );
create policy listings_insert on public.listings
  for insert to authenticated
  with check (author_id = public.my_profile_id());
create policy listings_update on public.listings
  for update to authenticated
  using (author_id = public.my_profile_id() or public.is_admin())
  with check (author_id = public.my_profile_id() or public.is_admin());
create policy listings_delete on public.listings
  for delete to authenticated
  using (public.is_admin() or (author_id = public.my_profile_id() and status in ('pending', 'closed', 'rejected')));

create policy notifications_select on public.notifications
  for select to authenticated
  using (user_id = public.my_profile_id());
create policy notifications_update on public.notifications
  for update to authenticated
  using (user_id = public.my_profile_id())
  with check (user_id = public.my_profile_id());

create policy push_own on public.push_subscriptions
  for all to authenticated
  using (user_id = public.my_profile_id())
  with check (user_id = public.my_profile_id());

create policy chat_select on public.chat_messages
  for select to authenticated
  using (
    public.is_admin()
    or (status = 'visible')
    or author_id = public.my_profile_id()
  );
create policy chat_insert on public.chat_messages
  for insert to authenticated
  with check (author_id = public.my_profile_id() and status = 'visible');
create policy chat_update on public.chat_messages
  for update to authenticated
  using (author_id = public.my_profile_id() or public.is_admin())
  with check (author_id = public.my_profile_id() or public.is_admin());

create policy reports_insert on public.reports
  for insert to authenticated
  with check (reporter_id = public.my_profile_id() and status = 'open');
create policy reports_select on public.reports
  for select to authenticated
  using (reporter_id = public.my_profile_id() or public.is_admin());
create policy reports_update on public.reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy favorites_own on public.favorites
  for all to authenticated
  using (user_id = public.my_profile_id())
  with check (user_id = public.my_profile_id());

create view public.public_profiles
with (security_invoker = false) as
select
  p.id,
  case when p.show_name then p.display_name else 'Сосед' end as display_name,
  case when p.show_avatar then p.avatar_url else null end as avatar_url,
  case when p.show_street then p.street_id else null end as street_id,
  case when p.show_street then s.name else null end as street_name,
  case when p.show_about then p.about else '' end as about,
  case when p.show_about then p.occupation else '' end as occupation,
  case when p.show_about then p.skills else '{}'::text[] end as skills,
  case when p.show_about then p.interests else '{}'::text[] end as interests,
  case when p.show_about then p.free_time else '' end as free_time,
  case when p.show_about then p.how_helpful else '' end as how_helpful,
  case when p.show_services then p.services else '' end as services,
  case when p.show_contacts then p.contact_methods else '' end as contact_methods,
  p.open_to_chat,
  case when p.show_on_map then p.approximate_map_lat else null end as approximate_map_lat,
  case when p.show_on_map then p.approximate_map_lng else null end as approximate_map_lng,
  concat_ws(
    ' ',
    case when p.show_name then p.display_name else '' end,
    case when p.show_street then s.name else '' end,
    case when p.show_about then p.about else '' end,
    case when p.show_about then p.occupation else '' end,
    case when p.show_about then array_to_string(p.skills, ' ') else '' end,
    case when p.show_about then array_to_string(p.interests, ' ') else '' end,
    case when p.show_services then p.services else '' end
  ) as search_text
from public.profiles p
left join public.streets s on s.id = p.street_id
where p.status = 'active'
  and p.profile_published = true
  and p.consent_personal_data = true;

comment on view public.public_profiles is
  'Публичная карточка без телефона, номера дома, почты и роли.';

create view public.event_cards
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
  s.label_lat as street_lat,
  s.label_lng as street_lng,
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
    from public.event_participants p
    where p.event_id = e.id and p.response_status = 'going'
  ) as going_count,
  (
    select count(*)::integer
    from public.event_participants p
    where p.event_id = e.id and p.response_status = 'interested'
  ) as interested_count
from public.events e
left join public.streets s on s.id = e.street_id
where e.status in ('published', 'completed');

create view public.listing_cards
with (security_invoker = false) as
select
  l.id,
  l.author_id,
  coalesce(nullif(btrim(p.display_name), ''), 'Сосед') as author_name,
  case when p.show_street then s.name else nullif(l.street_label, '') end as street_name,
  l.title,
  l.description,
  l.category,
  l.price,
  l.image_url,
  l.street_id,
  l.status,
  l.contact_method,
  l.expires_at,
  l.created_at,
  l.updated_at
from public.listings l
left join public.profiles p on p.id = l.author_id
left join public.streets s on s.id = l.street_id
where l.status in ('published', 'expired');

create view public.chat_feed
with (security_invoker = false) as
select
  m.id,
  m.author_id,
  m.message,
  m.created_at,
  case
    when p.show_name or p.id = public.my_profile_id() then coalesce(nullif(btrim(p.display_name), ''), 'Сосед')
    else 'Сосед'
  end as author_name,
  case when p.show_avatar then p.avatar_url else null end as avatar_url
from public.chat_messages m
join public.profiles p on p.id = m.author_id
where m.status = 'visible'
  and auth.uid() is not null
  and p.status <> 'blocked';

grant select on public.public_profiles to anon, authenticated;
grant select on public.event_cards to anon, authenticated;
grant select on public.listing_cards to anon, authenticated;
grant select on public.chat_feed to authenticated;

insert into public.site_settings (setting_key, setting_value) values
  ('season_theme', '"winter"'::jsonb),
  ('music_enabled', 'true'::jsonb),
  ('music_track_url', 'null'::jsonb),
  ('hero_title', to_jsonb('СВЕТЛЫЙ ЯР'::text)),
  ('hero_subtitle', to_jsonb('Наши соседи. Наши события. Наша жизнь.'::text)),
  ('hero_phrase', to_jsonb('Здесь живут свои. Давайте знакомиться!'::text)),
  ('welcome_title', to_jsonb('Добро пожаловать домой!'::text)),
  ('welcome_text', to_jsonb('Здесь можно познакомиться с соседями, найти единомышленников, поделиться своими умениями и узнать, что интересного происходит в нашем посёлке.'::text)),
  ('about_text', to_jsonb('Коттеджный посёлок «Светлый Яр», Иркутская область, Голоустненский тракт, 25-й километр. Мы живём рядом. Этот сайт — чтобы знакомиться, звать друг друга на дела и не терять добрые объявления.'::text)),
  ('privacy_text', to_jsonb('Мы храним учётную запись и то, что вы сами написали о себе. Телефон и номер дома не попадают в общий каталог. Публичная карточка появляется только после вашего согласия. Пароля у сайта нет: вход приходит письмом. Удалить карточку и связанные записи можно в профиле.'::text)),
  ('rules', jsonb_build_array(
    'Мы общаемся уважительно.',
    'Не публикуем чужие личные данные без разрешения.',
    'Не используем сайт для спама и навязчивой рекламы.',
    'Публикуем реальные мероприятия и объявления.',
    'Не оскорбляем соседей.',
    'Уважаем личные границы.',
    'Помогаем сохранять доброжелательную атмосферу.'
  )),
  ('event_categories', jsonb_build_array(
    jsonb_build_object('id', 'workshop', 'label', 'Мастер-классы'),
    jsonb_build_object('id', 'kids', 'label', 'Детские мероприятия'),
    jsonb_build_object('id', 'sport', 'label', 'Спорт и прогулки'),
    jsonb_build_object('id', 'party', 'label', 'Праздники и встречи'),
    jsonb_build_object('id', 'learning', 'label', 'Обучение'),
    jsonb_build_object('id', 'art', 'label', 'Творчество'),
    jsonb_build_object('id', 'help', 'label', 'Помощь и взаимовыручка'),
    jsonb_build_object('id', 'purchase', 'label', 'Совместные покупки'),
    jsonb_build_object('id', 'other', 'label', 'Другое')
  )),
  ('listing_categories', jsonb_build_array(
    jsonb_build_object('id', 'buy', 'label', 'Куплю'),
    jsonb_build_object('id', 'sell', 'label', 'Продам'),
    jsonb_build_object('id', 'free', 'label', 'Отдам даром'),
    jsonb_build_object('id', 'swap', 'label', 'Обменяю'),
    jsonb_build_object('id', 'seek', 'label', 'Ищу'),
    jsonb_build_object('id', 'service', 'label', 'Предлагаю услугу')
  )),
  ('neighbor_filters', jsonb_build_array(
    'Творчество',
    'Обучение',
    'Ремонт',
    'Дети',
    'Спорт',
    'Домашнее хозяйство',
    'Услуги',
    'Другое'
  )),
  ('sections', jsonb_build_object('chat', true, 'market', true, 'map', true, 'help', true)),
  ('listing_ttl_days', '60'::jsonb),
  ('map_mode', '"osm"'::jsonb),
  ('schema_image_url', 'null'::jsonb),
  ('schema_bounds', 'null'::jsonb),
  ('map_admin_note', to_jsonb(''::text));

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
    ) then
      execute 'alter publication supabase_realtime add table public.chat_messages';
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events'
    ) then
      execute 'alter publication supabase_realtime add table public.events';
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    ) then
      execute 'alter publication supabase_realtime add table public.notifications';
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'listings'
    ) then
      execute 'alter publication supabase_realtime add table public.listings';
    end if;
  end if;
end $$;

do $storage$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage schema is absent, buckets were skipped';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values
    ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
    ('covers', 'covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
    ('listings', 'listings', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
    ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
    ('village', 'village', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
    ('music', 'music', true, 12582912, array['audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/wav'])
  on conflict (id) do update
    set file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types,
        public = excluded.public;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and policyname = 'sy_public_read_media'
  ) then
    execute $policy$create policy sy_public_read_media on storage.objects for select to public using (bucket_id in ('avatars', 'covers', 'listings', 'photos', 'village', 'music'))$policy$;
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and policyname = 'sy_owner_insert_media'
  ) then
    execute $policy$create policy sy_owner_insert_media on storage.objects for insert to authenticated with check (bucket_id in ('avatars', 'covers', 'listings', 'photos') and (storage.foldername(name))[1] = auth.uid()::text)$policy$;
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and policyname = 'sy_owner_update_media'
  ) then
    execute $policy$create policy sy_owner_update_media on storage.objects for update to authenticated using (bucket_id in ('avatars', 'covers', 'listings', 'photos') and (storage.foldername(name))[1] = auth.uid()::text)$policy$;
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and policyname = 'sy_owner_delete_media'
  ) then
    execute $policy$create policy sy_owner_delete_media on storage.objects for delete to authenticated using (bucket_id in ('avatars', 'covers', 'listings', 'photos') and (storage.foldername(name))[1] = auth.uid()::text)$policy$;
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and policyname = 'sy_admin_insert_shared'
  ) then
    execute $policy$create policy sy_admin_insert_shared on storage.objects for insert to authenticated with check (bucket_id in ('village', 'music') and public.is_admin())$policy$;
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and policyname = 'sy_admin_delete_shared'
  ) then
    execute $policy$create policy sy_admin_delete_shared on storage.objects for delete to authenticated using (bucket_id in ('village', 'music') and public.is_admin())$policy$;
  end if;
end
$storage$;
