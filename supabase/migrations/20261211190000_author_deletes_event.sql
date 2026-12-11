-- Автор удаляет своё ещё не завершённое событие.
-- Строка уходит, записи и фото снимаются каскадом,
-- отметки избранного снимает триггер events_drop_favorites.

drop policy if exists events_delete on public.events;
create policy events_delete on public.events
  for delete to authenticated
  using (
    public.is_admin()
    or (
      author_id = public.my_profile_id()
      and status in ('pending', 'published')
    )
  );
