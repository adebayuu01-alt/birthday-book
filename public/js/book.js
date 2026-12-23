/**
 * ============================================================================
 * 🌸 PINK LILY COQUETTE BIRTHDAY BOOK — INTERACTIVE ENGINE 🌸
 * ============================================================================
 */

(function () {
  "use strict";

  const CFG = window.BIRTHDAY_CONFIG || {};

  let liveData = null;

  const MONTH_NAMES = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ];

  // App State
  let currentSlide = 0;
  const totalSlides = 2;
  let activePolaroid = 0;
  let isBookOpening = false;

  // --------------------------------------------------------------------------
  // 1. DYNAMIC DATA HYDRATION & REAL-TIME STUDIO SYNC
  // --------------------------------------------------------------------------
  function applyDynamicData(data) {
    if (!data) return;
    liveData = data;

    const gfName = data.general?.girlfriendName || CFG.girlfriendName || "Alyssa";
    const gfNick = data.general?.girlfriendNickname || CFG.nickname || "Cantikku";
    document.title = `Happy Birthday ${gfName} 🌸🎀`;

    // Cover
    if (data.general?.coverPhoto) {
      setImgSrc("cover-peek-photo", data.general.coverPhoto);
    }
    if (data.slide1?.photo) {
      setImgSrc("age-small-photo", data.slide1.photo);
    }

    // Slide 1: Age & Calendar Spread
    const ageNum = data.slide1?.age ?? CFG.age ?? 20;
    const ageStr = String(ageNum).padStart(2, "0");
    const leftDigits = ageStr.slice(0, Math.ceil(ageStr.length / 2));
    const rightDigits = ageStr.slice(Math.ceil(ageStr.length / 2));
    setText("age-digit-left", leftDigits);
    setText("age-digit-right", rightDigits);

    if (data.slide1?.birthdate) {
      const parts = data.slide1.birthdate.split("-");
      if (parts.length === 3) {
        setText("birth-date-display", `${parts[2]} · ${parts[1]} · ${parts[0]}`);
      }
      renderBirthdayCalendar(data.slide1.birthdate);
    }

    // Slide 2: Boyfriend's Wish & Polaroids (Amplop Surat Cinta & Album Polaroid)
    if (data.slide2) {
      const gfTo = (data.slide2.letterTo || data.general?.girlfriendNickname || data.general?.girlfriendName || CFG.girlfriendName || "Alyssa").trim();
      const sender = (data.slide2.letterSender || data.general?.senderName || CFG.senderName || "Pacarmu Tersayang").trim();
      const salutation = (data.slide2.letterSalutation || data.slide2.letterTitle || `My Love, ${gfTo} ♡`).trim();
      const closing = data.slide2.letterClosing !== undefined ? data.slide2.letterClosing : "Peluk hangat & penuh cinta,";
      const senderFormatted = data.slide2.letterSign || `—your boy, ${sender}`;

      setText("ll-to-name", gfTo);
      setText("ll-from-name", sender);
      setText("ll-salutation-text", salutation);
      setText("modal-ll-to-name", gfTo);
      setText("modal-ll-from-name", sender);
      setText("modal-ll-salutation-text", salutation);

      setText("wish-closing", closing);
      setText("modal-wish-closing", closing);
      setText("wish-sender", senderFormatted);
      setText("modal-wish-sender", senderFormatted);

      const pWrap = document.getElementById("wish-paragraphs");
      const modalPWrap = document.getElementById("modal-wish-paragraphs");
      const paras = data.slide2.letterContent
        ? data.slide2.letterContent.split(/\n\n|\n/).filter(p => p.trim())
        : [];
      if (data.slide2.letterContent) {
        if (pWrap) {
          pWrap.innerHTML = "";
          paras.forEach((para) => {
            const p = document.createElement("p");
            p.textContent = para;
            pWrap.appendChild(p);
          });
        }
        if (modalPWrap) {
          modalPWrap.innerHTML = "";
          paras.forEach((para) => {
            const p = document.createElement("p");
            p.textContent = para;
            modalPWrap.appendChild(p);
          });
        }
      }
      const nextLetterData = {
        salutation,
        paragraphs: paras.length
          ? paras
          : Array.from(modalPWrap?.querySelectorAll("p") || []).map(p => p.textContent || ""),
        closing,
        sender: senderFormatted
      };
      const prevLetterKey = letterModalFullData ? JSON.stringify(letterModalFullData) : null;
      const nextLetterKey = JSON.stringify(nextLetterData);
      letterModalFullData = nextLetterData;
      const letterModalEl = document.getElementById("letter-focus-modal");
      if (letterModalEl && !letterModalEl.classList.contains("is-hidden") && prevLetterKey !== nextLetterKey) {
        finishLetterTyping();
      }

      // Couple photo for Left Card and mini stamps
      const couplePhotos = Array.isArray(data.slide2.couplePhotos) ? data.slide2.couplePhotos : [];
      if (couplePhotos.length) {
        currentCouplePhotos = couplePhotos;
      }
      if (couplePhotos[0]?.url) {
        setImgSrc("v-couple-photo-main", couplePhotos[0].url);
        setText("v-photo-caption", couplePhotos[0].caption || "Bunga lily & senyum favoritku 🌸");
        setText("v-photo-sub", couplePhotos[0].sub || "Our Sweetest Date ♡");
      }
      const stampPhotoUrl = data.slide2?.stampPhoto || couplePhotos[1]?.url || couplePhotos[0]?.url;
      if (stampPhotoUrl) {
        setImgSrc("ll-stamp-img-1", stampPhotoUrl);
        setImgSrc("modal-ll-stamp-img", stampPhotoUrl);
      }

      // Live update 3D polaroid stack if modal is currently open in live preview
      const polaroidModal = document.getElementById("polaroid-gallery-modal");
      if (polaroidModal && !polaroidModal.classList.contains("is-hidden")) {
        renderPolaroidStackCards({ entrancePop: false });
      }
    }

    // Audio & Volume
    if (data.general?.musicUrl) {
      const domAudio = htmlAudioEl || document.getElementById("bgm-audio");
      if (domAudio && domAudio.getAttribute("src") !== data.general.musicUrl) {
        domAudio.src = data.general.musicUrl;
        domAudio.load();
      }
    }
    if (data.general?.initialVolume !== undefined) {
      currentVolume = Math.min(100, Math.max(0, Math.round(data.general.initialVolume * 100)));
      if (bgmGainNode && audioCtx) {
        bgmGainNode.gain.setValueAtTime(currentVolume / 100, audioCtx.currentTime);
      } else if (htmlAudioEl) {
        htmlAudioEl.volume = currentVolume / 100;
      }
      updateMusicButtonUI();
    }
  }

  async function fetchServerData() {
    try {
      const res = await fetch("/api/data", { cache: "no-store" });
      const json = await res.json();
      if (json.success && json.data) {
        applyDynamicData(json.data);
        return;
      }
    } catch (err) {
      console.log("Using default fallback config:", err);
    }
    hydrateFromConfig();
  }
  function hydrateFromConfig() {
    document.title = `Happy Birthday ${CFG.girlfriendName || "My Love"} 🌸🎀`;

    const cover = CFG.cover || {};

    setImgSrc("cover-peek-photo", cover.peekPhoto);
    setText("cover-peek-quote", cover.peekQuote || "when i love the prettiest girl ♡");
    setText("cover-hint-text", cover.hintText || "Klik pita satin untuk membuka buku ✨");

    // Slide 1: Age & Calendar Spread
    const ageStr = String(CFG.age ?? 20).padStart(2, "0");
    const leftDigits = ageStr.slice(0, Math.ceil(ageStr.length / 2));
    const rightDigits = ageStr.slice(Math.ceil(ageStr.length / 2));
    setText("age-digit-left", leftDigits);
    setText("age-digit-right", rightDigits);
    setText("age-suffix", CFG.ageSuffix || "th");
    setText("birth-date-display", CFG.birthDateDisplay || "24 · 03 · 2006");

    const ageSpread = CFG.ageSpread || {};
    setImgSrc("age-small-photo", ageSpread.smallPhoto || cover.peekPhoto);
    setText("age-sticky-badge", ageSpread.stickyBadge || "Happy Sweet Birthday!");
    setText("age-left-caption", ageSpread.leftCaption || "Our sweetest soul was born on this day ♡");
    setText("calendar-bottom-note", ageSpread.calendarNote || "The day the world became softer & brighter 🌸");

    renderBirthdayCalendar(CFG.calendarYearMonthDay || "2026-03-24");

    // Slide 2: Boyfriend's Wish & Couple Polaroids
    const myWish = CFG.myWish || {};
    const gfFirstName = (CFG.girlfriendName || "Alyssa").trim().split(" ")[0] || "Alyssa";
    const sender = CFG.senderName || "Pacarmu Tersayang";
    const title = myWish.title || `Selamat Ulang Tahun, ${CFG.nickname || "Cantikku"} ♡`;
    const salutation = `My Love, ${gfFirstName} ♡`;
    const closing = myWish.closing || "Peluk hangat & penuh cinta,";
    const senderFormatted = `—your boy, ${sender}`;

    setText("wish-badge", myWish.badge || "A Special Letter For You 💌");
    setText("wish-title", title);
    setText("ll-to-name", gfFirstName);
    setText("ll-from-name", sender);
    setText("ll-salutation-text", salutation);
    setText("wish-closing", closing);
    setText("wish-sender", senderFormatted);

    setText("modal-ll-to-name", gfFirstName);
    setText("modal-ll-from-name", sender);
    setText("modal-ll-salutation-text", salutation);
    setText("modal-wish-closing", closing);
    setText("modal-wish-sender", senderFormatted);

    const pWrap = document.getElementById("wish-paragraphs");
    const modalPWrap = document.getElementById("modal-wish-paragraphs");
    const initParas = myWish.paragraphs || [];
    if (pWrap) {
      pWrap.innerHTML = "";
      initParas.forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        pWrap.appendChild(p);
      });
    }
    if (modalPWrap) {
      modalPWrap.innerHTML = "";
      initParas.forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        modalPWrap.appendChild(p);
      });
    }
    letterModalFullData = {
      salutation,
      paragraphs: initParas,
      closing,
      sender: senderFormatted
    };

    const couplePhotos = myWish.couplePhotos || [];
    if (couplePhotos.length) {
      currentCouplePhotos = couplePhotos.map(cp => ({
        url: cp.src || cp.url,
        caption: cp.caption,
        sub: cp.date || cp.sub
      }));
    }
    if (couplePhotos[0]?.src) {
      setImgSrc("v-couple-photo-main", couplePhotos[0].src);
      setText("v-photo-caption", couplePhotos[0].caption || "Bunga lily & senyum favoritku 🌸");
      setText("v-photo-sub", couplePhotos[0].date || "Our Sweetest Date ♡");
    }
    const initStampUrl = (liveData?.slide2?.stampPhoto) || (couplePhotos[1]?.src || couplePhotos[1]?.url) || (couplePhotos[0]?.src || couplePhotos[0]?.url) || '/assets/photos/couple-2.png';
    setImgSrc("ll-stamp-img-1", initStampUrl);
    setImgSrc("modal-ll-stamp-img", initStampUrl);
  }

  function renderBirthdayCalendar(ymdString) {
    const parts = ymdString.split("-").map(Number);
    const year = parts[0] || 2026;
    const month = (parts[1] || 3) - 1; // 0-indexed
    const bday = parts[2] || 24;

    setText("calendar-month-title", MONTH_NAMES[month] || "MARCH");

    const firstWeekday = new Date(year, month, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const grid = document.getElementById("calendar-days-grid");
    if (!grid) return;
    grid.innerHTML = "";

    for (let i = 0; i < firstWeekday; i++) {
      const empty = document.createElement("span");
      empty.className = "cal-day is-empty";
      grid.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement("span");
      cell.className = "cal-day" + (d === bday ? " is-birthday" : "");
      cell.textContent = String(d);
      grid.appendChild(cell);
    }
  }

  // --------------------------------------------------------------------------
  // 2. POLAROID GALLERY & LIGHTBOX (SLIDE 2)
  // --------------------------------------------------------------------------
  function renderPolaroidGallery(photos) {
    const deck = document.getElementById("polaroid-deck");
    const dots = document.getElementById("polaroid-dots");
    if (!deck || !dots) return;

    deck.innerHTML = "";
    dots.innerHTML = "";

    if (!photos.length) return;

    photos.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "polaroid-card";
      card.dataset.index = String(idx);
      card.innerHTML = `
        <div class="polaroid-photo-box">
          <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.caption || "Foto bersama")}" />
        </div>
        <div class="polaroid-meta">
          <p class="polaroid-caption">${escapeHtml(item.caption || "")}</p>
          <p class="polaroid-date">${escapeHtml(item.date || "")}</p>
        </div>
      `;
      card.addEventListener("click", () => {
        if (activePolaroid === idx) {
          openLightbox(item.src, item.caption || "");
        } else {
          activePolaroid = idx;
          updatePolaroidPositions(photos);
          playSoftTick();
        }
      });
      deck.appendChild(card);

      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "p-dot";
      dot.setAttribute("aria-label", `Foto ${idx + 1}`);
      dot.addEventListener("click", () => {
        activePolaroid = idx;
        updatePolaroidPositions(photos);
        playSoftTick();
      });
      dots.appendChild(dot);
    });

    updatePolaroidPositions(photos);

    const prevBtn = document.getElementById("polaroid-prev");
    const nextBtn = document.getElementById("polaroid-next");
    if (prevBtn) {
      prevBtn.onclick = () => {
        activePolaroid = (activePolaroid - 1 + photos.length) % photos.length;
        updatePolaroidPositions(photos);
        playSoftTick();
      };
    }
    if (nextBtn) {
      nextBtn.onclick = () => {
        activePolaroid = (activePolaroid + 1) % photos.length;
        updatePolaroidPositions(photos);
        playSoftTick();
      };
    }

    // Touch swipe left/right on Polaroid stage (for HP thumb gesture!)
    const pStage = document.querySelector(".polaroid-stage");
    if (pStage && !pStage.dataset.swipeBound) {
      pStage.dataset.swipeBound = "1";
      let pStartX = 0;
      let pStartY = 0;
      pStage.addEventListener("touchstart", (ev) => {
        if (!ev.touches.length) return;
        pStartX = ev.touches[0].clientX;
        pStartY = ev.touches[0].clientY;
        ev.stopPropagation();
      }, { passive: true });
      pStage.addEventListener("touchend", (ev) => {
        if (!ev.changedTouches.length || !photos.length) return;
        const dx = ev.changedTouches[0].clientX - pStartX;
        const dy = ev.changedTouches[0].clientY - pStartY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          activePolaroid = dx < 0
            ? (activePolaroid + 1) % photos.length
            : (activePolaroid - 1 + photos.length) % photos.length;
          updatePolaroidPositions(photos);
          playSoftTick();
        }
        ev.stopPropagation();
      }, { passive: true });
    }
  }

  function updatePolaroidPositions(photos) {
    const cards = document.querySelectorAll(".polaroid-card");
    const dots = document.querySelectorAll(".p-dot");
    const total = photos.length;

    cards.forEach((card, idx) => {
      const rel = (idx - activePolaroid + total) % total;
      if (rel === 0) {
        const baseRot = photos[idx].rotation ?? -2;
        card.style.zIndex = "10";
        card.style.opacity = "1";
        card.style.transform = `translate(0px, 0px) rotate(${baseRot}deg) scale(1)`;
      } else if (rel === 1) {
        card.style.zIndex = "8";
        card.style.opacity = "0.92";
        card.style.transform = "translate(12px, 8px) rotate(6deg) scale(0.95)";
      } else if (rel === total - 1) {
        card.style.zIndex = "7";
        card.style.opacity = "0.9";
        card.style.transform = "translate(-12px, 10px) rotate(-6deg) scale(0.94)";
      } else {
        card.style.zIndex = String(6 - rel);
        card.style.opacity = "0.65";
        card.style.transform = `translate(0px, 14px) rotate(${rel * 3}deg) scale(0.9)`;
      }
    });

    dots.forEach((d, idx) => {
      d.classList.toggle("is-active", idx === activePolaroid);
    });
  }

  function openLightbox(src, caption) {
    const lb = document.getElementById("photo-lightbox");
    const img = document.getElementById("lightbox-img");
    const cap = document.getElementById("lightbox-caption");
    if (!lb || !img) return;
    img.src = src;
    if (cap) cap.textContent = caption;
    lb.classList.remove("is-hidden");
  }

  // --------------------------------------------------------------------------
  // 3. GATEFOLD BOOK OPENING & SLIDE NAVIGATION
  // --------------------------------------------------------------------------
  function openGatefoldBook() {
    if (isBookOpening) return;
    isBookOpening = true;

    const book = document.getElementById("gatefold-book");
    const coverStage = document.getElementById("cover-stage");
    const slidesStage = document.getElementById("slides-stage");
    const topBar = document.getElementById("top-bar");
    const hint = document.getElementById("cover-hint");

    // Start chime + music box on user gesture!
    playMagicalChime();
    if (!musicPlaying) {
      startMusicBox();
    }

    // Burst pink & white lily petals from center of bow!
    spawnPetalBurst(window.innerWidth / 2, window.innerHeight / 2, 42);

    if (hint) hint.style.opacity = "0";
    if (book) book.classList.add("is-untying");

    setTimeout(() => {
      if (book) book.classList.add("is-open");
    }, 340);

    setTimeout(() => {
      if (book) book.classList.add("is-zooming-out");
    }, 1180);

    setTimeout(() => {
      if (coverStage) coverStage.classList.add("is-hidden");
      document.getElementById("music-control-wrap")?.classList.remove("is-hidden");
      if (slidesStage) slidesStage.classList.remove("is-hidden");
      goToSlide(0, false);
      isBookOpening = false;
    }, 1620);
  }

  function openBookInstantly(targetSlide = 0) {
    const book = document.getElementById("gatefold-book");
    const coverStage = document.getElementById("cover-stage");
    const slidesStage = document.getElementById("slides-stage");
    const wasCoverVisible = coverStage && !coverStage.classList.contains("is-hidden");
    if (coverStage) coverStage.classList.add("is-hidden");
    document.getElementById("music-control-wrap")?.classList.remove("is-hidden");
    if (slidesStage) slidesStage.classList.remove("is-hidden");
    if (book) {
      book.classList.add("is-untying", "is-open", "is-zooming-out");
    }
    isBookOpening = false;
    if (wasCoverVisible || currentSlide !== targetSlide) {
      goToSlide(targetSlide, false);
    }
  }

  function showCoverInstantly() {
    const coverStage = document.getElementById("cover-stage");
    const slidesStage = document.getElementById("slides-stage");
    const book = document.getElementById("gatefold-book");
    if (slidesStage) slidesStage.classList.add("is-hidden");
    if (coverStage) coverStage.classList.remove("is-hidden");
    if (book) {
      book.classList.remove("is-untying", "is-open", "is-zooming-out");
    }
  }

  function goToSlide(targetIdx, playSound = true) {
    if (targetIdx < 0 || targetIdx >= totalSlides) return;
    const goingBack = targetIdx < currentSlide;
    currentSlide = targetIdx;

    const slides = document.querySelectorAll(".story-slide");
    slides.forEach((sl, idx) => {
      sl.classList.remove("is-active", "enter-prev");
      if (idx === currentSlide) {
        sl.classList.add("is-active");
        if (goingBack) sl.classList.add("enter-prev");
      }
    });

    const prevBtn = document.getElementById("btn-prev-slide");
    const nextBtn = document.getElementById("btn-next-slide");
    const nextLabel = document.getElementById("next-slide-label");
    const counter = document.getElementById("slide-counter-pill");

    if (prevBtn) prevBtn.disabled = currentSlide === 0;
    if (nextBtn) {
      const isLastSlide = currentSlide === totalSlides - 1;
      nextBtn.disabled = false;
      nextBtn.classList.toggle("is-finish", isLastSlide);
      if (nextLabel) {
        nextLabel.textContent = isLastSlide ? "Finish" : "Next";
      }
    }
    if (counter) {
      counter.textContent = `${currentSlide + 1} / ${totalSlides} · Geser ↔`;
    }

    if (playSound) {
      playSoftTick();
      spawnPetalBurst(window.innerWidth * 0.5, 90, 12);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // --------------------------------------------------------------------------
  // 5. FALLING PINK & WHITE LILY PETALS + FAIRY SPARKLES CANVAS
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("petals-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const petals = [];
  const burstParticles = [];

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createAmbientPetal(randomY = false) {
    const isWhiteLily = Math.random() < 0.46;
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : -30,
      size: 7 + Math.random() * 9,
      speedY: 0.55 + Math.random() * 0.95,
      speedX: -0.35 + Math.random() * 0.7,
      swayAmp: 0.4 + Math.random() * 0.9,
      swayPhase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.025,
      isWhite: isWhiteLily,
      alpha: 0.58 + Math.random() * 0.34
    };
  }

  function spawnPetalBurst(cx, cy, count = 30) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 5.2;
      burstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        size: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.12,
        life: 1,
        decay: 0.011 + Math.random() * 0.01,
        kind: i % 4 === 0 ? "heart" : i % 2 === 0 ? "pinkPetal" : "whitePetal"
      });
    }
  }

  function drawLilyPetal(c, size, isWhite, alpha) {
    c.save();
    c.globalAlpha = alpha;
    const grad = c.createLinearGradient(0, -size, 0, size);
    if (isWhite) {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.65, "#fff5f9");
      grad.addColorStop(1, "#ffd9e8");
    } else {
      grad.addColorStop(0, "#ffe4ef");
      grad.addColorStop(0.55, "#ffadc9");
      grad.addColorStop(1, "#f278a4");
    }
    c.fillStyle = grad;
    c.beginPath();
    // Pointed graceful lily tepal silhouette
    c.moveTo(0, -size);
    c.quadraticCurveTo(size * 0.68, -size * 0.15, 0, size);
    c.quadraticCurveTo(-size * 0.68, -size * 0.15, 0, -size);
    c.fill();
    c.restore();
  }

  function drawTinyHeart(c, size, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = "#ec5f93";
    const s = size * 0.55;
    c.beginPath();
    c.moveTo(0, s * 0.4);
    c.bezierCurveTo(-s, -s * 0.4, -s * 1.2, s * 0.6, 0, s * 1.4);
    c.bezierCurveTo(s * 1.2, s * 0.6, s, -s * 0.4, 0, s * 0.4);
    c.fill();
    c.restore();
  }

  function animateCanvas() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ambient falling pink & white lily petals
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.swayPhase += 0.018;
      p.x += p.speedX + Math.sin(p.swayPhase) * p.swayAmp;
      p.y += p.speedY;
      p.rot += p.rotSpeed;

      if (p.y > canvas.height + 25) {
        petals[i] = createAmbientPetal(false);
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      drawLilyPetal(ctx, p.size, p.isWhite, p.alpha);
      ctx.restore();
    }

    // Celebration burst particles
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const b = burstParticles[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.09; // gentle gravity
      b.vx *= 0.985;
      b.rot += b.rotSpeed;
      b.life -= b.decay;

      if (b.life <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      if (b.kind === "heart") {
        drawTinyHeart(ctx, b.size, b.life);
      } else {
        drawLilyPetal(ctx, b.size, b.kind === "whitePetal", b.life);
      }
      ctx.restore();
    }

    requestAnimationFrame(animateCanvas);
  }

  // --------------------------------------------------------------------------
  // 6. NATIVE MOBILE-FIRST BGM PLAYER + WEB AUDIO GAIN (100% iOS & Android!)
  // --------------------------------------------------------------------------
  let audioCtx = null;
  let bgmGainNode = null;
  let bgmSourceConnected = false;
  let musicPlaying = false;
  let wantsMusicToPlay = false;
  let currentVolume = Math.min(100, Math.max(0, Number(CFG.music?.volume ?? 20)));
  let ytPlayer = null;
  let ytPlayerReady = false;
  let htmlAudioEl = null;

  function extractYouTubeVideoId(url) {
    if (!url) return "";
    const str = String(url).trim();
    const match =
      str.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
      str.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
      str.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/) ||
      str.match(/^([a-zA-Z0-9_-]{11})$/);
    return match ? match[1] : "";
  }

  function connectAudioGainIfNeeded() {
    if (!htmlAudioEl || bgmSourceConnected || !audioCtx) return;
    try {
      const source = audioCtx.createMediaElementSource(htmlAudioEl);
      bgmGainNode = audioCtx.createGain();
      bgmGainNode.gain.setValueAtTime(currentVolume / 100, audioCtx.currentTime);
      source.connect(bgmGainNode);
      bgmGainNode.connect(audioCtx.destination);
      // Keep element volume at 1.0 so GainNode controls exact 0..100% linearly (including on iOS Safari!)
      htmlAudioEl.volume = 1.0;
      bgmSourceConnected = true;
    } catch (_) {
      // Fallback if already connected or unsupported
      htmlAudioEl.volume = currentVolume / 100;
    }
  }

  function applyMusicVolume(vol) {
    currentVolume = Math.min(100, Math.max(0, Math.round(Number(vol) || 0)));
    if (bgmGainNode && audioCtx) {
      bgmGainNode.gain.setValueAtTime(currentVolume / 100, audioCtx.currentTime);
    } else if (htmlAudioEl) {
      htmlAudioEl.volume = currentVolume / 100;
    }
    if (ytPlayer && ytPlayerReady) {
      try {
        ytPlayer.setVolume(currentVolume);
        if (currentVolume === 0) ytPlayer.mute();
        else ytPlayer.unMute();
      } catch (_) {}
    }
    updateMusicButtonUI();
  }

  function initBackgroundMusic() {
    const musicCfg = CFG.music || {};
    currentVolume = Math.min(100, Math.max(0, Number(musicCfg.volume ?? 20)));
    updateMusicButtonUI();

    const domAudio = document.getElementById("bgm-audio");
    const audioPath = musicCfg.localAudioFile || "assets/music/bgm.mp3";

    if (audioPath) {
      htmlAudioEl = domAudio || new Audio();
      if (htmlAudioEl.getAttribute("src") !== audioPath) {
        htmlAudioEl.src = audioPath;
      }
      htmlAudioEl.loop = true;
      htmlAudioEl.preload = "auto";
      htmlAudioEl.volume = currentVolume / 100;
      return;
    }

    const videoId = extractYouTubeVideoId(musicCfg.youtubeUrl || "GgpmDGEiDEg");
    if (!videoId) return;

    const createPlayer = () => {
      if (!window.YT || !window.YT.Player || ytPlayer) return;
      const playerVars = {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
        loop: 1,
        playlist: videoId,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        start: Number(musicCfg.startSeconds || 0)
      };
      if (window.location.protocol.startsWith("http")) {
        playerVars.origin = window.location.origin;
      }

      ytPlayer = new window.YT.Player("yt-bgm-player", {
        width: "64",
        height: "64",
        videoId,
        playerVars,
        events: {
          onReady: (ev) => {
            ytPlayerReady = true;
            ev.target.setVolume(currentVolume);
            if (wantsMusicToPlay) {
              if (currentVolume > 0) ev.target.unMute();
              ev.target.playVideo();
            }
          },
          onStateChange: (ev) => {
            if (ev.data === window.YT.PlayerState.PLAYING) {
              musicPlaying = true;
              updateMusicButtonUI();
            } else if (ev.data === window.YT.PlayerState.ENDED && wantsMusicToPlay) {
              ev.target.seekTo(Number(musicCfg.startSeconds || 0), true);
              ev.target.playVideo();
            }
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prevCallback === "function") prevCallback();
        createPlayer();
      };
      if (!document.getElementById("yt-iframe-api-script")) {
        const tag = document.createElement("script");
        tag.id = "yt-iframe-api-script";
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
    }
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    connectAudioGainIfNeeded();
  }

  function playBellTone(freq, duration = 0.8, gainPeak = 0.04, delay = 0) {
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playMagicalChime() {
    const arp = [523.25, 659.25, 783.99, 1046.5];
    arp.forEach((f, idx) => playBellTone(f, 0.85, 0.03, idx * 0.065));
  }

  function playSoftTick() {
    playBellTone(783.99, 0.18, 0.018, 0);
  }

  function startMusicBox(silentToast = false) {
    const musicCfg = CFG.music || {};
    ensureAudio();
    wantsMusicToPlay = true;
    musicPlaying = true;
    updateMusicButtonUI();

    if (htmlAudioEl) {
      if (bgmGainNode && audioCtx) {
        bgmGainNode.gain.setValueAtTime(currentVolume / 100, audioCtx.currentTime);
      } else {
        htmlAudioEl.volume = currentVolume / 100;
      }
      if (Number(musicCfg.startSeconds) > 0 && htmlAudioEl.currentTime === 0) {
        try { htmlAudioEl.currentTime = Number(musicCfg.startSeconds); } catch (_) {}
      }
      const playPromise = htmlAudioEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          musicPlaying = false;
          updateMusicButtonUI();
        });
      }
    } else if (ytPlayer && ytPlayerReady) {
      try {
        if (currentVolume > 0) ytPlayer.unMute();
        ytPlayer.setVolume(currentVolume);
        ytPlayer.playVideo();
      } catch (_) {}
    }

    if (!silentToast && musicCfg.songTitle) {
      showToast(`🎶 ${musicCfg.songTitle}`);
    }
  }

  function stopMusicBox() {
    wantsMusicToPlay = false;
    musicPlaying = false;
    updateMusicButtonUI();

    if (htmlAudioEl) {
      htmlAudioEl.pause();
    } else if (ytPlayer && ytPlayerReady) {
      try {
        ytPlayer.pauseVideo();
      } catch (_) {}
    }
  }

  function updateMusicButtonUI() {
    const panelBtn = document.getElementById("btn-music-panel");
    const volBadge = document.getElementById("music-vol-badge");
    const musicIcon = document.getElementById("music-icon");
    const playToggle = document.getElementById("btn-music-toggle");
    const playIcon = document.getElementById("mp-play-icon");
    const volLabel = document.getElementById("mp-vol-label");
    const volRange = document.getElementById("input-music-volume");

    if (panelBtn) panelBtn.classList.toggle("is-playing", musicPlaying && currentVolume > 0);
    if (volBadge) volBadge.textContent = `${currentVolume}%`;
    if (musicIcon) musicIcon.textContent = !musicPlaying || currentVolume === 0 ? "🔇" : "🎵";
    if (playToggle) playToggle.setAttribute("aria-pressed", String(musicPlaying));
    if (playIcon) playIcon.textContent = musicPlaying ? "⏸" : "▶";
    if (volLabel) volLabel.textContent = `${currentVolume}%`;
    if (volRange && Number(volRange.value) !== currentVolume) {
      volRange.value = String(currentVolume);
    }
  }

  // --------------------------------------------------------------------------
  // 7. HELPERS & EVENT LISTENERS
  // --------------------------------------------------------------------------
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function setImgSrc(id, src) {
    const el = document.getElementById(id);
    if (el && src) el.src = src;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function showToast(_msg) {
    // Disabled: Floating toast badges/pills removed per user request
    return;
  }

  // --------------------------------------------------------------------------
  // INTERACTIVE AUTHENTIC WATERCOLOR PINK STRIPED ENVELOPE (SLIDE 2)
  // Layer 1: Closed Envelope (Floral seal pulse)
  // Layer 2: Open Envelope with 2 Fanning Cards (Polaroid photo left, Letter card right)
  // Action 1: Click Envelope toggles Open / Closed! (No more separate fold button)
  // Action 2: Click Letter Card opens Fullscreen Letter Modal with transparent backdrop & 16px padding!
  // Action 3: Click Polaroid Card opens Polaroid Gallery Modal with transparent backdrop!
  // --------------------------------------------------------------------------
  let envelopeCardsOpen = false;
  let currentCouplePhotos = [];
  let currentPolaroidIndex = 0;

  function setEnvelopeCardsState(open, withEffects = true) {
    const stageEl = document.getElementById("slide2-envelope-stage");
    const hintText = document.getElementById("env-hint-text");
    const layerClosed = document.getElementById("env-layer-closed");
    const layerOpen = document.getElementById("env-layer-open");
    if (!stageEl) return;

    envelopeCardsOpen = open;

    if (open) {
      stageEl.classList.remove("envelope-state-closed", "envelope-cards-tucked");
      stageEl.classList.add("envelope-state-open", "envelope-cards-fanned");
      if (layerClosed) layerClosed.classList.add("is-hidden");
      if (layerOpen) layerOpen.classList.remove("is-hidden");
      if (hintText) hintText.textContent = "Klik kartu untuk membaca/melihat · Klik amplop untuk melipat ✨";

      if (withEffects) {
        playMagicalChime();
        const envBox = document.getElementById("striped-envelope-box");
        if (envBox) {
          const rect = envBox.getBoundingClientRect();
          spawnPetalBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 36);
        }
      }
    } else {
      stageEl.classList.remove("envelope-state-open", "envelope-cards-fanned");
      stageEl.classList.add("envelope-state-closed", "envelope-cards-tucked");
      if (layerClosed) layerClosed.classList.remove("is-hidden");
      if (layerOpen) layerOpen.classList.add("is-hidden");
      if (hintText) hintText.textContent = "Klik amplop untuk membuka surat & foto kita! ✨";
    }
  }

  function setEnvelopeState(open, withEffects = true) {
    setEnvelopeCardsState(open, withEffects);
  }

  // --- MODAL HANDLERS & TYPEWRITER EFFECT ---
  let letterModalFullData = null;
  let letterTypingTimer = null;
  let letterTypingRunId = 0;
  let isLetterTyping = false;

  function splitGraphemes(text) {
    const str = String(text || "");
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      const seg = new Intl.Segmenter("id", { granularity: "grapheme" });
      return Array.from(seg.segment(str), (s) => s.segment);
    }
    return Array.from(str);
  }

  function clearLetterTypingState() {
    letterTypingRunId += 1;
    if (letterTypingTimer) {
      clearTimeout(letterTypingTimer);
      letterTypingTimer = null;
    }
    isLetterTyping = false;
    document.querySelectorAll("#letter-focus-modal .is-typing").forEach((el) => {
      el.classList.remove("is-typing");
    });
  }

  function getLetterModalElements() {
    return {
      modal: document.getElementById("letter-focus-modal"),
      card: document.querySelector("#letter-focus-modal .letter-modal-card"),
      scrollBox: document.querySelector("#letter-focus-modal .letter-modal-content"),
      salutation: document.getElementById("modal-ll-salutation-text"),
      body: document.getElementById("modal-wish-paragraphs"),
      closing: document.getElementById("modal-wish-closing"),
      sender: document.getElementById("modal-wish-sender")
    };
  }

  function resetLetterModalMinHeights(els) {
    if (els.salutation) els.salutation.style.minHeight = "";
    if (els.body) els.body.style.minHeight = "";
    if (els.closing) els.closing.style.minHeight = "";
    if (els.sender) els.sender.style.minHeight = "";
  }

  function renderLetterModalFullText(els, data) {
    if (!data) return;
    if (els.salutation) els.salutation.textContent = data.salutation || "";
    if (els.body) {
      els.body.innerHTML = "";
      (data.paragraphs || []).forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        els.body.appendChild(p);
      });
    }
    if (els.closing) els.closing.textContent = data.closing || "";
    if (els.sender) els.sender.textContent = data.sender || "";
  }

  function finishLetterTyping() {
    const els = getLetterModalElements();
    clearLetterTypingState();
    if (letterModalFullData) {
      renderLetterModalFullText(els, letterModalFullData);
    }
    resetLetterModalMinHeights(els);
    if (els.card) {
      els.card.classList.remove("is-letter-typing");
      els.card.classList.add("is-letter-done");
    }
  }

  function startLetterTypewriter() {
    const els = getLetterModalElements();
    if (!els.modal || !els.body) return;

    clearLetterTypingState();
    resetLetterModalMinHeights(els);

    // Snapshot DOM text if dynamic data hasn't populated yet
    if (!letterModalFullData) {
      letterModalFullData = {
        salutation: els.salutation?.textContent || "",
        paragraphs: Array.from(els.body.querySelectorAll("p")).map((p) => p.textContent || ""),
        closing: els.closing?.textContent || "",
        sender: els.sender?.textContent || ""
      };
    }

    const data = letterModalFullData;
    renderLetterModalFullText(els, data);

    // Reserve exact final height so the stationery card doesn't jump while typing
    if (els.salutation && data.salutation) {
      els.salutation.style.minHeight = `${els.salutation.offsetHeight}px`;
    }
    if (els.body && (data.paragraphs || []).length) {
      els.body.style.minHeight = `${els.body.offsetHeight}px`;
    }
    if (els.closing && data.closing) {
      els.closing.style.minHeight = `${els.closing.offsetHeight}px`;
    }
    if (els.sender && data.sender) {
      els.sender.style.minHeight = `${els.sender.offsetHeight}px`;
    }

    // Build sequential typing steps
    const steps = [];
    if (els.salutation && data.salutation) {
      els.salutation.textContent = "";
      steps.push({ el: els.salutation, text: data.salutation, baseDelay: 46, pauseAfter: 280 });
    }

    els.body.innerHTML = "";
    (data.paragraphs || []).forEach((para, idx) => {
      if (!para) return;
      const p = document.createElement("p");
      els.body.appendChild(p);
      steps.push({
        el: p,
        text: para,
        baseDelay: 34,
        pauseAfter: idx < data.paragraphs.length - 1 ? 260 : 280
      });
    });

    if (els.closing && data.closing) {
      els.closing.textContent = "";
      steps.push({ el: els.closing, text: data.closing, baseDelay: 42, pauseAfter: 160 });
    }
    if (els.sender && data.sender) {
      els.sender.textContent = "";
      steps.push({ el: els.sender, text: data.sender, baseDelay: 52, pauseAfter: 0 });
    }

    if (!steps.length) {
      finishLetterTyping();
      return;
    }

    const runId = ++letterTypingRunId;
    isLetterTyping = true;
    if (els.card) {
      els.card.classList.remove("is-letter-done");
      els.card.classList.add("is-letter-typing");
    }
    if (els.scrollBox) {
      els.scrollBox.scrollTop = 0;
    }

    let stepIdx = 0;
    let charIdx = 0;
    let activeChars = [];

    function scheduleNext(delay) {
      letterTypingTimer = setTimeout(tick, delay);
    }

    function setActiveCursor(targetEl) {
      document.querySelectorAll("#letter-focus-modal .is-typing").forEach((el) => {
        if (el !== targetEl) el.classList.remove("is-typing");
      });
      if (targetEl && !targetEl.classList.contains("is-typing")) {
        targetEl.classList.add("is-typing");
      }
    }

    function tick() {
      if (runId !== letterTypingRunId) return;

      if (stepIdx >= steps.length) {
        finishLetterTyping();
        return;
      }

      const step = steps[stepIdx];
      if (charIdx === 0) {
        activeChars = splitGraphemes(step.text);
        setActiveCursor(step.el);
      }

      if (charIdx < activeChars.length) {
        const ch = activeChars[charIdx++];
        step.el.textContent += ch;

        // Gentle auto-scroll if the note overflows vertically on small screens
        if (els.scrollBox && els.scrollBox.scrollHeight > els.scrollBox.clientHeight + 8) {
          els.scrollBox.scrollTop = els.scrollBox.scrollHeight;
        }

        let delay = step.baseDelay;
        if (ch === "." || ch === "!" || ch === "?") delay += 170;
        else if (ch === "," || ch === ";" || ch === ":") delay += 95;
        else if (ch === " ") delay = Math.max(14, Math.round(step.baseDelay * 0.65));

        scheduleNext(delay);
      } else {
        stepIdx += 1;
        charIdx = 0;
        scheduleNext(step.pauseAfter);
      }
    }

    // Small initial pause so the card pop-in animation finishes nicely before typing starts
    scheduleNext(260);
  }

  function openLetterModal() {
    playMagicalChime();
    const modal = document.getElementById("letter-focus-modal");
    if (modal) {
      modal.classList.remove("is-hidden");
      showToast("Surat cinta siap dibaca penuh 💌");
      startLetterTypewriter();
    }
  }

  function closeLetterModal() {
    clearLetterTypingState();
    const els = getLetterModalElements();
    if (letterModalFullData) {
      renderLetterModalFullText(els, letterModalFullData);
    }
    resetLetterModalMinHeights(els);
    if (els.card) {
      els.card.classList.remove("is-letter-typing", "is-letter-done");
    }
    if (els.modal) els.modal.classList.add("is-hidden");
  }

  let activePolaroidIdx = 0;

  function stepPolaroidDeck(delta) {
    const photos = currentCouplePhotos.length ? currentCouplePhotos : (CFG.myWish?.couplePhotos || []);
    if (photos.length <= 1) return;
    activePolaroidIdx = (activePolaroidIdx + delta + photos.length) % photos.length;
    updatePolaroidDeckPositions(photos.length);
    playBellTone(delta > 0 ? 659.25 : 587.33, 0.55, 0.024, 0);

    const stage = document.getElementById("polaroid-stack-stage");
    if (stage) {
      const r = stage.getBoundingClientRect();
      spawnPetalBurst(r.left + r.width * 0.5, r.top + r.height * 0.42, 14);
    }
  }

  function updatePolaroidDeckPositions(total) {
    const cards = document.querySelectorAll("#polaroid-cards-deck .polaroid-popup-card");
    const countEl = document.getElementById("modal-polaroid-counter");
    if (countEl) {
      countEl.textContent = total > 0 ? `${activePolaroidIdx + 1} / ${total}` : "0 / 0";
    }

    const stateClasses = [
      "state-active",
      "state-stack-right",
      "state-stack-left",
      "state-stack-deep",
      "state-entering"
    ];

    cards.forEach((card, idx) => {
      card.classList.remove(...stateClasses);
      if (total === 1) {
        card.classList.add("state-active");
        return;
      }

      const rel = (idx - activePolaroidIdx + total) % total;
      if (rel === 0) {
        card.classList.add("state-active");
      } else if (rel === 1) {
        card.classList.add("state-stack-right");
      } else if (rel === total - 1) {
        card.classList.add("state-stack-left");
      } else {
        card.classList.add("state-stack-deep");
      }
    });
  }

  function renderPolaroidStackCards(opts = {}) {
    const { entrancePop = false } = opts;
    const deck = document.getElementById("polaroid-cards-deck");
    if (!deck) return;

    const photos = currentCouplePhotos.length ? currentCouplePhotos : (CFG.myWish?.couplePhotos || []);
    if (!photos.length) return;

    if (activePolaroidIdx >= photos.length) activePolaroidIdx = 0;

    deck.innerHTML = "";

    photos.forEach((p, idx) => {
      const card = document.createElement("article");
      card.className = `polaroid-popup-card ${entrancePop ? "state-entering" : ""}`;
      card.dataset.index = String(idx);

      const photoUrl = p.url || p.src || "assets/photos/couple-1.png";
      const caption = p.caption || "Bunga lily & senyum favoritku 🌸";
      const sub = p.sub || p.date || "Our Sweetest Date ♡";

      card.innerHTML = `
        <div class="pp-photo-wrap">
          <img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(caption)}" />
        </div>
        <div class="pp-chin">
          <h3 class="pp-caption">${escapeHtml(caption)}</h3>
          <span class="pp-sub">${escapeHtml(sub)}</span>
        </div>
      `;

      // Click anywhere on the card to flip to next photo!
      card.addEventListener("click", (ev) => {
        ev.stopPropagation();
        stepPolaroidDeck(1);
      });

      deck.appendChild(card);
    });

    if (entrancePop) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          updatePolaroidDeckPositions(photos.length);
        });
      });
    } else {
      updatePolaroidDeckPositions(photos.length);
    }
  }

  function openPolaroidModal(idx = 0) {
    playMagicalChime();
    activePolaroidIdx = idx;
    renderPolaroidStackCards({ entrancePop: false });
    const modal = document.getElementById("polaroid-gallery-modal");
    if (modal) {
      modal.classList.remove("is-hidden");
      showToast("Album kenangan polaroid kita 📸");
    }
  }

  function closePolaroidModal() {
    const modal = document.getElementById("polaroid-gallery-modal");
    if (modal) modal.classList.add("is-hidden");
  }

  // --- SURPRISE "BELUM SELESAI" COUNTDOWN & FULLSCREEN VIDEO ---
  let surpriseCountdownTimer = null;
  let surpriseRunId = 0;
  let wasMusicPlayingBeforeVideo = false;

  function clearSurpriseTimer() {
    surpriseRunId += 1;
    if (surpriseCountdownTimer) {
      clearTimeout(surpriseCountdownTimer);
      surpriseCountdownTimer = null;
    }
  }

  function showSurpriseVideoView() {
    const modal = document.getElementById("surprise-video-modal");
    const cdView = document.getElementById("surprise-countdown-view");
    const vidView = document.getElementById("surprise-video-view");
    const videoEl = document.getElementById("surprise-video-player");

    if (cdView) cdView.classList.add("is-hidden");
    if (vidView) vidView.classList.remove("is-hidden");
    if (modal) modal.classList.add("is-video-fullscreen");

    // Pause BGM so video audio plays cleanly
    wasMusicPlayingBeforeVideo = musicPlaying;
    if (musicPlaying) {
      stopMusicBox();
    }

    if (!videoEl) return;
    videoEl.currentTime = 0;
    videoEl.muted = false;

    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Fallback if browser blocks unmuted delayed autoplay
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      });
    }
  }

  function startSurpriseCountdown() {
    clearSurpriseTimer();
    const runId = ++surpriseRunId;

    const modal = document.getElementById("surprise-video-modal");
    const cdView = document.getElementById("surprise-countdown-view");
    const vidView = document.getElementById("surprise-video-view");
    const numEl = document.getElementById("surprise-countdown-num");
    const videoEl = document.getElementById("surprise-video-player");

    if (modal) modal.classList.remove("is-video-fullscreen");
    if (vidView) vidView.classList.add("is-hidden");
    if (cdView) cdView.classList.remove("is-hidden");

    if (videoEl) {
      try {
        videoEl.pause();
        videoEl.currentTime = 0;
        // Unlock media playback inside user gesture when possible
        videoEl.load();
      } catch (_) {}
    }

    let remaining = 3;

    function tick() {
      if (runId !== surpriseRunId) return;

      if (remaining <= 0) {
        showSurpriseVideoView();
        return;
      }

      if (numEl) {
        numEl.textContent = String(remaining);
        numEl.classList.remove("is-pop");
        void numEl.offsetWidth;
        numEl.classList.add("is-pop");
      }

      playBellTone(remaining === 1 ? 880 : 659.25, 0.35, 0.032, 0);
      remaining -= 1;
      surpriseCountdownTimer = setTimeout(tick, 1000);
    }

    tick();
  }

  function openSurpriseModal() {
    const modal = document.getElementById("surprise-video-modal");
    if (!modal) return;
    modal.classList.remove("is-hidden", "is-video-fullscreen");
    spawnPetalBurst(window.innerWidth / 2, window.innerHeight * 0.65, 24);
    startSurpriseCountdown();
  }

  function closeSurpriseModal() {
    clearSurpriseTimer();
    const modal = document.getElementById("surprise-video-modal");
    const videoEl = document.getElementById("surprise-video-player");
    if (videoEl) {
      try {
        videoEl.pause();
        videoEl.currentTime = 0;
      } catch (_) {}
    }
    if (modal) modal.classList.add("is-hidden");
    if (modal) modal.classList.remove("is-video-fullscreen");
    if (wasMusicPlayingBeforeVideo && !musicPlaying) {
      startMusicBox(true);
    }
    wasMusicPlayingBeforeVideo = false;
  }

  function bindEvents() {
    // Open Gatefold Ribbon
    const ribbonBtn = document.getElementById("ribbon-trigger");
    if (ribbonBtn) ribbonBtn.addEventListener("click", openGatefoldBook);

    // Slide 2: Authentic Pink Striped Envelope & Fanning Cards
    const envBox = document.getElementById("striped-envelope-box");
    const photoCard = document.getElementById("v-card-photo");
    const letterCard = document.getElementById("v-card-letter");

    // Click envelope container:
    // If cards clicked -> open corresponding modal!
    // If envelope clicked -> toggle open / closed! (Revisi 3)
    if (envBox) {
      envBox.addEventListener("click", (ev) => {
        if (ev.target.closest("#btn-shower-lilies") || ev.target.closest(".stage-focus-modal")) {
          return;
        }

        const clickedPhoto = ev.target.closest("#v-card-photo");
        const clickedLetter = ev.target.closest("#v-card-letter");

        if (clickedPhoto) {
          ev.stopPropagation();
          openPolaroidModal(0);
          return;
        }

        if (clickedLetter) {
          ev.stopPropagation();
          openLetterModal();
          return;
        }

        // Toggle open/close on envelope body click!
        if (envelopeCardsOpen) {
          setEnvelopeCardsState(false, true);
          showToast("Amplop dilipat kembali ✉️");
        } else {
          setEnvelopeCardsState(true, true);
        }
      });
    }

    // Direct card click handlers
    if (photoCard) {
      photoCard.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openPolaroidModal(0);
      });
    }

    if (letterCard) {
      letterCard.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openLetterModal();
      });
    }

    // Modal close & navigation event bindings
    const closeLetterBtn = document.getElementById("btn-close-letter-modal");
    const letterModal = document.getElementById("letter-focus-modal");
    const letterModalCard = document.querySelector("#letter-focus-modal .letter-modal-card");
    if (closeLetterBtn) closeLetterBtn.addEventListener("click", closeLetterModal);
    if (letterModal) {
      letterModal.addEventListener("click", (ev) => {
        if (ev.target === letterModal) closeLetterModal();
      });
    }
    if (letterModalCard) {
      letterModalCard.addEventListener("click", () => {
        if (isLetterTyping) {
          finishLetterTyping();
        }
      });
    }

    const closePolaroidBtn = document.getElementById("btn-close-polaroid-modal");
    const polaroidModal = document.getElementById("polaroid-gallery-modal");
    const nextPolaroidBtn = document.getElementById("modal-polaroid-next");
    const prevPolaroidBtn = document.getElementById("modal-polaroid-prev");
    const polaroidStage = document.getElementById("polaroid-stack-stage");

    if (closePolaroidBtn) closePolaroidBtn.addEventListener("click", closePolaroidModal);
    if (polaroidModal) {
      polaroidModal.addEventListener("click", (ev) => {
        if (ev.target === polaroidModal) closePolaroidModal();
      });
    }
    if (nextPolaroidBtn) {
      nextPolaroidBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        stepPolaroidDeck(1);
      });
    }
    if (prevPolaroidBtn) {
      prevPolaroidBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        stepPolaroidDeck(-1);
      });
    }

    // Touch swipe left/right on Polaroid 3D Stage for mobile
    if (polaroidStage) {
      let pTouchStartX = 0;
      let pTouchStartY = 0;
      polaroidStage.addEventListener("touchstart", (ev) => {
        if (!ev.touches.length) return;
        pTouchStartX = ev.touches[0].clientX;
        pTouchStartY = ev.touches[0].clientY;
      }, { passive: true });

      polaroidStage.addEventListener("touchend", (ev) => {
        if (!ev.changedTouches.length) return;
        const dx = ev.changedTouches[0].clientX - pTouchStartX;
        const dy = ev.changedTouches[0].clientY - pTouchStartY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          stepPolaroidDeck(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }


    // Music & Volume Popover Controls
    const musicWrap = document.getElementById("music-control-wrap");
    const musicPanelBtn = document.getElementById("btn-music-panel");
    const musicPopover = document.getElementById("music-popover");
    const musicToggleBtn = document.getElementById("btn-music-toggle");
    const volRange = document.getElementById("input-music-volume");
    const volDownBtn = document.getElementById("btn-vol-down");
    const volUpBtn = document.getElementById("btn-vol-up");

    if (musicPanelBtn && musicPopover) {
      musicPanelBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const isHidden = musicPopover.classList.toggle("is-hidden");
        musicPanelBtn.setAttribute("aria-expanded", String(!isHidden));
      });
    }

    document.addEventListener("click", (ev) => {
      if (musicPopover && !musicPopover.classList.contains("is-hidden")) {
        if (musicWrap && !musicWrap.contains(ev.target)) {
          musicPopover.classList.add("is-hidden");
          musicPanelBtn?.setAttribute("aria-expanded", "false");
        }
      }
    });

    if (musicToggleBtn) {
      musicToggleBtn.addEventListener("click", () => {
        if (musicPlaying) stopMusicBox();
        else {
          if (currentVolume === 0) applyMusicVolume(20);
          startMusicBox(true);
        }
      });
    }

    if (volRange) {
      volRange.addEventListener("input", (ev) => {
        const v = Number(ev.target.value);
        applyMusicVolume(v);
        if (v > 0 && !musicPlaying) startMusicBox(true);
      });
    }

    if (volDownBtn) {
      volDownBtn.addEventListener("click", () => {
        applyMusicVolume(currentVolume - 5);
      });
    }

    if (volUpBtn) {
      volUpBtn.addEventListener("click", () => {
        applyMusicVolume(currentVolume + 5);
        if (!musicPlaying) startMusicBox(true);
      });
    }

    // Bottom Prev / Next (Finish) Slide Buttons
    const prevSlideBtn = document.getElementById("btn-prev-slide");
    const nextSlideBtn = document.getElementById("btn-next-slide");
    if (prevSlideBtn) prevSlideBtn.addEventListener("click", () => goToSlide(currentSlide - 1));
    if (nextSlideBtn) {
      nextSlideBtn.addEventListener("click", () => {
        if (currentSlide === totalSlides - 1) {
          openSurpriseModal();
        } else {
          goToSlide(currentSlide + 1);
        }
      });
    }

    // Surprise Video Modal Close
    const closeSurpriseBtn = document.getElementById("btn-close-surprise-modal");
    const surpriseModal = document.getElementById("surprise-video-modal");
    const surpriseVideoEl = document.getElementById("surprise-video-player");
    if (closeSurpriseBtn) closeSurpriseBtn.addEventListener("click", closeSurpriseModal);
    if (surpriseModal) {
      surpriseModal.addEventListener("click", (ev) => {
        if (ev.target === surpriseModal && !surpriseModal.classList.contains("is-video-fullscreen")) {
          closeSurpriseModal();
        }
      });
    }
    if (surpriseVideoEl) {
      // If browser fell back to muted autoplay, tapping the video unmutes seamlessly
      surpriseVideoEl.addEventListener("click", () => {
        if (surpriseVideoEl.muted) {
          surpriseVideoEl.muted = false;
        }
        if (surpriseVideoEl.paused) {
          surpriseVideoEl.play().catch(() => {});
        }
      });
    }

    // Touch Swipe Left / Right on Slides Stage for HP Navigation
    const slidesStageEl = document.getElementById("slides-stage");
    if (slidesStageEl) {
      let touchStartX = 0;
      let touchStartY = 0;
      slidesStageEl.addEventListener("touchstart", (ev) => {
        if (!ev.touches.length) return;
        touchStartX = ev.touches[0].clientX;
        touchStartY = ev.touches[0].clientY;
      }, { passive: true });

      slidesStageEl.addEventListener("touchend", (ev) => {
        if (!ev.changedTouches.length) return;
        const lbOpen = !document.getElementById("photo-lightbox")?.classList.contains("is-hidden");
        const letterOpen = !document.getElementById("letter-focus-modal")?.classList.contains("is-hidden");
        const polaroidOpen = !document.getElementById("polaroid-gallery-modal")?.classList.contains("is-hidden");
        const surpriseOpen = !document.getElementById("surprise-video-modal")?.classList.contains("is-hidden");
        if (lbOpen || letterOpen || polaroidOpen || surpriseOpen) return;

        const dx = ev.changedTouches[0].clientX - touchStartX;
        const dy = ev.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          if (dx < 0) goToSlide(currentSlide + 1);
          else goToSlide(currentSlide - 1);
        }
      }, { passive: true });
    }

    // Keyboard Arrow Navigation when slides stage is visible
    window.addEventListener("keydown", (e) => {
      const slidesStage = document.getElementById("slides-stage");
      const lbOpen = !document.getElementById("photo-lightbox")?.classList.contains("is-hidden");
      const letterOpen = !document.getElementById("letter-focus-modal")?.classList.contains("is-hidden");
      const polaroidOpen = !document.getElementById("polaroid-gallery-modal")?.classList.contains("is-hidden");
      const surpriseOpen = !document.getElementById("surprise-video-modal")?.classList.contains("is-hidden");

      if (e.key === "Escape") {
        document.getElementById("photo-lightbox")?.classList.add("is-hidden");
        closeLetterModal();
        document.getElementById("polaroid-gallery-modal")?.classList.add("is-hidden");
        closeSurpriseModal();
        document.getElementById("music-popover")?.classList.add("is-hidden");
        return;
      }
      if (lbOpen || letterOpen || polaroidOpen || surpriseOpen || slidesStage?.classList.contains("is-hidden")) return;

      if (e.key === "ArrowRight") goToSlide(currentSlide + 1);
      if (e.key === "ArrowLeft") goToSlide(currentSlide - 1);
    });

    // Slide 2: Shower Lilies Celebration Button
    const showerBtn = document.getElementById("btn-shower-lilies");
    if (showerBtn) {
      showerBtn.addEventListener("click", (ev) => {
        playMagicalChime();
        const rect = ev.currentTarget.getBoundingClientRect();
        spawnPetalBurst(rect.left + rect.width / 2, rect.top, 48);
        showToast("Hujan bunga lily putih & pink dikirim untukmu! 🌸🤍");
      });
    }

    // Lightbox Close
    const lb = document.getElementById("photo-lightbox");
    const closeLb = document.getElementById("btn-close-lightbox");
    if (closeLb) closeLb.addEventListener("click", () => lb?.classList.add("is-hidden"));
    if (lb) {
      lb.addEventListener("click", (e) => {
        if (e.target === lb) lb.classList.add("is-hidden");
      });
    }

    window.addEventListener("resize", resizeCanvas);
  }

  // --------------------------------------------------------------------------
  // BOOTSTRAP
  // --------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    fetchServerData();
    initBackgroundMusic();
    bindEvents();
    resizeCanvas();
    for (let i = 0; i < 28; i++) {
      petals.push(createAmbientPetal(true));
    }
    animateCanvas();

    // Listen for real-time live preview events from Boyfriend Studio
    window.addEventListener("message", (event) => {
      if (!event.data) return;

      if (event.data.type === "STUDIO_REALTIME_SYNC") {
        applyDynamicData(event.data.data);
        if (event.data.focusSlide !== undefined) {
          if (event.data.focusSlide === -1) {
            showCoverInstantly();
          } else {
            openBookInstantly(event.data.focusSlide);
          }
        }
        if (event.data.openEnvelope) {
          setEnvelopeState(true, false);
        }
      }

      if (event.data.type === "STUDIO_FOCUS_SLIDE") {
        if (event.data.slideIndex === -1) {
          showCoverInstantly();
        } else {
          openBookInstantly(event.data.slideIndex);
        }
        if (event.data.openEnvelope) {
          setEnvelopeState(true, false);
        }
      }
    });

    // If loaded inside an iframe (Boyfriend Studio Live Preview), ask for data & auto-open to Slide 2
    if ((window.parent && window.parent !== window) || window.location.search.includes("preview=true")) {
      try {
        window.parent.postMessage({ type: "REQUEST_STUDIO_DATA" }, "*");
      } catch (_) {}
      setTimeout(() => {
        openBookInstantly(1);
        setEnvelopeState(true, false);
      }, 350);
    }
  });
})();
