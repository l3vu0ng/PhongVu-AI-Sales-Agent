alter table public.conversations
add column if not exists agent_context jsonb not null default '{}'::jsonb;
