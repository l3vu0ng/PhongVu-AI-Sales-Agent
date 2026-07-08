create table if not exists public.conversation_attachments (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  session_id text not null,
  storage_bucket text not null default 'conversation-attachments',
  storage_path text not null,
  original_file_name text,
  content_type text not null,
  byte_size integer not null check (byte_size > 0),
  width integer,
  height integer,
  sha256 text,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'analyzing', 'matched', 'no_match', 'failed', 'deleted')),
  analysis jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null default now() + interval '24 hours',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversation_attachments_session_idx
  on public.conversation_attachments(session_id);

create index if not exists conversation_attachments_expires_idx
  on public.conversation_attachments(expires_at)
  where deleted_at is null;

alter table public.conversation_attachments enable row level security;

grant select, insert, update, delete on public.conversation_attachments to service_role;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'conversation_attachments'
      and policyname = 'service role manage conversation attachments'
  ) then
    create policy "service role manage conversation attachments"
      on public.conversation_attachments
      for all
      to service_role
      using (true)
      with check (true);
  end if;
end $$;

insert into storage.buckets (id, name, public)
select 'conversation-attachments', 'conversation-attachments', false
where not exists (
  select 1 from storage.buckets where id = 'conversation-attachments'
);
