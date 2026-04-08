# Personal OS MVP

This document defines the smallest practical MVP for the current codebase.

## Goal

Make the personal OS runnable as a simple end-to-end flow:

1. capture an input
2. create a task
3. retrieve due tasks

The current MVP intentionally prioritizes **CLI + Supabase flow coherence** over UI work.

## MVP happy-path

### Flow A: direct task flow

Use this when you just want to prove the minimum loop works.

1. Add a capture
2. Create a task directly
3. Retrieve due tasks

#### Example commands

```bash
node --env-file=.env scripts/add_capture.mjs \
  --title="Inbox capture" \
  --summary="MVP capture" \
  --body="Need to follow up on the personal OS" \
  --sourceType=manual

node --env-file=.env scripts/create_task.mjs \
  --title="Follow up on personal OS" \
  --summary="Created during MVP flow" \
  --body="Use the minimal CLI flow" \
  --priority=2 \
  --dueAt="2026-04-09T09:00:00+09:00"

node --env-file=.env scripts/list_due_tasks.mjs --withinHours=48
```

### Flow B: message-derived task flow

Use this when the source is a conversation.

1. Store a message
2. Create a task from that message
3. Retrieve due tasks

#### Example commands

```bash
node --env-file=.env scripts/store_message.mjs \
  --channel=telegram \
  --chatId=test-chat \
  --role=user \
  --body="Please turn this into a task" \
  --messageId=test-message-1 \
  --senderLabel="Masa"

node --env-file=.env scripts/create_task_from_message.mjs \
  --messageId="<stored-message-id>" \
  --title="Follow up from message" \
  --summary="Derived from stored conversation" \
  --body="Created from message ingestion" \
  --priority=2

node --env-file=.env scripts/list_due_tasks.mjs --withinHours=168
```

## One-command MVP runner

A helper script is included for the direct flow:

```bash
node --env-file=.env scripts/run_mvp_flow.mjs \
  --title="MVP task" \
  --summary="Run the happy-path" \
  --captureBody="Created from the MVP runner" \
  --priority=2 \
  --dueAt="2026-04-09T09:00:00+09:00" \
  --withinHours=48
```

This will:

1. create a capture
2. create a direct task
3. list due tasks
4. print a combined JSON result

## Required environment

Create `.env` from `.env.example`:

```bash
cp .env.example .env
```

Set:

- `SUPABASE_URL`
- `SUPABASE_KEY`

## What is implemented in the MVP

- Supabase schema for `entities`, `relations`, `sources`, `events`
- Capture creation
- Direct task creation
- Message storage
- Task creation from message
- Due task retrieval
- Memory promotion and generic relation linking helpers
- Smoke / roundtrip DB checks
- One-command direct-flow runner via `scripts/run_mvp_flow.mjs`
- Happy-path documentation

## Verified status

The following have been verified against the live Supabase project configured in `.env`:

- schema tables are reachable (`npm run db:smoke`)
- insert/read/delete roundtrip works (`npm run db:roundtrip`)
- direct MVP flow works end-to-end (`npm run mvp:run`)
- message-derived task flow works end-to-end (`store_message.mjs` -> `create_task_from_message.mjs` -> `list_due_tasks.mjs`)

## What is intentionally out of scope for now

- Rich UI
- Calendar sync execution
- Linear sync
- Automated review workflows
- Full graph browsing UX
- Auth / multi-user concerns

## Verification checklist

If DB credentials are available:

```bash
npm test
npm run db:smoke
npm run db:roundtrip
node --env-file=.env scripts/run_mvp_flow.mjs --title="Verification task"
```

If DB credentials are not available:

- run `npm test`
- confirm docs, schema, and scripts are coherent
- defer live verification until `.env` is configured
```
