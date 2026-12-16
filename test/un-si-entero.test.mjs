// 0.2.10 · Connecting asks for ONE yes from beginning to end, and that yes is worth nothing for anything else. Every road, through the same door the
// assistant uses (`ejecutar`), against a FAKE Nonimo and a FAKE Gateway on 127.0.0.1. `N.pedidas` is how many times the person was asked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ejecutar } from '../src/herramientas.mjs';
import { apuntarAprobada, aprobadaEnLaPagina, avance, esElSi, OPERACIONES } from '../src/confirmar.mjs';
import { gatewayDe } from '../src/config.mjs';
import { correrConectar, unaVuelta } from './ayuda-conectar.mjs';
import { carpetaDeLaRaiz } from '../src/servidor.mjs';
import { Secretos } from '../src/secretos.mjs';

const ACCESO = `${'a'.repeat(30)}ACCESO${'1'.repeat(28)}`, PANEL = `${'p'.repeat(30)}PANELX${'2'.repeat(28)}`;
const A = `sk-proj-${'a'.repeat(40)}`, B = `sk-proj-${'b'.repeat(40)}`, MISTRAL = 'm'.repeat(32);
const TESTIGO = `ag.NLG-${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}.1765000000000.1c.${'e'.repeat(32)}`;

async function mundo(t) {
  const N = { pedidas: [], claves: {}, puestas: [], rotadas: 0, creadas: 0, cambios: [], avances: [], rechaza: 0, sinClaves: 0, mala: null, revocado: false, apps: new Set() };
  const s = http.createServer((q, r) => {
    let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
      const c = b ? JSON.parse(b) : {}; const j = (o, code = 200) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
      if (q.url === '/health') return j({ status: 'ok' });
      if (q.url === '/v1/gwagente') {
        if (c.accion === 'iniciar') { N.pedidas.push(c); return j({ ok: true, dispositivo: N.pedidas.length.toString(16).padStart(64, '0'), caduca_ms: Date.now() + 900000, intervalo: 5, ...(c.sin_codigo ? { sin_codigo: true } : { codigo: 'BCDFGH' }) }); }
        if (N.enMedio && N.enMedio[0].includes(c.accion)) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(N.enMedio[1]); }
        if (c.accion === 'recoger') return j({ ok: true, confirmado_en_la_pagina: true, testigo_agente: TESTIGO, caduca_ms: Date.now() + 45 * 86400000, pegar_clave: true, operacion: N.pedidas.at(-1).operacion });
        if (c.accion === 'avance') { N.avances.push(c); return j({ ok: true }); }
        if (N.revocado && c.testigo_agente) return j({ ok: false, error: 'enlace_caducado' }, 403);
        if (c.accion === 'claves' && N.sinClaves > 0) { N.sinClaves -= 1; return j({ ok: false, error: 'no_disponible' }, 503); }
        if (c.accion === 'estado') return j({ ok: true, estado: 'en_uso', url_base: `${N.url}/v1` });
        if (c.accion === 'claves') return j({ ok: true, clave_de_acceso: ACCESO, clave_del_panel: PANEL, url_base: `${N.url}/v1` });
        return j({ ok: true });
      }
      if (q.url === '/api/ajustes') return j({ version_gateway: '0.1.15', proveedores: [{ id: 'openai', puerta: 'openai', clave: Boolean(N.claves.openai), principal: true }, { id: 'mistral', puerta: 'openai', clave: Boolean(N.claves.mistral) }] });
      if (q.url === '/api/clave-proveedor') { if (N.rechaza > 0) { N.rechaza -= 1; return j({ error: 'unavailable' }, 503); } N.claves[c.proveedor] = c.clave; N.puestas.push(c.clave); return j({ ok: true }); }
      if (q.url === '/api/aplicaciones' && c.accion === 'rotar') { N.rotadas += 1; const k = `nmo_${`f${N.rotadas}`.padStart(40, '0')}`; N.apps.add(k); return j({ ok: true, nombre: 'x', clave: k }); }
      if (q.url === '/api/aplicaciones' && c.accion === 'crear') { N.creadas += 1; const k = `nmo_${String(N.creadas).padStart(40, '0')}`; N.apps.add(k); return j({ ok: true, id: `app_${String(N.creadas).padStart(8, '0')}`, nombre: c.nombre, clave: k }); }
      if (q.url === '/api/aplicaciones') return j({ aplicaciones: [] });
      if (q.url.startsWith('/api/personas/')) { N.cambios.push([q.url, c]); return j({ ok: true, ...(c.accion === 'crear' ? { codigo: 'NGO-PRUEBA-0001' } : {}) }); }
      if (q.url.startsWith('/api/salud')) return j({ proveedores: { openai: { estado: 'ok' }, mistral: { estado: 'ok' } } });
      if (q.url.startsWith('/api/')) return j({ plan_id: 'pro', estado: 'valid', dias_restantes: 9 });
      if (q.url === '/v1/models') return N.apps.has(String(q.headers.authorization ?? '').slice(7)) ? j(...(N.modelos ?? [{ data: [] }])) : j({ error: { type: 'nonimo_unauthorized' } }, 401);
      if (q.url === '/v1/chat/completions') {
        if (!N.claves.openai || N.claves.openai === N.mala) return j({ error: { type: 'nonimo_provider_rejected_key' } }, 401);
        r.writeHead(200, { 'content-type': 'application/json', 'x-nonimo-tapados': '3', 'x-nonimo-devueltos': '3' });
        return r.end(JSON.stringify({ choices: [{ message: { content: 'Lucía Fernández Ortega lucia.fernandez.ortega@example.com ES9121000418450200051332' } }] }));
      }
      return j({}, 404);
    });
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  t.after(() => { s.closeAllConnections(); s.close(); });
  N.host = `127.0.0.1:${s.address().port}`; N.url = `http://${N.host}`;
  const casa = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-unsi-')));
  N.conf = path.join(casa, 'conf');
  N.env = { NONIMO_API: N.url, NONIMO_ALLOW_HOST: N.host, NONIMO_LANG: 'en', NONIMO_TEST_OPEN: 'no', NONIMO_CONFIG_DIR: N.conf, NODE_TEST_CONTEXT: '1', NONIMO_LINK_WAIT_MS: '300', NONIMO_PICKUP_MS: '10', NONIMO_POLL_MS: '20', NONIMO_RETRY_MS: '10' };
  N.proyecto = (nombre, claves = {}) => {
    const d = path.join(casa, nombre); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'app.py'), 'from openai import OpenAI\nclient = OpenAI()\n');
    N.escribir(d, claves); return d;
  };
  N.escribir = (d, claves) => { const f = path.join(d, '.env'); const antes = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter((l) => l && !Object.keys(claves).some((k) => l.startsWith(`${k}=`))) : []; fs.writeFileSync(f, [...antes, ...Object.entries(claves).map(([k, v]) => `${k}=${v}`)].join('\n') + '\n'); };
  /** One call, as the assistant makes it. `una` = the first answer; `hasta` = again while it waits for the click. */
  N.una = async (d, nombre, args = {}) => JSON.parse((await ejecutar(nombre, args, { env: N.env, cwd: d, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null })).content[0].text);
  N.hasta = async (d, nombre, args = {}) => { let r; for (let i = 0; i < 4; i += 1) { r = await N.una(d, nombre, args); if (r.status !== 'confirm_on_the_nonimo_page') return r; } return r; };   // eslint-disable-line no-await-in-loop
  /** The assistant asks for it and the answer is «the person has to confirm»: nothing was done, and the request is left alone. */
  N.pregunta = async (d, nombre, args, que) => { const antes = N.pedidas.length, puestas = N.puestas.length, rotadas = N.rotadas; const r = await N.una(d, nombre, args);
    assert.equal(r.status, 'confirm_on_the_nonimo_page', `${que}: ${JSON.stringify(r)}`); assert.equal(N.pedidas.length, antes + 1, que); assert.equal(N.puestas.length, puestas, que); assert.equal(N.rotadas, rotadas, que); };
  return N;
}
const P = { provider: 'openai', variable: 'OPENAI_API_KEY' };
const bien = (r) => assert.equal(r.ok, true, JSON.stringify(r));

