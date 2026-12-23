/* ========================================================
   BOYFRIEND STUDIO JS - Real-Time Builder & Live Preview Sync
   ======================================================== */

let currentData = null;

// DOM Elements
const pinOverlay = document.getElementById('pinOverlay');
const pinInput = document.getElementById('pinInput');
const btnVerifyPin = document.getElementById('btnVerifyPin');
const pinError = document.getElementById('pinError');

const btnDeviceMobile = document.getElementById('btnDeviceMobile');
const btnDeviceDesktop = document.getElementById('btnDeviceDesktop');
const deviceFrame = document.getElementById('deviceFrame');
const previewDeviceLabel = document.getElementById('previewDeviceLabel');
const previewIframe = document.getElementById('previewIframe');
const btnReloadPreview = document.getElementById('btnReloadPreview');

const btnSaveAll = document.getElementById('btnSaveAll');
const btnSaveBottom = document.getElementById('btnSaveBottom');
const saveFeedback = document.getElementById('saveFeedback');
const syncStatusText = document.querySelector('#syncStatus .status-text');

let autoSaveTimer = null;

function setSyncStatus(text) {
  if (syncStatusText) syncStatusText.textContent = text;
}

function scheduleAutoSave() {
  if (!currentData) return;
  setSyncStatus('Belum tersimpan...');
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    saveAllData({ silent: true });
  }, 1200);
}

// Form inputs
const gfName = document.getElementById('gfName');
const gfNickname = document.getElementById('gfNickname');
const coverPhotoPreview = document.getElementById('coverPhotoPreview');
const coverPhotoInput = document.getElementById('coverPhotoInput');
const btnTriggerCoverPhoto = document.getElementById('btnTriggerCoverPhoto');
const musicTitle = document.getElementById('musicTitle');
const musicFileInput = document.getElementById('musicFileInput');
const btnTriggerMusic = document.getElementById('btnTriggerMusic');
const currentMusicLabel = document.getElementById('currentMusicLabel');
const initialVolume = document.getElementById('initialVolume');
const volValue = document.getElementById('volValue');

const ageInput = document.getElementById('ageInput');
const birthdateInput = document.getElementById('birthdateInput');

const letterTo = document.getElementById('letterTo');
const letterSender = document.getElementById('letterSender');
const letterSalutation = document.getElementById('letterSalutation');
const letterContent = document.getElementById('letterContent');
const letterCharCount = document.getElementById('letterCharCount');
const letterClosing = document.getElementById('letterClosing');
const letterSign = document.getElementById('letterSign');
const stampPhotoInput = document.getElementById('stampPhotoInput');
const stampPhotoPreview = document.getElementById('stampPhotoPreview');
const btnTriggerStampPhoto = document.getElementById('btnTriggerStampPhoto');
const couplePhotosContainer = document.getElementById('couplePhotosContainer');
const btnAddCouplePhoto = document.getElementById('btnAddCouplePhoto');

// Cropper Modal Elements
const cropperModal = document.getElementById('cropperModal');
const btnCloseCropper = document.getElementById('btnCloseCropper');
const btnCancelCrop = document.getElementById('btnCancelCrop');
const btnUseOriginalPhoto = document.getElementById('btnUseOriginalPhoto');
const btnApplyCrop = document.getElementById('btnApplyCrop');
const cropViewport = document.getElementById('cropViewport');
const cropCanvas = document.getElementById('cropCanvas');
const cropMaskOverlay = document.getElementById('cropMaskOverlay');
const cropZoomRange = document.getElementById('cropZoomRange');
const cropZoomLabel = document.getElementById('cropZoomLabel');
const btnShapeOval = document.getElementById('btnShapeOval');
const btnShapeSquare = document.getElementById('btnShapeSquare');
const btnRotateLeft = document.getElementById('btnRotateLeft');
const btnRotateRight = document.getElementById('btnRotateRight');
const btnResetCrop = document.getElementById('btnResetCrop');
const cropperTitle = document.getElementById('cropperTitle');
const cropShapeBadge = document.getElementById('cropShapeBadge');

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', async () => {
  setupAccordion();
  setupPreviewSlideTabs();
  setupDeviceSwitcher();
  setupLiveInputListeners();
  initCropper();
  await loadInitialData();
  setupIframeHandshake();
});

function focusPreviewSlide(slideIndex, openEnv = false) {
  if (!previewIframe || !previewIframe.contentWindow) return;
  previewIframe.contentWindow.postMessage({
    type: 'STUDIO_FOCUS_SLIDE',
    slideIndex: slideIndex,
    openEnvelope: openEnv
  }, '*');

  document.querySelectorAll('.preview-tab-btn').forEach(btn => {
    const s = parseInt(btn.dataset.slide);
    btn.classList.toggle('active', s === slideIndex);
  });
}

