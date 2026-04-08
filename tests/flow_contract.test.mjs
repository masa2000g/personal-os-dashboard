import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const runnerUrl = new URL('../scripts/run_mvp_flow.mjs', import.meta.url);
const messageScriptUrl = new URL('../scripts/create_task_from_message.mjs', import.meta.url);
const storeMessageUrl = new URL('../scripts/store_message.mjs', import.meta.url);
const dueTasksUrl = new URL('../scripts/list_due_tasks.mjs', import.meta.url);

test('mvp runner wires capture -> task -> due task flow', () => {
  const script = fs.readFileSync(runnerUrl, 'utf8');
  assert.match(script, /scripts\/add_capture\.mjs/);
  assert.match(script, /scripts\/create_task\.mjs/);
  assert.match(script, /scripts\/list_due_tasks\.mjs/);
  assert.match(script, /flow:\s*'capture -> direct task create -> due task retrieval'/);
});

test('message-derived task script preserves source linkage', () => {
  const script = fs.readFileSync(messageScriptUrl, 'utf8');
  assert.match(script, /relation_type: 'derived_from'/);
  assert.match(script, /sourceMessageId/);
});

test('message storage and due task scripts cover conversation and scheduling needs', () => {
  const storeMessage = fs.readFileSync(storeMessageUrl, 'utf8');
  const dueTasks = fs.readFileSync(dueTasksUrl, 'utf8');
  assert.match(storeMessage, /conversations/);
  assert.match(storeMessage, /messages/);
  assert.match(dueTasks, /entity_type', 'task'/);
  assert.match(dueTasks, /withinHours/);
});
