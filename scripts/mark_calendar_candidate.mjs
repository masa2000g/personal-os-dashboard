import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const id = getArg('id');
  const startsAt = getArg('startsAt', null);
  const endsAt = getArg('endsAt', null);

  if (!id) throw new Error('Missing --id');

  const supabase = createSupabase();
  const current = await supabase.from('entities').select('metadata').eq('id', id).single();
  if (current.error) throw new Error(`entity lookup failed: ${current.error.message}`);

  const metadata = current.data?.metadata ?? {};
  metadata.calendar = {
    ...(metadata.calendar ?? {}),
    candidate: true,
    status: 'pending',
    startsAt,
    endsAt,
    calendarEventId: null,
    lastSyncedAt: new Date().toISOString()
  };

  const update = await supabase
    .from('entities')
    .update({ metadata })
    .eq('id', id)
    .select('id,metadata')
    .single();
  if (update.error) throw new Error(`entity update failed: ${update.error.message}`);

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'scheduled',
      entity_id: id,
      payload: { target: 'calendar_candidate', startsAt, endsAt }
    })
    .select('id')
    .single();
  if (event.error) throw new Error(`event insert failed: ${event.error.message}`);

  console.log(JSON.stringify({ ok: true, task: update.data, eventId: event.data.id }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