function setupPreviewSlideTabs() {
  document.querySelectorAll('.preview-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const slide = parseInt(btn.dataset.slide);
      const openEnv = btn.dataset.env === 'true';
      focusPreviewSlide(slide, openEnv);
    });
  });
}

// Setup accordions with smooth auto-scroll & auto preview navigation
function setupAccordion() {
  const container = document.querySelector('.form-scroll-container');
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const card = header.closest('.accordion-card');
      const willOpen = !card.classList.contains('open');

      card.classList.toggle('open');

      if (willOpen) {
        // Auto navigate live preview to match opened section!
        if (card.id === 'secGeneral') focusPreviewSlide(-1);
        else if (card.id === 'secSlide1') focusPreviewSlide(0);
        else if (card.id === 'secSlide2') focusPreviewSlide(1, true);

        if (container) {
          setTimeout(() => {
            const containerRect = container.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            const targetScrollTop = container.scrollTop + (cardRect.top - containerRect.top) - 16;
            container.scrollTo({
              top: Math.max(0, targetScrollTop),
              behavior: 'smooth'
            });
          }, 120);
        }
      }
    });
  });
}

// Setup device switcher (Mobile vs Desktop)
function setupDeviceSwitcher() {
  btnDeviceMobile.addEventListener('click', () => {
    btnDeviceMobile.classList.add('active');
    btnDeviceDesktop.classList.remove('active');
    deviceFrame.classList.remove('device-desktop');
    deviceFrame.classList.add('device-mobile');
    previewDeviceLabel.textContent = 'Mode HP (390 × 844 px)';
  });

  btnDeviceDesktop.addEventListener('click', () => {
    btnDeviceDesktop.classList.add('active');
    btnDeviceMobile.classList.remove('active');
    deviceFrame.classList.remove('device-mobile');
    deviceFrame.classList.add('device-desktop');
    previewDeviceLabel.textContent = 'Mode Desktop (Layar Lebar)';
  });

  btnReloadPreview.addEventListener('click', () => {
    previewIframe.src = previewIframe.src;
  });
}

// Load initial data from /api/data
async function loadInitialData() {
  try {
    const res = await fetch('/api/data', { cache: 'no-store' });
    const result = await res.json();
    if (result.success && result.data) {
      currentData = result.data;
      populateForm(currentData);
      if (result.source === 'local') {
        setSyncStatus('Mode Lokal Aktif');
      } else {
        setSyncStatus('Live Preview & Cloud Aktif');
      }
      // Wait for iframe to load, then send data
      previewIframe.addEventListener('load', () => {
        syncToPreview({ focusSlide: 1, openEnvelope: true });
      });
    }
  } catch (err) {
    console.error('Failed to load initial data:', err);
    setSyncStatus('Gagal terhubung ke server');
  }
}

// Populate form inputs with current database state
function populateForm(data) {
  if (!data) return;

  // General & Cover
  if (data.general) {
    gfName.value = data.general.girlfriendName || '';
    gfNickname.value = data.general.girlfriendNickname || '';
    musicTitle.value = data.general.musicTitle || '';
    if (data.general.coverPhoto) {
      coverPhotoPreview.src = data.general.coverPhoto;
    }
    if (data.general.initialVolume !== undefined) {
      initialVolume.value = data.general.initialVolume;
      volValue.textContent = Math.round(data.general.initialVolume * 100) + '%';
    }
    if (data.general.musicUrl) {
      currentMusicLabel.textContent = 'Lagu: ' + data.general.musicUrl.split('/').pop();
    }
  }

  // Slide 1
  if (data.slide1) {
    ageInput.value = data.slide1.age || 20;
    birthdateInput.value = data.slide1.birthdate || '2006-03-29';
  }

  // Slide 2: Amplop Surat Cinta & Album Polaroid
  if (data.slide2) {
    if (letterTo) letterTo.value = data.slide2.letterTo || data.general?.girlfriendName || 'Alyssa';
    if (letterSender) letterSender.value = data.slide2.letterSender || 'Pacarmu Tersayang';
    if (letterSalutation) letterSalutation.value = data.slide2.letterSalutation || data.slide2.letterTitle || 'My Love, Alyssa ♡';
    if (letterContent) letterContent.value = data.slide2.letterContent || '';
    if (letterCharCount) letterCharCount.textContent = (data.slide2.letterContent || '').length;
    if (letterClosing) letterClosing.value = data.slide2.letterClosing !== undefined ? data.slide2.letterClosing : 'Peluk hangat & penuh cinta,';
    if (letterSign) letterSign.value = data.slide2.letterSign || `—your boy, ${data.slide2.letterSender || 'Pacarmu Tersayang'}`;
    if (stampPhotoPreview) {
      stampPhotoPreview.src = data.slide2.stampPhoto || data.slide2.couplePhotos?.[1]?.url || '/assets/photos/couple-2.png';
    }
    renderCouplePhotos(data.slide2.couplePhotos || []);
  }
}

