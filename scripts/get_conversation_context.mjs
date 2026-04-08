import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const channel = getArg('channel');
  const chatId = getArg('chatId');
  const limit = Number(getArg('limit', '20'));

  if (!channel || !chatId) throw new Error('Missing --channel or --chatId');

  const supabase = createSupabase();
  const conv = await supabase
    .from('conversations')
    .select('id,channel,chat_id,title,created_at')
    .eq('channel', channel)
    .eq('chat_id', chatId)
    .maybeSingle();

  if (conv.error) throw new Error(`conversation lookup failed: ${conv.error.message}`);
  if (!conv.data) {
    console.log(JSON.stringify({ ok: true, conversation: null, messages: [] }, null, 2));
    return;
  }

  const msgs = await supabase
    .from('messages')
    .select('id,external_message_id,role,sender_label,body,happened_at,reply_to_message_id')
    .eq('conversation_id', conv.data.id)
    .order('happened_at', { ascending: false })
    .limit(limit);

  if (msgs.error) throw new Error(`message query failed: ${msgs.error.message}`);

  console.log(JSON.stringify({
    ok: true,
    conversation: conv.data,
    messages: msgs.data.reverse()
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
