create extension if not exists pgcrypto;

create table if not exists public.entities (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  title text not null,
  summary text,
  body text,
  status text,
  priority integer,
  due_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  source_of_truth text not null default 'supabase',
  source_ref text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entities_entity_type_check check (
    entity_type in ('task','project','note','memory','event','decision','person','topic')
  )
);

create index if not exists idx_entities_type on public.entities(entity_type);
create index if not exists idx_entities_status on public.entities(status);
create index if not exists idx_entities_due_at on public.entities(due_at);
create index if not exists idx_entities_metadata_gin on public.entities using gin(metadata);

create table if not exists public.relations (
  id uuid primary key default gen_random_uuid(),
  from_entity_id uuid not null references public.entities(id) on delete cascade,
  relation_type text not null,
  to_entity_id uuid not null references public.entities(id) on delete cascade,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint relations_type_check check (
    relation_type in ('belongs_to','relates_to','about','mentions','derived_from','scheduled_for','affects','blocks')
  ),
  constraint relations_no_self_edge check (from_entity_id <> to_entity_id),
  constraint relations_unique_edge unique (from_entity_id, relation_type, to_entity_id)
);

create index if not exists idx_relations_from on public.relations(from_entity_id);
create index if not exists idx_relations_to on public.relations(to_entity_id);
create index if not exists idx_relations_type on public.relations(relation_type);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  source_type text not null,
  external_id text,
  uri text,
  title text,
  captured_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint sources_type_check check (
    source_type in ('telegram','linear','calendar','markdown','web','manual','system')
  )
);

create index if not exists idx_sources_type on public.sources(source_type);
create unique index if not exists idx_sources_external_unique on public.sources(source_type, external_id) where external_id is not null;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  entity_id uuid references public.entities(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  source_ref text,
  happened_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint events_type_check check (
    event_type in ('created','updated','completed','promoted','linked','scheduled','reviewed','synced','captured')
  )
);

create index if not exists idx_events_entity on public.events(entity_id);
create index if not exists idx_events_type on public.events(event_type);
create index if not exists idx_events_happened_at on public.events(happened_at desc);
create index if not exists idx_events_payload_gin on public.events using gin(payload);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_entities_updated_at on public.entities;
create trigger trg_entities_updated_at
before update on public.entities
for each row execute function public.set_updated_at();
