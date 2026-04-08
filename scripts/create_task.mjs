import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const title = getArg('title');
  const summary = getArg('summary', null);
  const body = getArg('body', '');
  const dueAt = getArg('dueAt', null);
  const priority = getArg('priority', null);

  if (!title) throw new Error('Missing --title');

  const supabase = createSupabase();

  const insert = await supabase
    .from('entities')
    .insert({
      entity_type: 'task',
      title,
      summary,
      body,
      status: 'open',
      priority: priority ? Number(priority) : null,
      due_at: dueAt,
      source_of_truth: 'supabase',
      metadata: { kind: 'task' }
    })
    .select('id,title,status,due_at,priority')
    .single();

  if (insert.error) throw new Error(`task insert failed: ${insert.error.message}`);

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'created',
      entity_id: insert.data.id,
      payload: { entity_type: 'task' }
    })
    .select('id')
    .single();

  if (event.error) throw new Error(`event insert failed: ${event.error.message}`);

  console.log(JSON.stringify({ ok: true, task: insert.data, eventId: event.data.id }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
