-- Photos the owner uploads for services, the team and the gallery.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "Salon sees images" on storage.objects
  for select to authenticated using (bucket_id = 'images' and (select private.is_admin()));
create policy "Salon adds images" on storage.objects
  for insert to authenticated with check (bucket_id = 'images' and (select private.is_admin()));
create policy "Salon deletes images" on storage.objects
  for delete to authenticated using (bucket_id = 'images' and (select private.is_admin()));
