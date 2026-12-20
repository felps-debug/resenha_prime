// Teste com sala e identidade aleatórias; nunca usa nem altera uma call real.
require('dotenv').config({ quiet: true });
const { randomUUID } = require('node:crypto');
const { build } = require('esbuild');
const { AccessToken, RoomServiceClient } = require('livekit-server-sdk');
const { chromium } = require(process.env.RESENHA_PLAYWRIGHT);

(async () => {
  const suffix = randomUUID();
  const source = `resenha-teste-${suffix}-origem`;
  const destination = `resenha-teste-${suffix}-destino`;
  const identity = `resenha-teste-${suffix}`;
  const url = process.env.LIVEKIT_URL;
  const service = new RoomServiceClient(url.replace(/^ws/, 'http'), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);
  let browser;
  try {
    const bundle = await build({ stdin: { contents: "import {Room,RoomEvent} from 'livekit-client'; window.LivekitTest={Room,RoomEvent};", resolveDir: process.cwd(), sourcefile: 'livekit-test.js' }, bundle: true, write: false, format: 'iife' });
    const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, { identity, ttl: '3m' });
    token.addGrant({ roomJoin: true, room: source, canPublish: true, canSubscribe: true });
    await service.createRoom({ name: source, emptyTimeout: 120 });
    await service.createRoom({ name: destination, emptyTimeout: 120 });
    browser = await chromium.launch({ executablePath: process.env.RESENHA_CHROME, headless: true });
    const page = await browser.newPage({ bypassCSP: true });
    await page.goto('http://127.0.0.1:31988/');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(async ({ url, jwt }) => {
      window.testRoom = new window.LivekitTest.Room();
      await window.testRoom.connect(url, jwt);
    }, { url, jwt: await token.toJwt() });
    if (!(await service.listParticipants(source)).some(p => p.identity === identity)) throw new Error('Participante não entrou na sala de origem.');
    console.log('Participante conectado; testando MoveParticipant.');
    try {
      await service.moveParticipant(source, identity, destination);
    } catch (e) {
      if (/not implemented/i.test(e.message)) {
        console.log('Confirmado: a LiveKit própria não implementa MoveParticipant.');
        return;
      }
      throw e;
    }
    let moved = false;
    for (let i = 0; i < 30; i++) {
      if ((await service.listParticipants(destination)).some(p => p.identity === identity)) { moved = true; break; }
      await new Promise(r => setTimeout(r, 500));
    }
    if (!moved) throw new Error('Participante não apareceu na sala de destino.');
    console.log('OK: participante real conectado foi movido para a sala de destino.');
  } finally {
    if (browser) await browser.close();
    for (const name of [source, destination]) {
      try { await service.deleteRoom(name); } catch (e) { console.error('Não foi possível remover sala de teste:', e.message); }
    }
  }
})().catch(e => { console.error('Falha no teste de movimentação:', e.message); process.exitCode = 1; });
