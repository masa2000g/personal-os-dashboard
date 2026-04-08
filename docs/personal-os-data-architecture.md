# OpenClaw Personal OS Data Architecture

## Goal

Make Supabase the canonical store for structured personal operating-system data while keeping Markdown for human-readable long-form notes and Google Calendar / Linear as downstream operational views.

## Design principles

1. **Entity-Relation-Event core**
   - Store things (`entities`), how they connect (`relations`), and what happened (`events`).
2. **Supabase is the canonical structured store**
   - Tasks, projects, memory, notes, decisions, people, topics, and links live here canonically.
3. **Other systems are specialized views**
   - Google Calendar = scheduled execution time
   - Linear = external/dev task view when useful
   - Markdown = human-readable journals, docs, and curated narrative memory
4. **Capture → Canonicalize → Review**
   - Raw inputs are captured first, then normalized, then reviewed/promoted.
5. **Graph thinking, relational implementation**
   - The conceptual model is graph-like, but implementation starts in Postgres/Supabase.

## Source-of-truth policy

- Structured task / project / memory / relation data: **Supabase**
- Scheduled time commitments: **Google Calendar**
- Human long-form logs/docs: **Markdown files**
- External developer-facing issue tracking: **Linear** (optional sync target)

## Canonical entities

- `task`
- `project`
- `note`
- `memory`
- `event`
- `decision`
- `person`
- `topic`

## Core relations

- `belongs_to`
- `relates_to`
- `about`
- `mentions`
- `derived_from`
- `scheduled_for`
- `affects`
- `blocks`

## Core lifecycle events

- `created`
- `updated`
- `completed`
- `promoted`
- `linked`
- `scheduled`
- `reviewed`
- `synced`
- `captured`

## Minimal durable schema

### entities
Common table for canonical objects.

Suggested fields:
- `id uuid primary key`
- `entity_type text`
- `title text`
- `summary text`
- `body text`
- `status text`
- `priority integer`
- `due_at timestamptz`
- `starts_at timestamptz`
- `ends_at timestamptz`
- `source_of_truth text`
- `source_ref text`
- `metadata jsonb`
- `created_at timestamptz`
- `updated_at timestamptz`

### relations
Directed typed edges between entities.

Suggested fields:
- `id uuid primary key`
- `from_entity_id uuid`
- `relation_type text`
- `to_entity_id uuid`
- `metadata jsonb`
- `created_at timestamptz`

### events
Append-only lifecycle and ingestion log.

Suggested fields:
- `id uuid primary key`
- `event_type text`
- `entity_id uuid`
- `payload jsonb`
- `source_ref text`
- `happened_at timestamptz`
- `created_at timestamptz`

### sources
Origin registry for traceability.

Suggested fields:
- `id uuid primary key`
- `source_type text`
- `external_id text`
- `uri text`
- `title text`
- `captured_at timestamptz`
- `metadata jsonb`

## Operating flow

1. **Capture**
   - Conversation snippets, ideas, URLs, decisions, requests.
2. **Canonicalize**
   - Normalize into entities + relations + events.
3. **Project / task promotion**
   - Promote relevant captures into durable tasks, memory, decisions.
4. **Review**
   - Daily/weekly routines inspect open items, memory candidates, scheduling candidates.

## Recommended sync strategy

- Supabase remains canonical.
- Linear receives selected dev-facing tasks.
- Calendar receives explicit time allocations for tasks/events.
- Markdown can mirror summaries or curated reports, but not authoritative structured state.
