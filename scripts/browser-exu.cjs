const { chromium } = require(process.env.RESENHA_PLAYWRIGHT);
const { readFileSync } = require('node:fs');
const path = require('node:path');
const os = require('node:os');
(async () => {
  const { users } = JSON.parse(readFileSync(process.env.RESENHA_CARGOS_TEST_FIXTURE, 'utf8'));
  const browser = await chromium.launch({ executablePath: process.env.RESENHA_CHROME, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    await page.goto('http://127.0.0.1:31989/');
    await page.locator('#auth-email').fill(users[0].email);
    await page.locator('#auth-pass').fill(users[0].password);
    await page.locator('#auth-submit').click();
    await page.locator('#rail-rooms .rail-room').first().waitFor({ timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector('#chat-input').disabled, { timeout: 30000 });
    const close = page.locator('#modal-layer .modal-head [aria-label="Fechar"]');
    if (await close.isVisible()) await close.click();
    await page.locator('#me-btn').click();
    await page.getByRole('menuitem', { name: 'Editar perfil' }).click();
    await page.getByRole('button', { name: 'Universos', exact: true }).click();
    await page.getByRole('button', { name: 'Exu', exact: true }).click();
    await page.locator('.frame-demo').screenshot({ path: path.join(os.tmpdir(), 'resenha-moldura-exu.png') });
    console.log('OK: moldura Exu exibida na prévia autenticada.');
  } finally { await browser.close(); }
})().catch(e => { console.error('Falha na prévia Exu:', e.message); process.exitCode = 1; });
