create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku varchar(50) unique not null,
  name varchar(500) not null,
  brand varchar(100),
  category varchar(100) not null,
  subcategory varchar(100),
  price_original numeric(15, 2) not null,
  price_sale numeric(15, 2),
  installment_available boolean default false,
  specs jsonb default '{}',
  description text,
  image_url text,
  image_urls text[] default '{}',
  rating numeric(2, 1),
  review_count integer default 0,
  warranty_months integer,
  warranty_details text,
  stock_status varchar(20) default 'in_stock',
  source_url varchar(500),
  data_version varchar(50),
  last_seen_at timestamptz,
  confidence numeric(3, 2),
  url varchar(500),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title varchar(300) not null,
  description text,
  discount_type varchar(20) not null,
  discount_value numeric(15, 2),
  product_ids uuid[],
  category varchar(100),
  start_date timestamptz,
  end_date timestamptz,
  is_active boolean default true
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  session_id varchar(100) not null,
  product_id uuid not null,
  quantity integer not null default 1 check (quantity > 0),
  added_at timestamptz default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  session_id varchar(100) not null,
  event_type varchar(80) not null,
  product_id uuid,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  session_id varchar(100) not null,
  user_id varchar(100),
  messages jsonb default '[]',
  summary text,
  resolution_type varchar(80),
  inquiry_category varchar(100),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists products_category_idx on public.products(category);
create index if not exists products_brand_idx on public.products(brand);
create index if not exists products_price_sale_idx on public.products(price_sale);
create index if not exists promotions_category_idx on public.promotions(category);
create index if not exists cart_items_session_id_idx on public.cart_items(session_id);
create index if not exists events_session_id_idx on public.events(session_id);
create index if not exists conversations_session_id_idx on public.conversations(session_id);

alter table public.products enable row level security;
alter table public.promotions enable row level security;
alter table public.cart_items enable row level security;
alter table public.events enable row level security;
alter table public.conversations enable row level security;

grant select on public.products to anon, authenticated, service_role;
grant select on public.promotions to anon, authenticated, service_role;
grant select, insert, update, delete on public.cart_items to service_role;
grant select, insert, update, delete on public.events to service_role;
grant select, insert, update, delete on public.conversations to service_role;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'products'
      and policyname = 'Public products are readable'
  ) then
    create policy "Public products are readable"
      on public.products
      for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'promotions'
      and policyname = 'Public active promotions are readable'
  ) then
    create policy "Public active promotions are readable"
      on public.promotions
      for select
      to anon, authenticated
      using (is_active = true);
  end if;
end $$;