test('ONE yes: link, the keys, the provider key, the test and the end; with a repeated step and a Gateway that failed once in the middle', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P })); assert.equal(N.pedidas.length, 1);
  N.rechaza = 1;
  const k = await N.una(d, 'install_keys', P); bien(k); assert.equal(k.provider_key.sent, false, 'the Gateway did not take it this time');
  bien(await N.una(d, 'set_provider_key', P)); bien(await N.una(d, 'set_provider_key', P));
  bien(await N.una(d, 'test', { provider: 'openai' })); bien(await N.una(d, 'finish_connection', { provider: 'openai' }));
  assert.equal(N.pedidas.length, 1, 'asked ONCE in all'); assert.deepEqual([...new Set(N.puestas)], [A]);
  assert.equal(N.avances.at(-1).hechos, 3, 'and the page was told that it ended');
});

test('ONE yes also when the key was not there at the start: the person saves it later, and when the link named no provider at all', async (t) => {
  for (const enlace of [{ provider: 'openai' }, {}]) {
    const N = await mundo(t), d = N.proyecto('luego');   // eslint-disable-line no-await-in-loop
    bien(await N.hasta(d, 'link_account', { gateway: N.url, ...enlace })); bien(await N.una(d, 'install_keys'));   // eslint-disable-line no-await-in-loop
    N.escribir(d, { OPENAI_API_KEY: A });
    bien(await N.una(d, 'set_provider_key', P)); bien(await N.una(d, 'finish_connection', { provider: 'openai' }));   // eslint-disable-line no-await-in-loop
    assert.equal(N.pedidas.length, 1, JSON.stringify(enlace)); assert.deepEqual(N.puestas, [A]);
  }
});

