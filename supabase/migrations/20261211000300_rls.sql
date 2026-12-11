-- Estoqueia · Row Level Security
-- Regra de ouro: nenhuma linha é visível fora das empresas do usuário.

alter table public.companies enable row level security;
alter table public.users enable row level security;
alter table public.memberships enable row level security;
alter table public.invites enable row level security;
alter table public.categories enable row level security;
alter table public.warehouses enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.company_settings enable row level security;
alter table public.user_consents enable row level security;
alter table public.data_deletion_requests enable row level security;

-- companies
drop policy if exists companies_select_member on public.companies;
create policy companies_select_member on public.companies
for select to authenticated
using (public.is_company_member(id));

drop policy if exists companies_update_admin on public.companies;
create policy companies_update_admin on public.companies
for update to authenticated
using (public.is_company_admin(id))
with check (public.is_company_admin(id));

-- users (perfis)
drop policy if exists users_select_self_or_coworker on public.users;
create policy users_select_self_or_coworker on public.users
for select to authenticated
using (id = auth.uid() or public.is_coworker(id));

drop policy if exists users_update_self on public.users;
create policy users_update_self on public.users
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists users_insert_self on public.users;
create policy users_insert_self on public.users
for insert to authenticated
with check (id = auth.uid());

-- memberships
drop policy if exists memberships_select_company on public.memberships;
create policy memberships_select_company on public.memberships
for select to authenticated
using (user_id = auth.uid() or public.is_company_member(company_id));

drop policy if exists memberships_insert_admin on public.memberships;
create policy memberships_insert_admin on public.memberships
for insert to authenticated
with check (public.is_company_admin(company_id));

drop policy if exists memberships_update_admin on public.memberships;
create policy memberships_update_admin on public.memberships
for update to authenticated
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

drop policy if exists memberships_delete_admin on public.memberships;
create policy memberships_delete_admin on public.memberships
for delete to authenticated
using (public.is_company_admin(company_id));

-- invites
drop policy if exists invites_admin_all on public.invites;
create policy invites_admin_all on public.invites
for all to authenticated
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

-- categories
drop policy if exists categories_select_member on public.categories;
create policy categories_select_member on public.categories
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists categories_insert_member on public.categories;
create policy categories_insert_member on public.categories
for insert to authenticated
with check (public.is_company_member(company_id));

drop policy if exists categories_update_admin on public.categories;
create policy categories_update_admin on public.categories
for update to authenticated
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

drop policy if exists categories_delete_admin on public.categories;
create policy categories_delete_admin on public.categories
for delete to authenticated
using (public.is_company_admin(company_id));

-- warehouses
drop policy if exists warehouses_select_member on public.warehouses;
create policy warehouses_select_member on public.warehouses
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists warehouses_admin_write on public.warehouses;
create policy warehouses_admin_write on public.warehouses
for all to authenticated
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

-- products
drop policy if exists products_select_member on public.products;
create policy products_select_member on public.products
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists products_insert_member on public.products;
create policy products_insert_member on public.products
for insert to authenticated
with check (public.is_company_member(company_id));

drop policy if exists products_update_member on public.products;
create policy products_update_member on public.products
for update to authenticated
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

drop policy if exists products_delete_admin on public.products;
create policy products_delete_admin on public.products
for delete to authenticated
using (public.is_company_admin(company_id));

-- O saldo só muda por função atômica (apply_stock_movement / commit_invoice /
-- import_stock), que também grava a movimentação de auditoria. Atualizar o
-- saldo direto pela API fica bloqueado, mesmo para operadores.
revoke update on public.products from authenticated, anon;
grant update (
  name, description, sku, barcode, category_id, unit, cost, price,
  min_stock, expiry_date, image_url, updated_at, deleted_at
) on public.products to authenticated;

-- INSERT sempre nasce com saldo zero: o saldo inicial entra como movimentação.
create or replace function public.products_zero_initial_stock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.stock := 0;
  return new;
end;
$$;

drop trigger if exists products_zero_initial_stock on public.products;
create trigger products_zero_initial_stock
before insert on public.products
for each row execute function public.products_zero_initial_stock();

-- Exclusão lógica é restrita a administradores, mesmo que a API seja chamada direto.
create or replace function public.products_guard_soft_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.deleted_at is distinct from old.deleted_at then
    if not public.is_company_admin(old.company_id) then
      raise exception 'Apenas administradores podem excluir produtos.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists products_guard_soft_delete on public.products;
