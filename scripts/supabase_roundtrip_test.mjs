import { createSupabase } from './supabase_client.mjs';

async function main() {
  const supabase = createSupabase();
  const marker = `roundtrip-${Date.now()}`;

  const insert = await supabase
    .from('entities')
    .insert({
      entity_type: 'note',
      title: `Smoke Test ${marker}`,
      summary: 'Temporary roundtrip verification record',
      body: 'Created by automated smoke test',
      status: 'temp',
      source_of_truth: 'supabase',
      metadata: { marker, test: 'roundtrip' }
    })
    .select('id,title,metadata')
    .single();

  if (insert.error) {
    throw new Error(`insert failed: ${insert.error.message}`);
  }

  const insertedId = insert.data.id;

  const read = await supabase
    .from('entities')
    .select('id,title,metadata')
    .eq('id', insertedId)
    .single();

  if (read.error) {
    throw new Error(`read failed: ${read.error.message}`);
  }

  const remove = await supabase
    .from('entities')
    .delete()
    .eq('id', insertedId)
    .select('id')
    .single();

  if (remove.error) {
    throw new Error(`delete failed: ${remove.error.message}`);
  }

  console.log(JSON.stringify({
    ok: true,
    insertedId,
    title: read.data.title,
    marker: read.data.metadata?.marker ?? null,
    deletedId: remove.data.id
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
