// 0.2.10 · Windows without HOME, and a yes that is worth one request. A FAKE Nonimo on 127.0.0.1. Windows itself is only imitated here: no HOME
// in the environment and a home folder only the system knows (os.homedir), plus path.win32 for the paths.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { desdeSuCasa, enSuCasa, guardarPanel, gatewayDe } from '../src/config.mjs';
import { apuntarAprobada, aprobadaEnLaPagina, confirmar } from '../src/confirmar.mjs';
import { textoDeLaLista } from '../src/r1.mjs';
import { apuntarClavesDelProyecto } from '../src/deshacer.mjs';
import { Secretos } from '../src/secretos.mjs';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const carpeta = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-win-')));

/** A Nonimo that gives a code and approves it as soon as it is collected. */
async function nonimo() {
  const pedidas = [];
  const s = http.createServer((q, r) => {
    let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
      const c = JSON.parse(b || '{}'); const j = (o) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
      if (c.accion === 'iniciar') { pedidas.push(c); return j({ ok: true, dispositivo: String(pedidas.length).padStart(64, '0'), codigo: 'BCDFGH', caduca_ms: Date.now() + 900000, intervalo: 5 }); }
      return j({ ok: true, confirmado_en_la_pagina: true, testigo_agente: `ag.NLG-${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}.1800000000000.0.${'a'.repeat(32)}`, caduca_ms: Date.now() + 900000, operacion: pedidas.at(-1)?.operacion });
    });
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const host = `127.0.0.1:${s.address().port}`;
  return { pedidas, host, url: `http://${host}`, cerrar: () => { s.closeAllConnections(); s.close(); } };
}

/** Runs `codigo` in a process with no HOME whose system says the home folder is `casa` (what Windows does with %USERPROFILE%). */
function sinHome(casa, env, codigo) {
  const guion = `import os from 'node:os'; os.homedir = () => ${JSON.stringify(casa)}; const { default: f } = { default: async (S) => { ${codigo} } }; console.log(JSON.stringify(await f(${JSON.stringify(`file://${SRC}`)})));`;
  return new Promise((ok, mal) => execFile(process.execPath, ['--input-type=module', '-e', guion], { cwd: casa, env: { PATH: process.env.PATH, NODE_TEST_CONTEXT: '1', ...env } }, (e, o, err) => (e ? mal(new Error(err)) : ok(JSON.parse(o)))));
}

test('Windows without HOME: what is kept between two runs is in the person\'s folder, so the second run collects the yes instead of asking again', async () => {
  const casa = carpeta(), n = await nonimo();
  const env = { NONIMO_API: n.url, NONIMO_ALLOW_HOST: n.host, NONIMO_LANG: 'en', NONIMO_TEST_OPEN: 'no' };
  const vuelta = () => sinHome(casa, env, `const { confirmar } = await import(S + 'confirmar.mjs'); const { Secretos } = await import(S + 'secretos.mjs');
    const r = await confirmar({ env: process.env, cwd: process.cwd(), secretos: new Secretos() }, 'rotate_access_key', {}, 'x', { gw: ${JSON.stringify(n.url)} }, (o) => o); return { si: r.si, e: r.r?.status ?? r.r?.error };`);
  try {
    assert.deepEqual(await vuelta(), { si: false, e: 'confirm_on_the_nonimo_page' });
    assert.ok(fs.existsSync(path.join(casa, '.config', 'nonimo', 'pending-confirmations.json')), 'kept in their own folder');
    assert.equal((await vuelta()).si, true, 'the second run has the yes');
    assert.equal(n.pedidas.length, 1, 'asked once');
    // The invitations keep theirs in the same folder.
    await sinHome(casa, env, `const { olvidarPeticionesDeEquipo } = await import(S + 'equipo.mjs'); olvidarPeticionesDeEquipo(process.env, 'x'); return 1;`);
    assert.ok(fs.existsSync(path.join(casa, '.config', 'nonimo', 'team-requests.json')));
  } finally { n.cerrar(); }
});

test('Windows without HOME: import_custom_terms finds ~/… in the person\'s folder, and nothing outside it', async () => {
  const todo = carpeta(), casa = path.join(todo, 'Ana'); fs.mkdirSync(path.join(casa, 'Documentos'), { recursive: true });
  fs.writeFileSync(path.join(casa, 'Documentos', 'lista.txt'), 'Talleres Gómez Hermanos\n'); fs.writeFileSync(path.join(todo, 'otro.txt'), 'Grupo Ajeno Norte\n');
  const n = await nonimo();
  try {
    const gw = gatewayDe(n.url, { NONIMO_ALLOW_HOST: n.host });
    const env = { NONIMO_ALLOW_HOST: n.host, NONIMO_GATEWAY_URL: n.url, NONIMO_LANG: 'en', NONIMO_CONFIG_DIR: path.join(todo, 'conf') };
    guardarPanel(env, gw, 'p'.repeat(64));
    const pedir = (p) => sinHome(casa, env, `const { ejecutar } = await import(S + 'herramientas.mjs'); const { Secretos } = await import(S + 'secretos.mjs');
      return JSON.parse((await ejecutar('import_custom_terms', { path: ${JSON.stringify(p)} }, { env: process.env, cwd: process.cwd(), secretos: new Secretos() })).content[0].text);`);
    const r = await pedir('~/Documentos/lista.txt');
    assert.equal(r.status, 'confirmation_needed', JSON.stringify(r));
    assert.equal((await pedir(path.join(todo, 'otro.txt'))).error, 'file_outside_your_home_folder');
  } finally { n.cerrar(); }
});

