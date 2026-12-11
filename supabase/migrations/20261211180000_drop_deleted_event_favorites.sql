-- Снятое или отменённое событие не остаётся в избранном.
-- Старые отметки на такие события снимаются сразу.

create or replace function public.drop_event_favorites()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE'
     or (tg_op = 'UPDATE' and new.status in ('cancelled', 'rejected') and old.status is distinct from new.status)
  then
    delete from public.favorites
    where target_type = 'event'
      and target_id = old.id;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists events_drop_favorites on public.events;
create trigger events_drop_favorites
  after delete or update of status on public.events
  for each row
  execute function public.drop_event_favorites();

delete from public.favorites as mark
where mark.target_type = 'event'
  and not exists (
    select 1
    from public.events as event
    where event.id = mark.target_id
      and event.status in ('pending', 'published', 'completed')
  );
