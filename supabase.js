const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

let supabase = null;

function isSupabaseReady() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY && !SUPABASE_URL.includes('your-project-id'));
}

if (isSupabaseReady()) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: false
      }
    });
    console.log('⚡ Supabase client connected successfully to:', SUPABASE_URL);
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
}

/**
 * Fetch full birthday ecosystem data from Supabase
 */
async function fetchBirthdayData() {
  if (!isSupabaseReady() || !supabase) return null;

  try {
    // 1. Fetch configuration
    const { data: configRow, error: configErr } = await supabase
      .from('birthday_config')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();

    if (configErr) {
      console.error('Supabase config fetch error:', configErr);
      return null;
    }

    if (!configRow) {
      return null;
    }

    return {
      general: configRow.general || {},
      slide1: configRow.slide1 || {},
      slide2: configRow.slide2 || {},
      adminPin: configRow.admin_pin || '1234'
    };
  } catch (err) {
    console.error('Error fetching data from Supabase:', err);
    return null;
  }
}

/**
 * Save configuration to Supabase
 */
async function upsertBirthdayConfig(config) {
  if (!isSupabaseReady() || !supabase) return false;

  try {
    const payload = {
      id: 'main',
      general: config.general || {},
      slide1: config.slide1 || {},
      slide2: config.slide2 || {},
      slide3: config.slide3 || {},
      admin_pin: config.adminPin || '1234',
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('birthday_config')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('Error upserting birthday_config in Supabase:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Supabase save error:', err);
    return false;
  }
}

/**
 * Upload file buffer directly to Supabase Storage bucket 'birthday-media'
 */
async function uploadMediaToStorage(fileBuffer, fileName, mimeType) {
  if (!isSupabaseReady() || !supabase) return null;

  try {
    const cleanPath = `uploads/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

    const { data, error } = await supabase.storage
      .from('birthday-media')
      .upload(cleanPath, fileBuffer, {
        contentType: mimeType,
        upsert: true
      });

    if (error) {
      console.error('Supabase Storage upload error:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('birthday-media')
      .getPublicUrl(cleanPath);

    return urlData?.publicUrl || null;
  } catch (err) {
    console.error('Storage upload exception:', err);
    return null;
  }
}

/**
 * Seed local JSON data to Supabase if Supabase tables are currently empty
 */
async function seedFromLocalData(localData) {
  if (!isSupabaseReady() || !supabase || !localData) return false;

  try {
    const { data: existingConfig } = await supabase
      .from('birthday_config')
      .select('id')
      .eq('id', 'main')
      .maybeSingle();

    if (!existingConfig) {
      console.log('🌱 Seeding local config to Supabase...');
      await upsertBirthdayConfig(localData);
    }

    console.log('✅ Supabase seed check complete.');
    return true;
  } catch (err) {
    console.error('Supabase seeding error:', err);
    return false;
  }
}

module.exports = {
  isSupabaseReady,
  fetchBirthdayData,
  upsertBirthdayConfig,
  uploadMediaToStorage,
  seedFromLocalData
};
