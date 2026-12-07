-- Pace & Pulse auth and row-level security.
-- Idempotent. Run in the Supabase SQL editor.
-- After this, only ahariyan173@gmail.com can change products, banners, promos, settings, or order status.
-- Guests can still read the catalog and place cash-on-delivery orders.
-- Customers can read and write only their own customer_profiles row, and read their own orders.

alter table public.orders add column if not exists user_id uuid references auth.users (id);

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_phone_idx on public.orders (phone);

create table if not exists public.customer_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  district text,
  upazila text,
  address text,
  cart_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles add column if not exists full_name text;
alter table public.customer_profiles add column if not exists phone text;
alter table public.customer_profiles add column if not exists district text;
alter table public.customer_profiles add column if not exists upazila text;
alter table public.customer_profiles add column if not exists address text;
alter table public.customer_profiles add column if not exists cart_json jsonb not null default '[]'::jsonb;
alter table public.customer_profiles add column if not exists updated_at timestamptz not null default now();

create index if not exists customer_profiles_phone_idx on public.customer_profiles (phone);

create or replace function public.is_store_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'ahariyan173@gmail.com';
$$;

-- Guest order tracking still works after order reads are locked to the owner and the admin.
create or replace function public.lookup_orders(p_query text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      to_jsonb(o) || jsonb_build_object(
        'order_items',
        coalesce(
          (
            select jsonb_agg(to_jsonb(i))
            from public.order_items i
            where i.order_id = o.id
          ),
          '[]'::jsonb
        )
      )
    ),
    '[]'::jsonb
  )
  from public.orders o
  where length(trim(coalesce(p_query, ''))) > 0
    and (o.order_number = trim(p_query) or o.phone = trim(p_query));
$$;

grant execute on function public.lookup_orders(text) to anon, authenticated;

do $$
declare
  r record;
begin
  for r in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'products',
        'product_variants',
        'offer_banners',
        'promo_codes',
        'store_settings',
        'orders',
        'order_items',
        'customer_profiles'
      )
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.offer_banners enable row level security;
alter table public.promo_codes enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.customer_profiles enable row level security;

grant select on public.products, public.product_variants, public.offer_banners, public.promo_codes, public.store_settings to anon, authenticated;
grant insert, update, delete on public.products, public.product_variants, public.offer_banners, public.promo_codes, public.store_settings to authenticated;
grant select, insert on public.orders, public.order_items to anon, authenticated;
grant update, delete on public.orders, public.order_items to authenticated;
grant select, insert, update, delete on public.customer_profiles to authenticated;

create policy "public read products" on public.products for select using (true);
create policy "admin insert products" on public.products for insert with check (public.is_store_admin());
create policy "admin update products" on public.products for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete products" on public.products for delete using (public.is_store_admin());

create policy "public read variants" on public.product_variants for select using (true);
create policy "admin insert variants" on public.product_variants for insert with check (public.is_store_admin());
create policy "admin update variants" on public.product_variants for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete variants" on public.product_variants for delete using (public.is_store_admin());

create policy "public read banners" on public.offer_banners for select using (true);
create policy "admin insert banners" on public.offer_banners for insert with check (public.is_store_admin());
create policy "admin update banners" on public.offer_banners for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete banners" on public.offer_banners for delete using (public.is_store_admin());

create policy "public read promos" on public.promo_codes for select using (true);
create policy "admin insert promos" on public.promo_codes for insert with check (public.is_store_admin());
create policy "admin update promos" on public.promo_codes for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete promos" on public.promo_codes for delete using (public.is_store_admin());

create policy "public read settings" on public.store_settings for select using (true);
create policy "admin insert settings" on public.store_settings for insert with check (public.is_store_admin());
create policy "admin update settings" on public.store_settings for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete settings" on public.store_settings for delete using (public.is_store_admin());

create policy "admin read orders" on public.orders for select using (public.is_store_admin());
create policy "customer read own orders" on public.orders for select using (
  auth.uid() is not null
  and (
    user_id = auth.uid()
    or phone = (select p.phone from public.customer_profiles p where p.id = auth.uid() and coalesce(p.phone, '') <> '')
  )
);
create policy "place orders" on public.orders for insert with check (
  user_id is null or user_id = auth.uid()
);
create policy "admin update orders" on public.orders for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete orders" on public.orders for delete using (public.is_store_admin());

create policy "admin read order items" on public.order_items for select using (public.is_store_admin());
create policy "customer read own order items" on public.order_items for select using (
  exists (
    select 1
    from public.orders o
    where o.id = order_items.order_id
      and (
        public.is_store_admin()
        or o.user_id = auth.uid()
        or o.phone = (select p.phone from public.customer_profiles p where p.id = auth.uid() and coalesce(p.phone, '') <> '')
      )
  )
);
create policy "place order items" on public.order_items for insert with check (true);
create policy "admin update order items" on public.order_items for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete order items" on public.order_items for delete using (public.is_store_admin());

create policy "own profile" on public.customer_profiles
  for all
  using (id = auth.uid())
  with check (id = auth.uid());
