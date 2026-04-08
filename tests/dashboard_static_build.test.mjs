import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const buildScriptUrl = new URL('../scripts/build_dashboard_static.mjs', import.meta.url);
const workflowUrl = new URL('../.github/workflows/deploy-dashboard.yml', import.meta.url);
const htmlUrl = new URL('../personal-os-dashboard.html', import.meta.url);

test('static build script writes index.html and dashboard-data.json', () => {
  const script = fs.readFileSync(buildScriptUrl, 'utf8');
  assert.match(script, /dashboard-data\.json/);
  assert.match(script, /index\.html/);
  assert.match(script, /scripts\/export_dashboard_data\.mjs/);
  assert.match(script, /dist/);
});

test('dashboard html fetches dashboard-data.json', () => {
  const html = fs.readFileSync(htmlUrl, 'utf8');
  assert.match(html, /fetch\('\.\/dashboard-data\.json'/);
  assert.match(html, /sampleData/);
});

test('github actions workflow deploys pages on schedule', () => {
  const workflow = fs.readFileSync(workflowUrl, 'utf8');
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /deploy-pages@v4/);
  assert.match(workflow, /dashboard:build-static/);
  assert.match(workflow, /SUPABASE_URL/);
  assert.match(workflow, /SUPABASE_KEY/);
});
