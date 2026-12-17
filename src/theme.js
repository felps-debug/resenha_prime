// Tema do Resenha: modo (escuro, claro, seguir o sistema) e cor de destaque.
// A escolha fica no aparelho (localStorage) e também na conta (user_metadata do Supabase Auth),
// para valer em outro aparelho. O theme-init.js lê o que está salvo antes da folha de estilos.

export const MODE_KEY = 'resenha:tema';
export const ACCENT_KEY = 'resenha:destaque';
export const VARS_KEY = 'resenha:destaque-vars';
export const STYLE_KEY = 'resenha:estilo';
export const DEFAULT_ACCENT = '#FF6B3D';
export const MODES = ['dark', 'light', 'system'];
export const ACCENTS = [
  ['Laranja', '#FF6B3D'], ['Gelo', '#C5CDD8'], ['Areia', '#CDB89A'], ['Sálvia', '#9CB39A'], ['Azul', '#4C8DFF'], ['Verde', '#2FBF71'], ['Roxo', '#9B6BFF'],
  ['Rosa', '#FF5C9A'], ['Amarelo', '#F2B630'], ['Vermelho', '#E5484D']
];

// Estilos de fundo, todos sóbrios. As cores de cada um ficam no style.css (data-style).
// prev = [trilho, lateral, área principal] para desenhar a miniatura na tela de Aparência.
export const STYLES = [
  { id: 'grafite', name: 'Grafite', desc: 'O padrão', dark: ['#0E0F13', '#14161B', '#191B21'], light: ['#E9E8E4', '#F3F2EF', '#FBFBF9'] },
  { id: 'breu', name: 'Breu', desc: 'Preto puro, bom pra OLED', dark: ['#000000', '#0A0A0B', '#0F0F10'], light: ['#EDEDED', '#F7F7F7', '#FFFFFF'] },
  { id: 'nevoa', name: 'Névoa', desc: 'Cinza suave, menos contraste', dark: ['#1E2024', '#24272B', '#2A2D32'], light: ['#DCDDDF', '#E6E7E9', '#EFF0F1'] },
  { id: 'ardosia', name: 'Ardósia', desc: 'Cinza frio, puxado pro azul', dark: ['#0D1116', '#121820', '#161D26'], light: ['#E6E9ED', '#F0F3F6', '#F9FAFB'] },
  { id: 'cafe', name: 'Café', desc: 'Cinza quente, puxado pro marrom', dark: ['#12100E', '#181513', '#1D1A17'], light: ['#EDE7DF', '#F5F0EA', '#FBF8F4'] },
  { id: 'oliva', name: 'Oliva', desc: 'Cinza com um fundo de verde', dark: ['#0F110E', '#141713', '#191C17'], light: ['#E7E9E3', '#F1F3EE', '#FAFBF8'] },
  { id: 'ameixa', name: 'Ameixa', desc: 'Cinza com um fundo de vinho', dark: ['#110F12', '#171418', '#1C191D'], light: ['#EBE7EC', '#F4F1F5', '#FBF9FB'] }
];
export const DEFAULT_STYLE = 'grafite';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
};

