-- ============================================================================
-- NOMAD Storefront & Admin Dashboard — Supabase Schema
-- Paste and execute inside the Supabase SQL Editor to enable Live Mode.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Products & Inventory
create table if not exists public.products (
  id text primary key,
  sku text not null unique,
  name text not null,
  variant text not null,
  price integer not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  status text not null default 'active' check (status in ('active', 'out_of_stock')),
  updated_at timestamptz not null default now()
);

-- 2. Promo Codes
create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_percent integer not null check (discount_percent between 1 and 90),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  transaction_ref text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  payment_method text not null,
  items jsonb not null,
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  promo_code text,
  grand_total integer not null check (grand_total >= 0),
  status text not null default 'Processing' check (
    status in ('Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled')
  ),
  status_history jsonb not null default '{}'::jsonb,
  cancel_reason text,
  cancel_request jsonb,
  placed_at text,
  created_at timestamptz not null default now()
);

-- 4. Customer Support Messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  topic text not null,
  message text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Helpful Indexes
create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_messages_created_at on public.contact_messages (created_at desc);

-- Row Level Security (RLS)
alter table public.products enable row level security;
alter table public.promo_codes enable row level security;
alter table public.orders enable row level security;
alter table public.contact_messages enable row level security;

-- Public storefront access policies
create policy "Public can read products"
  on public.products for select
  to anon, authenticated
  using (true);

create policy "Public can read active promo codes"
  on public.promo_codes for select
  to anon, authenticated
  using (active = true);

create policy "Public can create orders"
  on public.orders for insert
  to anon, authenticated
  with check (true);

create policy "Public can submit contact messages"
  on public.contact_messages for insert
  to anon, authenticated
  with check (true);

-- Authenticated admin full access policies
create policy "Authenticated admins manage products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated admins manage promo codes"
  on public.promo_codes for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated admins manage orders"
  on public.orders for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated admins manage contact messages"
  on public.contact_messages for all
  to authenticated
  using (true)
  with check (true);

-- Seed All 9 Bags & Default Promo
insert into public.products (id, sku, name, variant, price, stock, status)
values
  ('arc', 'NMD-ARC-01', 'NOMAD ARC', 'Sandstone', 3999, 24, 'active'),
  ('vector', 'NMD-VEC-02', 'NOMAD VECTOR', 'Midnight', 5499, 18, 'active'),
  ('ridge', 'NMD-RDG-03', 'NOMAD RIDGE', 'Moss', 6299, 12, 'active'),
  ('x1', 'NMD-X1-01', 'NOMAD X1', 'Obsidian Black', 8999, 15, 'active'),
  ('armor', 'NMD-X1-02', 'X1 ARMOR', 'Obsidian Black', 11499, 10, 'active'),
  ('facet', 'NMD-X1-03', 'X1 FACET', 'Obsidian Black', 10299, 14, 'active'),
  ('layer', 'NMD-X1-04', 'X1 LAYER', 'Obsidian Black', 9499, 16, 'active'),
  ('module', 'NMD-X1-05', 'X1 MODULE', 'Obsidian Black', 12999, 9, 'active'),
  ('roll', 'NMD-X1-06', 'X1 ROLL', 'Obsidian Black', 9999, 19, 'active')
on conflict (id) do nothing;

insert into public.promo_codes (code, discount_percent, active)
values ('NOMAD10', 10, true)
on conflict (code) do nothing;
