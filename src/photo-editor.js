// Editor de foto antes do upload (foto de perfil, ícone da sala e banner).
// Arrastar move; pontos dos cantos escalam proporcional; pontos das laterais esticam X ou Y;
// ponto de cima gira (encaixa em 0/90/180, Shift solta); roda do mouse ou pinça dão zoom.
// Devolve um File PNG já no formato certo, ou null se a pessoa cancelar. GIF passa direto (mantém a animação).

const SHAPES = {
  avatar: { aspect: 1, mask: 'circle', out: [512, 512], title: 'Ajustar foto de perfil' },
  icon: { aspect: 1, mask: 'round', out: [512, 512], title: 'Ajustar ícone da sala' },
  banner: { aspect: 2.5, mask: 'rect', out: [1440, 576], title: 'Ajustar banner' }
};
const MIN_SCALE = 0.2;
const MAX_SCALE = 6;
const ROT_OFF = 28;
const MAX_SIDE = 2048; // reduz fotos enormes ao abrir para o editor não pesar

async function isGif(file) {
  const b = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38;
}

async function loadImage(file) {
  let src;
  try {
    src = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (_) {
    src = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad')); };
      img.src = url;
    });
  }
  const w = src.width, hgt = src.height;
  if (!w || !hgt) throw new Error('bad');
  const k = Math.min(1, MAX_SIDE / Math.max(w, hgt));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(hgt * k));
  const cx = c.getContext('2d');
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(src, 0, 0, c.width, c.height);
  if (src.close) src.close();
  return c;
}

export async function editPhoto(file, kind = 'avatar') {
  if (!file) return null;
  if (file.size > 25 * 1024 * 1024) throw new Error('Imagem grande demais (máximo 25 MB).');
  if (await isGif(file)) return file;
  let img;
  try { img = await loadImage(file); } catch (_) { throw new Error('Não consegui ler essa imagem.'); }
  return new Promise((resolve) => openEditor(img, SHAPES[kind] || SHAPES.avatar, resolve));
}