export function isHex(v) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v); }
export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex([r, g, b]) {
  return '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function mix(rgb, to, t) { return rgb.map((c, i) => c + (to[i] - c) * t); }

// Todas as variáveis que dependem da cor de destaque, para o tema escuro e para o claro.
export function accentVars(hex, resolved) {
  const rgb = hexToRgb(hex);
  const light = resolved === 'light';
  const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  return {
    '--accent': hex.toUpperCase(),
    '--accent-rgb': rgb.join(', '),
    '--accent-h': toHex(mix(rgb, WHITE, 0.12)),
    '--on-accent': hex.toUpperCase() === DEFAULT_ACCENT ? '#1A0F0A' : '#14161B',
    '--accent-soft': `rgba(${rgb.join(', ')}, ${light ? 0.14 : 0.16})`,
    '--accent-ink': toHex(light ? mix(rgb, BLACK, 0.3) : mix(rgb, WHITE, 0.45)),
    '--link': toHex(light ? mix(rgb, BLACK, 0.22) : mix(rgb, WHITE, 0.2))
  };
}

let prefs = { mode: 'dark', accent: DEFAULT_ACCENT, style: DEFAULT_STYLE };
let account = null; // { sb }
let remoteTimer = null;
const listeners = new Set();
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;

export function getPrefs() { return { ...prefs }; }
export function resolvedTheme() {
  if (prefs.mode === 'light' || prefs.mode === 'dark') return prefs.mode;
  return media && media.matches ? 'light' : 'dark';
}
export function onThemeChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

function cleanMode(m) { return MODES.includes(m) ? m : 'dark'; }
function cleanAccent(a) { return isHex(a) ? a.toUpperCase() : DEFAULT_ACCENT; }
function cleanStyle(v) { return STYLES.some((x) => x.id === v) ? v : DEFAULT_STYLE; }

export function loadLocal() {
  const m = store.get(MODE_KEY);
  prefs = { mode: m ? cleanMode(m) : 'system', accent: cleanAccent(store.get(ACCENT_KEY)), style: cleanStyle(store.get(STYLE_KEY)) };
  return prefs;
}

export function applyPrefs() {
  const root = document.documentElement;
  const resolved = resolvedTheme();
  root.dataset.theme = resolved;
  root.dataset.themeMode = prefs.mode;
  if (prefs.style === DEFAULT_STYLE) delete root.dataset.style; else root.dataset.style = prefs.style;
  for (const [k, v] of Object.entries(accentVars(prefs.accent, resolved))) {
    if (prefs.accent === DEFAULT_ACCENT && k !== '--accent-rgb') root.style.removeProperty(k);
    else root.style.setProperty(k, v);
  }
  if (prefs.accent === DEFAULT_ACCENT) root.style.removeProperty('--accent-rgb');
  const meta = document.querySelector('meta[name="theme-color"]');
  const st = STYLES.find((x) => x.id === prefs.style) || STYLES[0];
  if (meta) meta.content = st[resolved][1];
  // O theme-init.js usa isto para pintar certo no próximo carregamento.
  store.set(VARS_KEY, JSON.stringify({
    dark: accentVars(prefs.accent, 'dark'), light: accentVars(prefs.accent, 'light'), isDefault: prefs.accent === DEFAULT_ACCENT
  }));
  for (const fn of listeners) fn(getPrefs(), resolved);
}

function saveRemote() {
  if (!account) return;
  clearTimeout(remoteTimer);
  remoteTimer = setTimeout(() => {
    account.sb.auth.updateUser({ data: { resenha_tema: { mode: prefs.mode, accent: prefs.accent, style: prefs.style } } }).catch(() => {});
  }, 600);
}

export function setPrefs(patch, { remote = true } = {}) {
  const next = { ...prefs };
  if (patch.mode !== undefined) next.mode = cleanMode(patch.mode);
  if (patch.accent !== undefined) next.accent = cleanAccent(patch.accent);
  if (patch.style !== undefined) next.style = cleanStyle(patch.style);
  prefs = next;
  store.set(MODE_KEY, prefs.mode);
  store.set(ACCENT_KEY, prefs.accent);
  store.set(STYLE_KEY, prefs.style);
  applyPrefs();
  if (remote) saveRemote();
}

// Liga o tema à conta: se a conta já tem uma escolha, ela vale neste aparelho também.
export function attachAccount(sb, user) {
  account = { sb };
  const saved = user && user.user_metadata && user.user_metadata.resenha_tema;
  if (saved && (MODES.includes(saved.mode) || isHex(saved.accent))) {
    setPrefs({ mode: saved.mode, accent: saved.accent, ...(saved.style ? { style: saved.style } : {}) }, { remote: false });
  } else if (store.get(MODE_KEY) || store.get(ACCENT_KEY) || store.get(STYLE_KEY)) {
    saveRemote(); // a escolha deste aparelho sobe para a conta
  }
}

// Alterna entre claro e escuro (botão do topo). Sai do modo "sistema".
export function toggleMode() {
  setPrefs({ mode: resolvedTheme() === 'light' ? 'dark' : 'light' });
}

export function initTheme() {
  loadLocal();
  applyPrefs();
  if (media) media.addEventListener('change', () => { if (prefs.mode === 'system') applyPrefs(); });
}
