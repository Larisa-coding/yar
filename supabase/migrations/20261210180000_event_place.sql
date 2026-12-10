-- Точка встречи на карте. Обложка по-прежнему может быть null.
alter table public.events
  add column if not exists place_lat double precision,
  add column if not exists place_lng double precision;

alter table public.events drop constraint if exists event_place_pair;
alter table public.events
  add constraint event_place_pair check (
    (place_lat is null and place_lng is null)
    or (
      place_lat between -90 and 90
      and place_lng between -180 and 180
    )
  );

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

grant select (place_lat, place_lng) on public.events to anon, authenticated;
