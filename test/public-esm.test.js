const test = require('node:test');
const assert = require('node:assert/strict');

// Sem isto a Vercel converte public/dist de ESM para CommonJS e o app quebra com "require is not defined".
test('os arquivos do navegador são marcados como ESM', () => {
  assert.equal(require('../public/package.json').type, 'module');
});
