import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const title = getArg('title');
  const body = getArg('body', '');
  const summary = getArg('summary', null);
  const sourceType = getArg('sourceType', 'manual');
  const sourceTitle = getArg('sourceTitle', title ?? 'capture');
  const sourceRef = getArg('sourceRef', null);

  if (!title) throw new Error('Missing --title');

  const supabase = createSupabase();

  const sourceInsert = await supabase
    .from('sources')
    .insert({
      source_type: sourceType,
      title: sourceTitle,
      external_id: sourceRef,
      uri: sourceRef,
      metadata: { kind: 'capture' }
    })
    .select('id')
    .single();

  if (sourceInsert.error) throw new Error(`source insert failed: ${sourceInsert.error.message}`);

  const entityInsert = await supabase
    .from('entities')
    .insert({
      entity_type: 'note',
      title,
      summary,
      body,
      status: 'captured',
      source_of_truth: 'supabase',
      source_ref: sourceRef,
      metadata: { capture: true, sourceType }
    })
    .select('id,title,status')
    .single();

  if (entityInsert.error) throw new Error(`entity insert failed: ${entityInsert.error.message}`);

  const eventInsert = await supabase
    .from('events')
    .insert({
      event_type: 'captured',
      entity_id: entityInsert.data.id,
      source_id: sourceInsert.data.id,
      source_ref: sourceRef,
      payload: { title, sourceType }
    })
    .select('id')
    .single();

  if (eventInsert.error) throw new Error(`event insert failed: ${eventInsert.error.message}`);

  console.log(JSON.stringify({
    ok: true,
    entity: entityInsert.data,
    sourceId: sourceInsert.data.id,
    eventId: eventInsert.data.id
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
