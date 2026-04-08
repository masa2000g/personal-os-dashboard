# OpenClaw Auto-Ingest Plan

## Goal

Automatically persist inbound and outbound OpenClaw chat messages into the personal OS conversation store in Supabase.

## Current state

Implemented today:
- canonical conversation storage schema (`conversations`, `messages`)
- manual ingestion via `store_message.mjs`
- assistant message storage via `store_assistant_message.mjs`
- conversation lookup and message lookup helpers

Missing today:
- automatic wiring from OpenClaw inbound/outbound message lifecycle to those scripts

## Recommended minimal integration

Use a single generic ingestion entrypoint:
- `scripts/store_openclaw_message.mjs`

This script accepts normalized fields and writes them into:
- `conversations`
- `messages`

### Normalized fields

Required:
- `channel`
- `chatId`
- `role`
- `body`

Optional:
- `messageId`
- `senderLabel`
- `happenedAt`
- `replyToMessageId`
- `title`
- `conversationMetadata` (JSON)
- `messageMetadata` (JSON)

## Wiring design

### Inbound path

Whenever OpenClaw receives a user message, call the ingestion script with:
- `role=user`
- provider/channel metadata
- chat id
- external message id
- sender label
- body
- happenedAt

### Outbound path

Whenever OpenClaw emits an assistant reply, call the ingestion script with:
- `role=assistant`
- same conversation identity
- reply body
- reply target / replied-to message id when available
- assistant metadata

## Why this design

- avoids duplicating conversation creation logic in multiple hooks
- gives one stable ingestion contract
- keeps personal OS independent from OpenClaw internals
- lets us test ingestion separately from runtime wiring

## Suggested runtime integration points

The runtime-side implementation should normalize event data and shell out to:

```bash
node --env-file=.env scripts/store_openclaw_message.mjs ...
```

or invoke the same logic in-process if OpenClaw later exposes hook APIs for it.

## Delivery phases

### Phase 1
- add generic ingestion script
- document normalized contract
- keep runtime wiring manual / pending

### Phase 2
- attach inbound auto-ingest
- attach outbound auto-ingest
- add best-effort error isolation so chat delivery never fails because storage failed

### Phase 3
- de-duplicate repeated messages
- auto-link task/memory promotion to source messages
- review dashboards on top of stored conversation context

## Safety / reliability notes

- message storage should be best-effort
- ingestion failures must not block message delivery
- repeated delivery retries should be de-duplicated by `external_message_id` where possible
