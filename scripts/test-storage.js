require('dotenv').config();
const { uploadMediaToStorage, isSupabaseReady } = require('../supabase');

async function testStorage() {
  console.log('isSupabaseReady:', isSupabaseReady());
  const dummyBuffer = Buffer.from('fake image content');
  const res = await uploadMediaToStorage(dummyBuffer, 'test.png', 'image/png');
  console.log('Upload Result:', res);
}

testStorage();
