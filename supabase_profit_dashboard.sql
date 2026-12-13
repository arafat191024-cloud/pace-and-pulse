-- Pace & Pulse — Sales & Profit dashboard tables.
-- Idempotent. Run once in the Supabase SQL editor (after supabase_auth_security.sql).
-- Both tables are admin-only: buying prices and expenses are never readable by
-- shoppers, unlike public.products which the storefront reads anonymously.

create table if not exists public.product_costs (
  product_id uuid primary key references public.products (id) on delete cascade,
  cost_price numeric not null default 0 check (cost_price >= 0),
  updated_at timestamptz not null default now()
);

-- 'own' = our stock (cost_price is what we paid).
-- 'partner' = someone else's product we sell; commission is our profit per unit,
-- the rest of the sale price is owed to the owner.
alter table public.product_costs add column if not exists cost_type text not null default 'own';
alter table public.product_costs add column if not exists commission numeric check (commission >= 0);
alter table public.product_costs alter column cost_price drop not null;

create table if not exists public.shop_expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category text not null default 'other',
  amount numeric not null check (amount >= 0),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists shop_expenses_spent_on_idx on public.shop_expenses (spent_on);

-- Newer Supabase projects do not auto-grant table access to API roles.
-- Logged-in users get table privileges; the admin-only RLS policies below
-- still decide which rows anyone can actually touch. anon gets nothing.
grant select, insert, update, delete on public.product_costs to authenticated;
grant select, insert, update, delete on public.shop_expenses to authenticated;

alter table public.product_costs enable row level security;
alter table public.shop_expenses enable row level security;

drop policy if exists "admin read costs" on public.product_costs;
drop policy if exists "admin insert costs" on public.product_costs;
drop policy if exists "admin update costs" on public.product_costs;
drop policy if exists "admin delete costs" on public.product_costs;
create policy "admin read costs" on public.product_costs for select using (public.is_store_admin());
create policy "admin insert costs" on public.product_costs for insert with check (public.is_store_admin());
create policy "admin update costs" on public.product_costs for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete costs" on public.product_costs for delete using (public.is_store_admin());

drop policy if exists "admin read expenses" on public.shop_expenses;
drop policy if exists "admin insert expenses" on public.shop_expenses;
drop policy if exists "admin update expenses" on public.shop_expenses;
drop policy if exists "admin delete expenses" on public.shop_expenses;
create policy "admin read expenses" on public.shop_expenses for select using (public.is_store_admin());
create policy "admin insert expenses" on public.shop_expenses for insert with check (public.is_store_admin());
create policy "admin update expenses" on public.shop_expenses for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete expenses" on public.shop_expenses for delete using (public.is_store_admin());