// Render dynamic couple photo polaroids
function renderCouplePhotos(photos) {
  couplePhotosContainer.innerHTML = '';
  photos.forEach((photo, idx) => {
    const item = document.createElement('div');
    item.className = 'couple-photo-item';
    const roleBadge = idx === 0 
      ? '<span style="font-size:0.68rem; background:#fce7f3; color:#db2777; font-weight:700; padding:2px 8px; border-radius:999px;">Foto #1 (Utama Amplop)</span>'
      : idx === 1
      ? '<span style="font-size:0.68rem; background:#ede9fe; color:#7c3aed; font-weight:700; padding:2px 8px; border-radius:999px;">Foto #2 (Perangko Surat)</span>'
      : `<span style="font-size:0.68rem; background:#f1f5f9; color:#64748b; font-weight:700; padding:2px 8px; border-radius:999px;">Foto #${idx + 1} (Album 3D)</span>`;

    item.innerHTML = `
      <img src="${photo.url}" alt="Photo ${idx + 1}" class="couple-photo-thumb" id="thumb-cp-${idx}">
      <div class="couple-photo-fields">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          ${roleBadge}
        </div>
        <input type="text" placeholder="Caption Foto (misal: Bunga lily & senyum favoritku 🌸)" value="${escapeAttr(photo.caption || '')}" data-idx="${idx}" data-field="caption" class="cp-input">
        <input type="text" placeholder="Sub-judul / Tanggal (misal: Our Sweetest Date ♡)" value="${escapeAttr(photo.sub || '')}" data-idx="${idx}" data-field="sub" class="cp-input">
        <div style="display:flex; gap:8px; align-items:center; margin-top:2px;">
          <button type="button" class="btn-upload-label secondary btn-trigger-cp-photo" data-idx="${idx}" style="padding: 4px 10px; font-size: 0.72rem; cursor:pointer;">
            📷 Ganti Foto
          </button>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/jpg,.jpg,.jpeg,.png,.webp" class="file-input-hidden cp-file-input" id="cp-file-input-${idx}" data-idx="${idx}">
        </div>
      </div>
      <button type="button" class="btn-delete-item" data-idx="${idx}" title="Hapus Foto">✕</button>
    `;
    couplePhotosContainer.appendChild(item);
  });

  // Attach button triggers to open hidden file input reliably
  document.querySelectorAll('.btn-trigger-cp-photo').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = e.currentTarget.dataset.idx;
      const fileInput = document.getElementById(`cp-file-input-${idx}`);
      if (fileInput) fileInput.click();
    });
  });

  // Attach listeners for photo inputs
  document.querySelectorAll('.cp-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if (currentData?.slide2?.couplePhotos?.[idx]) {
        currentData.slide2.couplePhotos[idx][field] = e.target.value;
        syncToPreview({ focusSlide: 1, openEnvelope: true });
        scheduleAutoSave();
      }
    });
  });

  // Attach photo file replacements with Cropper Modal (Square Polaroid)
  document.querySelectorAll('.cp-file-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      const idx = parseInt(e.target.dataset.idx);
      if (file) {
        openCropperModal({
          file: file,
          shape: 'square',
          title: 'Sesuaikan Foto Polaroid Berdua (Kotak)',
          onComplete: async (croppedBlob, directUrl) => {
            const uploadedUrl = directUrl || await uploadMediaBlob(croppedBlob, `couple-${Date.now()}.png`);
            if (uploadedUrl && currentData?.slide2?.couplePhotos?.[idx]) {
              currentData.slide2.couplePhotos[idx].url = uploadedUrl;
              const thumb = document.getElementById(`thumb-cp-${idx}`);
              if (thumb) thumb.src = uploadedUrl;
              syncToPreview({ focusSlide: 1, openEnvelope: true });
              await saveAllData({ silent: true });
            }
          }
        });
        input.value = '';
      }
    });
  });

  // Attach delete buttons
  document.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      if (currentData?.slide2?.couplePhotos) {
        currentData.slide2.couplePhotos.splice(idx, 1);
        renderCouplePhotos(currentData.slide2.couplePhotos);
        syncToPreview({ focusSlide: 1, openEnvelope: true });
        saveAllData({ silent: true });
      }
    });
  });
}