function roundPath(c, x, y, w, hgt, r) {
  const rr = Math.min(r, w / 2, hgt / 2);
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + hgt, rr);
  c.arcTo(x + w, y + hgt, x, y + hgt, rr);
  c.arcTo(x, y + hgt, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

const ICONS = {
  close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  center: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
  reset: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  minus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
};

function previewMarkup(shape) {
  if (shape.mask === 'circle') {
    return '<div class="pe-prev-row"><canvas class="pe-prev circle" data-w="96" data-h="96"></canvas><canvas class="pe-prev circle" data-w="40" data-h="40"></canvas><canvas class="pe-prev circle" data-w="24" data-h="24"></canvas></div><p class="pe-prev-note">No perfil, no chat e na lista da call</p>';
  }
  if (shape.mask === 'round') {
    return '<div class="pe-prev-row"><canvas class="pe-prev circle" data-w="56" data-h="56"></canvas><canvas class="pe-prev round" data-w="56" data-h="56"></canvas></div><p class="pe-prev-note">Na barra de salas: normal e selecionada</p>';
  }
  return '<canvas class="pe-prev banner" data-w="240" data-h="96"></canvas><p class="pe-prev-note">No topo do seu cartão de perfil</p>';
}

function openEditor(img, shape, done) {
  const prevFocus = document.activeElement;
  const touchFirst = matchMedia('(pointer: coarse)').matches;
  const bg = document.createElement('div');
  bg.className = 'pe-bg';
  bg.innerHTML = `
    <div class="pe" role="dialog" aria-modal="true" aria-label="${shape.title}" tabindex="-1">
      <div class="pe-head">
        <h2>${shape.title}</h2>
        <button type="button" class="icon-btn pe-x" aria-label="Fechar">${ICONS.close}</button>
      </div>
      <div class="pe-main">
        <div class="pe-stage${shape.mask === 'rect' ? ' wide' : ''}">
          <canvas class="pe-canvas" tabindex="0" aria-label="Área de ajuste da foto. Setas movem, mais e menos dão zoom."></canvas>
          <div class="pe-badges"><span class="pe-badge pe-scale">100%</span><span class="pe-badge pe-rot" hidden>0°</span></div>
          <div class="pe-hint">${touchFirst ? 'Arraste pra mover · pinça pra zoom · pontos esticam e giram' : 'Arraste pra mover · roda do mouse dá zoom · pontos esticam e giram'}</div>
        </div>
        <div class="pe-side">
          <span class="pe-label">Prévia</span>
          ${previewMarkup(shape)}
          <div class="pe-zoom">
            <button type="button" class="icon-btn pe-zout" aria-label="Diminuir zoom">${ICONS.minus}</button>
            <input type="range" class="pe-range" min="20" max="600" step="1" value="100" aria-label="Zoom">
            <button type="button" class="icon-btn pe-zin" aria-label="Aumentar zoom">${ICONS.plus}</button>
          </div>
          <div class="pe-tools">
            <button type="button" class="pe-tool pe-center" aria-label="Centralizar">${ICONS.center}<span>Centralizar</span></button>
            <button type="button" class="pe-tool pe-rot90" aria-label="Girar 90 graus">${ICONS.rotate}<span>Girar 90°</span></button>
            <button type="button" class="pe-tool pe-reset" aria-label="Resetar ajustes">${ICONS.reset}<span>Resetar</span></button>
          </div>
        </div>
      </div>
      <div class="pe-foot">
        <button type="button" class="btn secondary pe-cancel">Cancelar</button>
        <button type="button" class="btn primary pe-ok">Usar ${shape.mask === 'rect' ? 'banner' : shape.mask === 'round' ? 'ícone' : 'foto'}</button>
      </div>
    </div>`;
  document.body.append(bg);

  const q = (s) => bg.querySelector(s);
  const box = q('.pe');
  const stage = q('.pe-stage');
  const canvas = q('.pe-canvas');
  const ctx = canvas.getContext('2d');
  const range = q('.pe-range');
  const previews = [...bg.querySelectorAll('.pe-prev')];
  const rootCss = getComputedStyle(document.documentElement);
  const cssVar = (n, fb) => rootCss.getPropertyValue(n).trim() || fb;
  const ACC = cssVar('--accent', '#FF6B3D');
  const BG = cssVar('--bg-0', '#0E0F13');

  const st = {
    sx: 1, sy: 1, px: 0, py: 0, rot: 0,
    selected: true, action: null, hover: null, grid: false,
    W: 0, H: 0, crop: { x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0 },
    d: null // dados do arraste
  };
  const pointers = new Map();
  let pinch = null;
  let gridTimer = null;
  let closed = false;

  // ---------- geometria ----------
  const metrics = () => {
    const c = st.crop;
    if (!c.w) return null;
    const base = Math.max(c.w / img.width, c.h / img.height);
    return {
      base, iw: img.width, ih: img.height,
      halfW: (img.width * base * st.sx) / 2,
      halfH: (img.height * base * st.sy) / 2,
      cx: c.cx + st.px * c.w,
      cy: c.cy + st.py * c.w,
      rad: (st.rot * Math.PI) / 180
    };
  };
  const toCanvas = (lx, ly, m) => {
    const cos = Math.cos(m.rad), sin = Math.sin(m.rad);
    return { x: m.cx + lx * cos - ly * sin, y: m.cy + lx * sin + ly * cos };
  };
  const toLocal = (x, y, m) => {
    const dx = x - m.cx, dy = y - m.cy;
    const cos = Math.cos(-m.rad), sin = Math.sin(-m.rad);
    return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
  };
  const handles = (m) => ({
    tl: toCanvas(-m.halfW, -m.halfH, m), tr: toCanvas(m.halfW, -m.halfH, m),
    br: toCanvas(m.halfW, m.halfH, m), bl: toCanvas(-m.halfW, m.halfH, m),
    mt: toCanvas(0, -m.halfH, m), mb: toCanvas(0, m.halfH, m),
    ml: toCanvas(-m.halfW, 0, m), mr: toCanvas(m.halfW, 0, m),
    rotate: toCanvas(0, -m.halfH - ROT_OFF, m)
  });
  const hitTest = (x, y, touch) => {
    const m = metrics();
    if (!m) return null;
    const r = touch ? 20 : 11;
    if (st.selected) {
      const hs = handles(m);
      for (const k of ['rotate', 'tl', 'tr', 'br', 'bl', 'mt', 'mb', 'ml', 'mr']) {
        if (Math.hypot(x - hs[k].x, y - hs[k].y) <= (k === 'rotate' ? r + 4 : r)) return k;
      }
    }
    const l = toLocal(x, y, m);
    if (Math.abs(l.x) <= m.halfW && Math.abs(l.y) <= m.halfH) return 'move';
    // fora da imagem mas dentro do recorte também move (foto pequena demais não "some" do alcance)
    const c = st.crop;
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return 'move';
    return null;
  };
  const cursorFor = (k) => {
    if (!k) return 'default';
    if (k === 'move' || k === 'rotate') return st.action === k ? 'grabbing' : 'grab';
    const base = { mr: 0, br: 45, mb: 90, bl: 135, ml: 180, tl: 225, mt: 270, tr: 315 };
    const a = (((base[k] + st.rot) % 180) + 180) % 180;
    if (a < 22.5 || a >= 157.5) return 'ew-resize';
    if (a < 67.5) return 'nwse-resize';
    if (a < 112.5) return 'ns-resize';
    return 'nesw-resize';
  };
  const normRot = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  const clampPos = () => {
    st.px = Math.max(-2, Math.min(2, st.px));
    st.py = Math.max(-2, Math.min(2, st.py));
  };
  const zoomBy = (f) => {
    const minF = Math.max(MIN_SCALE / st.sx, MIN_SCALE / st.sy);
    const maxF = Math.min(MAX_SCALE / st.sx, MAX_SCALE / st.sy);
    const k = Math.max(minF, Math.min(maxF, f));
    st.sx *= k; st.sy *= k;
  };

  // ---------- desenho ----------
  const drawImg = (c, ax, ay, aw, ah) => {
    const base = Math.max(aw / img.width, ah / img.height);
    c.save();
    c.translate(ax + aw / 2 + st.px * aw, ay + ah / 2 + st.py * aw);
    c.rotate((st.rot * Math.PI) / 180);
    c.scale(base * st.sx, base * st.sy);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -img.width / 2, -img.height / 2);
    c.restore();
  };
  const maskPath = (c) => {
    const r = st.crop;
    if (shape.mask === 'circle') { c.moveTo(r.cx + r.w / 2, r.cy); c.arc(r.cx, r.cy, r.w / 2, 0, Math.PI * 2); }
    else if (shape.mask === 'round') roundPath(c, r.x, r.y, r.w, r.h, r.w * 0.29);
    else roundPath(c, r.x, r.y, r.w, r.h, 12);
  };

  const drawGizmo = () => {
    const m = metrics();
    if (!m) return;
    const hs = handles(m);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hs.tl.x, hs.tl.y); ctx.lineTo(hs.tr.x, hs.tr.y); ctx.lineTo(hs.br.x, hs.br.y); ctx.lineTo(hs.bl.x, hs.bl.y); ctx.closePath();
    ctx.strokeStyle = ACC; ctx.lineWidth = 1.75; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hs.mt.x, hs.mt.y); ctx.lineTo(hs.rotate.x, hs.rotate.y); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();

    for (const [k, horiz] of [['mt', true], ['mb', true], ['ml', false], ['mr', false]]) {
      const p = hs[k];
      const on = st.hover === k || st.action === k;
      const w = horiz ? (on ? 18 : 15) : (on ? 7 : 6);
      const hh = horiz ? (on ? 7 : 6) : (on ? 18 : 15);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(m.rad);
      ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 4;
      ctx.beginPath(); roundPath(ctx, -w / 2, -hh / 2, w, hh, 4);
      ctx.fillStyle = on ? ACC : '#fff'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = ACC; ctx.stroke();
      ctx.restore();
    }
    for (const k of ['tl', 'tr', 'br', 'bl']) {
      const p = hs[k];
      const on = st.hover === k || st.action === k;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, on ? 7.5 : 6, 0, Math.PI * 2);
      ctx.fillStyle = on ? ACC : '#fff'; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = ACC; ctx.stroke();
      ctx.restore();
    }
    const rp = hs.rotate;
    const ron = st.hover === 'rotate' || st.action === 'rotate';
    const rr = ron ? 12 : 10.5;
    ctx.save();
    ctx.translate(rp.x, rp.y);
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 5;
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.fillStyle = ron ? ACC : '#fff'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = ACC; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = ron ? '#fff' : ACC; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -Math.PI * 0.75, Math.PI * 0.65); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.5, -4.5); ctx.lineTo(-4.8, -3.5); ctx.lineTo(-3.2, -1.4); ctx.stroke();
    ctx.restore();

    if (st.action === 'rotate') {
      const label = `${Math.round(st.rot)}°`;
      ctx.save();
      ctx.font = '700 11px Geist, system-ui, sans-serif';
      const bw = ctx.measureText(label).width + 14, bh = 22;
      const bx = rp.x - bw / 2, by = rp.y - rr - bh - 8;
      ctx.fillStyle = 'rgba(10,11,14,.9)';
      ctx.beginPath(); roundPath(ctx, bx, by, bw, bh, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, rp.x, by + bh / 2);
      ctx.restore();
    }
  };

  const renderStage = () => {
    const { W, H, crop } = st;
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    drawImg(ctx, crop.x, crop.y, crop.w, crop.h);
    // escurece fora do recorte
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); maskPath(ctx);
    ctx.fillStyle = 'rgba(8, 9, 12, .64)'; ctx.fill('evenodd');
    ctx.restore();
    if (st.grid) {
      ctx.save();
      ctx.beginPath(); maskPath(ctx); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const t of [1 / 3, 2 / 3]) {
        ctx.moveTo(crop.x + crop.w * t, crop.y); ctx.lineTo(crop.x + crop.w * t, crop.y + crop.h);
        ctx.moveTo(crop.x, crop.y + crop.h * t); ctx.lineTo(crop.x + crop.w, crop.y + crop.h * t);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath(); maskPath(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    if (st.selected) drawGizmo();
  };

  const renderPreviews = () => {
    const dpr = window.devicePixelRatio || 1;
    for (const p of previews) {
      const w = Number(p.dataset.w), hh = Number(p.dataset.h);
      if (p.width !== Math.round(w * dpr)) { p.width = Math.round(w * dpr); p.height = Math.round(hh * dpr); }
      const c = p.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, hh);
      drawImg(c, 0, 0, w, hh);
    }
  };

  const syncUi = () => {
    const sx = Math.round(st.sx * 100), sy = Math.round(st.sy * 100);
    q('.pe-scale').textContent = sx === sy ? `${sx}%` : `X ${sx}% · Y ${sy}%`;
    const rot = Math.round(st.rot);
    q('.pe-rot').hidden = rot === 0;
    q('.pe-rot').textContent = `${rot}°`;
    q('.pe-hint').classList.toggle('off', Boolean(st.action) || pointers.size > 0);
    if (document.activeElement !== range) range.value = String(Math.round(Math.sqrt(st.sx * st.sy) * 100));
  };

  const renderAll = () => { syncUi(); renderStage(); renderPreviews(); };

  const flashGrid = () => {
    st.grid = true;
    clearTimeout(gridTimer);
    gridTimer = setTimeout(() => { if (!st.action) { st.grid = false; renderStage(); } }, 550);
  };

  const resize = () => {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = window.devicePixelRatio || 1;
    st.W = r.width; st.H = r.height;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = shape.aspect === 1 ? Math.min(st.W, st.H) * 0.6 : Math.min(st.W * 0.84, st.H * 0.56 * shape.aspect);
    const hh = w / shape.aspect;
    st.crop = { x: (st.W - w) / 2, y: (st.H - hh) / 2, w, h: hh, cx: st.W / 2, cy: st.H / 2 };
    renderAll();
  };

  // ---------- ponteiro ----------
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const pinchInfo = () => {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    const pt = pos(e);
    pointers.set(e.pointerId, pt);
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      st.action = null;
      const p = pinchInfo();
      pinch = { ...p, sx: st.sx, sy: st.sy, px: st.px, py: st.py };
      st.grid = true;
      renderAll();
      return;
    }
    if (pointers.size > 2) return;
    const hit = hitTest(pt.x, pt.y, e.pointerType === 'touch');
    if (!hit) {
      if (st.selected) { st.selected = false; st.hover = null; renderAll(); }
      return;
    }
    st.selected = true;
    st.action = hit;
    st.grid = true;
    const m = metrics();
    st.d = { x: pt.x, y: pt.y, px: st.px, py: st.py, sx: st.sx, sy: st.sy, halfW: m.halfW, halfH: m.halfH, anchor: null };
    const anchors = {
      tl: [m.halfW, m.halfH], tr: [-m.halfW, m.halfH], br: [-m.halfW, -m.halfH], bl: [m.halfW, -m.halfH],
      ml: [m.halfW, 0], mr: [-m.halfW, 0], mt: [0, m.halfH], mb: [0, -m.halfH]
    };
    if (anchors[hit]) st.d.anchor = toCanvas(anchors[hit][0], anchors[hit][1], m);
    canvas.style.cursor = cursorFor(hit);
    renderAll();
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = pos(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, pt);

    if (pinch && pointers.size >= 2) {
      e.preventDefault();
      const p = pinchInfo();
      st.sx = pinch.sx; st.sy = pinch.sy;
      zoomBy(p.dist / pinch.dist);
      st.px = pinch.px + (p.mx - pinch.mx) / st.crop.w;
      st.py = pinch.py + (p.my - pinch.my) / st.crop.w;
      clampPos();
      renderAll();
      return;
    }

    if (!st.action) {
      if (e.pointerType === 'touch') return;
      const hit = hitTest(pt.x, pt.y, false);
      if (hit !== st.hover) { st.hover = hit; if (st.selected) renderStage(); }
      canvas.style.cursor = cursorFor(hit);
      return;
    }

    e.preventDefault();
    const a = st.action;
    const m = metrics();
    const d = st.d;

    if (a === 'move') {
      st.px = d.px + (pt.x - d.x) / st.crop.w;
      st.py = d.py + (pt.y - d.y) / st.crop.w;
      clampPos();
      renderAll();
      return;
    }

    if (a === 'rotate') {
      let deg = normRot((Math.atan2(pt.y - m.cy, pt.x - m.cx) * 180) / Math.PI + 90);
      if (!e.shiftKey) {
        for (const t of [0, 90, -90, 180, -180]) {
          if (Math.abs(deg - t) < 3.5) { deg = t === -180 ? 180 : t; break; }
        }
      }
      st.rot = deg;
      renderAll();
      return;
    }

    const an = d.anchor;
    const cosN = Math.cos(-m.rad), sinN = Math.sin(-m.rad);
    const cosP = Math.cos(m.rad), sinP = Math.sin(m.rad);
    const dx = pt.x - an.x, dy = pt.y - an.y;
    const lx = dx * cosN - dy * sinN;
    const ly = dx * sinN + dy * cosN;
    let nsx = d.sx, nsy = d.sy, ox = 0, oy = 0;
    const fullW = m.iw * m.base, fullH = m.ih * m.base;

    if (a === 'ml' || a === 'mr') {
      const s = a === 'mr' ? 1 : -1;
      nsx = Math.max(MIN_SCALE, Math.min(MAX_SCALE, (lx * s) / fullW));
      ox = (s * fullW * nsx) / 2;
    } else if (a === 'mt' || a === 'mb') {
      const s = a === 'mb' ? 1 : -1;
      nsy = Math.max(MIN_SCALE, Math.min(MAX_SCALE, (ly * s) / fullH));
      oy = (s * fullH * nsy) / 2;
    } else {
      const sx = a.includes('r') ? 1 : -1;
      const sy = a.includes('b') ? 1 : -1;
      if (e.shiftKey) {
        nsx = Math.max(MIN_SCALE, Math.min(MAX_SCALE, (lx * sx) / fullW));
        nsy = Math.max(MIN_SCALE, Math.min(MAX_SCALE, (ly * sy) / fullH));
      } else {
        const w0 = d.halfW * 2, h0 = d.halfH * 2;
        let f = (lx * sx * w0 + ly * sy * h0) / (w0 * w0 + h0 * h0);
        const minF = Math.max(MIN_SCALE / d.sx, MIN_SCALE / d.sy);
        const maxF = Math.min(MAX_SCALE / d.sx, MAX_SCALE / d.sy);
        f = Math.max(minF, Math.min(maxF, f));
        nsx = d.sx * f; nsy = d.sy * f;
      }
      ox = (sx * fullW * nsx) / 2;
      oy = (sy * fullH * nsy) / 2;
    }
    const ncx = an.x + ox * cosP - oy * sinP;
    const ncy = an.y + ox * sinP + oy * cosP;
    st.sx = nsx; st.sy = nsy;
    st.px = (ncx - st.crop.cx) / st.crop.w;
    st.py = (ncy - st.crop.cy) / st.crop.w;
    clampPos();
    renderAll();
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (pinch && pointers.size < 2) {
      pinch = null;
      st.grid = false;
      // o dedo que ficou recomeça como arraste, sem pulo
      if (pointers.size === 1) {
        const [p] = [...pointers.values()];
        st.action = 'move';
        st.d = { x: p.x, y: p.y, px: st.px, py: st.py, sx: st.sx, sy: st.sy, halfW: 0, halfH: 0, anchor: null };
      }
      renderAll();
      return;
    }
    if (!st.action || pointers.size) { renderAll(); return; }
    st.action = null;
    st.grid = false;
    if (e.pointerType !== 'touch') {
      const pt = pos(e);
      st.hover = hitTest(pt.x, pt.y, false);
      canvas.style.cursor = cursorFor(st.hover);
    }
    renderAll();
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.08 : 1 / 1.08);
    flashGrid();
    renderAll();
  }, { passive: false });

  // ---------- controles ----------
  range.addEventListener('input', () => {
    const target = Number(range.value) / 100;
    zoomBy(target / Math.sqrt(st.sx * st.sy));
    flashGrid();
    renderAll();
  });
  q('.pe-zin').addEventListener('click', () => { zoomBy(1.15); flashGrid(); renderAll(); });
  q('.pe-zout').addEventListener('click', () => { zoomBy(1 / 1.15); flashGrid(); renderAll(); });
  q('.pe-center').addEventListener('click', () => { st.px = 0; st.py = 0; renderAll(); });
  q('.pe-rot90').addEventListener('click', () => { st.rot = normRot(Math.round(st.rot) + 90); if (st.rot === -180) st.rot = 180; renderAll(); });
  q('.pe-reset').addEventListener('click', () => { st.sx = 1; st.sy = 1; st.px = 0; st.py = 0; st.rot = 0; renderAll(); });

  const close = (result) => {
    if (closed) return;
    closed = true;
    clearTimeout(gridTimer);
    window.removeEventListener('resize', resize);
    ro.disconnect();
    bg.remove();
    if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
    done(result);
  };

  const exportFile = () => new Promise((resolve) => {
    const [ow, oh] = shape.out;
    const out = document.createElement('canvas');
    out.width = ow; out.height = oh;
    const c = out.getContext('2d');
    drawImg(c, 0, 0, ow, oh);
    out.toBlob((blob) => resolve(blob ? new File([blob], 'foto.png', { type: 'image/png' }) : null), 'image/png');
  });

  q('.pe-ok').addEventListener('click', async () => {
    const ok = q('.pe-ok');
    ok.disabled = true;
    const f = await exportFile();
    close(f);
  });
  q('.pe-cancel').addEventListener('click', () => close(null));
  q('.pe-x').addEventListener('click', () => close(null));
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(null); });

  bg.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(null); return; }
    if (e.key === 'Tab') {
      const items = [...box.querySelectorAll('button:not([disabled]), input, canvas[tabindex]')];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      return;
    }
    if (document.activeElement !== canvas) return;
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) { e.preventDefault(); st.px += moves[e.key][0]; st.py += moves[e.key][1]; clampPos(); renderAll(); return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.08); renderAll(); return; }
    if (e.key === '-') { e.preventDefault(); zoomBy(1 / 1.08); renderAll(); return; }
    if (e.key === 'Enter') { e.preventDefault(); q('.pe-ok').click(); }
  });

  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  window.addEventListener('resize', resize);
  resize();
  q('.pe-ok').focus({ preventScroll: true });
}