test('ONE yes with the command (`conectar` and then `--terminar`), and again for a folder that reconnects', async (t) => {
  const N = await mundo(t), d = N.proyecto('orden', { OPENAI_API_KEY: A });
  await correrConectar(N, d); assert.equal(N.pedidas.length, 1, 'the first time'); assert.deepEqual(N.puestas, [A]);
  fs.writeFileSync(path.join(d, '.env'), `OPENAI_API_KEY=${A}\n`);   // the Gateway lines were lost: the same folder connects again
  await correrConectar(N, d); assert.equal(N.pedidas.length, 2, 'ONE more, not two'); assert.equal(N.rotadas, 1);
});

test('ONE yes also when the keys could not be fetched after it: with the command, and with the tools (the link asked for again)', async (t) => {
  const N = await mundo(t), d = N.proyecto('orden', { OPENAI_API_KEY: A }); N.sinClaves = 1;
  const salida = []; let r = await unaVuelta(N, d, salida); for (let i = 0; i < 4 && r === 2; i += 1) r = await unaVuelta(N, d, salida);   // eslint-disable-line no-await-in-loop
  assert.equal(r, 1, `this run stops: no keys · ${salida.join('|')}`); await correrConectar(N, d); assert.equal(N.pedidas.length, 1); assert.deepEqual(N.puestas, [A]);
  for (const otra of [P, { provider: 'openai' }, {}]) {
    const M = await mundo(t), m = M.proyecto('una', { OPENAI_API_KEY: A }); M.sinClaves = 1;   // eslint-disable-line no-await-in-loop
    bien(await M.hasta(m, 'link_account', { gateway: M.url, ...P })); assert.notEqual((await M.una(m, 'install_keys', P)).ok, true);   // eslint-disable-line no-await-in-loop
    bien(await M.una(m, 'link_account', { gateway: M.url, ...otra })); bien(await M.una(m, 'install_keys', P));   // eslint-disable-line no-await-in-loop
    bien(await M.una(m, 'link_account', { gateway: M.url, ...otra })); bien(await M.una(m, 'install_keys', P)); bien(await M.una(m, 'finish_connection', { provider: 'openai' }));   // eslint-disable-line no-await-in-loop
    assert.equal(M.pedidas.length, 1, JSON.stringify(otra)); assert.equal(M.creadas, 1); assert.equal(M.rotadas, 0);
  }
});

