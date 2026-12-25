'use strict';
/* =========================================================
   HỘP QUÀ BẤT NGỜ DƯỚI GỐC CÂY THÔNG 🎁💝
   FLIP Origin-to-Center + Physical Lid Unboxing + Keepsake Card
   ========================================================= */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---- Fallback an toàn nếu window.GIFT_WISHES chưa sẵn sàng ---- */
  const FALLBACK_PHOTOS = [
    { id: 1, src: 'photos/photo1.jpg', pos: '52% 45%' },
    { id: 2, src: 'photos/photo2.jpg', pos: '52% 6%' },
    { id: 3, src: 'photos/photo3.jpg', pos: '50% 35%' },
    { id: 4, src: 'photos/photo4.jpg', pos: '50% 22%' },
    { id: 5, src: 'photos/photo5.jpg', pos: '54% 22%' },
    { id: 6, src: 'photos/photo6.jpg', pos: '46% 45%' },
    { id: 7, src: 'photos/photo7.jpg', pos: '50% 8%' },
    { id: 8, src: 'photos/photo8.jpg', pos: '50% 38%' }
  ];
  const FALLBACK_QUOTES = [
    {
      id: 1,
      text: 'Người ta đợi ông già Noel tặng quà, còn anh thì chẳng cần nữa. Vì món quà xinh xắn nhất mùa đông của anh đang mỉm cười đọc dòng này rồi.'
    },
    {
      id: 2,
      text: 'Đêm Noel gió lạnh thế này, áo dày mấy chắc cũng chưa đủ đâu. Hay là em cho anh mượn bàn tay, để anh ủ ấm suốt mùa đông nhé?'
    }
  ];
  let fbIdx = 0;

  function getNextSurprise() {
    const api = window.GIFT_WISHES;
    if (api && typeof api.nextSurprise === 'function') {
      const res = api.nextSurprise();
      if (res && res.photo && res.quote) return res;
    }
    const p = FALLBACK_PHOTOS[fbIdx % FALLBACK_PHOTOS.length];
    const q = FALLBACK_QUOTES[fbIdx % FALLBACK_QUOTES.length];
    fbIdx++;
    return { photo: p, quote: q };
  }

  function triggerPreload() {
    const api = window.GIFT_WISHES;
    if (api && typeof api.preloadAll === 'function') {
      try { api.preloadAll(); } catch (_) {}
    }
  }

  function isMainActive() {
    return !!(window.CHRISTMAS_FX && typeof window.CHRISTMAS_FX.isMainActive === 'function' && window.CHRISTMAS_FX.isMainActive());
  }

  function isTitleDone() {
    return !!(window.CHRISTMAS_FX && typeof window.CHRISTMAS_FX.isTitleDone === 'function' && window.CHRISTMAS_FX.isTitleDone());
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const k in attrs) node.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function heartD(s) {
    const h = s / 2;
    return `M0,${(h * 0.9).toFixed(2)} C${(-h * 1.6).toFixed(2)},${(-h * 0.1).toFixed(2)} ${(-h * 0.9).toFixed(2)},${(-h * 1.3).toFixed(2)} 0,${(-h * 0.45).toFixed(2)} C${(h * 0.9).toFixed(2)},${(-h * 1.3).toFixed(2)} ${(h * 1.6).toFixed(2)},${(-h * 0.1).toFixed(2)} 0,${(h * 0.9).toFixed(2)}Z`;
  }

  /* ---- Trạng thái điều phối & bộ đếm thời gian ---- */
  const state = {
    bound: false,
    preloaded: false,
    hintShown: false,
    hintDismissed: false,
    hasOpenedAny: false,
    locked: false,
    isOpen: false,
    canClose: false,
    openTs: 0,
    activeNode: null,
    stageMetrics: null,
    timers: [],
    anims: [],
    uid: 0
  };

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    state.timers.push(id);
    return id;
  }

  function clearTimers() {
    for (let i = 0; i < state.timers.length; i++) {
      clearTimeout(state.timers[i]);
    }
    state.timers.length = 0;
  }

  function clearAnims(commit) {
    for (let i = 0; i < state.anims.length; i++) {
      const a = state.anims[i];
      if (commit && a.playState === 'running') {
        try { if (typeof a.commitStyles === 'function') a.commitStyles(); } catch (_) {}
      }
      try { a.cancel(); } catch (_) {}
    }
    state.anims.length = 0;
  }

  function safeVibrate(pattern) {
    if (!navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate(pattern); } catch (_) {}
  }

  /* ---- Khởi tạo DOM: Hint Badge & Gift Modal Overlay ---- */
  let hintEl = null;
  let overlayEl, backdropEl, stageEl, moverEl, shakerEl, sparksEl, svgMountEl;
  let cardEl, closeXBtn, photoFrameEl, photoImgEl, quoteEl, nextBtn;

  function buildUI() {
    // 1. Dòng gợi ý chạm hộp quà dưới chân cây
    hintEl = document.createElement('div');
    hintEl.id = 'giftHint';
    hintEl.className = 'gift-hint-badge';
    hintEl.setAttribute('aria-hidden', 'true');
    hintEl.textContent = '✨ Chạm vào hộp quà dưới gốc cây nhé 🎁';
    document.body.appendChild(hintEl);

    // 2. Sân khấu mở quà & thiệp kỷ niệm
    overlayEl = document.createElement('div');
    overlayEl.id = 'giftOverlay';
    overlayEl.className = 'gift-overlay';
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', 'Món quà Giáng Sinh bất ngờ');

    overlayEl.innerHTML = `
      <div class="gift-backdrop" id="giftBackdrop"></div>
      <div class="gift-stage" id="giftStage">
        <div class="gift-mover" id="giftMover">
          <div class="gift-shaker" id="giftShaker">
            <div class="gift-sparks" id="giftSparks" aria-hidden="true"></div>
            <div class="gift-svg-mount" id="giftSvgMount" aria-hidden="true"></div>
          </div>
        </div>

        <article class="gift-card" id="giftCard">
          <button type="button" class="gift-card-x" id="giftCloseX" aria-label="Đóng thiệp">✕</button>
          <div class="gift-card-holly" aria-hidden="true">
            <svg viewBox="0 0 96 42">
              <path d="M48 24 C32 6 14 9 6 19 C16 19 18 26 15 33 C25 29 31 34 33 39 C38 31 43 29 48 24Z" fill="#1f7a3f"/>
              <path d="M48 24 C64 6 82 9 90 19 C80 19 78 26 81 33 C71 29 65 34 63 39 C58 31 53 29 48 24Z" fill="#28964f"/>
              <path d="M48 24 C36 18 24 19 13 22 M48 24 C60 18 72 19 83 22" stroke="#125128" stroke-width="1.3" fill="none"/>
              <circle cx="43" cy="25.5" r="5.2" fill="#dc2038"/>
              <circle cx="53" cy="25.5" r="5.2" fill="#c91930"/>
              <circle cx="48" cy="18.5" r="5.5" fill="#f03249"/>
              <circle cx="41.4" cy="23.8" r="1.5" fill="#fff" opacity=".75"/>
              <circle cx="51.4" cy="23.8" r="1.5" fill="#fff" opacity=".75"/>
              <circle cx="46.3" cy="16.8" r="1.6" fill="#fff" opacity=".8"/>
            </svg>
          </div>
          <div class="gift-card-media">
            <div class="gift-photo-frame" id="giftPhotoFrame">
              <img id="giftPhoto" alt="Người anh thương" decoding="async" />
              <div class="gift-photo-fallback" aria-hidden="true">
                <span style="font-size:34px">💝</span>
                <span>Kỷ niệm ngọt ngào</span>
              </div>
              <div class="gift-photo-shine" aria-hidden="true"></div>
            </div>
          </div>
          <div class="gift-card-body">
            <p class="gift-quote" id="giftQuote"></p>
            <button type="button" class="gift-action-btn" id="giftNextBtn">Mở hộp quà khác 🎁</button>
          </div>
        </article>
      </div>
    `;

    document.body.appendChild(overlayEl);

    backdropEl = overlayEl.querySelector('#giftBackdrop');
    stageEl = overlayEl.querySelector('#giftStage');
    moverEl = overlayEl.querySelector('#giftMover');
    shakerEl = overlayEl.querySelector('#giftShaker');
    sparksEl = overlayEl.querySelector('#giftSparks');
    svgMountEl = overlayEl.querySelector('#giftSvgMount');
    cardEl = overlayEl.querySelector('#giftCard');
    closeXBtn = overlayEl.querySelector('#giftCloseX');
    photoFrameEl = overlayEl.querySelector('#giftPhotoFrame');
    photoImgEl = overlayEl.querySelector('#giftPhoto');
    quoteEl = overlayEl.querySelector('#giftQuote');
    nextBtn = overlayEl.querySelector('#giftNextBtn');

    // Trạng thái tải ảnh mượt mà
    photoImgEl.addEventListener('load', () => {
      photoFrameEl.classList.remove('is-loading', 'is-fallback');
    });
    photoImgEl.addEventListener('error', () => {
      photoFrameEl.classList.remove('is-loading');
      photoFrameEl.classList.add('is-fallback');
    });

    // Chặn sự kiện lan xuống #main
    overlayEl.addEventListener('pointerdown', e => {
      e.stopPropagation();
    });

    // Đóng khi bấm nút hành động hoặc nút ✕
    closeXBtn.addEventListener('click', e => {
      e.stopPropagation();
      closeGiftModal();
    });
    nextBtn.addEventListener('click', e => {
      e.stopPropagation();
      closeGiftModal();
    });

    // Đóng khi chạm vùng tối bên ngoài #giftCard (chống ghost-click tuyệt đối trên mobile)
    let backdropDown = false;
    backdropEl.addEventListener('pointerdown', e => {
      e.stopPropagation();
      if (state.isOpen && state.canClose && (performance.now() - state.openTs > 340)) {
        backdropDown = true;
      } else {
        backdropDown = false;
      }
    });
    backdropEl.addEventListener('pointerup', e => {
      e.stopPropagation();
      if (backdropDown && state.isOpen && state.canClose) {
        backdropDown = false;
        closeGiftModal();
      }
    });
    backdropEl.addEventListener('pointercancel', () => {
      backdropDown = false;
    });

    // Hỗ trợ phím Escape
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && state.isOpen) {
        e.preventDefault();
        e.stopPropagation();
        closeGiftModal();
      }
    });
  }

  function showHintIfEligible() {
    if (state.hintShown || state.hintDismissed || state.hasOpenedAny || !hintEl) return;
    state.hintShown = true;
    document.body.classList.add('gift-hint-active');
    hintEl.classList.add('is-visible');
  }

  function dismissHintPermanently() {
    if (state.hintDismissed) return;
    state.hintDismissed = true;
    document.body.classList.remove('gift-hint-active');
    if (!hintEl) return;
    if (!state.hintShown) {
      hintEl.remove();
      hintEl = null;
      return;
    }
    hintEl.classList.remove('is-visible');
    hintEl.classList.add('is-hiding');
    const elToRemove = hintEl;
    hintEl = null;
    setTimeout(() => {
      if (elToRemove && elToRemove.parentNode) elToRemove.remove();
    }, 360);
  }

  /* ---- Đánh dấu hộp quà đã mở ít nhất 1 lần bằng ánh sao vàng nhỏ ---- */
  function markGiftNodeOpened(node) {
    if (!node || !node.el || !node.visual) return;
    node.el.classList.add('is-opened');
    if (node._sparkleAdded) return;
    node._sparkleAdded = true;

    const o = node.spec;
    let sx = 0, sy = 0;
    if (o.t === 'box') {
      const d = Math.max(8, o.w * 0.2), dy = d * 0.55, y = o.base - o.h;
      sx = o.x + o.w + d * 0.72;
      sy = y - dy - 4.5;
    } else if (o.t === 'cyl') {
      const y = o.base - o.h;
      sx = o.cx + o.w * 0.44;
      sy = y - 8;
    } else if (o.t === 'heart') {
      const cy = o.base - o.s * 0.45;
      sx = o.cx + o.s * 0.46;
      sy = cy - o.s * 0.48;
    }

    const spWrap = svgEl('g', { class: 'gift-opened-sparkle-wrap', transform: `translate(${sx.toFixed(1)} ${sy.toFixed(1)})` });
    const hitEl = node.el.querySelector('.gift-hit');
    if (hitEl) node.el.insertBefore(spWrap, hitEl);
    else node.el.appendChild(spWrap);
    const sp = svgEl('g', { class: 'gift-opened-sparkle' }, spWrap);
    svgEl('circle', { r: '5', fill: '#ffd866', opacity: '.28' }, sp);
    svgEl('path', {
      d: 'M0 -5.2 Q0.5 -0.6 5.2 0 Q0.5 0.6 0 5.2 Q-0.5 0.6 -5.2 0 Q-0.5 -0.6 0 -5.2Z',
      fill: '#fff3b0',
      stroke: '#f5b82e',
      'stroke-width': '0.45'
    }, sp);
  }

  /* ---- Vẽ nơ lớn (bigBow) đồng bộ với hộp quà dưới gốc cây ---- */
  function drawBigBow(parent, x, y, s, col) {
    const g = svgEl('g', { transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(3)})` }, parent);
    svgEl('path', { d: 'M-1.5 1 L-7 11.5 L-3 9.5 L-0.5 12.5Z', fill: col, stroke: 'rgba(0,0,0,.22)', 'stroke-width': '.6' }, g);
    svgEl('path', { d: 'M1.5 1 L7 11.5 L3 9.5 L0.5 12.5Z', fill: col, stroke: 'rgba(0,0,0,.22)', 'stroke-width': '.6' }, g);
    svgEl('path', { d: 'M0 0 C-8 -14 -20 -10 -16 -1 C-13 4 -5 2 0 0Z', fill: col, stroke: 'rgba(0,0,0,.25)', 'stroke-width': '.7' }, g);
    svgEl('path', { d: 'M0 0 C8 -14 20 -10 16 -1 C13 4 5 2 0 0Z', fill: col, stroke: 'rgba(0,0,0,.25)', 'stroke-width': '.7' }, g);
    svgEl('path', { d: 'M-4 -5 C-8 -9 -13 -8 -13 -4', stroke: 'rgba(0,0,0,.2)', 'stroke-width': '1', fill: 'none' }, g);
    svgEl('path', { d: 'M4 -5 C8 -9 13 -8 13 -4', stroke: 'rgba(0,0,0,.2)', 'stroke-width': '1', fill: 'none' }, g);
    svgEl('ellipse', { rx: '3.6', ry: '3', fill: col, stroke: 'rgba(0,0,0,.3)', 'stroke-width': '.7' }, g);
  }

  /* ---- Dựng SVG Hộp Quà độ phân giải cao tách 3 lớp: ug-glow-back, ug-base, ug-lid ---- */
  function buildStageGiftSVG(spec) {
    const uid = ++state.uid;
    svgMountEl.innerHTML = '';

    // viewBox đối xứng tâm (-110,-110) 220x220 để (0,0) khớp tuyệt đối với transform-origin 50% 50% của .gift-mover
    const svg = svgEl('svg', {
      viewBox: '-110 -110 220 220',
      'aria-hidden': 'true'
    }, svgMountEl);

    const defs = svgEl('defs', {}, svg);

    // Gradient hào quang phép thuật & ánh sáng bên trong hộp
    const auraId = `ugAura_${uid}`;
    const auraG = svgEl('radialGradient', { id: auraId, cx: '50%', cy: '52%', r: '50%' }, defs);
    svgEl('stop', { offset: '0%', 'stop-color': '#fff6c4', 'stop-opacity': '0.96' }, auraG);
    svgEl('stop', { offset: '42%', 'stop-color': '#ff9ec4', 'stop-opacity': '0.58' }, auraG);
    svgEl('stop', { offset: '100%', 'stop-color': '#ff5d9e', 'stop-opacity': '0' }, auraG);

    const rayId = `ugRay_${uid}`;
    const rayG = svgEl('linearGradient', { id: rayId, x1: '0', y1: '1', x2: '0', y2: '0' }, defs);
    svgEl('stop', { offset: '0%', 'stop-color': '#ffe799', 'stop-opacity': '0.88' }, rayG);
    svgEl('stop', { offset: '55%', 'stop-color': '#ffb3d1', 'stop-opacity': '0.36' }, rayG);
    svgEl('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }, rayG);

    const innerId = `ugInner_${uid}`;
    const innerG = svgEl('radialGradient', { id: innerId, cx: '50%', cy: '48%', r: '58%' }, defs);
    svgEl('stop', { offset: '0%', 'stop-color': '#fff7cc', 'stop-opacity': '1' }, innerG);
    svgEl('stop', { offset: '55%', 'stop-color': '#ffb74d', 'stop-opacity': '0.85' }, innerG);
    svgEl('stop', { offset: '100%', 'stop-color': '#6b1238', 'stop-opacity': '0.92' }, innerG);

    const shadeId = `ugShade_${uid}`;
    const shadeG = svgEl('linearGradient', { id: shadeId, x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
    svgEl('stop', { offset: '0%', 'stop-color': '#000000', 'stop-opacity': '0' }, shadeG);
    svgEl('stop', { offset: '60%', 'stop-color': '#001a0c', 'stop-opacity': '0' }, shadeG);
    svgEl('stop', { offset: '100%', 'stop-color': '#001a0c', 'stop-opacity': '0.28' }, shadeG);

    const shadowId = `ugShadow_${uid}`;
    const shadowG = svgEl('radialGradient', { id: shadowId }, defs);
    svgEl('stop', { offset: '0%', 'stop-color': '#09061c', 'stop-opacity': '0.52' }, shadowG);
    svgEl('stop', { offset: '100%', 'stop-color': '#09061c', 'stop-opacity': '0' }, shadowG);

    // Tính khung bao chuẩn của hộp quà gốc trong hệ tọa độ #scene để căn tâm & tỷ lệ FLIP chính xác
    let minX = 0, maxX = 60, minY = 0, maxY = 60, mouthYLocal = 0, mouthCXLocal = 0;

    if (spec.t === 'box') {
      const { x, base, w, h } = spec;
      const d = Math.max(8, w * 0.2), dy = d * 0.55, y = base - h;
      const bs = clamp(w / 60, 0.5, 1.05);
      const bowX = x + w / 2 + d / 2, bowY = y - dy / 2;
      minX = Math.min(x - 1.6, bowX - w * 0.7, bowX - 17 * bs);
      maxX = Math.max(x + w + d + 1.6, bowX + w * 0.7, bowX + 17 * bs);
      minY = Math.min(y - dy, bowY - 12.5 * bs);
      maxY = base + 5;
      mouthCXLocal = x + (w + d) / 2;
      mouthYLocal = y - dy * 0.4;
    } else if (spec.t === 'cyl') {
      const { cx, base, w, h } = spec;
      const rx = w / 2, ry = w * 0.13, y = base - h;
      minX = Math.min(cx - w * 0.65, cx - rx - 2.5);
      maxX = Math.max(cx + w * 0.65, cx + rx + 2.5);
      minY = y - 13;
      maxY = base + Math.max(5, ry);
      mouthCXLocal = cx;
      mouthYLocal = y + 3;
    } else if (spec.t === 'heart') {
      const { cx, base, s } = spec;
      const cy = base - s * 0.45;
      minX = cx - s * 0.66;
      maxX = cx + s * 0.68;
      minY = cy - s * 0.54;
      maxY = base + 5;
      mouthCXLocal = cx;
      mouthYLocal = cy - s * 0.1;
    }

    const rawW = maxX - minX;
    const rawH = maxY - minY;
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const UNIT_BOX = 104;
    const u = UNIT_BOX / Math.max(rawW, rawH);

    // Tâm miệng hộp trong hệ tọa độ viewBox (-110..110)
    const mX = (mouthCXLocal - midX) * u;
    const mY = (mouthYLocal - midY) * u;

    // 1. Nhóm hào quang & tia sáng phép thuật phía sau / từ lòng hộp
    const glowBack = svgEl('g', { class: 'ug-glow-back' }, svg);
    svgEl('circle', { cx: mX.toFixed(1), cy: (mY - 6).toFixed(1), r: '78', fill: `url(#${auraId})` }, glowBack);
    const rays = [
      [-46, -96, -16, -8],
      [-22, -108, -5, -4],
      [0, -112, 8, -4],
      [24, -105, 16, -8],
      [48, -92, 22, -10]
    ];
    for (let i = 0; i < rays.length; i++) {
      const [tx, ty, bx, bw] = rays[i];
      svgEl('polygon', {
        points: `${(mX + bx - 4).toFixed(1)},${(mY + 4).toFixed(1)} ${(mX + tx - 11).toFixed(1)},${(mY + ty).toFixed(1)} ${(mX + tx + 11).toFixed(1)},${(mY + ty).toFixed(1)} ${(mX + bx + bw).toFixed(1)},${(mY + 4).toFixed(1)}`,
        fill: `url(#${rayId})`
      }, glowBack);
    }

    // 2. Nhóm thân dưới hộp quà + lòng hộp phát sáng (ug-base)
    const ugBase = svgEl('g', { class: 'ug-base' }, svg);
    const baseInner = svgEl('g', {
      transform: `scale(${u.toFixed(4)}) translate(${(-midX).toFixed(2)} ${(-midY).toFixed(2)})`
    }, ugBase);

    // 3. Nhóm nắp hộp quà + ruy băng nắp + nơ lớn (ug-lid)
    const ugLid = svgEl('g', { class: 'ug-lid' }, svg);
    const lidInner = svgEl('g', {
      transform: `scale(${u.toFixed(4)}) translate(${(-midX).toFixed(2)} ${(-midY).toFixed(2)})`
    }, ugLid);

    if (spec.t === 'box') {
      const { x, base, w, h } = spec;
      const d = Math.max(8, w * 0.2), dy = d * 0.55, y = base - h;
      const lidH = clamp(h * 0.22, 5.5, 10.5);
      const rw = Math.max(4, w * 0.14);
      const bodyTop = y + lidH * 0.38;

      // Bóng đổ mặt đất
      svgEl('ellipse', { cx: x + w / 2 + d / 2, cy: base + 1, rx: w * 0.7, ry: 5, fill: `url(#${shadowId})` }, baseInner);

      // Lòng hộp mở 3D bên trong (hiện ra rực rỡ khi nắp bay lên)
      svgEl('polygon', {
        points: `${x},${bodyTop} ${x + d},${bodyTop - dy} ${x + w + d},${bodyTop - dy} ${x + w},${bodyTop}`,
        fill: '#450d28',
        stroke: spec.dark,
        'stroke-width': '0.8'
      }, baseInner);
      svgEl('polygon', {
        class: 'ug-inner-light',
        points: `${x + 1.5},${bodyTop - 0.4} ${x + d + 0.8},${bodyTop - dy + 0.8} ${x + w + d - 1.5},${bodyTop - dy + 0.8} ${x + w - 0.8},${bodyTop - 0.4}`,
        fill: `url(#${innerId})`
      }, baseInner);

      // Mặt bên phải 3D của thân hộp
      svgEl('polygon', {
        points: `${x + w},${bodyTop} ${x + w + d},${bodyTop - dy} ${x + w + d},${base - dy} ${x + w},${base}`,
        fill: spec.dark
      }, baseInner);

      // Mặt trước của thân hộp + họa tiết
      svgEl('rect', { x, y: bodyTop, width: w, height: base - bodyTop, fill: spec.body }, baseInner);
      const clipId = `ugBoxClip_${uid}`;
      const cp = svgEl('clipPath', { id: clipId }, defs);
      svgEl('rect', { x, y: bodyTop, width: w, height: base - bodyTop }, cp);
      const patG = svgEl('g', { 'clip-path': `url(#${clipId})` }, baseInner);

      if (spec.pat === 'dots') {
        for (let yy = y + 6; yy < base; yy += 11) {
          for (let xx = x + 5 + (((yy - y) / 11) % 2) * 5.5; xx < x + w; xx += 11) {
            svgEl('circle', { cx: xx, cy: yy, r: 2.1, fill: '#fff', opacity: '.4' }, patG);
          }
        }
      } else if (spec.pat === 'stripes') {
        for (let k = -h; k < w + h; k += 8) {
          svgEl('line', { x1: x + k, y1: base, x2: x + k + h, y2: y, stroke: '#e0233c', 'stroke-width': 3, opacity: '.72' }, patG);
        }
      } else if (spec.pat === 'stars') {
        for (let yy = y + 9; yy < base; yy += 16) {
          for (let xx = x + 8 + (((yy - y) / 16) % 2) * 8; xx < x + w; xx += 16) {
            svgEl('path', {
              d: `M${xx} ${yy - 3.4} L${xx + 1} ${yy - 1} L${xx + 3.4} ${yy - 1} L${xx + 1.5} ${yy + 0.6} L${xx + 2.2} ${yy + 3.2} L${xx} ${yy + 1.7} L${xx - 2.2} ${yy + 3.2} L${xx - 1.5} ${yy + 0.6} L${xx - 3.4} ${yy - 1} L${xx - 1} ${yy - 1}Z`,
              fill: '#fff',
              opacity: '.54'
            }, patG);
          }
        }
      }

      svgEl('rect', { x, y: bodyTop, width: w, height: base - bodyTop, fill: `url(#${shadeId})` }, baseInner);

      // Ruy băng dọc thân hộp & mặt hông
      svgEl('rect', { x: x + w / 2 - rw / 2, y: bodyTop, width: rw, height: base - bodyTop, fill: spec.rib }, baseInner);
      svgEl('polygon', {
        points: `${x + w},${base - h / 2 - rw / 2} ${x + w + d},${base - h / 2 - rw / 2 - dy} ${x + w + d},${base - h / 2 + rw / 2 - dy} ${x + w},${base - h / 2 + rw / 2}`,
        fill: spec.rib,
        opacity: '.82'
      }, baseInner);

      // ---- Nắp hộp 3D rời (ug-lid) ----
      const ov = 1.4;
      // Thành bên phải của nắp
      svgEl('polygon', {
        points: `${x + w + ov},${y} ${x + w + d + ov},${y - dy} ${x + w + d + ov},${y - dy + lidH} ${x + w + ov},${y + lidH}`,
        fill: spec.dark
      }, lidInner);
      // Mặt trên của nắp
      svgEl('polygon', {
        points: `${x - ov},${y} ${x + d - ov * 0.4},${y - dy} ${x + w + d + ov},${y - dy} ${x + w + ov},${y}`,
        fill: spec.top
      }, lidInner);
      // Thành trước của nắp
      svgEl('rect', { x: x - ov, y, width: w + ov * 2, height: lidH, rx: '0.8', fill: spec.top }, lidInner);
      svgEl('rect', { x: x - ov, y: y + lidH - 1.3, width: w + ov * 2, height: 1.3, fill: 'rgba(0,0,0,.14)' }, lidInner);
      // Ruy băng trên nắp + nơ lớn
      svgEl('rect', { x: x + w / 2 - rw / 2, y, width: rw, height: lidH, fill: spec.rib }, lidInner);
      svgEl('polygon', {
        points: `${x + w / 2 - rw / 2},${y} ${x + w / 2 - rw / 2 + d},${y - dy} ${x + w / 2 + rw / 2 + d},${y - dy} ${x + w / 2 + rw / 2},${y}`,
        fill: spec.rib
      }, lidInner);
      svgEl('polygon', {
        points: `${x + d * 0.5},${y - dy * 0.5 - rw * 0.35} ${x + w + d * 0.5},${y - dy * 0.5 - rw * 0.35} ${x + w + d * 0.5},${y - dy * 0.5 + rw * 0.35} ${x + d * 0.5},${y - dy * 0.5 + rw * 0.35}`,
        fill: spec.rib,
        opacity: '.92'
      }, lidInner);
      drawBigBow(lidInner, x + w / 2 + d / 2, y - dy / 2, clamp(w / 60, 0.5, 1.05), spec.rib);

    } else if (spec.t === 'cyl') {
      const { cx, base, w, h } = spec;
      const rx = w / 2, ry = w * 0.13, y = base - h;
      const bodyY = y + 4.5;

      // Bóng đổ & thân trụ
      svgEl('ellipse', { cx, cy: base + 1, rx: w * 0.65, ry: 5, fill: `url(#${shadowId})` }, baseInner);
      svgEl('path', { d: `M${cx - rx},${bodyY} V${base} A${rx} ${ry} 0 0 0 ${cx + rx},${base} V${bodyY}Z`, fill: spec.body }, baseInner);
      svgEl('path', { d: `M${cx + rx * 0.35},${bodyY} V${base + ry * 0.9} A${rx} ${ry} 0 0 0 ${cx + rx},${base} V${bodyY}Z`, fill: spec.dark, opacity: '.6' }, baseInner);
      for (let k = 0; k < 4; k++) {
        svgEl('circle', { cx: cx - rx * 0.6 + k * rx * 0.38, cy: y + h * 0.55 + (k % 2) * 8, r: 2.2, fill: '#fff', opacity: '.38' }, baseInner);
      }
      svgEl('rect', { x: cx - 3, y: bodyY, width: 6, height: base - bodyY + ry, fill: spec.rib }, baseInner);

      // Miệng hộp trụ mở phát sáng bên trong
      svgEl('ellipse', { cx, cy: bodyY, rx, ry, fill: '#3b114d', stroke: spec.dark, 'stroke-width': '0.9' }, baseInner);
      svgEl('ellipse', { class: 'ug-inner-light', cx, cy: bodyY, rx: rx * 0.88, ry: ry * 0.78, fill: `url(#${innerId})` }, baseInner);

      // ---- Nắp hộp trụ tròn rời (ug-lid) ----
      svgEl('path', { d: `M${cx - rx - 2},${y} V${y + 9} A${rx + 2} ${ry} 0 0 0 ${cx + rx + 2},${y + 9} V${y}Z`, fill: spec.top }, lidInner);
      svgEl('ellipse', { cx, cy: y, rx: rx + 2, ry, fill: spec.top }, lidInner);
      svgEl('ellipse', { cx, cy: y, rx: rx * 0.9, ry: ry * 0.8, fill: '#c999e6', opacity: '.6' }, lidInner);
      svgEl('rect', { x: cx - 3, y: y - ry, width: 6, height: ry * 2 + 9, fill: spec.rib, opacity: '.96' }, lidInner);
      drawBigBow(lidInner, cx, y - 2, 0.85, spec.rib);

    } else if (spec.t === 'heart') {
      const { cx, base, s } = spec;
      const cy = base - s * 0.45;

      // Bóng đổ & khay hộp trái tim bên dưới (ug-base)
      svgEl('ellipse', { cx, cy: base + 1, rx: s * 0.55, ry: 5, fill: `url(#${shadowId})` }, baseInner);
      const hb = svgEl('g', { transform: `translate(${cx} ${cy})` }, baseInner);
      svgEl('path', { d: heartD(s), fill: spec.dark, transform: 'translate(2.2 3.2)' }, hb);
      svgEl('path', { d: heartD(s * 0.98), fill: '#d63276', stroke: spec.dark, 'stroke-width': '0.9' }, hb);
      svgEl('path', { d: heartD(s * 0.85), fill: '#570d2e', stroke: '#ffbfd8', 'stroke-width': '0.7' }, hb);
      svgEl('path', { class: 'ug-inner-light', d: heartD(s * 0.83), fill: `url(#${innerId})` }, hb);

      // ---- Nắp hộp trái tim thêu chỉ + ruy băng trắng + nơ (ug-lid) ----
      const hl = svgEl('g', { transform: `translate(${cx} ${cy})` }, lidInner);
      const hClipId = `ugHeartClip_${uid}`;
      const hcp = svgEl('clipPath', { id: hClipId }, defs);
      svgEl('path', { d: heartD(s) }, hcp);

      svgEl('path', { d: heartD(s * 1.01), fill: 'rgba(135, 12, 60, .38)', transform: 'translate(0.7 1.3)' }, hl);
      svgEl('path', { d: heartD(s), fill: spec.body }, hl);
      svgEl('path', {
        d: heartD(s * 0.82),
        fill: 'none',
        stroke: '#ffc2da',
        'stroke-width': '1.4',
        'stroke-dasharray': '3 3'
      }, hl);

      const ribGroup = svgEl('g', { 'clip-path': `url(#${hClipId})` }, hl);
      svgEl('rect', { x: -2.6, y: -s * 0.5, width: 5.2, height: s * 1.05, fill: spec.rib, opacity: '.96' }, ribGroup);

      svgEl('ellipse', {
        cx: -s * 0.2,
        cy: -s * 0.15,
        rx: s * 0.08,
        ry: s * 0.05,
        fill: '#fff',
        opacity: '.72',
        transform: `rotate(-40 ${-s * 0.2} ${-s * 0.15})`
      }, hl);
      drawBigBow(hl, 0, -s * 0.26, 0.75, spec.rib);
    }

    return { rawW, rawH, u, unitBox: UNIT_BOX, viewSpan: 220 };
  }

  /* ---- Pháo sao vàng & trái tim nhỏ bung ra từ miệng hộp quà ---- */
  function spawnBoxSparks() {
    sparksEl.innerHTML = '';
    const colors = ['#ffe57f', '#ffd34d', '#ff8fab', '#ffffff', '#ffb3c6'];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'gift-spark-p';
      const ang = (-Math.PI * 0.92) + (i / (count - 1)) * (Math.PI * 0.84) + (Math.random() - 0.5) * 0.18;
      const dist = 68 + Math.random() * 68;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - 14;
      const sz = 10 + Math.random() * 9;
      const rot = (Math.random() > 0.5 ? 1 : -1) * (80 + Math.random() * 140);
      p.style.setProperty('--sp-dx', `${dx.toFixed(1)}px`);
      p.style.setProperty('--sp-dy', `${dy.toFixed(1)}px`);
      p.style.setProperty('--sp-sz', `${sz.toFixed(1)}px`);
      p.style.setProperty('--sp-rot', `${rot.toFixed(0)}deg`);
      p.style.setProperty('--sp-col', colors[i % colors.length]);
      p.style.animationDelay = `${(Math.random() * 0.08).toFixed(2)}s`;

      if (i % 3 === 1) {
        p.innerHTML = '<svg viewBox="-10 -10 20 20"><path d="M0 7 C-12 -1 -7 -10 0 -4 C7 -10 12 -1 0 7Z" fill="currentColor"/></svg>';
      } else {
        p.innerHTML = '<svg viewBox="-10 -10 20 20"><path d="M0 -9 Q1 -1 9 0 Q1 1 0 9 Q-1 1 -9 0 Q-1 -1 0 -9Z" fill="currentColor"/></svg>';
      }
      sparksEl.appendChild(p);
    }
  }

  /* ---- Mở hộp quà: Phóng từ vị trí gốc -> Lắc mở nắp -> Thiệp bay lên ---- */
  function openGift(node) {
    if (!node || !node.visual || state.locked || !isMainActive()) return;

    state.locked = true;
    state.isOpen = true;
    state.canClose = false;
    state.hasOpenedAny = true;
    state.activeNode = node;
    state.openTs = performance.now();
    if (window.CHRISTMAS_FX) window.CHRISTMAS_FX.modalOpen = true;

    clearTimers();
    clearAnims();
    dismissHintPermanently();

    // 1. Đo tọa độ thực tế trên màn hình của hộp quà dưới gốc cây trước khi ẩn
    const rect = node.visual.getBoundingClientRect();

    // Đánh dấu hộp quà đã mở (thêm ngôi sao nhỏ vào node.visual) rồi nhấc hộp quà lên
    markGiftNodeOpened(node);
    node.visual.style.opacity = '0';
    node.el.classList.add('is-lifted');

    // 2. Lấy ngẫu nhiên ảnh + câu chúc/thả thính không trùng lặp & nạp ảnh ngay lập tức
    const surprise = getNextSurprise();
    photoFrameEl.classList.remove('is-fallback');
    photoFrameEl.classList.add('is-loading');
    photoImgEl.style.objectPosition = (surprise.photo && surprise.photo.pos) ? surprise.photo.pos : '50% 30%';
    photoImgEl.src = (surprise.photo && surprise.photo.src) ? surprise.photo.src : FALLBACK_PHOTOS[0].src;
    if (photoImgEl.complete && photoImgEl.naturalWidth > 0) {
      photoFrameEl.classList.remove('is-loading');
    }

    quoteEl.textContent = (surprise.quote && surprise.quote.text) || FALLBACK_QUOTES[0].text;
    quoteEl.scrollTop = 0;

    // 3. Dựng SVG hộp quà độ phân giải cao tách lớp
    const metrics = buildStageGiftSVG(node.spec);
    state.stageMetrics = metrics;

    // 4. Tính toán FLIP Origin-to-Center
    const W = window.innerWidth;
    const H = window.innerHeight;
    const targetBoxPx = clamp(Math.min(W, H) * 0.36, 130, 185);
    const stagePx = targetBoxPx * (metrics.viewSpan / metrics.unitBox);
    moverEl.style.setProperty('--stage-px', `${stagePx.toFixed(1)}px`);

    const originCX = rect.left + rect.width / 2;
    const originCY = rect.top + rect.height / 2;
    const destCX = W * 0.5;
    const destCY = H * 0.52;
    const dx0 = originCX - destCX;
    const dy0 = originCY - destCY;
    const measuredSpan = Math.max(rect.width, rect.height);
    const s0 = clamp(measuredSpan / targetBoxPx, 0.15, 0.95);

    // Reset trạng thái DOM sạch sẽ trước Phase A
    sparksEl.innerHTML = '';
    overlayEl.classList.remove('is-closing', 'is-backdrop-fading');
    stageEl.classList.remove('is-unboxed', 'is-lid-closing');
    moverEl.classList.remove('is-flying', 'is-settled', 'is-returning-center');
    shakerEl.classList.remove('is-shaking', 'is-snap-shut');
    cardEl.classList.remove('is-open', 'is-tucking');
    moverEl.style.opacity = '1';

    overlayEl.setAttribute('aria-hidden', 'false');
    overlayEl.classList.add('is-visible');

    // Phase A (~560ms): Bay theo đường vòng cung mượt từ gốc cây ra chính giữa màn hình
    if (typeof moverEl.animate === 'function') {
      moverEl.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      const midX = dx0 * 0.36;
      const midY = dy0 * 0.34 - Math.min(28, Math.abs(dy0) * 0.12 + 12);
      const midS = s0 + (1 - s0) * 0.66;
      const flyAnim = moverEl.animate([
        { transform: `translate3d(${dx0.toFixed(1)}px, ${dy0.toFixed(1)}px, 0) scale(${s0.toFixed(3)})` },
        { transform: `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(${midS.toFixed(3)})`, offset: 0.56 },
        { transform: 'translate3d(0px, 0px, 0) scale(1)' }
      ], {
        duration: 560,
        easing: 'cubic-bezier(.22, 1, .32, 1)',
        fill: 'none'
      });
      state.anims.push(flyAnim);
    } else {
      moverEl.style.transform = `translate3d(${dx0.toFixed(1)}px, ${dy0.toFixed(1)}px, 0) scale(${s0.toFixed(3)})`;
      void moverEl.offsetWidth;
      moverEl.classList.add('is-flying');
      moverEl.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
    }

    // Phase B1 (~550ms): Lắc hộp quà hồi hộp trước khi bật nắp
    later(() => {
      if (!state.isOpen) return;
      state.canClose = true;
      shakerEl.classList.add('is-shaking');
      safeVibrate(14);
    }, 550);

    // Phase B2 (~900ms): Bật tung nắp hộp + tia sáng + pháo tim/tuyết bung nở
    later(() => {
      if (!state.isOpen) return;
      stageEl.classList.add('is-unboxed');
      spawnBoxSparks();
      if (window.CHRISTMAS_FX && typeof window.CHRISTMAS_FX.burst === 'function') {
        window.CHRISTMAS_FX.burst(window.innerWidth / 2, window.innerHeight * 0.48, 56);
      }
      safeVibrate([18, 30, 24]);
    }, 900);

    // Phase C (~1180ms): Đủ 280ms thưởng thức nắp hộp bật mở + tia sáng, rồi thiệp ảnh & lời chúc bay lên
    later(() => {
      if (!state.isOpen) return;
      cardEl.classList.add('is-open');
      moverEl.classList.add('is-settled');
    }, 1180);

    // Chuyển focus nhẹ nhàng vào nút hành động sau khi thiệp mở xong
    later(() => {
      if (!state.isOpen) return;
      try { nextBtn.focus({ preventScroll: true }); } catch (_) {}
    }, 1680);
  }

  /* ---- Phase D: Đóng thiệp vào hộp -> Đậy nắp bật nhẹ -> Bay thu nhỏ trả hộp quà về gốc thông ---- */
  function closeGiftModal() {
    if (!state.isOpen || overlayEl.classList.contains('is-closing')) return;

    const wasCardOpen = cardEl.classList.contains('is-open');
    const wasUnboxed = stageEl.classList.contains('is-unboxed');

    clearTimers();
    clearAnims(true);
    state.canClose = false;

    const returningNode = state.activeNode;
    const metrics = state.stageMetrics || { viewSpan: 220, unitBox: 104 };
    state.activeNode = null;

    overlayEl.classList.add('is-closing');
    shakerEl.classList.remove('is-shaking', 'is-snap-shut');

    function flyBackAndFinish() {
      // Đo lại vị trí thực tế hộp quà dưới gốc cây (chính xác kể cả khi vừa xoay màn hình)
      const W = window.innerWidth;
      const H = window.innerHeight;
      const targetBoxPx = clamp(Math.min(W, H) * 0.36, 130, 185);
      const stagePx = targetBoxPx * (metrics.viewSpan / metrics.unitBox);
      moverEl.style.setProperty('--stage-px', `${stagePx.toFixed(1)}px`);

      let dx0 = 0, dy0 = H * 0.3, s0 = 0.25;
      if (returningNode && returningNode.visual) {
        const rect = returningNode.visual.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          dx0 = (rect.left + rect.width / 2) - W * 0.5;
          dy0 = (rect.top + rect.height / 2) - H * 0.52;
          s0 = clamp(Math.max(rect.width, rect.height) / targetBoxPx, 0.15, 0.95);
        }
      }

      overlayEl.classList.add('is-backdrop-fading');
      moverEl.classList.remove('is-returning-center', 'is-settled', 'is-flying');
      moverEl.style.opacity = '1';

      const flyDur = 420;
      if (typeof moverEl.animate === 'function') {
        const midX = dx0 * 0.45;
        const midY = dy0 * 0.4 - Math.min(24, Math.abs(dy0) * 0.1 + 10);
        const midS = 1 - (1 - s0) * 0.45;
        moverEl.style.transform = `translate3d(${dx0.toFixed(1)}px, ${dy0.toFixed(1)}px, 0) scale(${s0.toFixed(3)})`;
        const backAnim = moverEl.animate([
          { transform: 'translate3d(0px, 0px, 0) scale(1)' },
          { transform: `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(${midS.toFixed(3)})`, offset: 0.48 },
          { transform: `translate3d(${dx0.toFixed(1)}px, ${dy0.toFixed(1)}px, 0) scale(${s0.toFixed(3)})` }
        ], {
          duration: flyDur,
          easing: 'cubic-bezier(.42, 0, .24, 1)',
          fill: 'none'
        });
        state.anims.push(backAnim);
      } else {
        moverEl.classList.add('is-flying');
        moverEl.style.transform = `translate3d(${dx0.toFixed(1)}px, ${dy0.toFixed(1)}px, 0) scale(${s0.toFixed(3)})`;
      }

      later(() => {
        // Khi hộp quà vừa chạm đúng vị trí cũ dưới gốc cây: hiện lại hộp gốc ngay trên cùng frame (không chớp, không bóng đôi)
        if (returningNode) {
          if (returningNode.el) returningNode.el.classList.add('is-instant-restore');
          if (returningNode.visual) returningNode.visual.style.opacity = '1';
          if (returningNode.el) {
            returningNode.el.classList.remove('is-lifted');
            requestAnimationFrame(() => {
              if (returningNode.el) returningNode.el.classList.remove('is-instant-restore');
            });
          }
        }
        clearAnims(false);
        overlayEl.classList.remove('is-visible', 'is-closing', 'is-backdrop-fading');
        overlayEl.setAttribute('aria-hidden', 'true');
        stageEl.classList.remove('is-unboxed', 'is-lid-closing');
        moverEl.classList.remove('is-flying', 'is-settled', 'is-returning-center');
        shakerEl.classList.remove('is-shaking', 'is-snap-shut');
        cardEl.classList.remove('is-open', 'is-tucking');
        moverEl.style.transform = '';
        svgMountEl.innerHTML = '';
        sparksEl.innerHTML = '';
        state.stageMetrics = null;
        state.isOpen = false;
        state.locked = false;
        if (window.CHRISTMAS_FX) window.CHRISTMAS_FX.modalOpen = false;
      }, flyDur);
    }

    if (wasCardOpen) {
      // D1 (0ms -> 240ms): Thiệp thu gọn chui vào miệng hộp, hộp quà hiện rõ lại ở giữa màn hình
      cardEl.classList.remove('is-open');
      cardEl.classList.add('is-tucking');
      moverEl.classList.remove('is-settled');
      moverEl.classList.add('is-returning-center');
      moverEl.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      moverEl.style.opacity = '1';

      // D2 (220ms -> 580ms): Đậy nắp hộp quà xuống + nảy nhẹ đóng khít
      later(() => {
        stageEl.classList.add('is-lid-closing');
        stageEl.classList.remove('is-unboxed');
      }, 220);

      later(() => {
        shakerEl.classList.add('is-snap-shut');
        safeVibrate(10);
      }, 480);

      // D3 (620ms -> 1040ms): Bay thu nhỏ trả hộp quà về đúng chỗ cũ dưới gốc thông
      later(flyBackAndFinish, 620);
    } else if (wasUnboxed) {
      stageEl.classList.add('is-lid-closing');
      stageEl.classList.remove('is-unboxed');
      later(() => {
        shakerEl.classList.add('is-snap-shut');
      }, 260);
      later(flyBackAndFinish, 390);
    } else {
      flyBackAndFinish();
    }
  }

  /* ---- Gắn sự kiện chạm / click / bàn phím cho 8 hộp quà (chống double-fire) ---- */
  function bindGiftNodes() {
    if (state.bound) return;
    const nodes = window.GIFT_NODES;
    if (!Array.isArray(nodes) || !nodes.length) return;
    state.bound = true;

    nodes.forEach(node => {
      if (!node || !node.el) return;
      let downId = null;
      let downX = 0;
      let downY = 0;
      let lastPointerTrigger = 0;

      node.el.addEventListener('pointerdown', e => {
        if (e.button != null && e.button !== 0) return;
        if (!isMainActive()) return;
        // Ngăn #main bắn tim nền cùng lúc khi bấm vào hộp quà
        e.stopPropagation();
        if (state.locked) return;
        downId = e.pointerId;
        downX = e.clientX;
        downY = e.clientY;
      });

      node.el.addEventListener('pointerup', e => {
        if (!isMainActive()) return;
        e.stopPropagation();
        if (downId === null || e.pointerId !== downId) return;
        const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
        downId = null;
        if (moved > 18 || state.locked) return;
        lastPointerTrigger = performance.now();
        openGift(node);
      });

      node.el.addEventListener('pointercancel', () => {
        downId = null;
      });

      // Hỗ trợ click tổng hợp từ trình duyệt / thiết bị trợ năng mà không bị nhân đôi với pointerup
      node.el.addEventListener('click', e => {
        if (!isMainActive()) return;
        e.stopPropagation();
        if (performance.now() - lastPointerTrigger < 500) return;
        if (state.locked) return;
        openGift(node);
      });

      // Hỗ trợ bàn phím Enter / Space
      node.el.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (!isMainActive()) return;
        e.preventDefault();
        e.stopPropagation();
        if (state.locked) return;
        openGift(node);
      });
    });
  }

  /* ---- Cập nhật kích thước hộp sân khấu khi xoay màn hình / resize ---- */
  function handleResize() {
    if (!state.isOpen || !moverEl) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const targetBoxPx = clamp(Math.min(W, H) * 0.36, 130, 185);
    const stagePx = targetBoxPx * (220 / 104);
    moverEl.style.setProperty('--stage-px', `${stagePx.toFixed(1)}px`);
  }

  /* ---- Theo dõi tiến trình mở khóa & hoàn tất dòng chữ "Merry Christmas" ---- */
  function startLifecycleWatcher() {
    const poll = setInterval(() => {
      if (!state.bound) bindGiftNodes();

      if (isMainActive() && !state.preloaded) {
        state.preloaded = true;
        triggerPreload();
      }

      if (isMainActive() && isTitleDone()) {
        showHintIfEligible();
        clearInterval(poll);
      } else if (state.hintDismissed && state.preloaded && state.bound) {
        clearInterval(poll);
      }
    }, 180);
  }

  function init() {
    buildUI();
    bindGiftNodes();
    startLifecycleWatcher();
    window.addEventListener('resize', handleResize, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