// Add new couple photo with cropper modal
const newCouplePhotoInput = document.createElement('input');
newCouplePhotoInput.type = 'file';
newCouplePhotoInput.accept = 'image/jpeg,image/png,image/webp,image/jpg,.jpg,.jpeg,.png,.webp';
newCouplePhotoInput.style.display = 'none';
document.body.appendChild(newCouplePhotoInput);

btnAddCouplePhoto.addEventListener('click', () => {
  newCouplePhotoInput.click();
});

newCouplePhotoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    openCropperModal({
      file: file,
      shape: 'square',
      title: 'Sesuaikan Foto Polaroid Baru (Kotak)',
      onComplete: async (croppedBlob, directUrl) => {
        const uploadedUrl = directUrl || await uploadMediaBlob(croppedBlob, `couple-${Date.now()}.png`);
        if (uploadedUrl) {
          if (!currentData.slide2.couplePhotos) currentData.slide2.couplePhotos = [];
          currentData.slide2.couplePhotos.push({
            id: 'cp-' + Date.now(),
            url: uploadedUrl,
            caption: 'Kenangan Manis Bersamamu 🌸',
            sub: 'Our Sweetest Date'
          });
          renderCouplePhotos(currentData.slide2.couplePhotos);
          syncToPreview({ focusSlide: 1, openEnvelope: true });
          await saveAllData({ silent: true });
        }
      }
    });
    newCouplePhotoInput.value = '';
  }
});