test('ONE yes also when the Gateway has no good key of the AI provider yet: the link asked for again is the same one', async (t) => {
  const caso = (type, code) => [{ error: { type } }, code];
  for (const [modelos, sirve] of [[caso('nonimo_provider_rejected_key', 401), true], [caso('nonimo_provider_rejected_key', 403), true], [caso('nonimo_provider_key_missing', 400), true], [caso('nonimo_provider_ambiguous', 400), true],
    [[[{ error: { code: 400, status: 'INVALID_ARGUMENT' } }], 400], true], [caso('nonimo_provider_unavailable', 502), true],
    [caso('nonimo_unauthorized', 401), false], [[{ error: 'x' }, 401], false], [[{}, 502], false], [[{}, 404], false]]) {
    const N = await mundo(t), d = N.proyecto('sin'), que = JSON.stringify(modelos);   // eslint-disable-line no-await-in-loop
    bien(await N.hasta(d, 'link_account', { gateway: N.url })); bien(await N.una(d, 'install_keys')); N.modelos = modelos;   // eslint-disable-line no-await-in-loop
    if (!sirve) { await N.pregunta(d, 'link_account', {}, que); continue; }   // eslint-disable-line no-await-in-loop
    const k = await N.una(d, 'install_keys'); bien(k); assert.equal(k.app_key?.kept, true, que);   // eslint-disable-line no-await-in-loop
    const r = await N.una(d, 'link_account', {}); bien(r); assert.equal(r.already_linked, true, que);   // eslint-disable-line no-await-in-loop
    N.escribir(d, { OPENAI_API_KEY: A }); bien(await N.una(d, 'set_provider_key', P)); assert.equal(N.pedidas.length, 1, que); assert.equal(N.creadas + N.rotadas, 1, que);   // eslint-disable-line no-await-in-loop
  }
});

test('a link is asked for again when it is another setup, another provider or key, the code\'s way, or the old link no longer works', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A, MISTRAL_API_KEY: MISTRAL }), otra = N.proyecto('otra', { OPENAI_API_KEY: A });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P }));
  await N.pregunta(otra, 'link_account', { gateway: N.url, ...P }, 'another folder');
  await N.pregunta(d, 'link_account', { gateway: N.url, ...P, classic: 'true' }, 'the code');
  N.revocado = true; await N.pregunta(d, 'link_account', { gateway: N.url, ...P }, 'unlinked by the holder'); N.revocado = false;
  const M = await mundo(t), m = M.proyecto('una', { OPENAI_API_KEY: A, MISTRAL_API_KEY: MISTRAL });
  bien(await M.hasta(m, 'link_account', { gateway: M.url, ...P }));
  await M.pregunta(m, 'link_account', { gateway: M.url, provider: 'mistral' }, 'another provider');
  const O = await mundo(t), o = O.proyecto('una', { OPENAI_API_KEY: A });
  bien(await O.hasta(o, 'link_account', { gateway: O.url, ...P })); bien(await O.una(o, 'install_keys', P)); bien(await O.una(o, 'finish_connection', { provider: 'openai' }));
  await O.pregunta(o, 'link_account', { gateway: O.url, ...P }, 'the setup had ended');
});

test('a wrong key put right in the project: the command takes the new one, with its own yes, once; and leaves it alone when the Gateway already works', async (t) => {
  const N = await mundo(t), d = N.proyecto('mala', { OPENAI_API_KEY: B }); N.mala = B;
  for (let i = 0; i < 4; i += 1) assert.equal(await unaVuelta(N, d), 2);   // eslint-disable-line no-await-in-loop
  assert.equal(N.pedidas.length, 1); assert.deepEqual(N.puestas, [B]);
  N.escribir(d, { OPENAI_API_KEY: A }); await correrConectar(N, d);
  assert.deepEqual(N.puestas, [B, A]); assert.equal(N.pedidas.length, 2, 'ONE for the new key'); assert.equal(N.pedidas[1].operacion, 'cambiar_clave');
  const M = await mundo(t), m = M.proyecto('tarjeta', { OPENAI_API_KEY: B }); M.mala = B;
  for (let i = 0; i < 3; i += 1) assert.equal(await unaVuelta(M, m), 2);   // eslint-disable-line no-await-in-loop
  M.claves.openai = MISTRAL; M.escribir(m, { OPENAI_API_KEY: A }); await correrConectar(M, m); assert.equal(M.pedidas.length, 1, 'saved in the card: nothing to change'); assert.deepEqual(M.puestas, [B]);
});

