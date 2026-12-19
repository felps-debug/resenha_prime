import { h } from './ui.js';
import { items, names, NONE, title, frameId, milestones, stageAt } from './frame-catalog.js';

const active = new Set();
// O palco recria os tiles quando a pessoa silencia ou alguém entra.
// Reaproveite a simulação apenas durante a vida do participante LiveKit.
const simulations = new WeakMap();
let raf = 0,
  lastSound = -Infinity;
function tick(now) {
  raf = 0;
  for (const job of active) {
    if (!job.el.isConnected) {
      active.delete(job);
      continue;
    }
    if (document.hidden || !job.el.getClientRects().length) continue;
    const fps = active.size > 6 ? 18 : 30;
    if (now - job.last < 1000 / fps - 1) continue;
    const dt = Math.min(0.1, (now - job.last) / 1000);
    job.last = now;
    try {
      job.paint(now, dt);
    } catch (error) {
      active.delete(job);
      console.warn('Falha na moldura', error);
    }
  }
  if (active.size) raf = requestAnimationFrame(tick);
}

function speak(el) {
  if (performance.now() - lastSound < 8000) return;
  lastSound = performance.now();
  const caption = h('span', { class: 'frame-caption' }, 'Ainda tô com fome.');
  el.append(caption);
  setTimeout(() => caption.remove(), 1800);
  const synth = window.speechSynthesis;
  const voice = synth?.getVoices().find((v) => v.localService && /^pt[-_]BR/i.test(v.lang));
  if (!voice || synth.speaking) return;
  const speech = new SpeechSynthesisUtterance(caption.textContent);
  speech.voice = voice;
  synth.speak(speech);
}

function events(el, fx, action, hold) {
  const point = (e) => {
    const box = el.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width - 0.5) * 112;
    const y = ((e.clientY - box.top) / box.height - 0.5) * 112;
    fx.pointer = { near: true, a: Math.atan2(y, x), x, y };
    const s = fx.live;
    if (s.down) s.drag = Math.min(1, Math.hypot(x - s.x, y - s.y) / 42);
  };
  let timer;
  function cancel() {
    clearTimeout(timer);
    fx.live.down = false;
    fx.live.drag = 0;
  }
  el.addEventListener('pointermove', point);
  el.addEventListener('pointerleave', () => {
    fx.pointer.near = false;
  });
  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    point(e);
    el.setPointerCapture(e.pointerId);
    Object.assign(fx.live, { down: true, x: fx.pointer.x, y: fx.pointer.y });
    if (hold)
      timer = setTimeout(() => {
        if (el.isConnected) action(fx.pointer.a);
      }, 600);
  });
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('pointerup', (e) => {
    if (!e.isPrimary || !fx.live.down) return;
    point(e);
    cancel();
    if (!hold) action(fx.pointer.a);
    if (e.pointerType === 'touch') fx.pointer.near = false;
  });
  el.addEventListener('click', (e) => {
    if (e.detail === 0 && !e.pointerType) action(-0.75);
  });
}

// Uma única fila para os avatares visíveis. Cada participante mantém sua própria física.
export function decorateFrame(el, value, options = {}) {
  const k = frameId(value);
  if (k === NONE) {
    if (options.participant) simulations.delete(options.participant);
    return el;
  }
  const thumb = !!options.thumb;
  const size = thumb ? 112 : 320;
  const canvas = h('canvas', { class: 'avatar-frame', width: size, height: size, 'aria-hidden': 'true' });
  el.classList.add('has-avatar-frame');
  el.append(canvas);
  import('./frame-paint.js')
    .then(async (engine) => {
      await engine.prepare(k);
      if (!el.isConnected) return;
      const previous = options.participant && simulations.get(options.participant);
      const live = previous?.k === k ? previous.live : k >= 16 ? engine.init(k - 16) : null;
      const fx = {
        k,
        live,
        energy: 0,
        phase: previous?.phase || 0,
        changed: -100,
        level: previous?.level || 0,
        pointer: { near: false, a: 0 },
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      };
      if (options.participant) {
        if (live) { live.drag = 0; live.down = false; }
        simulations.set(options.participant, fx);
      }
      if (thumb) return engine.draw(canvas, k, fx, true);
      let dirty = true;
      if (live) {
        const action = (angle) => {
          dirty = true;
          if (engine.act(live, angle) && k === 16 && options.sound?.()) speak(el);
        };
        if (options.interactive) events(el, fx, action, k === 23);
        el.addEventListener('frame-action', () =>
          action(k === 24 && live.pin != null ? live.pin + 1.85 : -0.78),
        );
      }
      const job = {
        el,
        last: 0,
        paint(now, dt) {
          const seconds = options.seconds?.() ?? 0;
          const level = stageAt(seconds);
          if (level !== fx.level) {
            fx.level = level;
            fx.changed = fx.phase;
            dirty = true;
          }
          const target = Math.min(1, Math.max(0, options.energy?.(now) || 0));
          if (fx.reduced && !dirty && Math.abs(target - fx.energy) < 0.1 && (!live || live.age > 2)) return;
          dirty = false;
          fx.energy += (target - fx.energy) * (1 - Math.exp(-dt * (target > fx.energy ? 25 : 6)));
          fx.phase += dt * (1 + fx.energy * 0.92);
          if (live) engine.update(live, fx, dt);
          engine.draw(canvas, k, fx);
        },
      };
      active.add(job);
      if (!raf) raf = requestAnimationFrame(tick);
    })
    .catch((err) => console.warn('Não foi possível abrir a moldura', err));
  return el;
}

