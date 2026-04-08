import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function resolveSourceEntityId(supabase, entityId, messageId) {
  if (entityId) return entityId;
  if (!messageId) return null;

  const msg = await supabase
    .from('messages')
    .select('id,external_message_id,body,conversation_id')
    .eq('id', messageId)
    .single();
  if (msg.error) throw new Error(`message lookup failed: ${msg.error.message}`);

  const title = `message:${msg.data.external_message_id ?? msg.data.id}`;
  const existing = await supabase
    .from('entities')
    .select('id')
    .eq('entity_type', 'note')
    .eq('title', title)
    .maybeSingle();
  if (existing.error) throw new Error(`message entity lookup failed: ${existing.error.message}`);
  if (existing.data) return existing.data.id;

  const created = await supabase
    .from('entities')
    .insert({
      entity_type: 'note',
      title,
      summary: 'Message source entity',
      body: msg.data.body,
      status: 'recorded',
      source_of_truth: 'supabase',
      source_ref: msg.data.external_message_id,
      metadata: {
        kind: 'message',
        messageId: msg.data.id,
        externalMessageId: msg.data.external_message_id,
        conversationId: msg.data.conversation_id
      }
    })
    .select('id')
    .single();
  if (created.error) throw new Error(`message entity create failed: ${created.error.message}`);
  return created.data.id;
}

async function main() {
  const title = getArg('title');
  const summary = getArg('summary');
  const body = getArg('body', '');
  const memoryType = getArg('memoryType', 'long_term');
  const sourceEntityIdArg = getArg('sourceEntityId', null);
  const sourceMessageId = getArg('sourceMessageId', null);

  if (!title || !summary) throw new Error('Missing --title or --summary');

  const supabase = createSupabase();
  const sourceEntityId = await resolveSourceEntityId(supabase, sourceEntityIdArg, sourceMessageId);

  const insert = await supabase
    .from('entities')
    .insert({
      entity_type: 'memory',
      title,
      summary,
      body,
      status: 'active',
      source_of_truth: 'supabase',
      metadata: { kind: 'memory', memoryType, sourceMessageId }
    })
    .select('id,title,summary,metadata')
    .single();

  if (insert.error) throw new Error(`memory insert failed: ${insert.error.message}`);

  let relationId = null;
  if (sourceEntityId) {
    const relation = await supabase
      .from('relations')
      .insert({
        from_entity_id: insert.data.id,
        to_entity_id: sourceEntityId,
        relation_type: 'derived_from',
        metadata: { via: 'promote_memory' }
      })
      .select('id')
      .single();
    if (relation.error) throw new Error(`relation insert failed: ${relation.error.message}`);
    relationId = relation.data.id;
  }

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'promoted',
      entity_id: insert.data.id,
      payload: { entity_type: 'memory', memoryType, sourceEntityId }
    })
    .select('id')
    .single();

  if (event.error) throw new Error(`event insert failed: ${event.error.message}`);

  console.log(JSON.stringify({ ok: true, memory: insert.data, sourceEntityId, relationId, eventId: event.data.id }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