// Live Input Event Listeners
function setupLiveInputListeners() {
  // Wire explicit button triggers for file inputs
  if (btnTriggerCoverPhoto) {
    btnTriggerCoverPhoto.addEventListener('click', () => {
      coverPhotoInput.click();
    });
  }
  if (btnTriggerMusic) {
    btnTriggerMusic.addEventListener('click', () => {
      musicFileInput.click();
    });
  }
  if (btnTriggerStampPhoto) {
    btnTriggerStampPhoto.addEventListener('click', () => {
      stampPhotoInput.click();
    });
  }

  // General & Cover
  gfName.addEventListener('input', (e) => {
    if (!currentData) return;
    currentData.general.girlfriendName = e.target.value;
    syncToPreview({ focusSlide: -1 });
    scheduleAutoSave();
  });
  gfNickname.addEventListener('input', (e) => {
    if (!currentData) return;
    currentData.general.girlfriendNickname = e.target.value;
    syncToPreview({ focusSlide: -1 });
    scheduleAutoSave();
  });
  musicTitle.addEventListener('input', (e) => {
    if (!currentData) return;
    currentData.general.musicTitle = e.target.value;
    syncToPreview({ focusSlide: -1 });
    scheduleAutoSave();
  });
  initialVolume.addEventListener('input', (e) => {
    if (!currentData) return;
    const val = parseFloat(e.target.value);
    currentData.general.initialVolume = val;
    volValue.textContent = Math.round(val * 100) + '%';
    syncToPreview({ focusSlide: -1 });
    scheduleAutoSave();
  });

  // Cover photo input with Cropper Modal (Oval Cutout)
  coverPhotoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      openCropperModal({
        file: file,
        shape: 'oval',
        title: 'Sesuaikan Foto Bayi / Cover (Bentuk Oval)',
        onComplete: async (croppedBlob, directUrl) => {
          const uploadedUrl = directUrl || await uploadMediaBlob(croppedBlob, `cover-${Date.now()}.png`);
          if (uploadedUrl && currentData) {
            currentData.general.coverPhoto = uploadedUrl;
            currentData.slide1.photo = uploadedUrl;
            coverPhotoPreview.src = uploadedUrl;
            syncToPreview({ focusSlide: -1 });
            await saveAllData({ silent: true });
          }
        }
      });
      coverPhotoInput.value = '';
    }
  });

  // Music file input
  musicFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      const uploadedUrl = await uploadMediaFile(file);
      if (uploadedUrl && currentData) {
        currentData.general.musicUrl = uploadedUrl;
        currentMusicLabel.textContent = 'Lagu: ' + file.name;
        syncToPreview({ focusSlide: -1 });
        await saveAllData({ silent: true });
      }
    }
  });

  // Slide 1
  ageInput.addEventListener('input', (e) => {
    if (!currentData) return;
    currentData.slide1.age = parseInt(e.target.value) || 20;
    syncToPreview({ focusSlide: 0 });
    scheduleAutoSave();
  });
  birthdateInput.addEventListener('change', (e) => {
    if (!currentData) return;
    currentData.slide1.birthdate = e.target.value;
    syncToPreview({ focusSlide: 0 });
    scheduleAutoSave();
  });

  // Slide 2: Amplop Surat Cinta & Album Polaroid Listeners
  if (letterTo) {
    letterTo.addEventListener('input', (e) => {
      if (!currentData) return;
      if (!currentData.slide2) currentData.slide2 = {};
      currentData.slide2.letterTo = e.target.value;
      syncToPreview({ focusSlide: 1, openEnvelope: true });
      scheduleAutoSave();
    });
  }
  if (letterSender) {
    letterSender.addEventListener('input', (e) => {
      if (!currentData) return;
      if (!currentData.slide2) currentData.slide2 = {};
      currentData.slide2.letterSender = e.target.value;
      syncToPreview({ focusSlide: 1, openEnvelope: true });
      scheduleAutoSave();
    });
  }
  if (letterSalutation) {
    letterSalutation.addEventListener('input', (e) => {
      if (!currentData) return;
      if (!currentData.slide2) currentData.slide2 = {};
      currentData.slide2.letterSalutation = e.target.value;
      currentData.slide2.letterTitle = e.target.value; // maintain backwards compat
      syncToPreview({ focusSlide: 1, openEnvelope: true });
      scheduleAutoSave();
    });
  }
  if (letterContent) {
    letterContent.addEventListener('input', (e) => {
      if (!currentData) return;
      if (!currentData.slide2) currentData.slide2 = {};
      currentData.slide2.letterContent = e.target.value;
      if (letterCharCount) letterCharCount.textContent = e.target.value.length;
      syncToPreview({ focusSlide: 1, openEnvelope: true });
      scheduleAutoSave();
    });
  }
  if (letterClosing) {
    letterClosing.addEventListener('input', (e) => {
      if (!currentData) return;
      if (!currentData.slide2) currentData.slide2 = {};
      currentData.slide2.letterClosing = e.target.value;
      syncToPreview({ focusSlide: 1, openEnvelope: true });
      scheduleAutoSave();
    });
  }
  if (letterSign) {
    letterSign.addEventListener('input', (e) => {
      if (!currentData) return;
      if (!currentData.slide2) currentData.slide2 = {};
      currentData.slide2.letterSign = e.target.value;
      syncToPreview({ focusSlide: 1, openEnvelope: true });
      scheduleAutoSave();
    });
  }

  // Stamp photo uploader
  if (stampPhotoInput) {
    stampPhotoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        openCropperModal({
          file: file,
          shape: 'square',
          title: 'Sesuaikan Foto Perangko Surat (Pojok Kanan Atas)',
          onComplete: async (croppedBlob, directUrl) => {
            const uploadedUrl = directUrl || await uploadMediaBlob(croppedBlob, `stamp-${Date.now()}.png`);
            if (uploadedUrl && currentData) {
              if (!currentData.slide2) currentData.slide2 = {};
              currentData.slide2.stampPhoto = uploadedUrl;
              if (stampPhotoPreview) stampPhotoPreview.src = uploadedUrl;
              syncToPreview({ focusSlide: 1, openEnvelope: true });
              await saveAllData({ silent: true });
            }
          }
        });
        stampPhotoInput.value = '';
      }
    });
  }

  // Save Buttons
  btnSaveAll.addEventListener('click', () => saveAllData({ silent: false }));
  btnSaveBottom.addEventListener('click', () => saveAllData({ silent: false }));
}

// Media file upload helper
async function uploadMediaFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    const result = await res.json();
    if (result.success) {
      return result.url;
    } else {
      alert('Upload gagal: ' + result.message);
      return null;
    }
  } catch (err) {
    console.error('Upload error:', err);
    alert('Terjadi kesalahan saat mengunggah file.');
    return null;
  }
}

// Save all changes to server /api/data
async function saveAllData(options = {}) {
  const { silent = false } = options;
  if (!currentData) return;
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }

  setSyncStatus('Menyimpan...');
  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentData)
    });
    const result = await res.json();
    if (result.success) {
      if (result.cloudSynced === false) {
        setSyncStatus('Tersimpan lokal (Supabase offline)');
        showSaveSuccess('⚠️ Tersimpan di lokal, tapi gagal sync ke Supabase!', true);
      } else {
        setSyncStatus('Tersimpan ✓');
        if (!silent) showSaveSuccess('✅ Data berhasil disimpan secara permanen!', false);
      }
    } else {
      setSyncStatus('Gagal menyimpan');
      if (!silent) alert('Gagal menyimpan: ' + result.message);
    }
  } catch (err) {
    console.error('Save error:', err);
    setSyncStatus('Koneksi terputus');
    if (!silent) alert('Koneksi terputus saat menyimpan data.');
  }
}

