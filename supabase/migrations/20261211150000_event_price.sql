-- Необязательная стоимость. Пустое поле остаётся null и нигде не показывается.

alter table public.events
  add column if not exists price numeric(12, 2);

alter table public.events drop constraint if exists event_price_nonnegative;
alter table public.events
  add constraint event_price_nonnegative check (price is null or price >= 0);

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
  e.price,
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

grant select (price) on public.events to anon, authenticated;
