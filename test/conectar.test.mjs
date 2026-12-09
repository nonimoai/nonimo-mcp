// 0.2.3 · F08 / AG11-01 · `nonimo-mcp conectar`: the connection from the terminal (no MCP server loaded, no restart, no second paste).
// Against a FAKE Worker and a FAKE Gateway on 127.0.0.1 (no network to Nonimo). Order checked: the code → the holder confirms on the
// page → keys into .env + provider key into the Gateway → a test through the Gateway → ONLY THEN «change the app». Keys never printed.
// At the end, planted reds: mutated copies of bin/ + src/ that these checks MUST catch.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ACCESO = 'a'.repeat(30) + 'ACCESO' + '1'.repeat(28);
const PANEL = 'p'.repeat(30) + 'PANELX' + '2'.repeat(28);
const OPENAI = 'sk-proj-' + 'z'.repeat(40);
const DISP = 'c'.repeat(64);
const TESTIGO = `ag.NLG-${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}.1765000000000.1.${'e'.repeat(32)}`;
const ACCESO2 = 'n'.repeat(30) + 'NUEVAA' + '3'.repeat(28);
const PANEL2 = 'q'.repeat(30) + 'PANELN' + '4'.repeat(28);
const SECRETOS = [ACCESO, PANEL, OPENAI, DISP, TESTIGO, ACCESO2, PANEL2];
let servidor, host;
const G = {};
const reiniciar = () => Object.assign(G, { aprobado: false, vistas: false, claveOpenai: false, pruebaMal: false, recibido: [], iniciar: [], acceso: ACCESO, panel: PANEL });
reiniciar();

