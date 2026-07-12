-- Phong Vu AI Sales Agent public schema.
-- Generated from the live Supabase project and aligned with the current app types.

create schema if not exists extensions;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

create table if not exists public.warranty_policies (
  id uuid primary key default extensions.uuid_generate_v4(),
  code text not null unique,
  name text not null,
  description text,
  duration_months integer not null check (duration_months > 0),
  exchange_policy text,
  terms_and_conditions text,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku character varying not null unique,
  name character varying not null,
  brand character varying,
  category character varying not null,
  subcategory character varying,
  price_original numeric not null check (price_original >= 0),
  price_sale numeric check (price_sale is null or price_sale >= 0),
  installment_available boolean default false,
  specs jsonb default '{}'::jsonb,
  description text,
  image_url character varying,
  image_urls text[] default '{}'::text[],
  rating numeric check (rating is null or (rating >= 0 and rating <= 5)),
  review_count integer default 0 check (review_count is null or review_count >= 0),
  warranty_months integer check (warranty_months is null or warranty_months >= 0),
  warranty_details text,
  stock_status character varying default 'in_stock'
    check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  source_url character varying,
  data_version character varying,
  last_seen_at timestamp without time zone,
  confidence numeric check (confidence is null or (confidence >= 0 and confidence <= 1)),
  url character varying,
  warranty_policy_code text references public.warranty_policies(code),
  created_at timestamp without time zone default now(),
  updated_at timestamp without time zone default now()
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title character varying not null,
  description text,
  discount_type character varying not null
    check (discount_type in ('percentage', 'fixed', 'bundle')),
  discount_value numeric check (discount_value is null or discount_value >= 0),
  product_ids uuid[],
  category character varying,
  start_date timestamp without time zone,
  end_date timestamp without time zone,
  is_active boolean default true
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  session_id character varying not null,
  user_id character varying,
  messages jsonb default '[]'::jsonb,
  agent_context jsonb not null default '{}'::jsonb,
  summary text,
  resolution_type character varying default 'ai_resolved',
  inquiry_category character varying,
  created_at timestamp without time zone default now(),
  updated_at timestamp without time zone default now()
);

create table if not exists public.conversation_attachments (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  session_id text not null,
  storage_bucket text not null,
  storage_path text not null,
  original_file_name text,
  content_type text not null,
  byte_size integer not null check (byte_size >= 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  sha256 text,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'analyzing', 'matched', 'no_match', 'failed', 'deleted')),
  analysis jsonb,
  expires_at timestamp with time zone,
  deleted_at timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  session_id character varying not null,
  event_type character varying not null
    check (event_type in (
      'product_view',
      'comparison',
      'add_to_cart',
      'checkout',
      'purchase',
      'chat_start',
      'chat_end',
      'agent_action',
      'handoff'
    )),
  product_id uuid references public.products(id),
  metadata jsonb default '{}'::jsonb,
  created_at timestamp without time zone default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  session_id character varying not null,
  product_id uuid not null references public.products(id),
  quantity integer not null default 1 check (quantity > 0),
  added_at timestamp without time zone default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  session_id character varying not null,
  status character varying default 'pending'
    check (status in ('paid', 'pending', 'failed')),
  total_amount numeric default 0 check (total_amount is null or total_amount >= 0),
  completed_at timestamp without time zone,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  shipping_address text not null,
  subtotal numeric not null check (subtotal >= 0),
  created_at timestamp without time zone default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null default 1 check (quantity > 0),
  price_at_purchase numeric check (price_at_purchase is null or price_at_purchase >= 0),
  unit_price numeric not null check (unit_price >= 0),
  product_snapshot jsonb not null,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider character varying not null
    check (provider in ('card', 'bank_transfer', 'cod', 'mock_card', 'mock_bank_transfer', 'mock_cod')),
  amount numeric not null check (amount >= 0),
  status character varying not null check (status in ('paid', 'pending', 'failed')),
  mock_transaction_id character varying not null,
  created_at timestamp without time zone default now()
);