function showSaveSuccess(msg = '✅ Data berhasil disimpan secara permanen!', isWarning = false) {
  if (saveFeedback) {
    saveFeedback.textContent = msg;
    saveFeedback.style.color = isWarning ? '#b45309' : '';
    saveFeedback.classList.remove('hidden');
    setTimeout(() => {
      saveFeedback.classList.add('hidden');
    }, 4500);
  }
  if (btnSaveAll) {
    const origHtml = btnSaveAll.dataset.origHtml || btnSaveAll.innerHTML;
    btnSaveAll.dataset.origHtml = origHtml;
    btnSaveAll.textContent = isWarning ? '⚠️ Tersimpan Lokal' : '✅ Tersimpan!';
    setTimeout(() => {
      btnSaveAll.innerHTML = origHtml;
    }, 2500);
  }
}

// Real-Time Sync to Iframe Live Preview via postMessage
function syncToPreview(options = {}) {
  if (!currentData || !previewIframe || !previewIframe.contentWindow) return;
  const msg = {
    type: 'STUDIO_REALTIME_SYNC',
    data: currentData
  };
  if (options.focusSlide !== undefined) {
    msg.focusSlide = options.focusSlide;
    // Highlight tab in studio preview bar
    document.querySelectorAll('.preview-tab-btn').forEach(btn => {
      const s = parseInt(btn.dataset.slide);
      btn.classList.toggle('active', s === options.focusSlide);
    });
  }
  if (options.openEnvelope !== undefined) {
    msg.openEnvelope = options.openEnvelope;
  }
  previewIframe.contentWindow.postMessage(msg, '*');
}

// Setup handshake so iframe can ask for latest data when it loads
function setupIframeHandshake() {
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'REQUEST_STUDIO_DATA') {
      syncToPreview({ focusSlide: 1, openEnvelope: true });
    }
  });
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function escapeAttr(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}


// Upload cropped Blob helper
async function uploadMediaBlob(blob, filename = 'cropped-photo.png') {
  const formData = new FormData();
  formData.append('file', blob, filename);
  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    const result = await res.json();
    if (result.success) {
      return result.url;
    } else {
      alert('Upload gagal: ' + result.message);
      return null;
    }
  } catch (err) {
    console.error('Upload error:', err);
    alert('Terjadi kesalahan saat mengunggah foto.');
    return null;
  }
}

// ==================== CROPPER ENGINE ====================
let cropperState = {
  img: null,
  rawFile: null,
  shape: 'oval', // 'oval' or 'square'
  scale: 1.0,
  baseScale: 1.0,
  panX: 0,
  panY: 0,
  rotation: 0,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  onComplete: null
};

// Dimensions for cutout in viewport
const CUTOUT_DIMS = {
  oval: { width: 220, height: 250 },
  square: { width: 240, height: 240 }
};

// High-res output dimensions
const OUTPUT_DIMS = {
  oval: { width: 600, height: 680 },
  square: { width: 600, height: 600 }
};

