import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const withinHours = Number(getArg('withinHours', '168'));
  const now = new Date();
  const until = new Date(now.getTime() + withinHours * 60 * 60 * 1000).toISOString();

  const supabase = createSupabase();
  const query = await supabase
    .from('entities')
    .select('id,title,status,due_at,priority,summary')
    .eq('entity_type', 'task')
    .in('status', ['open', 'todo', 'in_progress'])
    .not('due_at', 'is', null)
    .lte('due_at', until)
    .order('due_at', { ascending: true });

  if (query.error) throw new Error(`query failed: ${query.error.message}`);

  console.log(JSON.stringify({
    ok: true,
    withinHours,
    count: query.data.length,
    tasks: query.data
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
