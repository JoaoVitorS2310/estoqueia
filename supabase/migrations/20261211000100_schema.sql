-- Estoqueia · schema base
-- Execute este arquivo antes de functions/RLS ou use `supabase db push`.

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('admin', 'operador');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_status as enum ('active', 'invited', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.movement_type as enum ('entrada', 'saida', 'ajuste', 'perda', 'devolucao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.invoice_status as enum ('processing', 'confirmed', 'error');
exception when duplicate_object then null; end $$;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  cnpj text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Usuário',
  email text not null,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role public.app_role not null default 'operador',
  status public.member_status not null default 'active',
  created_at timestamptz not null default now(),
  unique (company_id, user_id)
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null,
  role public.app_role not null default 'operador',
  token uuid not null unique default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  created_by uuid references public.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create unique index if not exists invites_pending_email_idx
  on public.invites (company_id, lower(email)) where status = 'pending';

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text not null default '#0e7c66',
  created_at timestamptz not null default now()
);

create unique index if not exists categories_company_name_idx
  on public.categories (company_id, lower(name));

create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  city text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists warehouses_company_name_idx
  on public.warehouses (company_id, lower(name));

create unique index if not exists warehouses_one_default_idx
  on public.warehouses (company_id) where is_default;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  description text not null default '',
  sku text not null,
  barcode text,
  category_id uuid references public.categories(id) on delete set null,
  unit text not null default 'un' check (unit in ('un', 'cx', 'kg', 'g', 'l', 'ml', 'm', 'pct')),
  cost numeric(14, 2) not null default 0 check (cost >= 0),
  price numeric(14, 2) not null default 0 check (price >= 0),
  stock numeric(14, 3) not null default 0 check (stock >= 0),
  min_stock numeric(14, 3) not null default 0 check (min_stock >= 0),
  expiry_date date,
  image_url text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists products_company_sku_idx
  on public.products (company_id, lower(sku)) where deleted_at is null;

create unique index if not exists products_company_barcode_idx
  on public.products (company_id, barcode) where barcode is not null and deleted_at is null;

create index if not exists products_company_name_idx
  on public.products (company_id, lower(name)) where deleted_at is null;

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists product_images_product_idx
  on public.product_images (product_id);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  supplier_name text not null default 'Fornecedor não identificado',
  supplier_cnpj text,
  number text not null,
  issue_date date,
  total numeric(14, 2) not null default 0,
  file_path text,
  status public.invoice_status not null default 'confirmed',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists invoices_company_created_idx
  on public.invoices (company_id, created_at desc);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  description text not null,
  barcode text,
  ncm text,
  quantity numeric(14, 3) not null check (quantity >= 0),
  unit text not null default 'UN',
  unit_price numeric(14, 2) not null default 0 check (unit_price >= 0),
  total numeric(14, 2) not null default 0 check (total >= 0),
  created_at timestamptz not null default now()
);

create index if not exists invoice_items_invoice_idx
  on public.invoice_items (invoice_id);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  warehouse_id uuid references public.warehouses(id) on delete set null,
  type public.movement_type not null,
  quantity numeric(14, 3) not null,
  previous_stock numeric(14, 3) not null,
  new_stock numeric(14, 3) not null,
  unit_cost numeric(14, 2),
  reason text,
  invoice_id uuid references public.invoices(id) on delete set null,
  user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists stock_movements_company_created_idx
  on public.stock_movements (company_id, created_at desc);

create index if not exists stock_movements_product_created_idx
  on public.stock_movements (product_id, created_at desc);

create table if not exists public.company_settings (
  company_id uuid primary key references public.companies(id) on delete cascade,
  low_stock_email boolean not null default true,
  low_stock_whatsapp boolean not null default false,
  whatsapp_number text not null default '',
  alert_email text not null default '',
  default_warehouse_id uuid references public.warehouses(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null default 'privacy_policy',
  version text not null,
  accepted_at timestamptz not null default now()
);

create index if not exists user_consents_user_idx on public.user_consents (user_id);

create table if not exists public.data_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  company_id uuid references public.companies(id) on delete set null,
  email text,
  requested_at timestamptz not null default now(),
  status text not null default 'completed'
);

-- updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists companies_touch on public.companies;
create trigger companies_touch before update on public.companies
for each row execute function public.touch_updated_at();

drop trigger if exists users_touch on public.users;
create trigger users_touch before update on public.users
for each row execute function public.touch_updated_at();

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.company_settings;
create trigger settings_touch before update on public.company_settings
for each row execute function public.touch_updated_at();
