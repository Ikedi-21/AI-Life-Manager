const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function run() {
  const { data: tasks, error: fetchErr } = await supabase.from('tasks').select('id').limit(1);
  if (fetchErr) {
    console.error('Fetch err:', fetchErr);
    return;
  }
  if (!tasks || tasks.length === 0) {
    console.log('No tasks to delete');
    return;
  }
  
  const { error } = await supabase
    .from('tasks')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', tasks[0].id);

  if (error) {
    console.log('UPDATE FAILED:');
    console.log('Message:', error.message);
    console.log('Details:', error.details);
    console.log('Hint:', error.hint);
    console.log('Code:', error.code);
  } else {
    console.log('UPDATE SUCCEEDED!');
  }
}

run();
