-- Estoqueia · buckets e políticas de Storage
-- Fotos de produto: leitura pública (URL do catálogo).
-- Notas fiscais: bucket privado, acesso apenas por membros da empresa.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invoice-files',
  'invoice-files',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists estoqueia_product_images_read on storage.objects;
-- Leitura pública das imagens continua funcionando pela URL do bucket público.
-- Esta política restringe apenas a LISTAGEM a membros da empresa dona da pasta.
create policy estoqueia_product_images_read on storage.objects
for select to authenticated
using (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.company_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists estoqueia_product_images_write on storage.objects;
create policy estoqueia_product_images_write on storage.objects
for all to authenticated
using (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.company_id::text = (storage.foldername(name))[1]
  )
)
with check (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.company_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists estoqueia_invoice_files_read on storage.objects;
create policy estoqueia_invoice_files_read on storage.objects
for select to authenticated
using (
  bucket_id = 'invoice-files'
  and exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.company_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists estoqueia_invoice_files_write on storage.objects;
create policy estoqueia_invoice_files_write on storage.objects
for insert to authenticated
with check (
  bucket_id = 'invoice-files'
  and exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.company_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists estoqueia_invoice_files_delete on storage.objects;
create policy estoqueia_invoice_files_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'invoice-files'
  and exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.status = 'active'
      and m.company_id::text = (storage.foldername(name))[1]
  )
);