test('the yes to connect is for THAT folder, THAT provider and THAT key: anything else asks', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A, MISTRAL_API_KEY: MISTRAL }), otra = N.proyecto('otra', { OPENAI_API_KEY: A, NONIMO_GATEWAY_URL: N.url });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P }));
  await N.pregunta(otra, 'install_keys', P, 'another folder');
  await N.pregunta(d, 'install_keys', { provider: 'mistral', variable: 'MISTRAL_API_KEY' }, 'another provider');
  bien(await N.una(d, 'install_keys', P)); assert.equal(N.creadas, 1);
  const env = () => fs.readFileSync(path.join(d, '.env'), 'utf8'), como = env(), van = N.pedidas.length;
  for (const x of [P, {}]) { const r = await N.una(d, 'install_keys', x); bien(r); assert.equal(r.app_key.kept, true, 'the step again: the key that is there stays'); }   // eslint-disable-line no-await-in-loop
  assert.equal(env(), como); assert.equal(N.pedidas.length, van); assert.equal(N.creadas, 1);
  await N.pregunta(d, 'set_provider_key', { provider: 'mistral', variable: 'MISTRAL_API_KEY' }, 'a second provider');
  N.escribir(d, { OPENAI_API_KEY: B });
  await N.pregunta(d, 'set_provider_key', P, 'another key'); await N.pregunta(d, 'change_provider_key', P, 'another key, with the other tool');
  await N.pregunta(d, 'install_keys', P, 'another key, through install_keys');
  N.apps.clear(); await N.pregunta(d, 'install_keys', {}, 'the key of its app no longer works: renewing it');
  assert.deepEqual([...new Set(N.puestas)], [A]); assert.equal(N.rotadas, 0);
});

test('a yes that named a provider and no key yet is not for another provider: it asks, with every tool that puts a key in', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { MISTRAL_API_KEY: MISTRAL }), M = { provider: 'mistral', variable: 'MISTRAL_API_KEY' };
  bien(await N.hasta(d, 'link_account', { gateway: N.url, provider: 'openai' }));
  await N.pregunta(d, 'install_keys', M, 'install_keys'); bien(await N.una(d, 'install_keys', {}));
  await N.pregunta(d, 'set_provider_key', M, 'set_provider_key'); await N.pregunta(d, 'link_account', { gateway: N.url, ...M }, 'link_account');
  assert.deepEqual(N.puestas, []);
});

test('the yes to connect does not renew a key; and a yes to renew one is never kept, for that or for anything else', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P }));
  bien(await N.una(d, 'install_keys', P)); await N.pregunta(d, 'rotate_access_key', {}, 'with the keys already in');
  const OPS = ['conectar', 'enlazar', 'poner_clave', 'cambiar_clave', 'rotar_claves', 'otro_proyecto', 'quitar_proveedor', 'dar_acceso', 'anadir_proveedor'];
  for (const op of OPS.slice(4)) {   // one that an older version left in the file, of each of the others
    const env = { NONIMO_CONFIG_DIR: path.join(N.conf, op) }, suyo = { carpeta: d, prov: 'openai', clave: 'huella' };
    apuntarAprobada(env, 'gw1', op, 'openai', 'a'.repeat(64), null, { carpeta: d, clave: 'huella' });
    for (const para of OPS) for (const repetida of [false, true]) assert.equal(aprobadaEnLaPagina(env, 'gw1', para, { ...suyo, repetida }), null, `${op} → ${para}`);
  }
});

test('a key with its own yes is for that key: the next one asks, and going back to the old one too', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P })); bien(await N.una(d, 'install_keys', P));
  N.escribir(d, { OPENAI_API_KEY: B }); N.rechaza = 1;
  assert.equal((await N.hasta(d, 'change_provider_key', P)).ok, false); const van = N.pedidas.length;
  bien(await N.una(d, 'change_provider_key', P)); assert.equal(N.pedidas.length, van, 'the Gateway did not take it: the same key again needs no second yes');
  await N.pregunta(d, 'change_provider_key', P, 'used up');
  N.escribir(d, { OPENAI_API_KEY: A }); await N.pregunta(d, 'set_provider_key', P, 'back to the first key');
});

