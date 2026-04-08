import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const mvpDoc = new URL('../docs/personal-os-mvp.md', import.meta.url);
const tasklistDoc = new URL('../docs/personal-os-mvp-tasklist.md', import.meta.url);
const packageJsonUrl = new URL('../package.json', import.meta.url);

test('mvp doc describes the happy-path flow', () => {
  const doc = fs.readFileSync(mvpDoc, 'utf8');
  assert.match(doc, /capture an input/i);
  assert.match(doc, /create a task/i);
  assert.match(doc, /retrieve due tasks/i);
  assert.match(doc, /run_mvp_flow\.mjs/i);
});

test('task list tracks the MVP implementation work', () => {
  const doc = fs.readFileSync(tasklistDoc, 'utf8');
  assert.match(doc, /MVP scope/i);
  assert.match(doc, /capture -> task -> due list/i);
  assert.match(doc, /Commit the MVP changes/i);
});

test('package exposes an mvp runner script', () => {
  const pkg = JSON.parse(fs.readFileSync(packageJsonUrl, 'utf8'));
  assert.equal(pkg.scripts['mvp:run'], 'node --env-file=.env scripts/run_mvp_flow.mjs');
});
