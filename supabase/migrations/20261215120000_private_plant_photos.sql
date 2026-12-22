-- Приватный бакет plant-photos: фото видит и меняет только владелец растения.
--
-- До этой миграции бакет был публичным, любой мог прочитать любое фото по
-- ссылке, а аноним — загружать JPG (шаблонные политики из панели Supabase).
-- Политики на удаление не было, поэтому файлы удалённых фото оставались в Storage.
--
-- Путь файла: <plant_id>/<photo_id>.jpg (buildPhotoStoragePath в plant.repository.ts).
-- Владение проверяем через plants.user_id по первой папке пути — так защищены и
-- старые файлы, у которых в storage.objects мог не записаться owner.
--
-- Применять вручную в SQL Editor ПОСЛЕ деплоя фронта с подписанными ссылками
-- (PR security/private-photos): старый фронт показывает фото по публичным
-- ссылкам, и после этой миграции они перестанут открываться.

begin;

-- 1) Убираем все прежние политики бакета. Ищем по условию, а не по имени:
-- политики создавались в панели, и drop по имени с опечаткой молча оставил бы
-- старый доступ (политики складываются через OR).
do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and concat_ws(' ', qual, with_check) like '%plant-photos%'
  loop
    execute format('drop policy %I on storage.objects', pol.policyname);
  end loop;

  -- Политика без условия на bucket_id действует на все бакеты, включая наш.
  -- Сами её не удаляем (она может быть нужна другому бакету) — останавливаемся.
  for pol in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and permissive = 'PERMISSIVE'
      and concat_ws(' ', qual, with_check) not like '%bucket_id%'
  loop
    raise exception 'Политика "%" на storage.objects открывает все бакеты: удалите или ограничьте её и запустите миграцию снова', pol.policyname;
  end loop;
end
$$;

-- 2) Бакет больше не публичный: /object/public/... отвечает ошибкой.
update storage.buckets set public = false where id = 'plant-photos';

-- 3) Новые политики: только вошедший владелец растения.
create policy "Owners can read their plant photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'plant-photos'
    and exists (
      select 1 from public.plants p
      where p.id::text = (storage.foldername(name))[1]
        and p.user_id = auth.uid()
    )
  );

create policy "Owners can upload their plant photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'plant-photos'
    and exists (
      select 1 from public.plants p
      where p.id::text = (storage.foldername(name))[1]
        and p.user_id = auth.uid()
    )
  );

create policy "Owners can delete their plant photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'plant-photos'
    and exists (
      select 1 from public.plants p
      where p.id::text = (storage.foldername(name))[1]
        and p.user_id = auth.uid()
    )
  );

commit;

-- ОБЯЗАТЕЛЬНО после применения выполнить оба запроса:
--
-- 1. Для plant-photos должны остаться ровно три политики "Owners can ...",
--    у всех roles = {authenticated}:
--   select policyname, cmd, roles, qual, with_check from pg_policies
--   where schemaname = 'storage' and tablename = 'objects';
--
-- 2. public должно быть false:
--   select id, public from storage.buckets where id = 'plant-photos';
