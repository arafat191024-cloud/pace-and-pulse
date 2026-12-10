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

-- Checkout runs as the visitor. Insert ... returning and stock updates are denied
-- for anon and non-admin accounts, which surfaces as 401 / 42501.
-- This function writes the pending COD order, its lines, and the size stock
-- change in one transaction, then returns only that order.
create or replace function public.place_cod_order(p_order jsonb, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_order public.orders;
  v_item jsonb;
  v_product uuid;
  v_size text;
  v_color text;
  v_qty integer;
  v_have integer;
  v_variant_id uuid;
  v_title text;
begin
  if p_order is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add a product before placing the order.';
  end if;
  if length(trim(coalesce(p_order->>'customer_name', ''))) < 2 then
    raise exception 'Enter the name for this cash-on-delivery order.';
  end if;
  if coalesce(p_order->>'phone', '') !~ '^01[0-9]{9}$' then
    raise exception 'Enter an 11-digit mobile number starting with 01.';
  end if;
  if length(trim(coalesce(p_order->>'address', ''))) < 4 or coalesce(p_order->>'district', '') = '' then
    raise exception 'Enter the district and delivery address.';
  end if;
  if coalesce(nullif(p_order->>'status', ''), 'pending') <> 'pending' then
    raise exception 'A new order can only be placed as pending.';
  end if;

  insert into public.orders (
    order_number,
    customer_name,
    phone,
    address,
    district,
    upazila,
    delivery_zone,
    delivery_charge,
    total_amount,
    promo_code,
    discount_amount,
    status,
    user_id,
    activity_log
  )
  values (
    coalesce(nullif(trim(p_order->>'order_number'), ''), 'PP' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    trim(p_order->>'customer_name'),
    trim(p_order->>'phone'),
    trim(p_order->>'address'),
    trim(p_order->>'district'),
    coalesce(p_order->>'upazila', ''),
    coalesce(nullif(p_order->>'delivery_zone', ''), 'outside_dhaka'),
    coalesce((p_order->>'delivery_charge')::numeric, 0),
    coalesce((p_order->>'total_amount')::numeric, 0),
    nullif(p_order->>'promo_code', ''),
    coalesce((p_order->>'discount_amount')::numeric, 0),
    'pending',
    v_user,
    coalesce(
      p_order->'activity_log',
      jsonb_build_array(jsonb_build_object('at', now(), 'action', 'stock', 'note', 'hold', 'to', 'pending'))
    )
  )
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(coalesce((v_item->>'quantity')::integer, 1), 1);
    v_size := coalesce(v_item->>'size', '');
    v_color := coalesce(v_item->>'color_name', v_item->>'color', '');
    v_title := coalesce(nullif(v_item->>'product_title', ''), nullif(v_item->>'product_name', ''), 'Item');
    v_product := null;
    if coalesce(v_item->>'product_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_product := (v_item->>'product_id')::uuid;
    end if;

    insert into public.order_items (
      order_id,
      product_title,
      quantity,
      unit_price,
      size,
      color_name,
      variant_info
    )
    values (
      v_order.id,
      v_title,
      v_qty,
      coalesce((v_item->>'unit_price')::numeric, 0),
      v_size,
      v_color,
      coalesce(v_item->>'variant_info', json_build_object('product_id', v_product, 'color', v_color, 'size', v_size)::text)
    );

    if v_product is not null then
      select id, stock_quantity
        into v_variant_id, v_have
      from public.product_variants
      where product_id = v_product
        and size = v_size
        and lower(coalesce(color_name, '')) = lower(v_color)
      order by id
      limit 1
      for update;

      if v_variant_id is null then
        continue;
      end if;
      if coalesce(v_have, 0) < v_qty then
        raise exception '% / % has % in stock. Reduce the quantity before ordering.',
          coalesce(nullif(v_item->>'product_name', ''), 'Item'),
          v_size,
          coalesce(v_have, 0);
      end if;

      update public.product_variants
      set stock_quantity = coalesce(v_have, 0) - v_qty
      where id = v_variant_id;
    end if;
  end loop;

  return (
    select to_jsonb(o) || jsonb_build_object(
      'order_items',
      coalesce(
        (select jsonb_agg(to_jsonb(i)) from public.order_items i where i.order_id = o.id),
        '[]'::jsonb
      )
    )
    from public.orders o
    where o.id = v_order.id
  );
end;
$$;

revoke all on function public.place_cod_order(jsonb, jsonb) from public;
grant execute on function public.place_cod_order(jsonb, jsonb) to anon, authenticated;

-- Lets a visitor attach lines to the pending order they just created,
-- without giving them a select policy over the orders table.
create or replace function public.order_accepts_items(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.orders o
    where o.id = p_order_id
      and o.status = 'pending'
      and o.created_at > now() - interval '15 minutes'
      and (o.user_id is null or o.user_id = auth.uid())
  );
$$;

revoke all on function public.order_accepts_items(uuid) from public;
grant execute on function public.order_accepts_items(uuid) to anon, authenticated;

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

alter table public.product_reviews enable row level security;
grant select on public.product_reviews to anon, authenticated;
grant insert, update, delete on public.product_reviews to authenticated;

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
        'customer_profiles',
        'product_reviews'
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
create policy "place orders" on public.orders
  for insert
  to anon, authenticated
  with check (
    coalesce(status, 'pending') = 'pending'
    and (user_id is null or user_id = auth.uid())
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
create policy "place order items" on public.order_items
  for insert
  to anon, authenticated
  with check (public.order_accepts_items(order_id));
create policy "admin update order items" on public.order_items for update using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin delete order items" on public.order_items for delete using (public.is_store_admin());

create policy "own profile" on public.customer_profiles
  for all
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "public read reviews" on public.product_reviews for select using (true);
create policy "customers insert own reviews" on public.product_reviews
  for insert
  to authenticated
  with check (user_id = auth.uid());
create policy "customers update own reviews" on public.product_reviews
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "customers delete own reviews" on public.product_reviews
  for delete
  to authenticated
  using (user_id = auth.uid() or public.is_store_admin());
