drop policy if exists "Owner manages product images" on storage.objects;
create policy "Owner manages product images"
on storage.objects
for all to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owner manages invoice files" on storage.objects;
create policy "Owner manages invoice files"
on storage.objects
for all to authenticated
using (
  bucket_id = 'invoice-files'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'invoice-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);
