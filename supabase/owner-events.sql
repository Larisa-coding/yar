-- Вставить целиком в SQL Editor от имени владельца базы.
-- После этого гости и другие аккаунты видят события, в том числе старые pending.
-- Гость может добавить событие без входа. Снятые объявления удаляются.

update public.events set status = 'published' where status = 'pending';

drop policy if exists events_select on public.events;
create policy events_select on public.events
  for select to anon, authenticated
  using (
    status in ('pending', 'published', 'completed')
    or author_id = public.my_profile_id()
    or public.is_admin()
  );

alter table public.events alter column author_id drop not null;

alter table public.events drop constraint if exists event_description_len;
alter table public.events add constraint event_description_len check (char_length(description) <= 280);
alter table public.events drop constraint if exists event_location_len;
alter table public.events add constraint event_location_len check (char_length(location_text) <= 160);
alter table public.events drop constraint if exists event_title_len;
alter table public.events add constraint event_title_len check (char_length(btrim(title)) between 1 and 120);
alter table public.events drop constraint if exists event_author_name_len;
alter table public.events add constraint event_author_name_len check (char_length(btrim(author_display_name)) between 1 and 80);
alter table public.events drop constraint if exists event_author_street_len;
alter table public.events add constraint event_author_street_len check (char_length(author_street_label) <= 120);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events
  for insert to anon, authenticated
  with check (
    status in ('pending', 'published')
    and (
      (auth.uid() is null and author_id is null)
      or author_id = public.my_profile_id()
      or public.is_admin()
    )
  );

grant insert on public.events to anon;

create or replace function public.guard_event_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.status is null or new.status in ('pending', 'published') then
      new.status := 'published';
    end if;
    if auth.uid() is null then
      new.author_id := null;
      new.moderation_note := null;
      if new.author_display_name is null or btrim(new.author_display_name) = '' then
        new.author_display_name := 'Сосед';
      end if;
      return new;
    end if;
    if public.is_admin() then
      return new;
    end if;
    if new.author_id is distinct from public.my_profile_id() then
      raise exception 'forbidden';
    end if;
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'forbidden';
  end if;
  if public.is_admin() then
    return new;
  end if;
  if new.author_id is distinct from old.author_id or new.author_id is distinct from public.my_profile_id() then
    raise exception 'forbidden';
  end if;
  return new;
end;
$$;

drop policy if exists listings_delete on public.listings;
create policy listings_delete on public.listings
  for delete to authenticated
  using (author_id = public.my_profile_id() or public.is_admin());

alter table public.listings drop constraint if exists listing_description_len;
alter table public.listings add constraint listing_description_len check (char_length(description) <= 200);

delete from public.listings where status in ('closed', 'expired', 'rejected');
