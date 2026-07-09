create extension if not exists pgcrypto;

alter table public.orders
  alter column id set default gen_random_uuid(),
  alter column created_at set default now(),
  alter column updated_at set default now();

alter table public.order_items
  alter column id set default gen_random_uuid(),
  alter column created_at set default now();

alter table public.payments
  alter column id set default gen_random_uuid(),
  alter column created_at set default now();

alter table public.events
  alter column id set default gen_random_uuid(),
  alter column created_at set default now();

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'orders'
      and column_name = 'total_amount'
  ) then
    update public.orders
    set total_amount = coalesce(total_amount, subtotal, 0);

    alter table public.orders
      alter column total_amount set default 0;
  end if;
end $$;

notify pgrst, 'reload schema';
