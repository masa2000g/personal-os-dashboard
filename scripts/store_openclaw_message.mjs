import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function parseJsonArg(name, fallback = {}) {
  const raw = getArg(name, null);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON for --${name}: ${error.message}`);
  }
}

async function getOrCreateConversation(supabase, { channel, chatId, title, metadata }) {
  const found = await supabase
    .from('conversations')
    .select('id,channel,chat_id,title,metadata')
    .eq('channel', channel)
    .eq('chat_id', chatId)
    .maybeSingle();

  if (found.error) throw new Error(`conversation lookup failed: ${found.error.message}`);
  if (found.data) return found.data;

  const created = await supabase
    .from('conversations')
    .insert({ channel, chat_id: chatId, title, metadata })
    .select('id,channel,chat_id,title,metadata')
    .single();

  if (created.error) throw new Error(`conversation create failed: ${created.error.message}`);
  return created.data;
}

async function main() {
  const channel = getArg('channel');
  const chatId = getArg('chatId');
  const role = getArg('role');
  const body = getArg('body');
  const messageId = getArg('messageId', null);
  const senderLabel = getArg('senderLabel', null);
  const happenedAt = getArg('happenedAt', new Date().toISOString());
  const replyToMessageId = getArg('replyToMessageId', null);
  const title = getArg('title', null);
  const conversationMetadata = parseJsonArg('conversationMetadata', {});
  const messageMetadata = parseJsonArg('messageMetadata', {});

  if (!channel || !chatId || !role || !body) {
    throw new Error('Missing --channel, --chatId, --role, or --body');
  }

  const supabase = createSupabase();
  const conversation = await getOrCreateConversation(supabase, {
    channel,
    chatId,
    title,
    metadata: conversationMetadata
  });

  const insert = await supabase
    .from('messages')
    .insert({
      conversation_id: conversation.id,
      external_message_id: messageId,
      role,
      sender_label: senderLabel,
      body,
      reply_to_message_id: replyToMessageId,
      happened_at: happenedAt,
      metadata: messageMetadata
    })
    .select('id,conversation_id,role,external_message_id,sender_label,happened_at')
    .single();

  if (insert.error) throw new Error(`message insert failed: ${insert.error.message}`);

  console.log(JSON.stringify({ ok: true, conversation, message: insert.data }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