create trigger products_guard_soft_delete
before update on public.products
for each row execute function public.products_guard_soft_delete();

-- product_images
drop policy if exists product_images_select_member on public.product_images;
create policy product_images_select_member on public.product_images
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists product_images_write_member on public.product_images;
create policy product_images_write_member on public.product_images
for all to authenticated
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

-- invoices
drop policy if exists invoices_select_member on public.invoices;
create policy invoices_select_member on public.invoices
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists invoices_insert_member on public.invoices;
create policy invoices_insert_member on public.invoices
for insert to authenticated
with check (public.is_company_member(company_id) and created_by = auth.uid());

drop policy if exists invoices_update_member on public.invoices;
create policy invoices_update_member on public.invoices
for update to authenticated
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

drop policy if exists invoices_delete_admin on public.invoices;
create policy invoices_delete_admin on public.invoices
for delete to authenticated
using (public.is_company_admin(company_id));

-- invoice_items
drop policy if exists invoice_items_select_member on public.invoice_items;
create policy invoice_items_select_member on public.invoice_items
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists invoice_items_insert_member on public.invoice_items;
create policy invoice_items_insert_member on public.invoice_items
for insert to authenticated
with check (public.is_company_member(company_id));

drop policy if exists invoice_items_delete_admin on public.invoice_items;
create policy invoice_items_delete_admin on public.invoice_items
for delete to authenticated
using (public.is_company_admin(company_id));

-- stock_movements: leitura pela empresa; escrita somente via RPC security definer
drop policy if exists stock_movements_select_member on public.stock_movements;
create policy stock_movements_select_member on public.stock_movements
for select to authenticated
using (public.is_company_member(company_id));

-- company_settings
drop policy if exists company_settings_select_member on public.company_settings;
create policy company_settings_select_member on public.company_settings
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists company_settings_update_admin on public.company_settings;
create policy company_settings_update_admin on public.company_settings
for update to authenticated
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

-- user_consents
drop policy if exists user_consents_select_self on public.user_consents;
create policy user_consents_select_self on public.user_consents
for select to authenticated
using (user_id = auth.uid());

drop policy if exists user_consents_insert_self on public.user_consents;
create policy user_consents_insert_self on public.user_consents
for insert to authenticated
with check (user_id = auth.uid());

-- data_deletion_requests: usuário vê seus próprios registros; gravação via RPC
drop policy if exists deletion_requests_select_self on public.data_deletion_requests;
create policy deletion_requests_select_self on public.data_deletion_requests
for select to authenticated
using (user_id = auth.uid());

-- Garantias extras de consistência entre tenant e relacionamentos
create or replace function public.enforce_tenant_relationships()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'products' and new.category_id is not null then
    if not exists (
      select 1 from public.categories
      where id = new.category_id and company_id = new.company_id
    ) then
      raise exception 'Categoria não pertence à empresa.';
    end if;
  end if;

  if tg_table_name = 'product_images' then
    if not exists (
      select 1 from public.products
      where id = new.product_id and company_id = new.company_id
    ) then
      raise exception 'Produto não pertence à empresa.';
    end if;
  end if;

  if tg_table_name = 'invoice_items' then
    if not exists (
      select 1 from public.invoices
      where id = new.invoice_id and company_id = new.company_id
    ) then
      raise exception 'Nota fiscal não pertence à empresa.';
    end if;
  end if;

  if tg_table_name = 'stock_movements' then
    if new.warehouse_id is not null and not exists (
      select 1 from public.warehouses
      where id = new.warehouse_id and company_id = new.company_id
    ) then
      raise exception 'Depósito não pertence à empresa.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists products_tenant_guard on public.products;
create trigger products_tenant_guard before insert or update on public.products
for each row execute function public.enforce_tenant_relationships();

drop trigger if exists product_images_tenant_guard on public.product_images;
create trigger product_images_tenant_guard before insert or update on public.product_images
for each row execute function public.enforce_tenant_relationships();

drop trigger if exists invoice_items_tenant_guard on public.invoice_items;
create trigger invoice_items_tenant_guard before insert or update on public.invoice_items
for each row execute function public.enforce_tenant_relationships();

drop trigger if exists stock_movements_tenant_guard on public.stock_movements;
create trigger stock_movements_tenant_guard before insert or update on public.stock_movements
for each row execute function public.enforce_tenant_relationships();
