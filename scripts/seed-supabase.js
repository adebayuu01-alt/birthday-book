require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { isSupabaseReady, seedFromLocalData } = require('../supabase');

async function main() {
  console.log('🚀 Checking Supabase connection...');

  if (!isSupabaseReady()) {
    console.error('❌ Supabase is not configured yet!');
    console.log('Pastikan file .env sudah diisi dengan SUPABASE_URL dan SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const dataFile = path.join(__dirname, '..', 'data', 'birthday-data.json');
  if (!fs.existsSync(dataFile)) {
    console.error('❌ File data/birthday-data.json tidak ditemukan.');
    process.exit(1);
  }

  const localData = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  console.log('📦 Membaca data lokal...');

  const success = await seedFromLocalData(localData);
  if (success) {
    console.log('🎉 Migrasi data lokal ke Supabase berhasil!');
  } else {
    console.error('⚠️ Terjadi kendala saat migrasi data.');
  }
}

main();
