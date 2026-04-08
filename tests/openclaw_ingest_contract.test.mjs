import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const scriptUrl = new URL('../scripts/store_openclaw_message.mjs', import.meta.url);
const planUrl = new URL('../docs/openclaw-auto-ingest-plan.md', import.meta.url);

test('openclaw ingestion script supports normalized message contract', () => {
  const script = fs.readFileSync(scriptUrl, 'utf8');
  assert.match(script, /conversationMetadata/);
  assert.match(script, /messageMetadata/);
  assert.match(script, /replyToMessageId/);
  assert.match(script, /getOrCreateConversation/);
  assert.match(script, /from\('messages'\)/);
});

test('auto-ingest plan documents inbound and outbound wiring', () => {
  const doc = fs.readFileSync(planUrl, 'utf8');
  assert.match(doc, /Inbound path/);
  assert.match(doc, /Outbound path/);
  assert.match(doc, /best-effort/);
  assert.match(doc, /external_message_id/);
});
