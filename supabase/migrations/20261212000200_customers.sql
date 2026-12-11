-- Clientes da loja e vínculo com saídas (vendas).
-- Cada cliente pertence a uma empresa; o isolamento é feito por RLS.

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  document text,
  phone text,
  email text,
  notes text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.customers enable row level security;

drop policy if exists customers_select_member on public.customers;
create policy customers_select_member on public.customers
for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists customers_insert_member on public.customers;
create policy customers_insert_member on public.customers
for insert to authenticated
with check (public.is_company_member(company_id) and created_by = auth.uid());

drop policy if exists customers_update_member on public.customers;
create policy customers_update_member on public.customers
for update to authenticated
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

drop policy if exists customers_delete_admin on public.customers;
create policy customers_delete_admin on public.customers
for delete to authenticated
using (public.is_company_admin(company_id));

alter table public.stock_movements
  add column if not exists customer_id uuid references public.customers(id) on delete set null;

create index if not exists stock_movements_customer_idx
  on public.stock_movements (company_id, customer_id, created_at desc);

-- Impede que uma movimentação de uma empresa cite o cliente de outra.
create or replace function public.customers_guard_movement_company()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.customer_id is not null and not exists (
    select 1 from public.customers c
    where c.id = new.customer_id and c.company_id = new.company_id
  ) then
    raise exception 'Cliente não pertence a esta empresa.';
  end if;
  return new;
end;
$$;

drop trigger if exists customers_guard_movement on public.stock_movements;
create trigger customers_guard_movement
before insert or update of customer_id on public.stock_movements
for each row execute function public.customers_guard_movement_company();

revoke all on function public.customers_guard_movement_company() from public;
revoke all on function public.customers_guard_movement_company() from anon;

-- A RPC de movimentação passa a aceitar o cliente da saída (venda).
create or replace function public.apply_stock_movement(
  p_product_id uuid,
  p_type public.movement_type,
  p_quantity numeric,
  p_reason text default null,
  p_warehouse_id uuid default null,
  p_invoice_id uuid default null,
  p_unit_cost numeric default null,
  p_customer_id uuid default null
)
returns public.stock_movements
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_product public.products%rowtype;
  v_prev numeric;
  v_new numeric;
  v_stored numeric;
  v_warehouse uuid;
  v_movement public.stock_movements%rowtype;
begin
  if v_user is null then
    raise exception 'Sessão expirada. Entre novamente.';
  end if;

  if p_quantity is null or p_quantity < 0 then
    raise exception 'Informe uma quantidade válida.';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found or v_product.deleted_at is not null then
    raise exception 'Produto não encontrado.';
  end if;

  if not public.is_company_member(v_product.company_id) then
    raise exception 'Você não tem acesso a esta empresa.';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers
    where id = p_customer_id and company_id = v_product.company_id
  ) then
    raise exception 'Cliente não pertence a esta empresa.';
  end if;

  v_prev := v_product.stock;

  if p_type = 'ajuste' then
    v_new := p_quantity;
    v_stored := p_quantity - v_prev;
    if v_stored = 0 then
      raise exception 'O saldo informado é igual ao saldo atual do produto.';
    end if;
  elsif p_type in ('saida', 'perda') then
    if p_quantity = 0 then
      raise exception 'Informe uma quantidade maior que zero.';
    end if;
    if p_quantity > v_prev then
      raise exception 'Estoque insuficiente: o produto tem % disponíveis.', v_prev;
    end if;
    v_new := v_prev - p_quantity;
    v_stored := p_quantity;
  else
    if p_quantity = 0 then
      raise exception 'Informe uma quantidade maior que zero.';
    end if;
    v_new := v_prev + p_quantity;
    v_stored := p_quantity;
  end if;

  v_warehouse := p_warehouse_id;
  if v_warehouse is null then
    select default_warehouse_id into v_warehouse
    from public.company_settings where company_id = v_product.company_id;
  end if;

  if v_warehouse is not null and not exists (
    select 1 from public.warehouses
    where id = v_warehouse and company_id = v_product.company_id
  ) then
    raise exception 'Depósito inválido.';
  end if;

  insert into public.stock_movements (
    company_id, product_id, warehouse_id, type, quantity,
    previous_stock, new_stock, unit_cost, reason, invoice_id, user_id, customer_id
  ) values (
    v_product.company_id, v_product.id, v_warehouse, p_type, v_stored,
    v_prev, v_new, p_unit_cost, nullif(trim(coalesce(p_reason, '')), ''),
    p_invoice_id, v_user, p_customer_id
  )
  returning * into v_movement;

  update public.products
  set stock = v_new,
      cost = case
        when p_type = 'entrada' and p_unit_cost is not null and p_unit_cost > 0
          then p_unit_cost
        else cost
      end,
      updated_at = now()
  where id = v_product.id;

  return v_movement;
end;
$$;

revoke all on function public.apply_stock_movement(uuid, public.movement_type, numeric, text, uuid, uuid, numeric, uuid) from public;
revoke all on function public.apply_stock_movement(uuid, public.movement_type, numeric, text, uuid, uuid, numeric, uuid) from anon;
grant execute on function public.apply_stock_movement(uuid, public.movement_type, numeric, text, uuid, uuid, numeric, uuid) to authenticated;