before(async () => {
  servidor = http.createServer((q, r) => {
    let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
      const c = b ? JSON.parse(b) : null;
      G.recibido.push({ url: q.url, cuerpo: c });
      const j = (code, o, h = {}) => { r.writeHead(code, { 'content-type': 'application/json', ...h }); r.end(JSON.stringify(o)); };
      if (q.url === '/health') return j(200, { status: 'ok' });
      if (q.url === '/v1/gwagente') {
        if (c.accion === 'iniciar') { G.iniciar.push(c); return j(200, { ok: true, dispositivo: DISP, codigo: 'KVNCXW', caduca_ms: Date.now() + 900000 }); }
        if (c.accion === 'recoger') return G.aprobado ? j(200, { ok: true, testigo_agente: TESTIGO, caduca_ms: Date.now() + 45 * 86400000, confirmado_en_la_pagina: true, operacion: 'conectar' }) : j(409, { ok: false, error: 'pendiente' });
        if (c.accion === 'avance') return j(200, { ok: true });
        if (c.testigo_agente !== TESTIGO) return j(403, { ok: false, error: 'enlace_caducado' });
        if (c.accion === 'estado') return j(200, { ok: true, estado: 'en_uso', url_base: `http://${host}/v1` });
        if (c.accion === 'claves') { if (G.vistas) return j(409, { ok: false, error: 'claves_ya_vistas' }); G.vistas = true; return j(200, { ok: true, clave_de_acceso: G.acceso, clave_del_panel: G.panel, url_base: `http://${host}/v1` }); }
        if (c.accion === 'claves_guardadas') return j(200, { ok: true });
        return j(400, { ok: false, error: 'accion_desconocida' });
      }
      if (q.url.startsWith('/api/')) {
        if (q.headers.authorization !== `Bearer ${G.panel}`) return j(401, { error: 'not_signed_in' });
        if (q.url === '/api/licencia') return j(200, { plan_id: 'pro', estado: 'valid', dias_restantes: 9 });
        if (q.url === '/api/ajustes') return j(200, { version_gateway: '0.1.11', proveedor: { openai: 'api.openai.com', anthropic: 'api.anthropic.com', clave_openai: G.claveOpenai, clave_anthropic: false } });
        if (q.url === '/api/clave-proveedor') { G.claveOpenai = c.clave === OPENAI; return j(200, { ok: true }); }
        if (q.url.startsWith('/api/salud')) return j(200, { proveedores: { openai: { estado: 'ok' } } });
        return j(404, { error: 'not_found' });
      }
      if (q.url === '/v1/chat/completions') {
        if (q.headers.authorization !== `Bearer ${G.acceso}`) return j(401, { error: { type: 'nonimo_unauthorized' } });
        if (G.pruebaMal || !G.claveOpenai) return j(401, { error: { type: 'nonimo_provider_rejected_key' } });
        return j(200, { choices: [{ message: { content: 'Lucía Fernández Ortega lucia.fernandez.ortega@example.com ES9121000418450200051332' } }] }, { 'x-nonimo-tapados': '3', 'x-nonimo-devueltos': '3' });
      }
      return j(404, {});
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  host = `127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

function proyecto() {
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-conectar-')));
  const d = path.join(h, 'mi-app'); fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'app.py'), 'from openai import OpenAI\nclient = OpenAI()\n');
  fs.writeFileSync(path.join(d, '.env'), `OPENAI_API_KEY=${OPENAI}\n`);
  return { h, d };
}
/** Run `nonimo-mcp conectar …` from `bin` (the repo's, or a mutated copy's) in `cwd`. → {codigo, salida}. */
function correr(args, { h, cwd, bin = fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url)) }) {
  const env = { ...process.env, NONIMO_LANG: 'en', NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: path.join(h, 'conf'), NONIMO_LINK_WAIT_MS: '150',
    NODE_TEST_CONTEXT: '1', NONIMO_TEST_DIALOG: '', NONIMO_TEST_CONFIRM: '', NONIMO_TEST_OPEN: 'no', NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_PROJECT_DIR: '', NONIMO_REGION: '', OPENAI_API_KEY: '', CLAUDECODE: '' };
  return new Promise((ok) => {
    const p = spawn(process.execPath, [bin, 'conectar', ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = ''; p.stdout.on('data', (x) => (salida += x)); p.stderr.on('data', (x) => (salida += x));
    p.on('close', (codigo) => ok({ codigo, salida }));
  });
}
const sinSecretos = (t) => { for (const s of SECRETOS) assert.ok(!t.includes(s), `printed a secret: ${s.slice(0, 12)}`); };

/** The checks a planted red must break: the whole flow, from the code to «change the app», and a failing test that stops it. */
async function comprobarElFlujo(bin) {
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  reiniciar();
  const { h, d } = proyecto();
  const app = fs.readFileSync(path.join(d, 'app.py'), 'utf8');
  // 1 · The code, and nothing written until the holder confirms.
  const a = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--asistente', 'claude-code'], { h, cwd: d, bin });
  ok(a.codigo === 2, `waiting → exit 2 (got ${a.codigo}): ${a.salida}`);
  ok(/Code: KVNCXW/.test(a.salida), 'the 6-letter code is printed for the assistant to show');
  ok(!fs.readFileSync(path.join(d, '.env'), 'utf8').includes('NONIMO'), 'nothing written before the confirmation');
  const ini = G.iniciar[0] ?? {};
  ok(ini.operacion === 'conectar' && ini.proveedor === 'openai' && ini.clave_en_proyecto === true && ini.cliente === 'claude-code' && ini.carpeta === 'mi-app', `the page shows what will happen: ${JSON.stringify(ini)}`);
  ok(JSON.stringify(ini.cambia ?? []).includes('app.py'), 'the page lists the file that will change');
  // 2 · Confirmed: the SAME command again (same code), no restart, no second paste.
  G.aprobado = true;
  const b = await correr(['--gateway', `http://${host}`], { h, cwd: d, bin });
  ok(b.codigo === 0, `done → exit 0 (got ${b.codigo}): ${b.salida}`);
  ok(G.iniciar.length === 1, 'asked once in all');
  const env = fs.readFileSync(path.join(d, '.env'), 'utf8');
  ok(env.includes(`NONIMO_GATEWAY_KEY=${ACCESO}`) && env.includes(`NONIMO_GATEWAY_URL=http://${host}`), '.env has the Gateway keys');
  ok(G.claveOpenai, 'the provider key went into the Gateway');
  const iTest = b.salida.indexOf('✓ Test through the Gateway'); const iApp = b.salida.indexOf('Now change the app');
  ok(iTest >= 0 && iApp > iTest, 'F04: test first, the app afterwards');
  ok(fs.readFileSync(path.join(d, 'app.py'), 'utf8') === app, 'the command never edits the app');
  ok(/conectar --terminar/.test(b.salida), 'says how to finish');
  for (const s of SECRETOS) ok(!a.salida.includes(s) && !b.salida.includes(s), `printed a secret: ${s.slice(0, 12)}`);
  // 3 · A test that fails: stop, and never say «change the app».
  G.pruebaMal = true;
  const c = await correr([], { h, cwd: d, bin });
  ok(c.codigo === 1, `failed test → exit 1 (got ${c.codigo})`);
  ok(/Do NOT change the app/.test(c.salida) && !/Now change the app/.test(c.salida), `a failing test stops before the app: ${c.salida}`);
  G.pruebaMal = false;
  // 4 · (POSPAGO 2a) The keys were rotated in the panel: the Gateway rejects this project's access key. Not a dead end: the single
  //     confirmation on the Nonimo page (code, exit 2), then the current Gateway keys (never the provider key again), then the test.
  G.acceso = ACCESO2; G.panel = PANEL2; G.vistas = false; G.aprobado = false;
  const antes = G.iniciar.length; const proveedorAntes = G.recibido.filter((x) => x.url === '/api/clave-proveedor').length;
  const r1 = await correr(['--gateway', `http://${host}`, '--esperar', '0'], { h, cwd: d, bin });
  ok(r1.codigo === 2 && /Code: KVNCXW/.test(r1.salida), `rotated keys → the code, exit 2 (got ${r1.codigo}): ${r1.salida}`);
  ok(G.iniciar.length === antes + 1, 'one new confirmation');
  G.aprobado = true;
  const r2 = await correr(['--gateway', `http://${host}`], { h, cwd: d, bin });
  ok(r2.codigo === 0 && /✓ Test through the Gateway/.test(r2.salida), `rotated keys → fetched again and tested (got ${r2.codigo}): ${r2.salida}`);
  const env2 = fs.readFileSync(path.join(d, '.env'), 'utf8');
  ok(env2.includes(`NONIMO_GATEWAY_KEY=${ACCESO2}`) && !env2.includes(ACCESO) && env2.split('NONIMO_GATEWAY_KEY=').length === 2, 'the old NONIMO_ lines overwritten, once');
  ok(env2.includes(`OPENAI_API_KEY=${OPENAI}`), 'the provider key in .env untouched');
  ok(G.recibido.filter((x) => x.url === '/api/clave-proveedor').length === proveedorAntes, 'the provider key is not sent again');
  ok(G.iniciar.length === antes + 1, 'asked once in all for the rotation');
  for (const s of SECRETOS) ok(!r1.salida.includes(s) && !r2.salida.includes(s), `printed a secret: ${s.slice(0, 12)}`);
  return { mal, h, d };
}

test('conectar: code → page confirmation → keys + provider key → test → only then «change the app»; never a key on screen; never edits the app', { timeout: 120000 }, async () => {
  const { mal, h, d } = await comprobarElFlujo();
  assert.deepEqual(mal, []);
  // --terminar: finish_connection, and the provider key leaves .env only when asked.
  const f = await correr(['--terminar', '--quitar-clave', 'OPENAI_API_KEY'], { h, cwd: d });
  assert.equal(f.codigo, 0, f.salida); assert.match(f.salida, /3 personal details were covered/); assert.match(f.salida, /\n1\. Protect your company's own names too/); assert.match(f.salida, /\n7\. Undo everything/);
  assert.ok(!fs.readFileSync(path.join(d, '.env'), 'utf8').includes('OPENAI_API_KEY='));
  sinSecretos(f.salida);
  // Run again later: it sees the project is connected and just tests (no new code, no keys asked twice).
  const n = G.iniciar.length;
  const g = await correr(['--json'], { h, cwd: d });
  assert.equal(g.codigo, 0, g.salida);
  const j = JSON.parse(g.salida.trim().split('\n').at(-1));
  assert.equal(j.ok, true); assert.equal(j.step, 'tested'); assert.equal(G.iniciar.length, n);
});

test('conectar: --proyecto, the bare id, bad options, no Gateway, the help', async () => {
  reiniciar();
  const { h, d } = proyecto();
  const a = await correr(['--gateway', `http://${host}`, '--proyecto', d, '--esperar', '0'], { h, cwd: h });
  assert.equal(a.codigo, 2, a.salida); assert.equal(G.iniciar.at(-1).carpeta, 'mi-app', '--proyecto names the folder');
  assert.equal((await correr(['--nada'], { h, cwd: d })).codigo, 1);
  assert.equal((await correr(['--esperar', 'x'], { h, cwd: d })).codigo, 1);
  const { h: h2, d: d2 } = proyecto();
  const s = await correr([], { h: h2, cwd: d2 });
  assert.equal(s.codigo, 1); assert.match(s.salida, /https:\/\/<id>\.gw\.nonimo\.ai.*pass it with --gateway/);
  const u = await correr(['--help'], { h, cwd: d });
  assert.equal(u.codigo, 0); assert.match(u.salida, /npx -y @nonimo\/mcp@0\.2 conectar --gateway/);
  const { leerOpciones } = await import('../src/conectar.mjs');
  assert.deepEqual(leerOpciones(['--gateway=abcdef1234', '--proyecto', '.']), { gateway: 'abcdef1234', proyecto: '.' });
  assert.deepEqual(leerOpciones(['https://abcdef1234.gw.nonimo.ai']), { gateway: 'https://abcdef1234.gw.nonimo.ai' });
  assert.ok(leerOpciones(['--gateway']).error);
});

test('conectar: without a subcommand it is still the MCP server (an assistant\'s config launches it with no argument)', async () => {
  const p = spawn(process.execPath, [fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url))], { stdio: ['pipe', 'pipe', 'ignore'] });
  const r = await new Promise((ok) => { p.stdout.once('data', (x) => ok(JSON.parse(String(x).split('\n')[0]))); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {} } }) + '\n'); });
  p.kill();
  assert.equal(r.result.serverInfo.name, 'nonimo');
});

