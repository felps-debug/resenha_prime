const test = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');

function loadModule(file) {
  const [out] = esbuild.buildSync({
    entryPoints: [file],
    bundle: true,
    format: 'cjs',
    write: false,
  }).outputFiles;
  const mod = { exports: {} };
  new Function('module', out.text)(mod);
  return mod.exports;
}
const { frameId, NONE, items, names, title, stageAt } = loadModule('src/frame-catalog.js');
const { init, update, act } = loadModule('src/frame-universes.js');

test('catálogo e atributos LiveKit preservam os IDs e incluem Exu', () => {
  assert.equal(names.length + items.length, 32);
  const titles = new Set();
  for (let i = 0; i <= 31; i++) {
    assert.equal(frameId(String(i)), i);
    titles.add(title(i));
  }
  assert.equal(titles.size, 32);
  assert.equal(title(31), 'Exu');
  for (const bad of [null, undefined, false, '', '-1', 32, 1.5, '3e0', '__proto__', {}])
    assert.equal(frameId(bad), NONE);
});

test('marcos usam os segundos da sessão individual, inclusive na troca de moldura', () => {
  assert.deepEqual(
    [-1, 0, 299, 300, 899, 900, 1799, 1800, 3599, 3600, 7200].map(stageAt),
    [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4],
  );
});

test('Degelo responde à fala, se recupera no silêncio e não afeta outro participante', () => {
  const a = init(1),
    b = init(1);
  function advance(energy, seconds) {
    for (let i = 0; i < seconds * 30; i++) update(a, { energy, pointer: { near: false, a: 0 } }, 1 / 30);
  }
  advance(1, 4);
  assert.ok(a.snow < 0.1);
  assert.equal(b.snow, 1);
  advance(0, 10);
  assert.equal(a.snow, 1);
});

test('A fome não empilha mordidas e Trama prende dois pontos distintos', () => {
  const s = init(0);
  assert.equal(act(s, 0), true);
  assert.equal(act(s, 1), false);
  const web = init(8);
  act(web, 1);
  act(web, 2);
  assert.deepEqual(web.web, [[1, 2]]);
});
