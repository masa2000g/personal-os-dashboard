import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const from = getArg('from');
  const to = getArg('to');
  const type = getArg('type');

  if (!from || !to || !type) throw new Error('Missing --from, --to, or --type');

  const supabase = createSupabase();

  const insert = await supabase
    .from('relations')
    .insert({
      from_entity_id: from,
      to_entity_id: to,
      relation_type: type,
      metadata: {}
    })
    .select('id,from_entity_id,to_entity_id,relation_type')
    .single();

  if (insert.error) throw new Error(`relation insert failed: ${insert.error.message}`);

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'linked',
      entity_id: from,
      payload: { to, relation_type: type }
    })
    .select('id')
    .single();

  if (event.error) throw new Error(`event insert failed: ${event.error.message}`);

  console.log(JSON.stringify({ ok: true, relation: insert.data, eventId: event.data.id }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