create table if not exists public.warranties (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  serial_number character varying not null unique,
  customer_phone character varying not null,
  status character varying default 'pending'
    check (status in ('pending', 'receiving', 'at_service_center', 'completed', 'returned')),
  service_center character varying,
  issue_description text,
  has_phongvu_care boolean default false,
  expected_return_date timestamp without time zone,
  repair_cost numeric check (repair_cost is null or repair_cost >= 0),
  created_at timestamp without time zone default now(),
  updated_at timestamp without time zone default now()
);

create index if not exists idx_products_brand on public.products using btree (brand);
create index if not exists idx_products_category on public.products using btree (category);
create index if not exists idx_products_price on public.products using btree (price_sale);
create index if not exists idx_products_specs on public.products using gin (specs);
create index if not exists idx_products_warranty_policy_code on public.products using btree (warranty_policy_code);

create index if not exists idx_cart_session on public.cart_items using btree (session_id);
create index if not exists idx_conversations_session on public.conversations using btree (session_id);
create unique index if not exists idx_conversations_session_unique on public.conversations using btree (session_id);
create index if not exists idx_events_session_type on public.events using btree (session_id, event_type);
create index if not exists idx_order_items_order on public.order_items using btree (order_id);
create index if not exists idx_orders_session on public.orders using btree (session_id);
create index if not exists idx_conv_attachments_conversation_id on public.conversation_attachments using btree (conversation_id);
create index if not exists idx_conv_attachments_session_id on public.conversation_attachments using btree (session_id);
create index if not exists idx_conv_attachments_status on public.conversation_attachments using btree (status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

do $$
declare
  target_table regclass;
begin
  foreach target_table in array array[
    'public.products'::regclass,
    'public.conversations'::regclass,
    'public.conversation_attachments'::regclass,
    'public.orders'::regclass,
    'public.warranties'::regclass,
    'public.warranty_policies'::regclass
  ]
  loop
    if not exists (
      select 1
      from pg_trigger
      where tgrelid = target_table
        and tgname = 'set_updated_at'
        and not tgisinternal
    ) then
      execute format(
        'create trigger set_updated_at before update on %s for each row execute function public.set_updated_at()',
        target_table
      );
    end if;
  end loop;
end;
$$;

alter table public.products enable row level security;
alter table public.promotions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_attachments enable row level security;
alter table public.events enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.warranties enable row level security;
alter table public.warranty_policies enable row level security;

drop policy if exists "Public catalog products are readable" on public.products;
create policy "Public catalog products are readable"
on public.products
for select
to anon, authenticated
using (true);

drop policy if exists "Public active promotions are readable" on public.promotions;
create policy "Public active promotions are readable"
on public.promotions
for select
to anon, authenticated
using (
  is_active = true
  and (start_date is null or start_date <= now())
  and (end_date is null or end_date >= now())
);

drop policy if exists "Public warranty policies are readable" on public.warranty_policies;
create policy "Public warranty policies are readable"
on public.warranty_policies
for select
to anon, authenticated
using (true);

grant usage on schema public to anon, authenticated, service_role;

grant select on table public.products to anon, authenticated;
grant select on table public.promotions to anon, authenticated;
grant select on table public.warranty_policies to anon, authenticated;

grant select, insert, update, delete on table public.products to service_role;
grant select, insert, update, delete on table public.promotions to service_role;
grant select, insert, update, delete on table public.conversations to service_role;
grant select, insert, update, delete on table public.conversation_attachments to service_role;
grant select, insert, update, delete on table public.events to service_role;
grant select, insert, update, delete on table public.cart_items to service_role;
grant select, insert, update, delete on table public.orders to service_role;
grant select, insert, update, delete on table public.order_items to service_role;
grant select, insert, update, delete on table public.payments to service_role;
grant select, insert, update, delete on table public.warranties to service_role;
grant select, insert, update, delete on table public.warranty_policies to service_role;
