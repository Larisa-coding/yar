-- Публичная лента болталки видна и без входа. Писать по-прежнему может только вошедший.

create or replace view public.chat_feed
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
  and p.status <> 'blocked';

grant select on public.chat_feed to anon, authenticated;