export function framePicker(initial, makeAvatar) {
  let current = frameId(initial),
    universe = current >= 16 || current === NONE;
  const preview = h('div', { class: 'frame-preview' });
  const grid = h('div', { class: 'frame-grid' });
  const label = h('strong', { 'aria-live': 'polite' });
  const hint = h('small');
  const button = (text, fn) => h('button', { type: 'button', onClick: fn }, text);
  const sound = h('input', { type: 'checkbox' });
  const audio = h('label', { class: 'check' }, sound, ' Som da mordida neste aparelho');
  sound.checked = localStorage.getItem('resenha:frame-sound') === '1';
  const test = button('Testar ação', () => preview.firstChild.dispatchEvent(new Event('frame-action')));
  const tabs = h(
    'div',
    { class: 'frame-tabs' },
    button('Universos', () => {
      universe = true;
      catalog();
    }),
    button('Originais', () => {
      universe = false;
      catalog();
    }),
    button('Sem moldura', () => select(NONE)),
  );
  const time = h(
    'select',
    { 'aria-label': 'Tempo de call simulado' },
    milestones.map((m, i) => h('option', { value: String(i) }, m ? m + ' min' : 'Início')),
  );
  const voice = h('input', {
    type: 'range',
    min: '0',
    max: '100',
    value: '45',
    'aria-label': 'Volume de voz simulado',
  });
  const controls = h('div', { class: 'frame-controls' }, h('label', {}, 'Simular voz ', voice), time, test);
  function refresh() {
    const item = items[current - 16];
    label.textContent = title(current);
    hint.textContent =
      item?.hint ||
      (current === NONE ? 'A foto aparece sem decoração.' : 'A moldura reage à sua voz e ao tempo na call.');
    audio.hidden = current !== 16;
    test.hidden = !item;
    controls.hidden = current === NONE;
    const avatar = makeAvatar();
    decorateFrame(avatar, current, {
      interactive: true,
      sound: () => sound.checked,
      seconds: () => milestones[+time.value] * 60,
      energy: () => Number(voice.value) / 100,
    });
    if (item) {
      avatar.removeAttribute('aria-hidden');
      avatar.tabIndex = 0;
      avatar.setAttribute('role', 'button');
      avatar.setAttribute('aria-label', 'Testar ' + item.title);
      avatar.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          test.click();
        }
      });
    }
    preview.replaceChildren(avatar);
  }
  function mark() {
    [...tabs.children].forEach((tab, i) =>
      tab.setAttribute('aria-pressed', String(i === 2 ? current === NONE : i === Number(!universe))),
    );
    for (const opt of grid.children) opt.setAttribute('aria-pressed', String(+opt.value === current));
  }
  function select(k) {
    current = k;
    refresh();
    mark();
  }
  function catalog() {
    const values = universe ? items.map((i) => i.id + 16) : names.slice(0, NONE).map((_, i) => i);
    grid.replaceChildren(
      ...values.map((k) => {
        const el = button('', () => select(k));
        el.value = String(k);
        const icon = h('span', { class: 'frame-sample' });
        decorateFrame(icon, k, { thumb: true });
        el.append(icon, title(k));
        return el;
      }),
    );
    mark();
  }
  const root = h(
    'div',
    { class: 'frame-picker' },
    h('span', { class: 'label' }, 'Moldura da call'),
    tabs,
    h('div', { class: 'frame-demo' }, preview, h('div', {}, label, hint, controls, audio)),
    grid,
  );
  catalog();
  return { root, refresh, value: () => current, sound: () => sound.checked };
}
