-- Простая карточка человека с аккаунтом, даже если он ещё не открыл её в «Наших соседях».
-- Имя уже видно в списке события. Остальное только то, что сам разрешил показать.
-- Телефон, дом, почта входа и роль сюда не входят.

create or replace function public.profile_card(target uuid)
returns table (
  id uuid,
  display_name text,
  avatar_url text,
  street_name text,
  about text,
  occupation text,
  skills text[],
  interests text[],
  services text,
  free_time text,
  how_helpful text,
  contact_methods text,
  open_to_chat boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    coalesce(nullif(btrim(p.display_name), ''), 'Сосед'),
    case when p.show_avatar then p.avatar_url else null end,
    case when p.show_street then s.name else null end,
    case when p.show_about then p.about else '' end,
    case when p.show_about then p.occupation else '' end,
    case when p.show_about then p.skills else '{}'::text[] end,
    case when p.show_about then p.interests else '{}'::text[] end,
    case when p.show_services then p.services else '' end,
    case when p.show_about then p.free_time else '' end,
    case when p.show_about then p.how_helpful else '' end,
    case when p.show_contacts then p.contact_methods else '' end,
    p.open_to_chat
  from public.profiles p
  left join public.streets s on s.id = p.street_id
  where p.id = target
    and p.status = 'active';
$$;

revoke all on function public.profile_card(uuid) from public;
grant execute on function public.profile_card(uuid) to anon, authenticated;
