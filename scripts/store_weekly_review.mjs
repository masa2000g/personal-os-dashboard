import { createSupabase } from './supabase_client.mjs';

function daysAgoIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

async function buildReview(supabase, days) {
  const since = daysAgoIso(days);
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
  const dueSoon = openTasks.filter(t => t.due_at).sort((a, b) => new Date(a.due_at) - new Date(b.due_at)).slice(0, 5);

  const lines = [];
  lines.push('# Weekly Review');
  lines.push('');
  lines.push(`期間: 直近${days}日`);
  lines.push('');
  lines.push(`## Open Tasks (${openTasks.length})`);
  for (const task of openTasks.slice(0, 10)) lines.push(`- ${task.title}${task.due_at ? ` / due ${task.due_at}` : ''}${task.priority ? ` / p${task.priority}` : ''}`);
  lines.push('');
  lines.push('## Due Soon');
  for (const task of dueSoon) lines.push(`- ${task.title} / due ${task.due_at}`);
  lines.push('');
  lines.push(`## New Memories (${memoryRes.data.length})`);
  for (const mem of memoryRes.data.slice(0, 10)) lines.push(`- ${mem.title}: ${mem.summary}`);
  lines.push('');
  lines.push('## Recent Conversation Signals');
  for (const msg of msgRes.data.slice(0, 10).reverse()) lines.push(`- [${msg.role}] ${msg.sender_label ?? ''}: ${msg.body}`);

  return {
    body: lines.join('\n'),
    openTaskCount: openTasks.length,
    memoryCount: memoryRes.data.length,
    messageCount: msgRes.data.length
  };
}

async function main() {
  const days = Number(process.argv.find(a => a.startsWith('--days='))?.split('=')[1] ?? '7');
  const supabase = createSupabase();
  const review = await buildReview(supabase, days);

  const insert = await supabase
    .from('entities')
    .insert({
      entity_type: 'note',
      title: `Weekly Review ${new Date().toISOString().slice(0, 10)}`,
      summary: `Auto-generated weekly review for last ${days} days`,
      body: review.body,
      status: 'generated',
      source_of_truth: 'supabase',
      metadata: {
        kind: 'weekly_review',
        days,
        openTaskCount: review.openTaskCount,
        memoryCount: review.memoryCount,
        messageCount: review.messageCount
      }
    })
    .select('id,title,metadata')
    .single();

  if (insert.error) throw new Error(`review insert failed: ${insert.error.message}`);

  const event = await supabase
    .from('events')
    .insert({
      event_type: 'reviewed',
      entity_id: insert.data.id,
      payload: { kind: 'weekly_review', days }
    })
    .select('id')
    .single();

  if (event.error) throw new Error(`review event failed: ${event.error.message}`);

  console.log(JSON.stringify({ ok: true, review: insert.data, eventId: event.data.id }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
