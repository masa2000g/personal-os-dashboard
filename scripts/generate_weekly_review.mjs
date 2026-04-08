import { createSupabase } from './supabase_client.mjs';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function daysAgoIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

async function main() {
  const days = Number(getArg('days', '7'));
  const since = daysAgoIso(days);
  const supabase = createSupabase();

  const [tasksRes, memoryRes, msgRes] = await Promise.all([
    supabase
      .from('entities')
      .select('id,title,status,due_at,priority,summary,created_at')
      .eq('entity_type', 'task')
      .order('created_at', { ascending: false }),
    supabase
      .from('entities')
      .select('id,title,summary,metadata,created_at')
      .eq('entity_type', 'memory')
      .gte('created_at', since)
      .order('created_at', { ascending: false }),
    supabase
      .from('messages')
      .select('id,role,sender_label,body,happened_at')
      .gte('happened_at', since)
      .order('happened_at', { ascending: false })
      .limit(20)
  ]);

  if (tasksRes.error) throw new Error(`task query failed: ${tasksRes.error.message}`);
  if (memoryRes.error) throw new Error(`memory query failed: ${memoryRes.error.message}`);
  if (msgRes.error) throw new Error(`message query failed: ${msgRes.error.message}`);

  const openTasks = tasksRes.data.filter(t => ['open', 'todo', 'in_progress'].includes(t.status ?? ''));
  const dueSoon = openTasks
    .filter(t => t.due_at)
    .sort((a, b) => new Date(a.due_at) - new Date(b.due_at))
    .slice(0, 5);

  const reviewLines = [];
  reviewLines.push(`# Weekly Review`);
  reviewLines.push(``);
  reviewLines.push(`期間: 直近${days}日`);
  reviewLines.push(``);
  reviewLines.push(`## Open Tasks (${openTasks.length})`);
  for (const task of openTasks.slice(0, 10)) {
    reviewLines.push(`- ${task.title}${task.due_at ? ` / due ${task.due_at}` : ''}${task.priority ? ` / p${task.priority}` : ''}`);
  }
  reviewLines.push(``);
  reviewLines.push(`## Due Soon`);
  for (const task of dueSoon) {
    reviewLines.push(`- ${task.title} / due ${task.due_at}`);
  }
  reviewLines.push(``);
  reviewLines.push(`## New Memories (${memoryRes.data.length})`);
  for (const mem of memoryRes.data.slice(0, 10)) {
    reviewLines.push(`- ${mem.title}: ${mem.summary}`);
  }
  reviewLines.push(``);
  reviewLines.push(`## Recent Conversation Signals`);
  for (const msg of msgRes.data.slice(0, 10).reverse()) {
    reviewLines.push(`- [${msg.role}] ${msg.sender_label ?? ''}: ${msg.body}`);
  }

  const reviewBody = reviewLines.join('\n');
  console.log(JSON.stringify({
    ok: true,
    days,
    openTaskCount: openTasks.length,
    memoryCount: memoryRes.data.length,
    messageCount: msgRes.data.length,
    review: reviewBody
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
