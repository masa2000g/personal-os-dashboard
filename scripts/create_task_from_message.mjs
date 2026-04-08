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
  const summary = getArg('summary', null);
  const body = getArg('body', '');
  const dueAt = getArg('dueAt', null);
  const priority = getArg('priority', null);
  const messageId = getArg('messageId');

  if (!title || !messageId) throw new Error('Missing --title or --messageId');

  const supabase = createSupabase();
  const sourceEntityId = await resolveMessageEntity(supabase, messageId);

  const taskInsert = await supabase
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
      metadata: { kind: 'task', sourceMessageId: messageId }
    })
    .select('id,title,status,due_at,priority,metadata')
    .single();

  if (taskInsert.error) throw new Error(`task insert failed: ${taskInsert.error.message}`);

  const relation = await supabase
    .from('relations')
    .insert({
      from_entity_id: taskInsert.data.id,
      to_entity_id: sourceEntityId,
      relation_type: 'derived_from',
      metadata: { via: 'create_task_from_message' }
    })
    .select('id')
    .single();

  if (relation.error) throw new Error(`relation insert failed: ${relation.error.message}`);

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'created',
      entity_id: taskInsert.data.id,
      payload: { entity_type: 'task', messageId, sourceEntityId }
    })
    .select('id')
    .single();

  if (event.error) throw new Error(`event insert failed: ${event.error.message}`);

  console.log(JSON.stringify({
    ok: true,
    task: taskInsert.data,
    sourceEntityId,
    relationId: relation.data.id,
    eventId: event.data.id
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
