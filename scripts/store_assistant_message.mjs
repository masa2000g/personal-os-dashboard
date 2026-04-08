import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function getConversation(supabase, channel, chatId) {
  const found = await supabase
    .from('conversations')
    .select('id')
    .eq('channel', channel)
    .eq('chat_id', chatId)
    .single();
  if (found.error) throw new Error(`conversation lookup failed: ${found.error.message}`);
  return found.data.id;
}

async function main() {
  const channel = getArg('channel');
  const chatId = getArg('chatId');
  const body = getArg('body');
  const messageId = getArg('messageId', null);
  const happenedAt = getArg('happenedAt', new Date().toISOString());
  const replyToMessageId = getArg('replyToMessageId', null);

  if (!channel || !chatId || !body) throw new Error('Missing --channel, --chatId, or --body');

  const supabase = createSupabase();
  const conversationId = await getConversation(supabase, channel, chatId);

  const insert = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      external_message_id: messageId,
      role: 'assistant',
      sender_label: 'Kaede',
      body,
      reply_to_message_id: replyToMessageId,
      happened_at: happenedAt,
      metadata: {}
    })
    .select('id,conversation_id,role,external_message_id')
    .single();

  if (insert.error) throw new Error(`assistant message insert failed: ${insert.error.message}`);

  console.log(JSON.stringify({ ok: true, message: insert.data }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
