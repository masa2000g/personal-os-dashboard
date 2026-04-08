import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const specUrl = new URL('../docs/openclaw-runtime-integration-spec.md', import.meta.url);

test('runtime integration spec covers inbound, outbound, failure isolation, and idempotency', () => {
  const doc = fs.readFileSync(specUrl, 'utf8');
  assert.match(doc, /Inbound ingestion/);
  assert.match(doc, /Outbound ingestion/);
  assert.match(doc, /Failure isolation/);
  assert.match(doc, /Idempotency/);
  assert.match(doc, /Acceptance criteria/);
});
