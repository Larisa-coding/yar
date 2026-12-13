-- Телефон гостя на событии, чтобы можно было связаться и утвердить время и место.
-- Пустое поле остаётся null. Чужие номера не подставляем.
-- events_delete не трогаем.

alter table public.events
  add column if not exists contact_phone text;

alter table public.events drop constraint if exists event_contact_phone_len;
alter table public.events
  add constraint event_contact_phone_len
  check (contact_phone is null or char_length(btrim(contact_phone)) between 5 and 32);

grant select (contact_phone) on public.events to anon, authenticated;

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
  e.price,
  e.contact_phone
from public.events e
left join public.streets s on s.id = e.street_id
where e.status in ('published', 'completed');
