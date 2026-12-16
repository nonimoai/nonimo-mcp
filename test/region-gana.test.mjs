// La región que fija el cliente (NONIMO_REGION) y la zona horaria mandan sobre .ai; la `api` que nombra el Worker solo se adopta
// si es de la lista cerrada y el cliente no ha fijado región. Sin NONIMO_API: así se prueba el camino de verdad (con NONIMO_API
// fijada, la adopción está apagada y una prueba no vería nada). fetch se sustituye: nada sale a la red.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apiDe } from '../src/config.mjs';
import { porLaPagina } from '../src/confirmar.mjs';
import { api } from '../src/red.mjs';

const GW = { id: 'gw123456', base: 'https://gw123456.gw.nonimo.ai' };

// Un Worker de mentira: `iniciar` contesta con la `api` que se le diga; `recoger` confirma.
function conWorker(apiQueNombra, pagina = null) {
  const pedidas = [];
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    const cuerpo = JSON.parse(o.body ?? '{}');
    pedidas.push({ url: String(url), origin: o.headers?.origin, cuerpo });
    const json = cuerpo.accion === 'iniciar'
      ? { ok: true, dispositivo: 'b'.repeat(64), codigo: 'QWERTY', caduca_ms: Date.now() + 15 * 60000, ...(apiQueNombra ? { api: apiQueNombra } : {}), ...(pagina ? { pagina } : {}) }
      : { ok: true, testigo_agente: `ag.NLG-${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}.1800000000000.0.${'a'.repeat(32)}`, caduca_ms: Date.now() + 3600000, confirmado_en_la_pagina: true, operacion: 'conectar' };
    return new Response(JSON.stringify(json), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { pedidas, fin: () => { globalThis.fetch = fetchReal; } };
}

async function enlazar(envExtra, apiQueNombra, { idioma = null, pagina = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'region-gana-'));
  const w = conWorker(apiQueNombra, pagina);
  try {
    const env = { NONIMO_CONFIG_DIR: dir, NODE_TEST_CONTEXT: '1', NONIMO_TEST_OPEN: 'yes', NONIMO_LINK_WAIT_MS: '1', ...envExtra };
    const ctx = { env, cwd: dir, secretos: { apuntar() {} }, idioma };
    const datos = { clave: 'link:gw123456', gw: GW, correo: 'titular@example.test', op: 'conectar' };
    const r1 = await porLaPagina(ctx, datos, (o) => o);
    const r2 = await porLaPagina(ctx, datos, (o) => o);   // recoger: va a la api que se guardó en la primera
    return { r1, r2, pedidas: w.pedidas };
  } finally { w.fin(); fs.rmSync(dir, { recursive: true, force: true }); }
}

test('M1 (0.2.8): con NONIMO_REGION=eu, un Worker que contesta api-us.nonimo.ai NO lleva al cliente a EE. UU.', async () => {
  const { r2, pedidas } = await enlazar({ NONIMO_REGION: 'eu', LANG: 'en_US.UTF-8', TZ: 'America/New_York' }, 'https://api-us.nonimo.ai');
  assert.equal(pedidas[0].url, 'https://api.nonimo.ai/v1/gwagente');
  assert.equal(pedidas[1].url, 'https://api.nonimo.ai/v1/gwagente', 'recoger tiene que seguir en la de Europa');
  assert.equal(r2.si, true);
  assert.equal(r2.api, 'https://api.nonimo.ai', 'la api guardada para la cuenta tiene que ser la de Europa (api.nonimo.ai)');
});

test('0.2.8: con NONIMO_REGION=us todo va a api-us.nonimo.ai, aunque el Worker nombre otra', async () => {
  const { r2, pedidas } = await enlazar({ NONIMO_REGION: 'us', LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }, 'https://api.nonimo.ai');
  assert.deepEqual(pedidas.map((p) => p.url), ['https://api-us.nonimo.ai/v1/gwagente', 'https://api-us.nonimo.ai/v1/gwagente']);
  assert.equal(r2.api, 'https://api-us.nonimo.ai');
  assert.equal(pedidas[0].origin, 'https://nonimo.ai');
});

