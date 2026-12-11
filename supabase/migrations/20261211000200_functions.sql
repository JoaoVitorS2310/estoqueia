-- Estoqueia · funções de domínio, triggers e RPCs
-- Todas as operações sensíveis são atômicas e validam o vínculo com a empresa.

create or replace function public.is_company_member(p_company uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where company_id = p_company
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.is_company_admin(p_company uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where company_id = p_company
      and user_id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

create or replace function public.is_coworker(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships me
    join public.memberships other on other.company_id = me.company_id
    where me.user_id = auth.uid()
      and me.status = 'active'
      and other.user_id = p_user
      and other.status = 'active'
  );
$$;

create or replace function public.generate_sku(p_company uuid, p_base text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_base text;
  v_try text;
  v_n int := 2;
begin
  if p_company is null or not public.is_company_member(p_company) then
    raise exception 'Você não tem acesso a esta empresa.';
  end if;
  v_base := upper(regexp_replace(coalesce(p_base, ''), '[^A-Za-z0-9]+', '-', 'g'));
  v_base := regexp_replace(v_base, '^-+|-+$', '', 'g');
  v_base := left(nullif(v_base, ''), 22);
  v_base := coalesce(v_base, 'PROD');
  v_try := v_base;

  while exists (
    select 1 from public.products
    where company_id = p_company and lower(sku) = lower(v_try) and deleted_at is null
  ) loop
    v_try := left(v_base, 18) || '-' || v_n;
    v_n := v_n + 1;
    if v_n > 500 then
      v_try := left(v_base, 12) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
      exit;
    end if;
  end loop;

  return v_try;
end;
$$;

create or replace function public.create_company(p_name text, p_cnpj text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_company uuid;
  v_warehouse uuid;
  v_email text;
begin
  if v_user is null then
    raise exception 'Sessão expirada. Entre novamente.';
  end if;

  select company_id into v_company
  from public.memberships
  where user_id = v_user and status = 'active'
  order by created_at
  limit 1;

  if v_company is not null then
    return v_company;
  end if;

  if p_name is null or char_length(trim(p_name)) < 2 then
    raise exception 'Informe o nome da empresa.';
  end if;

  select email into v_email from public.users where id = v_user;

  insert into public.companies (name, cnpj)
  values (trim(p_name), nullif(trim(coalesce(p_cnpj, '')), ''))
  returning id into v_company;

  insert into public.memberships (company_id, user_id, role, status)
  values (v_company, v_user, 'admin', 'active')
  on conflict (company_id, user_id) do update set role = 'admin', status = 'active';

  insert into public.company_settings (company_id, alert_email)
  values (v_company, coalesce(v_email, ''))
  on conflict (company_id) do nothing;

  insert into public.warehouses (company_id, name, is_default)
  values (v_company, 'Depósito principal', true)
  returning id into v_warehouse;

  update public.company_settings
  set default_warehouse_id = v_warehouse
  where company_id = v_company;

  insert into public.categories (company_id, name, color)
  values (v_company, 'Geral', '#0e7c66')
  on conflict do nothing;

  return v_company;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company uuid;
  v_warehouse uuid;
  v_name text;
  v_company_name text;
  v_consent text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Usuário'), '@', 1)
  );
  v_company_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'company_name', '')), '');
  v_consent := nullif(trim(coalesce(new.raw_user_meta_data ->> 'consent_version', '')), '');

  insert into public.users (id, full_name, email, avatar_url)
  values (
    new.id,
    v_name,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;

  if v_company_name is not null then
    insert into public.companies (name)
    values (v_company_name)
    returning id into v_company;

    insert into public.memberships (company_id, user_id, role, status)
    values (v_company, new.id, 'admin', 'active')
    on conflict (company_id, user_id) do nothing;

    insert into public.company_settings (company_id, alert_email)
    values (v_company, coalesce(new.email, ''))
    on conflict (company_id) do nothing;

    insert into public.warehouses (company_id, name, is_default)
    values (v_company, 'Depósito principal', true)
    returning id into v_warehouse;

    update public.company_settings
    set default_warehouse_id = v_warehouse
    where company_id = v_company;

    insert into public.categories (company_id, name, color)
    values (v_company, 'Geral', '#0e7c66')
    on conflict do nothing;
  end if;

  if v_consent is not null then
    insert into public.user_consents (user_id, type, version)
    values (new.id, 'privacy_policy', v_consent);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.guard_admin_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_others int;
  v_admins int;
begin
  if old.role <> 'admin' or old.status <> 'active' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  if tg_op = 'UPDATE' and new.role = 'admin' and new.status = 'active' then
    return new;
  end if;

  if tg_op = 'DELETE' and not exists (
    select 1 from public.companies where id = old.company_id
  ) then
    return old;
  end if;

  select count(*) into v_others
  from public.memberships
  where company_id = old.company_id and status = 'active' and id <> old.id;

  if v_others = 0 then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  select count(*) into v_admins
  from public.memberships
  where company_id = old.company_id
    and role = 'admin'
    and status = 'active'
    and id <> old.id;

  if v_admins = 0 then
    raise exception 'A empresa precisa de pelo menos um administrador ativo.';
  end if;

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists memberships_guard_admin on public.memberships;
create trigger memberships_guard_admin
before update or delete on public.memberships
for each row execute function public.guard_admin_membership();

create or replace function public.apply_stock_movement(
  p_product_id uuid,
  p_type public.movement_type,
  p_quantity numeric,
  p_reason text default null,
  p_warehouse_id uuid default null,
  p_invoice_id uuid default null,
  p_unit_cost numeric default null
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
    previous_stock, new_stock, unit_cost, reason, invoice_id, user_id
  ) values (
    v_product.company_id, v_product.id, v_warehouse, p_type, v_stored,
    v_prev, v_new, p_unit_cost, nullif(trim(coalesce(p_reason, '')), ''),
    p_invoice_id, v_user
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

create or replace function public.commit_invoice(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_company uuid;
  v_invoice uuid := gen_random_uuid();
  v_item jsonb;
  v_number text;
  v_supplier text;
  v_cnpj text;
  v_cnpj_digits text;
  v_issue date;
  v_file text;
  v_warehouse uuid;
  v_product public.products%rowtype;
  v_found boolean;
  v_pid uuid;
  v_name text;
  v_barcode text;
  v_sku text;
  v_unit text;
  v_qty numeric;
  v_price numeric;
  v_cost numeric;
  v_prev numeric;
  v_new numeric;
  v_created int := 0;
  v_updated int := 0;
  v_cat uuid;
  v_image text;
  v_expiry date;
  v_category jsonb;
begin
  if v_user is null then
    raise exception 'Sessão expirada. Entre novamente.';
  end if;

  v_company := nullif(p_payload ->> 'company_id', '')::uuid;
  if v_company is null or not public.is_company_member(v_company) then
    raise exception 'Você não tem acesso a esta empresa.';
  end if;

  v_number := trim(coalesce(p_payload ->> 'number', ''));
  if v_number = '' then
    raise exception 'Informe o número da nota fiscal.';
  end if;

  v_supplier := coalesce(nullif(trim(p_payload ->> 'supplier_name'), ''), 'Fornecedor não identificado');
  v_cnpj := nullif(trim(coalesce(p_payload ->> 'supplier_cnpj', '')), '');
  v_cnpj_digits := regexp_replace(coalesce(v_cnpj, ''), '\D', '', 'g');
  v_issue := nullif(p_payload ->> 'issue_date', '')::date;
  v_file := nullif(p_payload ->> 'file_path', '');
  v_warehouse := nullif(p_payload ->> 'warehouse_id', '')::uuid;

  if jsonb_typeof(p_payload -> 'items') is distinct from 'array'
     or jsonb_array_length(p_payload -> 'items') = 0 then
    raise exception 'A nota precisa ter pelo menos um item.';
  end if;

  -- Mesma nota + mesmo fornecedor não pode entrar duas vezes (sem índice único:
  -- o número pode se repetir entre fornecedores diferentes). O advisory lock
  -- serializa a checagem por empresa + número para duas chamadas simultâneas
  -- não passarem juntas pelo exists.
  perform pg_advisory_xact_lock(
    hashtextextended(v_company::text || '|' || lower(v_number), 0)
  );

  if exists (
    select 1 from public.invoices i
    where i.company_id = v_company
      and lower(trim(i.number)) = lower(v_number)
      and (
        lower(trim(i.supplier_name)) = lower(v_supplier)
        or (
          v_cnpj_digits <> ''
          and regexp_replace(coalesce(i.supplier_cnpj, ''), '\D', '', 'g') = v_cnpj_digits
        )
      )
  ) then
    raise exception 'A nota % já foi lançada para este fornecedor. Confira o histórico antes de lançar de novo.', v_number;
  end if;

  insert into public.invoices (
    id, company_id, supplier_name, supplier_cnpj, number, issue_date,
    total, file_path, status, created_by
  ) values (
    v_invoice, v_company, v_supplier, v_cnpj,
    v_number, v_issue, 0, v_file, 'confirmed', v_user
  );

  for v_item in select value from jsonb_array_elements(p_payload -> 'items') loop
    v_product := null;
    v_found := false;
    v_cat := null;

    v_name := trim(coalesce(v_item ->> 'description', ''));
    if v_name = '' then
      raise exception 'Item sem descrição.';
    end if;

    v_qty := coalesce((v_item ->> 'quantity')::numeric, 0);
    if v_qty <= 0 then
      raise exception 'Quantidade inválida no item %.', v_name;
    end if;

    v_price := coalesce((v_item ->> 'unit_price')::numeric, 0);
    if v_price < 0 then
      raise exception 'Valor unitário inválido no item %.', v_name;
    end if;

    v_barcode := nullif(trim(coalesce(v_item ->> 'barcode', '')), '');
    v_image := nullif(trim(coalesce(v_item ->> 'image_url', '')), '');
    v_expiry := nullif(v_item ->> 'expiry_date', '')::date;

    if nullif(v_item ->> 'category_id', '') is not null then
      select id into v_cat from public.categories
      where id = (v_item ->> 'category_id')::uuid and company_id = v_company;
    end if;

    if nullif(v_item ->> 'product_id', '') is not null then
      select * into v_product from public.products
      where id = (v_item ->> 'product_id')::uuid
        and company_id = v_company
        and deleted_at is null;
      v_found := found;
    end if;

    if not v_found and v_barcode is not null then
      select * into v_product from public.products
      where company_id = v_company and barcode = v_barcode and deleted_at is null
      limit 1;
      v_found := found;
    end if;

    if not v_found then
      select * into v_product from public.products
      where company_id = v_company
        and lower(name) = lower(v_name)
        and deleted_at is null
      limit 1;
      v_found := found;
    end if;

    v_unit := lower(coalesce(nullif(trim(v_item ->> 'unit'), ''), 'un'));
    if v_unit not in ('un', 'cx', 'kg', 'g', 'l', 'ml', 'm', 'pct') then
      v_unit := case v_unit
        when 'pc' then 'pct'
        when 'pct' then 'pct'
        when 'cx' then 'cx'
        when 'kg' then 'kg'
        when 'lt' then 'l'
        else 'un'
      end;
    end if;

    if not v_found then
      v_sku := nullif(trim(coalesce(v_item ->> 'sku', '')), '');
      if v_sku is null then
        v_sku := public.generate_sku(
          v_company,
          case when v_barcode is not null
            then 'NF-' || right(regexp_replace(v_barcode, '\D', '', 'g'), 8)
            else 'NF-' || left(v_name, 16)
          end
        );
      end if;

      insert into public.products (
        company_id, name, description, sku, barcode, category_id, unit,
        cost, price, stock, min_stock, expiry_date, image_url, created_by
      ) values (
        v_company, v_name,
        'Cadastrado automaticamente pela entrada de nota fiscal.',
        v_sku, v_barcode, v_cat, v_unit,
        v_price,
        coalesce(nullif((v_item ->> 'price')::numeric, 0), round(v_price * 1.6, 2)),
        0,
        coalesce((v_item ->> 'min_stock')::numeric, 0),
        v_expiry, v_image, v_user
      )
      returning * into v_product;
      v_created := v_created + 1;
    else
      update public.products set
        cost = v_price,
        price = case when nullif(v_item ->> 'price', '') is not null
          then (v_item ->> 'price')::numeric else price end,
        min_stock = case when v_item ? 'min_stock'
          then (v_item ->> 'min_stock')::numeric else min_stock end,
        category_id = coalesce(v_cat, category_id),
        image_url = coalesce(v_image, image_url),
        expiry_date = coalesce(v_expiry, expiry_date),
        barcode = coalesce(v_barcode, barcode),
        updated_at = now()
      where id = v_product.id
      returning * into v_product;
      v_updated := v_updated + 1;
    end if;

    v_prev := v_product.stock;
    v_new := v_prev + v_qty;

    update public.products
    set stock = v_new,
        cost = v_price,
        updated_at = now()
    where id = v_product.id;

    insert into public.stock_movements (
      company_id, product_id, warehouse_id, type, quantity,
      previous_stock, new_stock, unit_cost, reason, invoice_id, user_id
    ) values (
      v_company, v_product.id, v_warehouse, 'entrada', v_qty,
      v_prev, v_new, v_price, 'Entrada por nota fiscal ' || v_number, v_invoice, v_user
    );

    insert into public.invoice_items (
      company_id, invoice_id, product_id, description, barcode, ncm,
      quantity, unit, unit_price, total
    ) values (
      v_company, v_invoice, v_product.id, v_name, v_barcode,
      nullif(trim(coalesce(v_item ->> 'ncm', '')), ''),
      v_qty, upper(coalesce(nullif(trim(v_item ->> 'unit'), ''), 'UN')),
      v_price, round(v_qty * v_price, 2)
    );
  end loop;

  update public.invoices
  set total = coalesce((select sum(total) from public.invoice_items where invoice_id = v_invoice), 0)
  where id = v_invoice;

  return jsonb_build_object(
    'invoice_id', v_invoice,
    'created', v_created,
    'updated', v_updated
  );
end;
$$;

create or replace function public.import_stock(
  p_company_id uuid,
  p_items jsonb,
  p_strategy text default 'ignore'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_rec record;
  v_item jsonb;
  v_idx int;
  v_product public.products%rowtype;
  v_found boolean;
  v_name text;
  v_sku text;
  v_barcode text;
  v_unit text;
  v_cat_name text;
  v_cat uuid;
  v_qty numeric;
  v_cost numeric;
  v_price numeric;
  v_min numeric;
  v_expiry date;
  v_prev numeric;
  v_new numeric;
  v_delta numeric;
  v_imported int := 0;
  v_updated int := 0;
  v_ignored int := 0;
  v_errors jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'Sessão expirada. Entre novamente.';
  end if;
  if not public.is_company_member(p_company_id) then
    raise exception 'Você não tem acesso a esta empresa.';
  end if;
  if p_strategy is null or p_strategy not in ('update', 'sum', 'ignore') then
    raise exception 'Estratégia de duplicados inválida.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Nenhuma linha para importar.';
  end if;

  for v_rec in
    select value as item, ordinality as idx
    from jsonb_array_elements(p_items) with ordinality
  loop
    v_item := v_rec.item;
    v_idx := v_rec.idx;
    begin
      v_product := null;
      v_found := false;

      v_name := trim(coalesce(v_item ->> 'name', ''));
      if char_length(v_name) < 2 then
        raise exception 'Nome do produto inválido.';
      end if;

      v_sku := nullif(trim(coalesce(v_item ->> 'sku', '')), '');
      v_barcode := nullif(trim(coalesce(v_item ->> 'barcode', '')), '');
      v_unit := lower(coalesce(nullif(trim(v_item ->> 'unit'), ''), 'un'));
      v_qty := coalesce((v_item ->> 'quantity')::numeric, 0);
      v_cost := coalesce((v_item ->> 'cost')::numeric, 0);
      v_price := coalesce((v_item ->> 'price')::numeric, 0);
      v_min := coalesce((v_item ->> 'min_stock')::numeric, 0);
      v_expiry := nullif(v_item ->> 'expiry', '')::date;
      v_cat_name := nullif(trim(coalesce(v_item ->> 'category', '')), '');

      if v_qty < 0 or v_cost < 0 or v_price < 0 or v_min < 0 then
        raise exception 'Valores negativos não são permitidos.';
      end if;

      if v_unit not in ('un', 'cx', 'kg', 'g', 'l', 'ml', 'm', 'pct') then
        v_unit := 'un';
      end if;

      v_cat := null;

      select * into v_product from public.products
      where company_id = p_company_id
        and deleted_at is null
        and (
          (v_sku is not null and lower(sku) = lower(v_sku))
          or (v_barcode is not null and barcode = v_barcode)
          or lower(name) = lower(v_name)
        )
      order by created_at
      limit 1;
      v_found := found;

      -- Só cria/atualiza categoria quando a linha vai alterar o cadastro.
      if (not v_found or p_strategy = 'update') and v_cat_name is not null then
        select id into v_cat from public.categories
        where company_id = p_company_id and lower(name) = lower(v_cat_name)
        limit 1;
        if v_cat is null then
          insert into public.categories (company_id, name, color)
          values (p_company_id, left(v_cat_name, 80), '#0e7c66')
          returning id into v_cat;
        end if;
      end if;

      if v_found then
        if p_strategy = 'ignore' then
          v_ignored := v_ignored + 1;
        else
          v_prev := v_product.stock;
          if p_strategy = 'sum' then
            -- Soma apenas o saldo (e custo); o cadastro existente não é sobrescrito.
            if v_qty > 0 then
              v_new := v_prev + v_qty;
              update public.products
              set stock = v_new,
                  cost = case when v_cost > 0 then v_cost else cost end,
                  updated_at = now()
              where id = v_product.id;
              insert into public.stock_movements (
                company_id, product_id, type, quantity, previous_stock,
                new_stock, unit_cost, reason, user_id
              ) values (
                p_company_id, v_product.id, 'entrada', v_qty, v_prev,
                v_new, v_cost, 'Importação — soma de saldo', v_user
              );
            end if;
          else
            update public.products set
              name = v_name,
              barcode = coalesce(v_barcode, barcode),
              cost = v_cost,
              price = v_price,
              min_stock = v_min,
              unit = v_unit,
              category_id = coalesce(v_cat, category_id),
              expiry_date = v_expiry,
              updated_at = now()
            where id = v_product.id
            returning * into v_product;

            if v_qty <> v_prev then
              v_delta := v_qty - v_prev;
              update public.products set stock = v_qty, updated_at = now()
              where id = v_product.id;
              insert into public.stock_movements (
                company_id, product_id, type, quantity, previous_stock,
                new_stock, unit_cost, reason, user_id
              ) values (
                p_company_id, v_product.id, 'ajuste', v_delta, v_prev,
                v_qty, v_cost, 'Importação — saldo atualizado', v_user
              );
            end if;
          end if;
          v_updated := v_updated + 1;
        end if;
      else
        v_sku := coalesce(v_sku, public.generate_sku(p_company_id, v_name));
        if exists (
          select 1 from public.products
          where company_id = p_company_id and lower(sku) = lower(v_sku) and deleted_at is null
        ) then
          v_sku := public.generate_sku(p_company_id, v_sku);
        end if;

        insert into public.products (
          company_id, name, sku, barcode, category_id, unit, cost, price,
          stock, min_stock, expiry_date, created_by
        ) values (
          p_company_id, v_name, v_sku, v_barcode, v_cat, v_unit, v_cost,
          v_price, 0, v_min, v_expiry, v_user
        )
        returning * into v_product;

        if v_qty > 0 then
          update public.products set stock = v_qty where id = v_product.id;
          insert into public.stock_movements (
            company_id, product_id, type, quantity, previous_stock,
            new_stock, unit_cost, reason, user_id
          ) values (
            p_company_id, v_product.id, 'entrada', v_qty, 0,
            v_qty, v_cost, 'Importação de estoque', v_user
          );
        end if;

        v_imported := v_imported + 1;
      end if;
    exception when others then
      v_errors := v_errors || jsonb_build_object(
        'row', v_idx,
        'message', sqlerrm
      );
    end;
  end loop;

  return jsonb_build_object(
    'imported', v_imported,
    'updated', v_updated,
    'ignored', v_ignored,
    'errors', v_errors
  );
end;
$$;

create or replace function public.get_invite(p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_invite public.invites%rowtype;
  v_company text;
begin
  select * into v_invite from public.invites where token = p_token;
  if not found then
    return null;
  end if;
  select name into v_company from public.companies where id = v_invite.company_id;

  return jsonb_build_object(
    'company_name', v_company,
    'email', v_invite.email,
    'role', v_invite.role,
    'status', v_invite.status,
    'expired', v_invite.expires_at < now()
  );
end;
$$;

create or replace function public.accept_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_invite public.invites%rowtype;
  v_name text;
begin
  if v_user is null then
    raise exception 'Entre ou crie sua conta para aceitar o convite.';
  end if;

  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  select * into v_invite from public.invites
  where token = p_token
  for update;

  if not found then
    raise exception 'Convite não encontrado.';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'Este convite já foi usado ou cancelado.';
  end if;
  if v_invite.expires_at < now() then
    raise exception 'Este convite expirou. Peça um novo ao administrador.';
  end if;
  if lower(v_invite.email) <> v_email then
    raise exception 'Este convite foi enviado para outro e-mail (%).', v_invite.email;
  end if;

  v_name := coalesce(
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''),
    split_part(v_email, '@', 1)
  );

  insert into public.users (id, full_name, email)
  values (v_user, v_name, v_email)
  on conflict (id) do nothing;

  insert into public.memberships (company_id, user_id, role, status)
  values (v_invite.company_id, v_user, v_invite.role, 'active')
  on conflict (company_id, user_id) do update
    set role = excluded.role, status = 'active';

  update public.invites set status = 'accepted' where id = v_invite.id;

  return v_invite.company_id;
end;
$$;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_membership record;
  v_others int;
  v_new_admin uuid;
begin
  if v_user is null then
    raise exception 'Sessão expirada.';
  end if;

  select email into v_email from public.users where id = v_user;

  for v_membership in
    select company_id, role from public.memberships where user_id = v_user
  loop
    if v_membership.role = 'admin' then
      select count(*) into v_others
      from public.memberships
      where company_id = v_membership.company_id
        and user_id <> v_user
        and status = 'active';

      if v_others = 0 then
        delete from public.companies where id = v_membership.company_id;
      else
        select user_id into v_new_admin
        from public.memberships
        where company_id = v_membership.company_id
          and user_id <> v_user
          and status = 'active'
        order by created_at
        limit 1;

        update public.memberships
        set role = 'admin', status = 'active'
        where company_id = v_membership.company_id and user_id = v_new_admin;
      end if;
    end if;
  end loop;

  insert into public.data_deletion_requests (user_id, company_id, email, status)
  select v_user, company_id, v_email, 'completed'
  from public.memberships where user_id = v_user limit 1;

  delete from auth.users where id = v_user;
end;
$$;

-- Permissões: nada de RPC aberta para anônimos, exceto consulta de convite.
revoke all on function public.is_company_member(uuid) from public;
revoke all on function public.is_company_admin(uuid) from public;
revoke all on function public.is_coworker(uuid) from public;
revoke all on function public.generate_sku(uuid, text) from public;
revoke all on function public.create_company(text, text) from public;
revoke all on function public.apply_stock_movement(uuid, public.movement_type, numeric, text, uuid, uuid, numeric) from public;
revoke all on function public.commit_invoice(jsonb) from public;
revoke all on function public.import_stock(uuid, jsonb, text) from public;
revoke all on function public.accept_invite(uuid) from public;
revoke all on function public.delete_my_account() from public;

-- Em Supabase, `anon` recebe EXECUTE por padrão em funções do schema public.
-- Revogar explicitamente evita que a RPC seja alcançável sem sessão.
revoke all on function public.is_company_member(uuid) from anon;
revoke all on function public.is_company_admin(uuid) from anon;
revoke all on function public.is_coworker(uuid) from anon;
revoke all on function public.generate_sku(uuid, text) from anon;
revoke all on function public.create_company(text, text) from anon;
revoke all on function public.apply_stock_movement(uuid, public.movement_type, numeric, text, uuid, uuid, numeric) from anon;
revoke all on function public.commit_invoice(jsonb) from anon;
revoke all on function public.import_stock(uuid, jsonb, text) from anon;
revoke all on function public.accept_invite(uuid) from anon;
revoke all on function public.delete_my_account() from anon;

grant execute on function public.is_company_member(uuid) to authenticated;
grant execute on function public.is_company_admin(uuid) to authenticated;
grant execute on function public.is_coworker(uuid) to authenticated;
grant execute on function public.create_company(text, text) to authenticated;
grant execute on function public.apply_stock_movement(uuid, public.movement_type, numeric, text, uuid, uuid, numeric) to authenticated;
grant execute on function public.commit_invoice(jsonb) to authenticated;
grant execute on function public.import_stock(uuid, jsonb, text) to authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.get_invite(uuid) to anon, authenticated;