test('a key already in the Gateway is never replaced by a yes that did not name the new one', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A }); N.claves.openai = B;
  bien(await N.hasta(d, 'link_account', { gateway: N.url, provider: 'openai' }));
  const k = await N.una(d, 'install_keys', P); bien(k); assert.equal(k.provider_key.error, 'the_gateway_already_has_a_key'); assert.deepEqual(N.puestas, []);
  await N.pregunta(d, 'set_provider_key', P, 'replacing it'); bien(await N.una(d, 'finish_connection', { provider: 'openai' }));
});

test('the yes ends with the setup, and with the link', async (t) => {
  for (const fin of ['finish_connection', 'unlink_account']) {
    const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A });   // eslint-disable-line no-await-in-loop
    bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P })); bien(await N.una(d, 'install_keys', P));   // eslint-disable-line no-await-in-loop
    const dentro = () => JSON.parse(fs.readFileSync(path.join(N.conf, 'page-approvals.json'), 'utf8'));
    fs.writeFileSync(path.join(N.conf, 'team-requests.json'), JSON.stringify({ x: { gw: Object.values(dentro())[0].gw, hasta: Date.now() + 9e5 } }));
    bien(await N.una(d, fin, fin === 'finish_connection' ? { provider: 'openai' } : {}));   // eslint-disable-line no-await-in-loop
    await N.pregunta(d, 'set_provider_key', P, `after ${fin}, even the same key`); if (fin === 'finish_connection') await N.pregunta(d, 'install_keys', P, 'and the keys again');   // eslint-disable-line no-await-in-loop
    if (fin === 'unlink_account') { assert.deepEqual(dentro(), {}); assert.equal(fs.readFileSync(path.join(N.conf, 'team-requests.json'), 'utf8'), '{}'); }
  }
});

test('the yes ends when the folder is disconnected, also in the middle of the setup', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P })); bien(await N.una(d, 'install_keys', P));
  const q = await N.una(d, 'disconnect'); assert.equal(q.status, 'confirmation_needed', JSON.stringify(q));
  bien(await N.una(d, 'disconnect', { confirmation_code: q.confirmation_code }));
  N.escribir(d, { NONIMO_GATEWAY_URL: N.url });
  await N.pregunta(d, 'set_provider_key', P, 'even the same key'); await N.pregunta(d, 'install_keys', P, 'and the keys');
});

test('letting in someone who waits, and turning the office code off, ask the account holder; each one, every time', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P })); bien(await N.una(d, 'install_keys', P));
  for (const [args, ruta, frase] of [[{ action: 'approve', id: 'p1' }, '/api/personas/aprobar', /letting in someone/], [{ action: 'office_code_off' }, '/api/personas/oficina', /turning off/]]) {
    const r = await N.una(d, 'team', args);   // eslint-disable-line no-await-in-loop
    assert.equal(r.status, 'confirm_on_the_nonimo_page', JSON.stringify(r)); assert.match(r.tell_the_person, frase); assert.equal(N.pedidas.at(-1).operacion, 'dar_acceso');
    assert.ok(!N.cambios.some((x) => x[0] === ruta), 'nothing done before the yes');
    bien(await N.hasta(d, 'team', args)); assert.equal(N.cambios.at(-1)[0], ruta);   // eslint-disable-line no-await-in-loop
    await N.pregunta(d, 'team', { ...args, ...(args.id ? { id: 'p2' } : {}) }, 'the next one');   // eslint-disable-line no-await-in-loop
  }
});

test('the project folder a program names (roots/list): Windows with spaces, accents, another drive and a network folder; and here', () => {
  const w = { windows: true };
  for (const [uri, ruta] of [['file:///C:/Users/ana/mi-app', 'C:\\Users\\ana\\mi-app'], ['file:///c%3A/Users/Ana%20Mar%C3%ADa/Mis%20cosas/a%C3%B1o', 'c:\\Users\\Ana María\\Mis cosas\\año'],
    ['file:///C:/Users/Ana María/obra nueva', 'C:\\Users\\Ana María\\obra nueva'], ['file:///D:/proyectos/tienda', 'D:\\proyectos\\tienda'], ['file://servidor/compartida/app', '\\\\servidor\\compartida\\app']]) assert.equal(carpetaDeLaRaiz(uri, w), ruta, uri);
  const aqui = path.join(os.tmpdir(), 'Ana María', 'obra #1 100%'); assert.equal(carpetaDeLaRaiz(pathToFileURL(aqui).href), aqui);
  for (const x of ['file:///sin-unidad/x', 'https://nonimo.ai/x', 'nada']) assert.equal(carpetaDeLaRaiz(x, w), null, x);
});

