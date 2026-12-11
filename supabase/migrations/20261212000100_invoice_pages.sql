-- Notas fiscais com mais de uma página/foto.
-- A coluna antiga file_path é mantida por compatibilidade; file_paths guarda todas as páginas.

alter table public.invoices
  add column if not exists file_paths text[] not null default '{}';

update public.invoices
  set file_paths = array[file_path]
  where file_path is not null
    and coalesce(array_length(file_paths, 1), 0) = 0;