test('0.2.8: sin región, una cuenta que el Worker pone en EE. UU. (api-us) se queda allí', async () => {
  const { r2, pedidas } = await enlazar({ LANG: 'en_US.UTF-8', TZ: 'America/New_York' }, 'https://api-us.nonimo.ai');
  assert.equal(pedidas[0].url, 'https://api.nonimo.ai/v1/gwagente');
  assert.equal(pedidas[1].url, 'https://api-us.nonimo.ai/v1/gwagente');
  assert.equal(r2.api, 'https://api-us.nonimo.ai');
});

test('0.2.8: api.nonimo.eu sigue permitida (cuentas guardadas por 0.2.4–0.2.7 y respuestas viejas), pero nunca se elige sola', async () => {
  assert.equal(apiDe({ LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }, 'https://api.nonimo.eu'), 'https://api.nonimo.eu');
  assert.equal(apiDe({ NONIMO_API: 'https://api.nonimo.eu' }), 'https://api.nonimo.eu');
  assert.equal(apiDe({ NONIMO_API: 'https://api-us.nonimo.ai' }), 'https://api-us.nonimo.ai');
  const { r2 } = await enlazar({ LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }, 'https://api.nonimo.eu');
  assert.equal(r2.api, 'https://api.nonimo.eu', 'una respuesta vieja que nombra api.nonimo.eu se acepta');
  for (const env of [{ LANG: 'de_DE.UTF-8', TZ: '' }, { TZ: 'Europe/Paris', LANG: 'C' }, { TZ: 'UTC', LANG: 'C' }, { NONIMO_REGION: 'eu' }]) assert.notEqual(apiDe(env), 'https://api.nonimo.eu', JSON.stringify(env));
});

test('0.2.8: la zona horaria y el idioma nunca eligen EE. UU. (lo decide el país del alta)', () => {
  for (const env of [{ TZ: 'America/New_York', LANG: 'en_US.UTF-8' }, { TZ: 'America/Los_Angeles' }, { LANG: 'en_US.UTF-8', TZ: '' }]) assert.equal(apiDe(env), 'https://api.nonimo.ai', JSON.stringify(env));
  assert.equal(apiDe({ NONIMO_REGION: 'us' }), 'https://api-us.nonimo.ai');
  assert.equal(apiDe({ NONIMO_REGION: 'xx', LANG: 'en_US.UTF-8', TZ: '' }), 'https://api.nonimo.ai', 'una región que no existe no cuenta');
  for (const ajena of ['https://api-us.nonimo.ai.malo.example', 'http://api-us.nonimo.ai', 'https://api-us.nonimo.ai/', 'https://api-eu.nonimo.ai']) assert.equal(apiDe({ NONIMO_API: ajena }), null, ajena);
});

test('M1: con NONIMO_REGION=au, igual: se queda en .com.au', async () => {
  const { r2, pedidas } = await enlazar({ NONIMO_REGION: 'au', LANG: 'en_US.UTF-8' }, 'https://api.nonimo.ai');
  assert.deepEqual(pedidas.map((p) => p.url), ['https://api.nonimo.com.au/v1/gwagente', 'https://api.nonimo.com.au/v1/gwagente']);
  assert.equal(r2.api, 'https://api.nonimo.com.au');
});

test('sin región, la api del Worker de la lista cerrada SÍ se adopta (cliente australiano que entró por la UE)', async () => {
  const { r2, pedidas } = await enlazar({ LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }, 'https://api.nonimo.com.au');
  assert.equal(pedidas[0].url, 'https://api.nonimo.ai/v1/gwagente');
  assert.equal(pedidas[1].url, 'https://api.nonimo.com.au/v1/gwagente', 'recoger va a la región que nombra el Worker');
  assert.equal(r2.api, 'https://api.nonimo.com.au');
});

