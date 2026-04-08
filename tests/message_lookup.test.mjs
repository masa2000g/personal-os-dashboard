import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const scriptUrl = new URL('../scripts/get_message_by_external_id.mjs', import.meta.url);
const packageJsonUrl = new URL('../package.json', import.meta.url);

test('message lookup script filters by external id and optional conversation scope', () => {
  const script = fs.readFileSync(scriptUrl, 'utf8');
  assert.match(script, /external_message_id/);
  assert.match(script, /conversations!inner/);
  assert.match(script, /conversations\.chat_id/);
  assert.match(script, /conversations\.channel/);
});

test('package exposes message lookup helper', () => {
  const pkg = JSON.parse(fs.readFileSync(packageJsonUrl, 'utf8'));
  assert.equal(pkg.scripts['message:get'], 'node --env-file=.env scripts/get_message_by_external_id.mjs');
});
