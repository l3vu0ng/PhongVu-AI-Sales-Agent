create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  shipping_address text not null,
  subtotal numeric not null check (subtotal >= 0),
  status text not null check (status in ('paid', 'pending', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric not null check (unit_price >= 0),
  product_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('mock_card', 'mock_bank_transfer', 'mock_cod')),
  amount numeric not null check (amount >= 0),
  status text not null check (status in ('paid', 'pending', 'failed')),
  mock_transaction_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists orders_session_id_idx on public.orders(session_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists payments_order_id_idx on public.payments(order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

grant select, insert, update, delete on public.orders to service_role;
grant select, insert, update, delete on public.order_items to service_role;
grant select, insert, update, delete on public.payments to service_role;
