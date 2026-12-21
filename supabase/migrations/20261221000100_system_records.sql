-- Registros genéricos da central operacional (cadastros auxiliares, financeiro,
-- lembretes, licitações, parâmetros etc.), isolados por empresa.

create table if not exists public.system_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null,
  title text not null,
  data jsonb not null default '{}'::jsonb,
  status text,
  due_date date,
  amount numeric,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists system_records_company_kind_idx
  on public.system_records (company_id, kind, created_at desc);

alter table public.system_records enable row level security;

drop policy if exists system_records_select_member on public.system_records;
create policy system_records_select_member on public.system_records
for select to authenticated using (public.is_company_member(company_id));

drop policy if exists system_records_insert_member on public.system_records;
create policy system_records_insert_member on public.system_records
for insert to authenticated
with check (public.is_company_member(company_id) and created_by = auth.uid());

drop policy if exists system_records_update_member on public.system_records;
create policy system_records_update_member on public.system_records
for update to authenticated
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

drop policy if exists system_records_delete_admin on public.system_records;
create policy system_records_delete_admin on public.system_records
for delete to authenticated using (public.is_company_admin(company_id));

grant select, insert, update, delete on public.system_records to authenticated;