test('Windows paths: ~\\, the drive letter in either case, another drive and a folder whose name starts the same', () => {
  const casa = 'C:\\Users\\Ana', w = path.win32;
  assert.equal(desdeSuCasa('~\\Documentos\\a.csv', casa), 'C:\\Users\\Ana\\Documentos\\a.csv');
  assert.equal(desdeSuCasa('~', casa), casa); assert.equal(desdeSuCasa('~otro\\a', casa), '~otro\\a');
  assert.equal(enSuCasa(casa, 'c:\\users\\ana\\obra\\a.csv', w), 'obra\\a.csv'); assert.equal(enSuCasa(casa, casa, w), '');
  for (const x of ['D:\\obra\\a.csv', 'C:\\Users\\Ana2\\a.csv', 'C:\\Users\\a.csv', 'C:\\']) assert.equal(enSuCasa(casa, x, w), null, x);
  assert.equal(enSuCasa('/Users/ana', '/Users/ana2/x'), null); assert.equal(enSuCasa('/Users/ana', '/Users/ana/.x/y'), '.x/y');
});

test('a yes is for ONE request: renewing a key does not let the assistant revoke an app, or renew another, without asking', async () => {
  const n = await nonimo(), dir = carpeta();
  const env = { NONIMO_API: n.url, NONIMO_ALLOW_HOST: n.host, NONIMO_LANG: 'en', NONIMO_TEST_OPEN: 'no', NONIMO_CONFIG_DIR: dir, NODE_TEST_CONTEXT: '1' };
  const ctx = { env, cwd: dir, secretos: new Secretos() };
  const pedir = async (h, a = {}, d = {}) => (await confirmar(ctx, h, a, 'x', { gw: n.url, ...d }, (o) => o)).si;
  try {
    const todas = [['rotate_access_key', {}, {}], ['rotate_access_key', {}, { app: 'app_0a1b2c3d' }], ['apps', { action: 'revoke', app_id: 'app_0a1b2c3d' }, {}], ['apps', { action: 'revoke', app_id: 'app_99999999' }, {}],
      ['apps', { action: 'create', name: 'A' }, {}], ['apps', { action: 'create', name: 'B' }, {}], ['remove_provider_key', { provider: 'openai' }, {}], ['remove_provider_key', { provider: 'mistral' }, {}]];
    for (const [i, x] of todas.entries()) {
      assert.equal(await pedir(...x), false, `${x[0]} ${JSON.stringify(x[1])}: asks`);   // eslint-disable-line no-await-in-loop
      assert.equal(await pedir(...x), true);   // eslint-disable-line no-await-in-loop
      assert.equal(n.pedidas.length, i + 1);
    }
    assert.equal(await pedir(...todas[0]), false, 'the same one again asks again');
    const id = gatewayDe(n.url, env).id;
    for (const op of ['rotar_claves', 'otro_proyecto', 'quitar_proveedor', 'dar_acceso']) { apuntarAprobada(env, id, op, null, 'a'.repeat(64), null, { carpeta: dir }); assert.equal(aprobadaEnLaPagina(env, id, op, { carpeta: dir }), null, `${op} left by 0.2.9: worth nothing`); }
    // The setup itself still asks once: connecting covers the keys and the provider key.
    apuntarAprobada(env, id, 'conectar', null, 'a'.repeat(64)); assert.equal(aprobadaEnLaPagina(env, id, 'conectar', { carpeta: dir }), null, 'one an older version left names no folder: worth nothing');
    apuntarAprobada(env, id, 'conectar', null, 'a'.repeat(64), null, { carpeta: dir }); const antes = n.pedidas.length;
    for (const x of [['install_keys'], ['set_provider_key', { provider: 'openai' }, { v: 'huella' }]]) assert.equal(await pedir(...x), true, x[0]);   // eslint-disable-line no-await-in-loop
    assert.equal(await pedir('rotate_access_key', {}, { otra: 1 }), false, 'but not renewing a key'); assert.equal(n.pedidas.length, antes + 1);
  } finally { n.cerrar(); }
});

test('a list saved by Excel on Windows keeps its accents; UTF-8 stays as it was', () => {
  const t = 'Cliente;Ciudad\nConstrucciones Muñoz SL;Cádiz\nGrúa Güímar;Tenerife\n';
  assert.equal(textoDeLaLista(Buffer.from(t, 'latin1')), t); assert.equal(textoDeLaLista(Buffer.from(t)), t);
  assert.equal(textoDeLaLista(Buffer.from(`﻿${t}`)), `﻿${t}`, 'the mark at the start, as before');
});

test('the names of other AI providers are known as keys too, and a plain setting is not', () => {
  const dir = carpeta(), ctx = { env: {}, cwd: dir, secretos: new Secretos() };
  fs.writeFileSync(path.join(dir, '.env'), 'DEEPSEEK_TOKEN=dsk_unknown_token_1234567890\nHF_TOKEN=hfx_unknown_token_1234567890\nHFC_CACHE_KEY=produccion-madrid-norte\nOPENAI2_KEY=forma_que_nadie_conoce_1\n');
  apuntarClavesDelProyecto(ctx);
  const s = ctx.secretos.tapar('dsk_unknown_token_1234567890 hfx_unknown_token_1234567890 produccion-madrid-norte forma_que_nadie_conoce_1');
  assert.equal(s, '[hidden] [hidden] produccion-madrid-norte [hidden]');
});
