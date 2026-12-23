require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const supabase = require('./supabase');

const app = express();
const PORT = process.env.PORT || 8765;
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_FILE = path.join(__dirname, 'data', 'birthday-data.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!IS_VERCEL && !fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage: memory on Vercel (read-only FS), disk locally
const storage = IS_VERCEL
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: function (req, file, cb) {
        cb(null, UPLOADS_DIR);
      },
      filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
        cb(null, 'upload-' + uniqueSuffix + ext);
      }
    });
const upload = multer({
  storage: storage,
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file delivery (used when running locally; Vercel CDN serves public/ directly)
app.use(express.static(path.join(__dirname, 'public')));
if (!IS_VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// Helper: read & write JSON database (local cache & backup)
function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading data file:', err);
    return {};
  }
}

function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error writing data file:', err);
    return false;
  }
}

// ==================== ROUTES: PAGES ====================
// App 1: Birthday Book for Girlfriend
app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// App 2: Boyfriend Studio & Live Preview
app.get('/studio', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'public', 'studio.html'));
});

// ==================== ROUTES: API ====================
// Get all data (Supabase first, fallback to local JSON)
app.get('/api/data', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    if (supabase.isSupabaseReady()) {
      const sbData = await supabase.fetchBirthdayData();
      if (sbData) {
        return res.json({ success: true, data: sbData, source: 'supabase' });
      }
    }
  } catch (err) {
    console.error('Supabase fetch failed, falling back to local JSON:', err);
  }
  const data = readData();
  res.json({ success: true, data, source: 'local' });
});

// Update configuration from Studio
app.post('/api/data', async (req, res) => {
  let current = readData();
  if (IS_VERCEL && supabase.isSupabaseReady()) {
    const sbData = await supabase.fetchBirthdayData();
    if (sbData) current = sbData;
  }

  const updated = {
    general: req.body.general || current.general,
    slide1: req.body.slide1 || current.slide1,
    slide2: req.body.slide2 || current.slide2,
    adminPin: req.body.adminPin || current.adminPin
  };

  // Write local backup when running locally
  if (!IS_VERCEL) {
    const localSaved = writeData(updated);
    if (!localSaved) {
      return res.status(500).json({
        success: false,
        message: 'Gagal menulis data ke file lokal data/birthday-data.json.'
      });
    }
  }

  // Sync to Supabase if configured
  let cloudSynced = null;
  if (supabase.isSupabaseReady()) {
    try {
      cloudSynced = await supabase.upsertBirthdayConfig(updated);
    } catch (err) {
      console.error('Supabase config sync error:', err);
      cloudSynced = false;
    }
  }

  if (IS_VERCEL && cloudSynced !== true) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menyimpan ke Supabase. Pastikan environment variables Supabase sudah diset di Vercel dan project aktif.'
    });
  }

  const warning = cloudSynced === false
    ? 'Data tersimpan di lokal, tetapi gagal sinkronisasi ke Supabase (cek URL/status project Supabase di .env).'
    : null;

  res.json({
    success: true,
    message: warning || 'Data berhasil disimpan!',
    cloudSynced,
    warning,
    data: updated
  });
});

// File upload endpoint (photos/audio)
app.post('/api/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah.' });
  }

  let finalUrl = IS_VERCEL ? null : '/uploads/' + req.file.filename;
  let storage = 'local';

  // Try uploading to Supabase Storage if configured
  if (supabase.isSupabaseReady()) {
    try {
      const fileBuffer = req.file.buffer || fs.readFileSync(req.file.path);
      const storageUrl = await supabase.uploadMediaToStorage(fileBuffer, req.file.originalname, req.file.mimetype);
      if (storageUrl) {
        finalUrl = storageUrl;
        storage = 'supabase';
      }
    } catch (err) {
      console.error('Supabase storage upload failed:', err);
    }
  }

  if (!finalUrl) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengunggah file ke Supabase Storage.'
    });
  }

  res.json({
    success: true,
    url: finalUrl,
    storage,
    filename: req.file.filename || req.file.originalname,
    originalName: req.file.originalname,
    size: req.file.size
  });
});

// Verify PIN
app.post('/api/verify-pin', async (req, res) => {
  const { pin } = req.body;
  let current = readData();
  if (supabase.isSupabaseReady()) {
    const sbData = await supabase.fetchBirthdayData();
    if (sbData) current = sbData;
  }
  const correctPin = current.adminPin || '1234';
  if (pin === correctPin) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, message: 'PIN salah!' });
  }
});

// Start listening only when run directly (not inside Vercel serverless runtime)
if (!IS_VERCEL && require.main === module) {
  app.listen(PORT, '0.0.0.0', async () => {
    console.log(`🌸 Birthday Book Ecosystem running at http://localhost:${PORT}`);
    console.log(`   - App 1 (Girlfriend Book):   http://localhost:${PORT}/`);
    console.log(`   - App 2 (Boyfriend Studio):  http://localhost:${PORT}/studio`);
    if (supabase.isSupabaseReady()) {
      console.log(`   - Storage & Database:        ⚡ Supabase Connected`);
      const initialData = readData();
      await supabase.seedFromLocalData(initialData);
    } else {
      console.log(`   - Storage & Database:        📁 Local JSON mode (Configure .env for Supabase)`);
    }
  });
}

module.exports = app;