test('save_keys finds ~/Downloads/… in the person\'s folder', async (t) => {
  const N = await mundo(t), d = N.proyecto('una');
  const r = await N.una(d, 'save_keys', { keys_file: '~/no-es-una-descarga.txt' }); assert.equal(r.error, 'keys_file_not_found');
  const real = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-casa-'))), antes = os.homedir; fs.mkdirSync(path.join(real, 'Downloads'));
  fs.writeFileSync(path.join(real, 'Downloads', 'k.txt'), 'nothing here\n'); os.homedir = () => real;
  try { assert.equal((await N.una(d, 'save_keys', { keys_file: '~/Downloads/k.txt' })).error, 'not_a_keys_file', 'found and read'); } finally { os.homedir = antes; }
});

test('the address of our own tests is not in what is published', () => {
  const raiz = new URL('../', import.meta.url);
  for (const f of [...fs.readdirSync(new URL('src/', raiz)).map((x) => `src/${x}`), 'README.md', 'llms.txt', 'bin/nonimo-mcp.mjs']) assert.ok(!fs.readFileSync(new URL(f, raiz), 'utf8').includes('pruebas-api'), f);
  assert.ok(!JSON.parse(fs.readFileSync(new URL('package.json', raiz), 'utf8')).files.some((x) => x.startsWith('test')), 'and the file that has it does not travel');
});

// ── a 200 that is not Nonimo's answer (a company's web filter with its own page, an answer cut short) is never a yes ─────────────────────────
const LLAVE_BUENA = { ok: true, testigo_agente: TESTIGO, caduca_ms: 1893456000000, confirmado_en_la_pagina: true };
/** What can come with a 200 without being the whole yes for `op`. */
const queNoSonUnSi = (op) => [['a page', '<html><body>Blocked by your company</body></html>'], ['nothing', ''], ['an empty object', '{}'], ['null', 'null'], ['a list', '[]'], ['only ok', '{"ok":true}'],
  ['ok that is not true', JSON.stringify({ ...LLAVE_BUENA, operacion: op, ok: 'true' })], ['no ok', JSON.stringify({ ...LLAVE_BUENA, operacion: op, ok: undefined })],
  ['no page field', JSON.stringify({ ...LLAVE_BUENA, operacion: op, confirmado_en_la_pagina: undefined })], ['no operation', JSON.stringify(LLAVE_BUENA)],
  ['another operation', JSON.stringify({ ...LLAVE_BUENA, operacion: op === 'conectar' ? 'rotar_claves' : 'conectar' })],
  ['a link with another shape', JSON.stringify({ ...LLAVE_BUENA, operacion: op, testigo_agente: 'x'.repeat(40) })],
  ...(op === 'dar_acceso' ? [] : [['no link', JSON.stringify({ ...LLAVE_BUENA, operacion: op, testigo_agente: undefined })], ['no expiry', JSON.stringify({ ...LLAVE_BUENA, operacion: op, caduca_ms: undefined })]]),
  ['cut short', JSON.stringify({ ...LLAVE_BUENA, operacion: op }).slice(0, -5)]];

