import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apiDe } from '../src/config.mjs';
import { porLaPagina } from '../src/confirmar.mjs';
import { api } from '../src/red.mjs';
import { VERSION } from '../src/version.mjs';

test('ARR-3: apiDe sin env/guardada resuelve por región (TZ/locale) sin caer en .ai por omisión', () => {
  // Sin zona (TZ vacía: no se mira la del ordenador que corre la prueba), decide el idioma.
  assert.equal(apiDe({ LANG: 'en_AU.UTF-8', TZ: '' }), 'https://api.nonimo.com.au');
  assert.equal(apiDe({ TZ: 'Australia/Sydney', LANG: 'en_GB.UTF-8' }), 'https://api.nonimo.com.au');
  assert.equal(apiDe({ LANG: 'es_ES.UTF-8', TZ: 'Europe/Madrid' }), 'https://api.nonimo.ai');   // 0.2.8: Europa = api.nonimo.ai
  assert.equal(apiDe({ LANG: 'de_DE.UTF-8', TZ: '' }), 'https://api.nonimo.ai');   // 0.2.8: Europa = api.nonimo.ai
  assert.equal(apiDe({ TZ: 'Europe/Paris', LANG: 'C' }), 'https://api.nonimo.ai');   // 0.2.8: Europa = api.nonimo.ai
  assert.equal(apiDe({ TZ: 'UTC', LANG: 'C' }), 'https://api.nonimo.ai');   // 0.2.8: Europa = api.nonimo.ai
  // América sigue usando .ai
  assert.equal(apiDe({ TZ: 'America/New_York', LANG: 'en_US.UTF-8' }), 'https://api.nonimo.ai');
  assert.equal(apiDe({ LANG: 'pt_BR.UTF-8', TZ: 'America/Sao_Paulo' }), 'https://api.nonimo.ai');
  // Prioridad: NONIMO_API > guardada > NONIMO_REGION > inferida
  assert.equal(apiDe({ NONIMO_REGION: 'au', LANG: 'es_ES.UTF-8' }), 'https://api.nonimo.com.au');
  assert.equal(apiDe({ NONIMO_REGION: 'eu', LANG: 'en_AU.UTF-8' }), 'https://api.nonimo.ai');   // 0.2.8: Europa = api.nonimo.ai
  assert.equal(apiDe({ LANG: 'es_ES.UTF-8' }, 'https://api.nonimo.com.au'), 'https://api.nonimo.com.au');
});

test('ARR-3: porLaPagina manda lengua y no dice "type the code" en Tu Gateway (punto 7); con NONIMO_API fijada NO adopta la api del Worker: la adopción la prueba region-gana.test.mjs', async () => {
  const peticiones = [];
  const srv = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    peticiones.push({ url: req.url, headers: req.headers, body });
    if (body.accion === 'iniciar') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        ok: true,
        dispositivo: 'a'.repeat(64),
        codigo: 'ABCDEF',
        caduca_ms: Date.now() + 15 * 60000,
        intervalo: 5,
        pagina: `http://${srv.address().address}:${srv.address().port}/v1/tugateway?l=${body.lengua ?? 'en'}`,
        api: `http://${srv.address().address}:${srv.address().port}`,
      }));
      return;
    }
    res.writeHead(409, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'pendiente' }));
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const { port } = srv.address();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arr3-mcp-'));
  try {
    const host = `127.0.0.1:${port}`;
    const env = {
      NONIMO_CONFIG_DIR: dir,
      NONIMO_ALLOW_HOST: host,
      NONIMO_API: `http://${host}`,
      NONIMO_LANG: 'es',
      NONIMO_TEST_OPEN: 'yes',
      NODE_TEST_CONTEXT: '1',
    };
    const ctx = { env, cwd: dir, secretos: { apuntar() {} }, idioma: 'es' };
    const r = await porLaPagina(ctx, { clave: 'link:gw123456', gw: { id: 'gw123456', base: 'https://gw123456.gw.nonimo.ai' }, correo: null, op: 'conectar' }, (o) => o);
    assert.equal(r.si, false);
    assert.equal(peticiones[0].body.lengua, 'es', 'iniciar debe mandar lengua');
    assert.equal(r.r.page_opened, true);
    assert.match(r.r.tell_the_person, /ABCDEF/, 'debe incluir el código');
    // (0.2.5, B-03) Una sola frase para los dos caminos, en la lengua del cliente, con los nombres REALES: en «Tu Gateway» se compara y se
    // pulsa (nunca se escribe); solo en el correo se escribe.
    assert.match(r.r.tell_the_person, /^Código de seguridad: ABCDEF\. Si tienes abierta la página «Tu Gateway», comprueba que muestra este mismo código y haz clic en «Sí, conectar»\./);
    assert.match(r.r.tell_the_person, /abre el correo de Nonimo para conectar tu asistente de IA y escríbelo allí/, 'sin el mercado del titular, sin asunto literal');
    assert.doesNotMatch(r.r.tell_the_person, /type the code|Connect your AI assistant/i, 'ni inglés ni el asunto que no existe');
  } finally {
    srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ARR-3: versión 0.2.12 y cabecera User-Agent actualizada', async () => {
  assert.equal(VERSION, '0.2.12');
  let ua = '';
  const srv = http.createServer((req, res) => {
    ua = req.headers['user-agent'] ?? '';
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"ok":true}');
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try {
    await api(`http://127.0.0.1:${srv.address().port}`).post('/v1/test', {});
    assert.equal(ua, 'nonimo-mcp/0.2.12');
  } finally {
    srv.close();
  }
});
