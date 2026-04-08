create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  channel text not null,
  chat_id text not null,
  external_thread_id text,
  title text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_unique_chat unique (channel, chat_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  external_message_id text,
  role text not null,
  sender_label text,
  body text not null,
  reply_to_message_id text,
  happened_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint messages_role_check check (role in ('user','assistant','system','tool','other'))
);

create index if not exists idx_conversations_chat on public.conversations(channel, chat_id);
create index if not exists idx_messages_conversation on public.messages(conversation_id);
create index if not exists idx_messages_external on public.messages(external_message_id);
create index if not exists idx_messages_happened_at on public.messages(happened_at desc);
create index if not exists idx_messages_metadata_gin on public.messages using gin(metadata);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();