test('a 200 that is not the whole answer of Nonimo is not a yes: nothing changes, it says so in their language, and the real yes still works after', { timeout: 60000 }, async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A, MISTRAL_API_KEY: MISTRAL }), hecho = () => JSON.stringify([N.puestas, N.rotadas, N.creadas, N.cambios, fs.readFileSync(path.join(d, '.env'), 'utf8')]);
  const prueba = async (op, nombre, args) => {
    for (const [que, cuerpo] of queNoSonUnSi(op)) {   /* eslint-disable no-await-in-loop */
      for (const [lengua, frase] of [['en', /could not (be checked|check)/], ['es', /[Nn]o (se ha|he) podido comprobar/]]) {
        N.env.NONIMO_LANG = lengua; N.enMedio = [['recoger'], cuerpo]; const antes = hecho(); fs.rmSync(path.join(N.conf, 'limits.json'), { force: true });   // the questions of one day are not what is tried here
       
        const r = await N.hasta(d, nombre, args);
        assert.equal(r.ok, false, `${nombre}, ${que}: ${JSON.stringify(r)}`); assert.equal(r.error, 'could_not_check_the_confirmation', `${nombre}, ${que}: ${JSON.stringify(r)}`); assert.equal(r.nothing_changed, true);
        assert.match(r.tell_the_person, frase, `${nombre}, ${que}`); assert.equal(hecho(), antes, `${nombre}, ${que}: nothing done`);
        assert.ok(!fs.existsSync(path.join(N.conf, 'page-approvals.json')) || !Object.values(JSON.parse(fs.readFileSync(path.join(N.conf, 'page-approvals.json'), 'utf8'))).some((x) => x.op === op && !x.cerrada), `${nombre}, ${que}: no yes kept`);
      }
    }   /* eslint-enable no-await-in-loop */
    N.env.NONIMO_LANG = 'en'; N.enMedio = null; fs.rmSync(path.join(N.conf, 'limits.json'), { force: true });
  };
  await prueba('conectar', 'link_account', { gateway: N.url, ...P });
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P })); bien(await N.una(d, 'install_keys', P)); bien(await N.una(d, 'finish_connection', { provider: 'openai' }));
  for (const [op, nombre, args] of [['rotar_claves', 'rotate_access_key', {}], ['otro_proyecto', 'apps', { action: 'create', name: 'otra', variable: 'OTRA_KEY' }], ['poner_clave', 'set_provider_key', { provider: 'mistral', variable: 'MISTRAL_API_KEY' }], ['dar_acceso', 'team', { action: 'approve', id: 'p1' }]]) {
    await prueba(op, nombre, args); const antes = hecho();   // eslint-disable-line no-await-in-loop
    const r = await N.hasta(d, nombre, args); assert.notEqual(r.error, 'could_not_check_the_confirmation', `${nombre}: ${JSON.stringify(r)}`); assert.notEqual(hecho(), antes, `${nombre}: with the real yes it is done`);   // eslint-disable-line no-await-in-loop
  }
});

test('the yes of every Nonimo server in use is taken, for every operation', () => {
  for (const op of OPERACIONES) {
    const antes = { ok: true, testigo_agente: TESTIGO, caduca_ms: Date.now() + 45 * 86400000, confirmado_en_la_pagina: true, pegar_clave: false, operacion: op, lengua: 'es' };
    assert.ok(esElSi(antes, op), op); assert.ok(esElSi({ ...antes, confirmado_en_la_pagina: false }, op), `${op}: the code typed on a page with no text for that market`);
    assert.ok(esElSi({ ...antes, algo_nuevo: 1 }, op), `${op}: a field of a later server`);
    if (op === 'conectar') assert.ok(esElSi({ ...antes, testigo_agente: TESTIGO.replace('.0.', '.0c.'), alcance: 'conectar' }, op), 'one click');
  }
  assert.ok(esElSi({ ok: true, confirmado_en_la_pagina: true, pegar_clave: false, operacion: 'dar_acceso' }, 'dar_acceso'), 'the team, with no new link');
  assert.ok(!esElSi({ ok: true, confirmado_en_la_pagina: true, pegar_clave: false, operacion: 'conectar' }, 'conectar'), 'connecting always brings its link');
});

test('what is told to Nonimo is only «done» when Nonimo says so, not with any 200', async (t) => {
  const N = await mundo(t), d = N.proyecto('una', { OPENAI_API_KEY: A }), pagina = '<html>Blocked</html>';
  bien(await N.hasta(d, 'link_account', { gateway: N.url, ...P }));
  const ctx = { env: N.env, cwd: d }, gw = gatewayDe(N.url, N.env);
  assert.equal((await avance(ctx, gw, { hechos: 1 })).reported, true);
  N.enMedio = [['avance', 'revocar', 'mandar_enlace', 'mantener'], pagina];
  assert.equal((await avance(ctx, gw, { hechos: 1 })).reported, false);
  assert.notEqual((await N.una(d, 'gateway_action', { action: 'keep' })).ok, true);
  const u = await N.una(d, 'unlink_account'); assert.equal(u.unlinked, true, JSON.stringify(u)); assert.equal(u.revoked_at_nonimo, false);
});