insert into public.products (
  id,
  sku,
  name,
  brand,
  category,
  subcategory,
  price_original,
  price_sale,
  installment_available,
  specs,
  description,
  image_urls,
  rating,
  review_count,
  warranty_months,
  warranty_details,
  stock_status,
  source_url,
  data_version,
  last_seen_at,
  confidence,
  url
) values
  (
    '10000000-0000-4000-8000-000000000001',
    'PV-ASUS-VIVOBOOK-15',
    'Asus Vivobook 15 OLED A1505VA',
    'Asus',
    'Laptop',
    'Laptop học tập',
    18990000,
    15990000,
    true,
    '{"cpu":"Intel Core i5","ram":"16GB","storage":"512GB SSD","screen":"15.6 inch OLED"}',
    'Laptop mỏng nhẹ cho học tập, văn phòng và giải trí hằng ngày.',
    array['https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80'],
    4.7,
    86,
    24,
    'Bảo hành chính hãng 24 tháng.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'PV-ACER-ASPIRE-LITE-15',
    'Acer Aspire Lite 15 AL15',
    'Acer',
    'Laptop',
    'Laptop văn phòng',
    13990000,
    11990000,
    true,
    '{"cpu":"Intel Core i5","ram":"16GB","storage":"512GB SSD","screen":"15.6 inch FHD"}',
    'Máy văn phòng cân bằng giữa hiệu năng, giá và độ bền.',
    array['https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80'],
    4.6,
    72,
    24,
    'Bảo hành chính hãng 24 tháng.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'PV-LENOVO-LOQ-15',
    'Lenovo LOQ 15 Gaming RTX 4050',
    'Lenovo',
    'Laptop',
    'Laptop gaming',
    25990000,
    22990000,
    true,
    '{"cpu":"Intel Core i5 HX","ram":"16GB","storage":"512GB SSD","gpu":"RTX 4050"}',
    'Laptop gaming cho học đồ họa, chơi game và dựng nội dung.',
    array['https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=80'],
    4.8,
    124,
    24,
    'Bảo hành chính hãng 24 tháng.',
    'low_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'PV-MACBOOK-AIR-M3',
    'MacBook Air M3 13 inch',
    'Apple',
    'Apple',
    'MacBook',
    28990000,
    26990000,
    true,
    '{"chip":"Apple M3","ram":"8GB","storage":"256GB SSD","screen":"13.6 inch Liquid Retina"}',
    'MacBook mỏng nhẹ cho sinh viên, văn phòng và sáng tạo nội dung.',
    array['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80'],
    4.9,
    210,
    12,
    'Bảo hành chính hãng 12 tháng.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    'PV-DELL-U2724D',
    'Màn hình Dell UltraSharp U2724D 27 inch',
    'Dell',
    'Monitor',
    'Màn hình làm việc',
    8990000,
    7990000,
    false,
    '{"size":"27 inch","resolution":"QHD","panel":"IPS Black","refreshRate":"120Hz"}',
    'Màn hình màu đẹp cho văn phòng, thiết kế và đa nhiệm.',
    array['https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80'],
    4.8,
    96,
    36,
    'Bảo hành chính hãng 36 tháng.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'PV-LG-27GS60F',
    'Màn hình LG UltraGear 27GS60F 180Hz',
    'LG',
    'Monitor',
    'Màn hình gaming',
    5990000,
    4990000,
    false,
    '{"size":"27 inch","resolution":"FHD","panel":"IPS","refreshRate":"180Hz"}',
    'Màn hình gaming tần số quét cao, phản hồi nhanh và màu sắc sống động.',
    array['https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=900&q=80'],
    4.7,
    61,
    24,
    'Bảo hành chính hãng 24 tháng.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000007',
    'PV-BUILD-PC-I5-RTX4060',
    'Build PC Intel i5 RTX 4060',
    'PhongVu',
    'Desktop',
    'PC gaming',
    24990000,
    21990000,
    true,
    '{"cpu":"Intel Core i5","ram":"16GB","storage":"1TB SSD","gpu":"RTX 4060"}',
    'Bộ PC gaming và làm đồ họa phổ thông, dễ nâng cấp.',
    array['https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=80'],
    4.6,
    54,
    36,
    'Bảo hành theo linh kiện.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  ),
  (
    '10000000-0000-4000-8000-000000000008',
    'PV-LOGITECH-MX-MASTER-3S',
    'Chuột Logitech MX Master 3S',
    'Logitech',
    'Accessories',
    'Chuột văn phòng',
    2490000,
    2090000,
    false,
    '{"connection":"Bluetooth, USB Receiver","dpi":"8000","battery":"Sạc USB-C"}',
    'Chuột công thái học cho làm việc dài giờ và điều khiển đa thiết bị.',
    array['https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80'],
    4.8,
    143,
    12,
    'Bảo hành chính hãng 12 tháng.',
    'in_stock',
    'https://phongvu.vn',
    'seed-v1',
    now(),
    0.95,
    'https://phongvu.vn'
  )
on conflict (sku) do update set
  name = excluded.name,
  brand = excluded.brand,
  category = excluded.category,
  subcategory = excluded.subcategory,
  price_original = excluded.price_original,
  price_sale = excluded.price_sale,
  installment_available = excluded.installment_available,
  specs = excluded.specs,
  description = excluded.description,
  image_urls = excluded.image_urls,
  rating = excluded.rating,
  review_count = excluded.review_count,
  warranty_months = excluded.warranty_months,
  warranty_details = excluded.warranty_details,
  stock_status = excluded.stock_status,
  source_url = excluded.source_url,
  data_version = excluded.data_version,
  last_seen_at = excluded.last_seen_at,
  confidence = excluded.confidence,
  url = excluded.url,
  updated_at = now();
