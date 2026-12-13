-- Pace & Pulse — public best-seller counts for the storefront.
-- Idempotent. Run in the Supabase SQL editor.
-- Orders stay admin-only (RLS). This function runs with owner rights and returns
-- ONLY product ids and units sold — no names, phones, addresses or totals.

create or replace function public.best_seller_counts(p_days integer default 30)
returns table (product_id uuid, units integer)
language sql
stable
security definer
set search_path = public
as $$
  with raw as (
    select i.quantity, i.variant_info::text as vi
    from public.order_items i
    join public.orders o on o.id = i.order_id
    where o.status in ('approved', 'confirmed', 'processing', 'awaiting_stock', 'shipped', 'delivered')
      and o.created_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
      and i.variant_info is not null
  ),
  unwrapped as (
    -- variant_info may be stored as a JSON object or as a JSON string holding one
    select quantity,
           case when vi ~ '^\s*"' then (vi::jsonb #>> '{}') else vi end as j
    from raw
  ),
  ids as (
    select quantity, (j::jsonb ->> 'product_id') as pid
    from unwrapped
    where j ~ '^\s*\{'
  )
  select pid::uuid as product_id, sum(coalesce(quantity, 1))::integer as units
  from ids
  where pid ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  group by pid
  order by units desc
  limit 50;
$$;

revoke all on function public.best_seller_counts(integer) from public;
grant execute on function public.best_seller_counts(integer) to anon, authenticated;
