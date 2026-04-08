import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const externalMessageId = getArg('messageId');
  const chatId = getArg('chatId', null);
  const channel = getArg('channel', null);

  if (!externalMessageId) throw new Error('Missing --messageId');

  const supabase = createSupabase();
  let query = supabase
    .from('messages')
    .select('id,conversation_id,external_message_id,role,sender_label,body,happened_at,created_at')
    .eq('external_message_id', externalMessageId);

  if (chatId || channel) {
    query = supabase
      .from('messages')
      .select(`
        id,
        conversation_id,
        external_message_id,
        role,
        sender_label,
        body,
        happened_at,
        created_at,
        conversations!inner(id, channel, chat_id, title)
      `)
      .eq('external_message_id', externalMessageId);

    if (chatId) query = query.eq('conversations.chat_id', chatId);
    if (channel) query = query.eq('conversations.channel', channel);
  }

  const result = await query.order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (result.error) throw new Error(`message lookup failed: ${result.error.message}`);

  console.log(JSON.stringify({ ok: true, message: result.data ?? null }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
