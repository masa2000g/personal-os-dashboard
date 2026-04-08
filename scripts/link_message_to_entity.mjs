import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function resolveMessageEntity(supabase, messageId) {
  const msg = await supabase
    .from('messages')
    .select('id,external_message_id,body,conversation_id')
    .eq('id', messageId)
    .maybeSingle();

  if (msg.error) throw new Error(`message lookup failed: ${msg.error.message}`);
  if (!msg.data) throw new Error('message not found');

  const title = `message:${msg.data.external_message_id ?? msg.data.id}`;
  const existing = await supabase
    .from('entities')
    .select('id,title,metadata')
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
  const messageId = getArg('messageId');
  const entityId = getArg('entityId');
  const relationType = getArg('type', 'derived_from');

  if (!messageId || !entityId) throw new Error('Missing --messageId or --entityId');

  const supabase = createSupabase();
  const sourceEntityId = await resolveMessageEntity(supabase, messageId);

  const relation = await supabase
    .from('relations')
    .insert({
      from_entity_id: entityId,
      to_entity_id: sourceEntityId,
      relation_type: relationType,
      metadata: { via: 'message-link' }
    })
    .select('id,from_entity_id,to_entity_id,relation_type')
    .single();

  if (relation.error) throw new Error(`relation insert failed: ${relation.error.message}`);

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'linked',
      entity_id: entityId,
      payload: { messageId, sourceEntityId, relationType }
    })
    .select('id')
    .single();

  if (event.error) throw new Error(`event insert failed: ${event.error.message}`);

  console.log(JSON.stringify({
    ok: true,
    sourceEntityId,
    relation: relation.data,
    eventId: event.data.id
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