function initCropper() {
  if (!cropViewport || !cropCanvas) return;

  // Mouse drag support
  cropViewport.addEventListener('mousedown', (e) => {
    cropperState.isDragging = true;
    cropperState.dragStartX = e.clientX - cropperState.panX;
    cropperState.dragStartY = e.clientY - cropperState.panY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!cropperState.isDragging) return;
    cropperState.panX = e.clientX - cropperState.dragStartX;
    cropperState.panY = e.clientY - cropperState.dragStartY;
    drawCropper();
  });

  window.addEventListener('mouseup', () => {
    cropperState.isDragging = false;
  });

  // Touch support
  cropViewport.addEventListener('touchstart', (e) => {
    if (!e.touches.length) return;
    cropperState.isDragging = true;
    cropperState.dragStartX = e.touches[0].clientX - cropperState.panX;
    cropperState.dragStartY = e.touches[0].clientY - cropperState.panY;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!cropperState.isDragging || !e.touches.length) return;
    cropperState.panX = e.touches[0].clientX - cropperState.dragStartX;
    cropperState.panY = e.touches[0].clientY - cropperState.dragStartY;
    drawCropper();
  }, { passive: true });

  window.addEventListener('touchend', () => {
    cropperState.isDragging = false;
  });

  // Mouse wheel zoom
  cropViewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setCropperScale(cropperState.scale + delta);
  }, { passive: false });

  // Zoom slider
  if (cropZoomRange) {
    cropZoomRange.addEventListener('input', (e) => {
      setCropperScale(parseFloat(e.target.value));
    });
  }

  // Shape toggles
  if (btnShapeOval) btnShapeOval.addEventListener('click', () => setCropperShape('oval'));
  if (btnShapeSquare) btnShapeSquare.addEventListener('click', () => setCropperShape('square'));

  // Rotate buttons
  if (btnRotateLeft) {
    btnRotateLeft.addEventListener('click', () => {
      cropperState.rotation = (cropperState.rotation - 90 + 360) % 360;
      drawCropper();
    });
  }
  if (btnRotateRight) {
    btnRotateRight.addEventListener('click', () => {
      cropperState.rotation = (cropperState.rotation + 90) % 360;
      drawCropper();
    });
  }

  // Reset button
  if (btnResetCrop) btnResetCrop.addEventListener('click', resetCropperTransform);

  // Close / Cancel
  if (btnCloseCropper) btnCloseCropper.addEventListener('click', closeCropperModal);
  if (btnCancelCrop) btnCancelCrop.addEventListener('click', closeCropperModal);

  // Use original uncropped photo fallback
  if (btnUseOriginalPhoto) {
    btnUseOriginalPhoto.addEventListener('click', async () => {
      if (!cropperState.rawFile) {
        closeCropperModal();
        return;
      }
      btnUseOriginalPhoto.disabled = true;
      const originalText = btnUseOriginalPhoto.innerHTML;
      btnUseOriginalPhoto.innerHTML = '<span>⏳ Mengunggah...</span>';
      const uploadedUrl = await uploadMediaFile(cropperState.rawFile);
      btnUseOriginalPhoto.disabled = false;
      btnUseOriginalPhoto.innerHTML = originalText;
      const callback = cropperState.onComplete;
      closeCropperModal();
      if (callback && uploadedUrl) {
        callback(null, uploadedUrl);
      }
    });
  }

  // Apply button
  if (btnApplyCrop) btnApplyCrop.addEventListener('click', applyCropping);
}

