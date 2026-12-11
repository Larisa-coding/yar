-- Гость удаляет событие без автора, которое опубликовал сам.
-- events_delete не трогаем: автор с аккаунтом уже удаляет своё pending или published.

-- На карте ссылкой висело опубликованное событие без точки с названием «Удалить лишние события».
-- Это не кнопка. Строку снимаем, чтобы её не было ни у гостя, ни у вошедшего.
-- Рядом тестовая публикация без автора, её тоже снимаем.
delete from public.events
where id in (
  '1977ea00-df70-4878-902c-b69b4a9787ca',
  'e8093f7f-6cea-49f6-b208-b39c314ccf67'
);

grant delete on public.events to anon;

drop policy if exists events_delete_guest on public.events;
create policy events_delete_guest on public.events
  for delete to anon
  using (
    auth.uid() is null
    and author_id is null
    and status in ('pending', 'published')
  );
