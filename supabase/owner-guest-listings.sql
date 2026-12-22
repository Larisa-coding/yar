-- Вставить целиком в SQL Editor от имени владельца базы.
-- Нужно, только если после выкладки гость всё ещё не может опубликовать объявление.
-- Чужие объявления и события этот запрос не удаляет.

alter table public.listings alter column author_id drop not null;

grant insert on public.listings to anon;

drop policy if exists listings_insert on public.listings;
create policy listings_insert on public.listings
  for insert to anon, authenticated
  with check (
    status in ('pending', 'published')
    and (
      (auth.uid() is null and author_id is null)
      or author_id = public.my_profile_id()
      or public.is_admin()
    )
  );

create or replace view public.listing_cards
with (security_invoker = false) as
select
  l.id,
  l.author_id,
  case
    when l.author_id is null then ''
    else coalesce(nullif(btrim(p.display_name), ''), 'Сосед')
  end as author_name,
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

grant select on public.listing_cards to anon, authenticated;
