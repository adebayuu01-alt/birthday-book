require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function test() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log('Testing with SUPABASE_URL:', url);

  // Test 1: with service role key
  console.log('\n--- Test 1: Service Role Key ---');
  const sbService = createClient(url, serviceKey);
  const res1 = await sbService.from('birthday_config').select('*');
  console.log('Service Key Result:', res1);

  // Test 2: with anon key
  console.log('\n--- Test 2: Anon Key ---');
  const sbAnon = createClient(url, anonKey);
  const res2 = await sbAnon.from('birthday_config').select('*');
  console.log('Anon Key Result:', res2);

  // Test 3: Storage bucket check
  console.log('\n--- Test 3: Storage Buckets ---');
  const buckets = await sbService.storage.listBuckets();
  console.log('Buckets:', buckets);
}

test();
