// Somente para a instância isolada de teste; não conectar na produção.
const { randomUUID } = require('node:crypto');
const { build } = require('esbuild');
const { AccessToken, RoomServiceClient, TrackSource } = require('livekit-server-sdk');
const { chromium } = require(process.env.RESENHA_PLAYWRIGHT);

(async () => {
  const endpoint = 'http://127.0.0.1:17880';
  const apiKey = 'resenhatestkey';
  const secret = 'isolated-test-secret-not-for-production-2026';
  const service = new RoomServiceClient(endpoint, apiKey, secret);
  const room = `resenha-revogacao-${randomUUID()}`;
  const identity = `teste-${randomUUID()}`;
  let browser;
  try {
    const bundle = await build({ stdin: { contents: "import {Room} from 'livekit-client'; window.TestRoom=Room;", resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' });
    async function jwt(restricted) {
      const token = new AccessToken(apiKey, secret, { identity, ttl: '5m' });
      token.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true,
        ...(restricted ? { canPublishSources: [TrackSource.CAMERA, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] } : {}) });
      return token.toJwt();
    }
    const original = await jwt(false);
    await service.createRoom({ name: room, emptyTimeout: 120 });
    browser = await chromium.launch({ executablePath: process.env.RESENHA_CHROME, headless: true });
    const page = await browser.newPage({ bypassCSP: true });
    await page.goto('http://127.0.0.1:31988/');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const connect = token => page.evaluate(async ({ token }) => {
      const client = new window.TestRoom();
      try { await client.connect('ws://127.0.0.1:17880', token); window.testRoom = client; return true; }
      catch (e) { await client.disconnect(); return false; }
    }, { token });
    if (!(await connect(original))) throw Error('Entrada inicial falhou.');
    if (!(await service.listParticipants(room)).some(p => p.identity === identity)) throw Error('Participante não apareceu.');
    await service.removeParticipant(room, identity, { revokeTokenTs: BigInt(Math.floor(Date.now() / 1000) + 1) });
    if (await connect(original)) throw Error('O token antigo ainda permite reconexão.');
    await new Promise(r => setTimeout(r, 2200));
    if (!(await connect(await jwt(true)))) throw Error('Novo token restrito não conseguiu conectar.');
    const participant = await service.getParticipant(room, identity);
    if (participant.permission.canPublishSources.includes(TrackSource.MICROPHONE)) throw Error('Microfone ainda está autorizado.');
    console.log('OK: token anterior recusado e novo token conecta sem permissão para publicar microfone.');
  } finally {
    if (browser) await browser.close();
    try { await service.deleteRoom(room); } catch (_) {}
  }
})().catch(e => { console.error('Falha no teste isolado:', e.message); process.exitCode = 1; });
