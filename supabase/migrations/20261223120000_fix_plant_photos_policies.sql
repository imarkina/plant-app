-- Исправление политик из 20261215120000_private_plant_photos.sql.
--
-- Там в подзапросе стояло storage.foldername(name) без имени таблицы. В plants есть
-- своя колонка name, и Postgres подставил её: вместо пути файла проверялось название
-- растения. Условие не выполнялось никогда, и фото не мог открыть даже владелец.
-- Здесь путь указан явно: objects.name.
--
-- Применять вручную в SQL Editor. Бакет остаётся приватным.

begin;

drop policy if exists "Owners can read their plant photos" on storage.objects;
drop policy if exists "Owners can upload their plant photos" on storage.objects;
drop policy if exists "Owners can delete their plant photos" on storage.objects;

create policy "Owners can read their plant photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'plant-photos'
    and exists (
      select 1 from public.plants p
      where p.id::text = (storage.foldername(objects.name))[1]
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
      where p.id::text = (storage.foldername(objects.name))[1]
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
      where p.id::text = (storage.foldername(objects.name))[1]
        and p.user_id = auth.uid()
    )
  );

commit;

-- Проверка: во всех трёх условиях должно быть objects.name, а не p.name:
--   select policyname, cmd, roles, qual, with_check from pg_policies
--   where schemaname = 'storage' and tablename = 'objects';
