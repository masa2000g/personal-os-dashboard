import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const exportScriptUrl = new URL('../scripts/export_dashboard_data.mjs', import.meta.url);
const htmlUrl = new URL('../personal-os-dashboard.html', import.meta.url);
const planUrl = new URL('../docs/personal-os-ui-plan.md', import.meta.url);

test('dashboard export script includes attention, conversation, and memory sections', () => {
  const script = fs.readFileSync(exportScriptUrl, 'utf8');
  assert.match(script, /attention/);
  assert.match(script, /conversation/);
  assert.match(script, /memory/);
  assert.match(script, /openTasks/);
  assert.match(script, /messages/);
});

test('dashboard html contains the three primary panels', () => {
  const html = fs.readFileSync(htmlUrl, 'utf8');
  assert.match(html, /Attention/);
  assert.match(html, /Conversation/);
  assert.match(html, /Memory/);
  assert.match(html, /renderDashboard/);
});

test('ui plan emphasizes read-only first and daily orientation', () => {
  const doc = fs.readFileSync(planUrl, 'utf8');
  assert.match(doc, /read-only first/i);
  assert.match(doc, /daily orientation/i);
  assert.match(doc, /recent messages from the main conversation/i);
});
