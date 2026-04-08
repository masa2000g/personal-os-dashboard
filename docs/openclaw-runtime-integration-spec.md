# OpenClaw Runtime Integration Spec for Conversation Auto-Ingest

## Goal

Define the exact runtime-side integration points needed to auto-ingest inbound and outbound chat messages into the personal OS conversation store.

## Scope

This spec is for the **OpenClaw runtime** side, not the personal OS repo itself.

The personal OS side is already prepared with:
- `scripts/store_openclaw_message.mjs`
- `conversations` / `messages` schema
- lookup and verification helpers

## Required runtime behaviors

### 1. Inbound ingestion

After a channel provider normalizes an incoming user message, and before or around agent dispatch, OpenClaw should attempt a best-effort persistence call with:

- `channel`
- `chatId`
- `role=user`
- `body`
- `messageId`
- `senderLabel`
- `happenedAt`
- optional conversation metadata
- optional message metadata

### 2. Outbound ingestion

When OpenClaw is about to send or has just sent an assistant reply, it should attempt a best-effort persistence call with:

- same conversation identity
- `role=assistant`
- reply body
- outbound message id when available
- `replyToMessageId` when available
- `happenedAt`
- optional assistant metadata

### 3. Failure isolation

Persistence failures must:
- never fail message delivery
- never fail agent dispatch
- log structured warnings only

### 4. Idempotency

If a provider retries delivery or the runtime retries sends, ingestion should prefer de-duplication by `external_message_id` where available.

## Suggested insertion points

### Inbound candidate points

The right insertion point is whichever internal OpenClaw step first has:
- normalized channel
- normalized chat id
- normalized sender label
- message body
- external message id

This is typically one of:
- provider webhook/event normalization layer
- chat routing layer before agent handoff
- session message append layer

### Outbound candidate points

The right insertion point is whichever internal OpenClaw step has:
- final assistant reply body
- target conversation identity
- reply target id
- outbound provider message id if returned

This is typically one of:
- final send-to-channel wrapper
- post-send provider acknowledgment handler
- message routing wrapper used by chat replies

## Persistence interface

### Shell-based integration

If the runtime prefers process-based decoupling, call:

```bash
node --env-file=.env scripts/store_openclaw_message.mjs ...
```

### In-process integration

If OpenClaw has a safer internal extension point, port the same normalized contract in-process and write directly to Supabase using the same field model.

## Best-effort logging contract

Recommended warning shape:

```json
{
  "kind": "conversation_auto_ingest_failed",
  "direction": "inbound|outbound",
  "channel": "telegram",
  "chatId": "telegram:8766042593",
  "messageId": "123",
  "error": "..."
}
```

## Recommended configuration gate

Runtime wiring should be guarded by an explicit config flag, for example:

```json
{
  "plugins": {
    "entries": {
      "personal-os-ingest": {
        "enabled": true
      }
    }
  }
}
```

or a dedicated conversation-ingest config subtree.

## Acceptance criteria

The runtime integration is complete when:

1. an inbound Telegram message appears automatically in `messages`
2. an assistant reply appears automatically in `messages`
3. delivery still succeeds if Supabase is unavailable
4. repeated provider retries do not create uncontrolled duplicates
5. existing task/message traceability scripts continue to work on the stored data