// ── planted reds: each mutation of bin/ + src/ must make comprobarElFlujo() fail ───────────────────────────────────────────────────
test('conectar planted reds: the app before the test, keys printed, no subcommand, no wait for the page… are caught', { timeout: 120000 }, async () => {
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  const muta = [
    ['F04 sigue tras un test que falla', 'src/conectar.mjs', "if (!t.ok) { decir('Do NOT change the app: the Gateway test did not pass.'); return fallo('test', t); }", ''],
    ['F04 «cambia la app» antes del test', 'src/conectar.mjs', "  // 3 · Test through the Gateway BEFORE anything in the app changes.", "  decir('Now change the app now.');\n  // 3 ·"],
    ['F08 sin subcomando', 'bin/nonimo-mcp.mjs', "if (sub === 'conectar' || sub === 'connect') {", 'if (false) {'],
    ['una clave en pantalla', 'src/conectar.mjs', "    decir(`✓ Gateway keys saved:", "    decir(require_secret_never);\n    decir(`✓ Gateway keys saved:"],
    ['POSPAGO 2a claves rotadas: sin volver a pedirlas', 'src/conectar.mjs', 'if (!t0.ok && CLAVE_DE_ACCESO_RECHAZADA.includes(t0.reason)) {', 'if (false) {'],
    ['no enseña el código ni espera a la página', 'src/conectar.mjs', "      if (l.status !== 'confirm_on_the_nonimo_page') break;", "      if (l.status) break;"],
  ];
  for (const [que, f, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-cli-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      fs.cpSync(path.join(RAIZ, 'bin'), path.join(t, 'bin'), { recursive: true });
      fs.mkdirSync(path.join(t, 'test'));   // the test hooks look for ../test/ next to src/
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a.replace('require_secret_never', 'String(process.env.__X ?? \'\') + leerEnv(path.join(dir, \'.env\')).NONIMO_GATEWAY_KEY')));
      const { mal } = await comprobarElFlujo(path.join(t, 'bin', 'nonimo-mcp.mjs'));
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
});
