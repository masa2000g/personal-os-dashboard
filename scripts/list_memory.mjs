import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const limit = Number(getArg('limit', '20'));
  const supabase = createSupabase();

  const query = await supabase
    .from('entities')
    .select('id,title,summary,metadata,created_at')
    .eq('entity_type', 'memory')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (query.error) throw new Error(`memory query failed: ${query.error.message}`);

  console.log(JSON.stringify({ ok: true, count: query.data.length, memories: query.data }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
