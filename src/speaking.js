// Quem está falando, medido no próprio aparelho (como o Discord faz): o volume de cada áudio da call
// é lido aqui, a cada 50 ms, sem esperar a lista de "quem fala" que o servidor da LiveKit manda em intervalos.

const THRESHOLD = 0.03; // volume (RMS) a partir do qual conta como fala
const HOLD_MS = 280;    // segura a borda um pouco depois da última sílaba, para não piscar
const TICK_MS = 50;

let ctx = null;
let timer = null;
let listener = null;
const monitors = new Map(); // chave -> { identity, getTrack, track, src, an, buf, until, active }
let speaking = new Set();

export function onSpeakingChange(fn) { listener = fn; }
export function isWatched(identity) {
  for (const m of monitors.values()) if (m.identity === identity) return true;
  return false;
}
export function speakingNow(identity) { return speaking.has(identity); }

function audioContext() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function connect(m) {
  const track = m.getTrack();
  if (m.src) { try { m.src.disconnect(); } catch (_) {} m.src = null; }
  m.track = track || null;
  if (!track) return;
  const c = audioContext();
  if (!c) return;
  try {
    m.src = c.createMediaStreamSource(new MediaStream([track]));
    m.src.connect(m.an);
  } catch (_) { m.src = null; }
}

// getTrack: função que devolve o MediaStreamTrack atual (o do microfone muda quando liga/desliga o filtro de ruído)
// active: função opcional; quando devolve false (ex.: microfone mutado), a pessoa não conta como falando
export function watchAudio(key, identity, getTrack, active = null) {
  unwatchAudio(key);
  const c = audioContext();
  if (!c) return;
  const an = c.createAnalyser();
  an.fftSize = 512;
  an.smoothingTimeConstant = 0.1;
  const m = { identity, getTrack, active, track: null, src: null, an, buf: new Float32Array(an.fftSize), until: 0 };
  monitors.set(key, m);
  connect(m);
  if (!timer) timer = setInterval(tick, TICK_MS);
}

export function unwatchAudio(key) {
  const m = monitors.get(key);
  if (!m) return;
  if (m.src) { try { m.src.disconnect(); } catch (_) {} }
  monitors.delete(key);
  if (!monitors.size && timer) { clearInterval(timer); timer = null; }
}

export function unwatchAllAudio() {
  for (const k of [...monitors.keys()]) unwatchAudio(k);
  if (speaking.size) { speaking = new Set(); if (listener) listener(); }
}

// Reutiliza o analisador de cada microfone. Não cria streams no render.
export function voiceEnergy(identity) {
  let energy = 0;
  for (const m of monitors.values()) {
    if (m.identity === identity) energy = Math.max(energy, m.energy || 0);
  }
  return energy;
}

function tick() {
  const now = performance.now();
  const next = new Set();
  for (const m of monitors.values()) {
    const current = m.getTrack();
    if (current !== m.track) connect(m);
    if (!m.src || (m.active && !m.active())) { m.energy = 0; m.until = 0; continue; }
    m.an.getFloatTimeDomainData(m.buf);
    let sum = 0;
    for (let i = 0; i < m.buf.length; i++) sum += m.buf[i] * m.buf[i];
    const rms = Math.sqrt(sum / m.buf.length);
    m.energy = Math.min(1, Math.max(0, (rms - 0.009) * 6.4)) ** 0.68;
    if (rms > THRESHOLD) m.until = now + HOLD_MS;
    if (m.until > now) next.add(m.identity);
  }
  let changed = next.size !== speaking.size;
  if (!changed) for (const id of next) if (!speaking.has(id)) { changed = true; break; }
  if (changed) { speaking = next; if (listener) listener(); }
}
