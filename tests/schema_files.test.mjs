import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('schema file exists and contains core tables', () => {
  const sql = fs.readFileSync(new URL('../scripts/personal_os_schema.sql', import.meta.url), 'utf8');
  assert.match(sql, /create table if not exists public\.entities/i);
  assert.match(sql, /create table if not exists public\.relations/i);
  assert.match(sql, /create table if not exists public\.sources/i);
  assert.match(sql, /create table if not exists public\.events/i);
});

test('architecture doc states supabase is canonical', () => {
  const doc = fs.readFileSync(new URL('../docs/personal-os-data-architecture.md', import.meta.url), 'utf8');
  assert.match(doc, /Supabase.*canonical/i);
  assert.match(doc, /Entity-Relation-Event/i);
});