test('sin región, una api ajena del Worker NO se adopta', async () => {
  for (const ajena of ['https://malo.example', 'https://api.nonimo.eu.malo.example', 'https://api.nonimo.eu@malo.example', 'http://api.nonimo.eu', 'https://api.nonimo.eu/', 'https://api-us.nonimo.ai.malo.example', 'http://api-us.nonimo.ai']) {
    const { r2, pedidas } = await enlazar({ LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }, ajena);
    assert.equal(pedidas[1].url, 'https://api.nonimo.ai/v1/gwagente', ajena);
    assert.equal(r2.api, 'https://api.nonimo.ai', ajena);
  }
});

test('la cabecera Origin es la de la región de la api', async () => {
  const visto = {};
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async (url, o) => { visto[new URL(String(url)).origin] = o.headers.origin; return new Response('{}', { status: 200 }); };
  try {
    for (const a of ['https://api.nonimo.eu', 'https://api.nonimo.com.au', 'https://api.nonimo.ai', 'https://api-us.nonimo.ai']) await api(a).post('/v1/x', {});
  } finally { globalThis.fetch = fetchReal; }
  // 0.2.8: nonimo.eu es parte de nonimo.ai (api.nonimo.eu, también); sólo Australia habla por su web.
  assert.deepEqual(visto, { 'https://api.nonimo.eu': 'https://nonimo.ai', 'https://api.nonimo.com.au': 'https://nonimo.com.au', 'https://api.nonimo.ai': 'https://nonimo.ai', 'https://api-us.nonimo.ai': 'https://nonimo.ai' });
});

test('una cuenta guardada en .ai pasa a la región fijada; sin región se respeta', () => {
  assert.equal(apiDe({ NONIMO_REGION: 'eu', LANG: 'es_ES.UTF-8' }, 'https://api.nonimo.ai'), 'https://api.nonimo.ai');   // 0.2.8: Europa = api.nonimo.ai
  assert.equal(apiDe({ NONIMO_REGION: 'us', LANG: 'en_US.UTF-8' }, 'https://api.nonimo.ai'), 'https://api-us.nonimo.ai');
  assert.equal(apiDe({ NONIMO_REGION: 'au', LANG: 'en_AU.UTF-8' }, 'https://api.nonimo.ai'), 'https://api.nonimo.com.au');
  assert.equal(apiDe({ LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }, 'https://api.nonimo.ai'), 'https://api.nonimo.ai');
});

test('M2: la zona horaria gana al idioma: inglés de EE. UU. en Europa o Australia no va a .ai', () => {
  assert.equal(apiDe({ LANG: 'en_US.UTF-8', TZ: 'Europe/Madrid' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'en_US.UTF-8', TZ: 'Europe/Berlin' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'en_US.UTF-8', TZ: 'Atlantic/Canary' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'en_US.UTF-8', TZ: 'Australia/Sydney' }), 'https://api.nonimo.com.au');
  assert.equal(apiDe({ LANG: 'es_MX.UTF-8', TZ: 'Europe/Madrid' }), 'https://api.nonimo.ai');
  // Sin LANG (asistente abierto desde el Dock): solo la zona.
  assert.equal(apiDe({ TZ: 'Europe/Madrid' }), 'https://api.nonimo.ai');
  // América sigue en .ai; y sin zona, el idioma decide como antes.
  assert.equal(apiDe({ LANG: 'en_US.UTF-8', TZ: 'America/Chicago' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'en_GB.UTF-8', TZ: 'America/New_York' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'en_US.UTF-8', TZ: '' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'en_AU.UTF-8', TZ: '' }), 'https://api.nonimo.com.au');
});

test('M3: `conectar --idioma de` manda sobre el idioma del sistema en lo que lee la persona', async () => {
  const { r1, pedidas } = await enlazar({ NONIMO_REGION: 'eu', LANG: 'en_US.UTF-8' }, null, { idioma: 'de', pagina: 'https://api.nonimo.eu/v1/tugateway?l=de' });
  assert.equal(pedidas[0].cuerpo.lengua, 'de');
  assert.equal(r1.r.page_opened, true);
  assert.match(r1.r.tell_the_person, /^Sicherheitscode: QWERTY\. Wenn die Seite „Ihr Gateway“ geöffnet ist, .*„Ja, verbinden“.*die Nonimo-E-Mail zum Verbinden Ihres KI-Assistenten/);
});
