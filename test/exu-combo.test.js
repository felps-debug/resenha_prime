const test = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const [bundle] = esbuild.buildSync({ entryPoints: ['src/exu-combo.js'], bundle: true, format: 'cjs', write: false }).outputFiles;
const mod = { exports: {} };
new Function('module', bundle.text)(mod);
const { comboPairs, comboPath } = mod.exports;

test('combo é estável e conecta somente quem usa a moldura', () => {
  assert.deepEqual(comboPairs([]), []);
  assert.deepEqual(comboPairs([{ id: 'b' }]), []);
  const pairs = comboPairs([{ id: 'c' }, { id: 'a' }, { id: 'b' }]);
  assert.deepEqual(pairs.map(pair => pair.map(p => p.id)), [['a', 'b'], ['b', 'c']]);
});

test('traço respeita a posição dos avatares e não cobre retratos sobrepostos', () => {
  const first = { left: 10, top: 20, width: 80, height: 80 };
  assert.equal(comboPath(first, { ...first, left: 20 }), '');
  const line = comboPath(first, { ...first, left: 210 });
  assert.match(line, /^M94 60 Q/);
  assert.match(line, /T206 60$/);
});
