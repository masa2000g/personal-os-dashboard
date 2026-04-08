import { createSupabase } from './supabase_client.mjs';

async function main() {
  const supabase = createSupabase();

  const checks = [];

  const entities = await supabase.from('entities').select('id', { count: 'exact', head: true });
  checks.push({ table: 'entities', ok: !entities.error, error: entities.error?.message ?? null, count: entities.count ?? null });

  const relations = await supabase.from('relations').select('id', { count: 'exact', head: true });
  checks.push({ table: 'relations', ok: !relations.error, error: relations.error?.message ?? null, count: relations.count ?? null });

  const sources = await supabase.from('sources').select('id', { count: 'exact', head: true });
  checks.push({ table: 'sources', ok: !sources.error, error: sources.error?.message ?? null, count: sources.count ?? null });

  const events = await supabase.from('events').select('id', { count: 'exact', head: true });
  checks.push({ table: 'events', ok: !events.error, error: events.error?.message ?? null, count: events.count ?? null });

  const failed = checks.filter(c => !c.ok);
  console.log(JSON.stringify({ ok: failed.length === 0, checks }, null, 2));
  if (failed.length > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