function openCropperModal({ file, shape = 'oval', title = 'Sesuaikan & Potong Foto', onComplete }) {
  if (!file) return;
  cropperState.rawFile = file;

  // Deteksi format HEIC / HEIF (format default kamera iPhone)
  const ext = (file.name || '').split('.').pop()?.toLowerCase();
  if (ext === 'heic' || ext === 'heif' || file.type.includes('heic') || file.type.includes('heif')) {
    alert(
      '⚠️ Format foto .HEIC / .HEIF (dari kamera iPhone) tidak didukung langsung oleh browser web.\n\n' +
      '💡 Solusi Cepat:\n' +
      '1. Buka foto di HP / Laptop lalu ambil screenshot (akan tersimpan sebagai JPG/PNG).\n' +
      '2. Atau simpan / ekspor foto sebagai JPG / PNG terlebih dahulu.\n' +
      '3. Kemudian pilih kembali foto hasil screenshot/ekspor tersebut.'
    );
    return;
  }

  const reader = new FileReader();
  reader.onerror = () => {
    alert('❌ Gagal membaca file foto. Pastikan file tidak rusak dan coba lagi.');
  };
  reader.onload = (e) => {
    const img = new Image();
    img.onerror = () => {
      alert(
        '⚠️ Browser tidak dapat memproses format foto ini.\n\n' +
        'Silakan gunakan format gambar umum yang didukung:\n' +
        '• JPG / JPEG\n' +
        '• PNG\n' +
        '• WebP'
      );
    };
    img.onload = () => {
      cropperState.img = img;
      cropperState.onComplete = onComplete;
      if (cropperTitle) cropperTitle.textContent = title;
      setCropperShape(shape, false);
      resetCropperTransform();

      // Show modal
      cropperModal.classList.remove('hidden');

      // Adjust canvas resolution to match viewport container
      requestAnimationFrame(() => {
        const rect = cropViewport.getBoundingClientRect();
        cropCanvas.width = rect.width || 520;
        cropCanvas.height = rect.height || 330;
        calculateBaseScale();
        drawCropper();
      });
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function closeCropperModal() {
  cropperModal.classList.add('hidden');
  cropperState.img = null;
  cropperState.rawFile = null;
  cropperState.onComplete = null;
}

function setCropperShape(shape, redraw = true) {
  cropperState.shape = shape;
  if (shape === 'oval') {
    if (cropMaskOverlay) cropMaskOverlay.className = 'crop-mask-overlay shape-oval';
    if (btnShapeOval) btnShapeOval.classList.add('active');
    if (btnShapeSquare) btnShapeSquare.classList.remove('active');
    if (cropShapeBadge) cropShapeBadge.textContent = '✂️ Bentuk Oval (Cover & Slide 1)';
    if (cropperTitle) cropperTitle.textContent = 'Sesuaikan Foto (Bentuk Oval)';
  } else {
    if (cropMaskOverlay) cropMaskOverlay.className = 'crop-mask-overlay shape-square';
    if (btnShapeSquare) btnShapeSquare.classList.add('active');
    if (btnShapeOval) btnShapeOval.classList.remove('active');
    if (cropShapeBadge) cropShapeBadge.textContent = '✂️ Bentuk Polaroid (Foto Berdua)';
    if (cropperTitle) cropperTitle.textContent = 'Sesuaikan Foto (Bentuk Kotak Polaroid)';
  }
  calculateBaseScale();
  if (redraw) drawCropper();
}

function calculateBaseScale() {
  if (!cropperState.img) return;
  const target = CUTOUT_DIMS[cropperState.shape];
  const scaleX = target.width / cropperState.img.width;
  const scaleY = target.height / cropperState.img.height;
  cropperState.baseScale = Math.max(scaleX, scaleY) * 1.15;
}

function setCropperScale(val) {
  cropperState.scale = Math.min(3.0, Math.max(0.4, val));
  if (cropZoomRange) cropZoomRange.value = cropperState.scale;
  if (cropZoomLabel) cropZoomLabel.textContent = Math.round(cropperState.scale * 100) + '%';
  drawCropper();
}

function resetCropperTransform() {
  cropperState.scale = 1.0;
  cropperState.panX = 0;
  cropperState.panY = 0;
  cropperState.rotation = 0;
  if (cropZoomRange) cropZoomRange.value = 1.0;
  if (cropZoomLabel) cropZoomLabel.textContent = '100%';
  calculateBaseScale();
  drawCropper();
}

function drawCropper() {
  if (!cropperState.img || !cropCanvas) return;
  const ctx = cropCanvas.getContext('2d');
  const w = cropCanvas.width;
  const h = cropCanvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.save();

  // Move to center + user pan
  ctx.translate(w / 2 + cropperState.panX, h / 2 + cropperState.panY);
  ctx.rotate((cropperState.rotation * Math.PI) / 180);
  const totalScale = cropperState.scale * cropperState.baseScale;
  ctx.scale(totalScale, totalScale);

  ctx.drawImage(
    cropperState.img,
    -cropperState.img.width / 2,
    -cropperState.img.height / 2
  );

  ctx.restore();
}

function applyCropping() {
  if (!cropperState.img) return;

  const outDims = OUTPUT_DIMS[cropperState.shape];
  const cutoutDims = CUTOUT_DIMS[cropperState.shape];
  const outW = outDims.width;
  const outH = outDims.height;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');

  // If oval, apply smooth rounded clipping
  if (cropperState.shape === 'oval') {
    ctx.beginPath();
    ctx.ellipse(outW / 2, outH / 2, outW / 2 - 2, outH / 2 - 2, 0, 0, Math.PI * 2);
    ctx.clip();
  }

  // Ratio between export resolution and viewport cutout window
  const ratio = outW / cutoutDims.width;

  ctx.save();
  ctx.translate(outW / 2 + cropperState.panX * ratio, outH / 2 + cropperState.panY * ratio);
  ctx.rotate((cropperState.rotation * Math.PI) / 180);
  const totalScale = cropperState.scale * cropperState.baseScale * ratio;
  ctx.scale(totalScale, totalScale);

  ctx.drawImage(
    cropperState.img,
    -cropperState.img.width / 2,
    -cropperState.img.height / 2
  );
  ctx.restore();

  if (btnApplyCrop) {
    btnApplyCrop.disabled = true;
    btnApplyCrop.innerHTML = '<span>⏳ Memproses...</span>';
  }

  outCanvas.toBlob((blob) => {
    if (btnApplyCrop) {
      btnApplyCrop.disabled = false;
      btnApplyCrop.innerHTML = '<span>✨ Terapkan & Potong Presisi</span>';
    }
    const callback = cropperState.onComplete;
    closeCropperModal();
    if (callback && blob) {
      callback(blob);
    }
  }, 'image/png');
}
