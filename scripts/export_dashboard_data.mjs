import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const taskLimit = Number(getArg('taskLimit', '10'));
  const messageLimit = Number(getArg('messageLimit', '12'));
  const memoryLimit = Number(getArg('memoryLimit', '8'));
  const channel = getArg('channel', 'telegram');
  const chatId = getArg('chatId', 'telegram:8766042593');

  const supabase = createSupabase();

  const [tasksRes, memoryRes, conversationRes] = await Promise.all([
    supabase
      .from('entities')
      .select('id,title,summary,status,priority,due_at,created_at,metadata')
      .eq('entity_type', 'task')
      .in('status', ['open', 'todo', 'in_progress'])
      .order('due_at', { ascending: true, nullsFirst: false })
      .limit(taskLimit),
    supabase
      .from('entities')
      .select('id,title,summary,body,metadata,created_at')
      .eq('entity_type', 'memory')
      .order('created_at', { ascending: false })
      .limit(memoryLimit),
    supabase
      .from('conversations')
      .select('id,channel,chat_id,title,created_at')
      .eq('channel', channel)
      .eq('chat_id', chatId)
      .maybeSingle()
  ]);

  if (tasksRes.error) throw new Error(`task query failed: ${tasksRes.error.message}`);
  if (memoryRes.error) throw new Error(`memory query failed: ${memoryRes.error.message}`);
  if (conversationRes.error) throw new Error(`conversation query failed: ${conversationRes.error.message}`);

  let messages = [];
  if (conversationRes.data) {
    const messageRes = await supabase
      .from('messages')
      .select('id,external_message_id,role,sender_label,body,happened_at,reply_to_message_id,created_at')
      .eq('conversation_id', conversationRes.data.id)
      .order('happened_at', { ascending: false })
      .limit(messageLimit);

    if (messageRes.error) throw new Error(`message query failed: ${messageRes.error.message}`);
    messages = [...messageRes.data].reverse();
  }

  const result = {
    ok: true,
    generatedAt: new Date().toISOString(),
    attention: {
      openTasks: tasksRes.data,
      openTaskCount: tasksRes.data.length
    },
    conversation: {
      info: conversationRes.data,
      messages
    },
    memory: {
      items: memoryRes.data,
      count: memoryRes.data.length
    }
  };

  console.log(JSON.stringify(result, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
