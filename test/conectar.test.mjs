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
// (0.2.5) appKeys: the app keys the fake Gateway made (POST /api/aplicaciones crear); appsViejo: a Gateway older than 0.1.11 (404);
// avanceViejo: a Worker that refuses `motivo`/`proveedor` in `avance` (the 0.2.5 connector must not care); version: the Gateway's.
const reiniciar = () => Object.assign(G, { aprobado: false, vistas: false, claveOpenai: false, pruebaMal: false, recibido: [], iniciar: [], acceso: ACCESO, panel: PANEL,
  appKeys: new Set(), nApps: 0, appsViejo: false, avanceViejo: false, version: '0.1.12' });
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
        if (c.accion === 'avance') return G.avanceViejo && (c.motivo || c.proveedor) ? j(400, { ok: false, error: 'campo_desconocido' }) : j(200, { ok: true });
        if (c.testigo_agente !== TESTIGO) return j(403, { ok: false, error: 'enlace_caducado' });
        if (c.accion === 'entrada_panel') return j(200, { ok: true, url: `http://${host}/#entrada=${'E'.repeat(32)}` });
        if (c.accion === 'estado') return j(200, { ok: true, estado: 'en_uso', url_base: `http://${host}/v1` });
        if (c.accion === 'claves') { if (G.vistas) return j(409, { ok: false, error: 'claves_ya_vistas' }); G.vistas = true; return j(200, { ok: true, clave_de_acceso: G.acceso, clave_del_panel: G.panel, url_base: `http://${host}/v1` }); }
        if (c.accion === 'claves_guardadas') return j(200, { ok: true });
        return j(400, { ok: false, error: 'accion_desconocida' });
      }
      if (q.url.startsWith('/api/')) {
        if (q.headers.authorization !== `Bearer ${G.panel}`) return j(401, { error: 'not_signed_in' });
        if (q.url === '/api/licencia') return j(200, { plan_id: 'pro', estado: 'valid', dias_restantes: 9 });
        if (q.url === '/api/ajustes') return j(200, { version_gateway: G.version, proveedor: { openai: 'api.openai.com', anthropic: 'api.anthropic.com', clave_openai: G.claveOpenai, clave_anthropic: false } });
        if (q.url === '/api/aplicaciones' && c?.accion === 'crear') {
          if (G.appsViejo) return j(404, { error: 'not_found' });
          G.nApps += 1; const clave = `nmo_${String(G.nApps).padStart(40, '0')}`; G.appKeys.add(clave);
          return j(200, { ok: true, id: `app_${String(G.nApps).padStart(8, '0')}`, nombre: c.nombre, fin: clave.slice(-4), clave });
        }
        if (q.url === '/api/clave-proveedor') { G.claveOpenai = c.clave === OPENAI; return j(200, { ok: true }); }
        if (q.url.startsWith('/api/salud')) return j(200, { proveedores: { openai: { estado: 'ok' } } });
        return j(404, { error: 'not_found' });
      }
      if (q.url === '/v1/chat/completions') {
        const quien = String(q.headers.authorization ?? '').replace(/^Bearer /, '');
        if (quien !== G.acceso && !G.appKeys.has(quien)) return j(401, { error: { type: 'nonimo_unauthorized' } });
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
function correr(args, { h, cwd, bin = fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url)), extra = {} }) {
  const env = { ...process.env, NONIMO_LANG: 'en', NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: path.join(h, 'conf'), NONIMO_LINK_WAIT_MS: '150',
    NODE_TEST_CONTEXT: '1', NONIMO_TEST_DIALOG: '', NONIMO_TEST_CONFIRM: '', NONIMO_TEST_OPEN: 'no', NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_PROJECT_DIR: '', NONIMO_REGION: '', OPENAI_API_KEY: '', CLAUDECODE: '',
    NONIMO_POLL_MS: '40', LANG: 'en_US.UTF-8', LC_ALL: '', LC_MESSAGES: '', ...extra };
  return new Promise((ok) => {
    const p = spawn(process.execPath, [bin, 'conectar', ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = ''; p.stdout.on('data', (x) => (salida += x)); p.stderr.on('data', (x) => (salida += x));
    p.on('close', (codigo) => ok({ codigo, salida }));
  });
}
const sinSecretos = (t) => { for (const s of SECRETOS) assert.ok(!t.includes(s), `printed a secret: ${s.slice(0, 12)}`); assert.doesNotMatch(t, /nmo_[0-9a-f]{40}|#entrada=/, 'an app key or the panel entry printed'); };

const nmoEn = (t) => (t.match(/nmo_[0-9a-f]{40}/g) ?? []).length;
const leerApp = (d) => /NONIMO_GATEWAY_KEY=(\S+)/.exec(fs.readFileSync(path.join(d, '.env'), 'utf8'))?.[1] ?? null;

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
  ok(/NONIMO_GATEWAY_KEY=nmo_0+1\n/.test(env) && env.includes(`NONIMO_GATEWAY_URL=http://${host}`), '.env has the Gateway address and THIS project\'s app key (0.2.5, B-05)');
  ok(G.claveOpenai, 'the provider key went into the Gateway');
  // (0.2.5) The key was in .env: the sealed way, no panel, no «your turn» on the Nonimo page; step 1 only once the key IS in the Gateway.
  ok(!G.recibido.some((x) => x.cuerpo?.accion === 'entrada_panel'), 'key in .env → the panel is not opened');
  ok(!G.recibido.some((x) => x.cuerpo?.accion === 'avance' && x.cuerpo.motivo === 'sin_clave'), 'key in .env → no sin_clave');
  ok(G.recibido.some((x) => x.cuerpo?.accion === 'avance' && x.cuerpo.hechos === 1), 'step 1 reported once the key is in the Gateway');
  ok(nmoEn(b.salida) === 0 && !b.salida.includes('#entrada='), 'no app key printed');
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
  const appAntes = leerApp(d);
  G.acceso = ACCESO2; G.panel = PANEL2; G.vistas = false; G.aprobado = false; G.appKeys.clear();
  const antes = G.iniciar.length; const proveedorAntes = G.recibido.filter((x) => x.url === '/api/clave-proveedor').length;
  const r1 = await correr(['--gateway', `http://${host}`, '--esperar', '0'], { h, cwd: d, bin });
  ok(r1.codigo === 2 && /Code: KVNCXW/.test(r1.salida), `rotated keys → the code, exit 2 (got ${r1.codigo}): ${r1.salida}`);
  ok(G.iniciar.length === antes + 1, 'one new confirmation');
  G.aprobado = true;
  const r2 = await correr(['--gateway', `http://${host}`], { h, cwd: d, bin });
  ok(r2.codigo === 0 && /✓ Test through the Gateway/.test(r2.salida), `rotated keys → fetched again and tested (got ${r2.codigo}): ${r2.salida}`);
  const env2 = fs.readFileSync(path.join(d, '.env'), 'utf8');
  ok(/NONIMO_GATEWAY_KEY=nmo_/.test(env2) && leerApp(d) !== appAntes && !env2.includes(appAntes) && env2.split('NONIMO_GATEWAY_KEY=').length === 2, 'the old NONIMO_ lines overwritten, once (a new app key)');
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
    ['F04 sigue tras un test que falla', 'src/conectar.mjs', "if (!t.ok) { alAsistente('Do NOT change the app: the Gateway test did not pass.'); return fallo('test', t); }", ''],
    ['F04 «cambia la app» antes del test', 'src/conectar.mjs', "  // 3 · Test through the Gateway BEFORE anything in the app changes.", "  alAsistente('Now change the app now.');\n  // 3 ·"],
    ['F08 sin subcomando', 'bin/nonimo-mcp.mjs', "if (sub === 'conectar' || sub === 'connect') {", 'if (false) {'],
    ['una clave en pantalla', 'src/conectar.mjs', "    decir(P('c_claves'));", "    decir(require_secret_never);\n    decir(P('c_claves'));"],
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

// ── 0.2.5 (ORQ-53): the provider key is missing, the panel opens, the connector waits on its own ─────────────────────────────────────
import { catalogo, claves as clavesDelCatalogo } from '../src/textos.mjs';

/** A project with app code but NO provider key in .env (Joaquín's test, 10-dic: he got «put OPENAI_API_KEY in .env» and was stuck). */
function proyectoSinClave(nombre = 'mi-app') {
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-sinclave-')));
  const d = path.join(h, nombre); fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'app.py'), 'from openai import OpenAI\nclient = OpenAI()\n');
  return { h, d };
}
const avances = () => G.recibido.filter((x) => x.cuerpo?.accion === 'avance').map((x) => x.cuerpo);
const abiertos = (h) => { try { return fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
const ABRE = { NONIMO_TEST_OPEN: 'yes' };
/** Code (exit 2), the holder says yes, then the run that links, installs and starts waiting for the key. */
async function hastaLaEspera({ h, d }, idioma = 'es', extra = ABRE, bin = undefined) {
  const a = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', idioma], { h, cwd: d, extra, ...(bin ? { bin } : {}) });
  if (!bin) assert.equal(a.codigo, 2, a.salida);
  G.aprobado = true;
  const b = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', idioma], { h, cwd: d, extra, ...(bin ? { bin } : {}) });
  return { a, b };
}

test('0.2.5 B-01: no key in the project → app key, panel opened signed in, «your turn» on the Nonimo page, 5 links, waits; key saved → goes on alone', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyectoSinClave();
  const { a, b } = await hastaLaEspera({ h, d });
  // B-01 (1): the provider is ALWAYS named when linking (the Nonimo page knows which key the person will need).
  assert.equal(G.iniciar[0].proveedor, 'openai'); assert.equal(G.iniciar[0].clave_en_proyecto, undefined);
  // B-03: the code, both ways, in Spanish, with the real names.
  assert.match(a.salida, /Tell the person \(already in their language\): Código de seguridad: KVNCXW\. Si tienes abierta la página «Tu Gateway», comprueba .* pulsa «Sí, conectar»\. Si la cerraste, abre el correo de Nonimo «Conecta tu asistente de IA a tu Gateway» y escríbelo allí\./);
  // Waiting for the key: exit 2, never «edit .env», never «paste it here».
  assert.equal(b.codigo, 2, b.salida);
  assert.doesNotMatch(b.salida, /puts it in \.env|OPENAI_API_KEY=|in \.env themselves/);
  assert.match(b.salida, /Te he abierto tu panel de Nonimo en el navegador, ya con tu sesión iniciada\. Nunca pegues claves en este chat\./);
  for (const u of ['https://platform.openai.com/api-keys', 'https://platform.claude.com/settings/keys', 'https://aistudio.google.com/apikey', 'https://console.mistral.ai/api-keys', 'https://ai.azure.com/']) assert.ok(b.salida.includes(u), `link ${u}`);
  assert.ok(b.salida.indexOf('OpenAI: https://platform.openai.com') < b.salida.indexOf('Claude (Anthropic)'), 'the project\'s provider first');
  assert.match(b.salida, /Pégala en el paso 1 de «Primeros pasos» de tu panel y pulsa «Guardar clave»\./);
  assert.doesNotMatch(b.salida, /añade los demás allí mismo/, 'Gateway 0.1.12: no «+ add another provider» promise');
  assert.match(b.salida, /Run this same command again right away: it keeps waiting \(up to 30 minutes in all\)/);
  assert.equal(abiertos(h).length, 1); assert.match(abiertos(h)[0], /#entrada=/, 'the panel, signed in');
  // B-05: «Mis aplicaciones» shows this project at once.
  assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY=nmo_/);
  assert.equal(G.recibido.find((x) => x.url === '/api/aplicaciones')?.cuerpo.nombre, 'mi-app');
  // B-02: «your turn», never a false ✓ (no hechos:1 without the key in the Gateway).
  assert.deepEqual(avances().map((x) => [x.hechos, x.motivo ?? null, x.proveedor ?? null]), [[0, 'sin_clave', 'openai']]);
  // Still not saved: the next run keeps waiting, without opening the panel again or repeating the message.
  const c = await correr(['--esperar', '0', '--idioma', 'es'], { h, cwd: d, extra: ABRE });
  assert.equal(c.codigo, 2, c.salida);
  assert.match(c.salida, /Sigo esperando tu clave de OpenAI en tu panel\./);
  assert.equal(abiertos(h).length, 1, 'the panel opened once'); assert.equal(avances().length, 1, 'sin_clave told once');
  // The person saves the key in the panel WHILE the command waits: it goes on alone (test, «change the app»), the page gets 1 then 2.
  setTimeout(() => { G.claveOpenai = true; }, 400);
  const e = await correr(['--esperar', '5', '--idioma', 'es'], { h, cwd: d, extra: ABRE });
  assert.equal(e.codigo, 0, e.salida);
  assert.match(e.salida, /✓ Tu clave de OpenAI está en tu Gateway\./);
  assert.match(e.salida, /✓ Prueba a través del Gateway: 3 datos tapados a la salida y 3 devueltos\./);
  assert.match(e.salida, /Now change the app/); assert.match(e.salida, /conectar --terminar --idioma es/);
  assert.deepEqual(avances().slice(1).map((x) => [x.hechos, x.tapados ?? null]), [[1, null], [2, 3]]);
  assert.ok(!fs.existsSync(path.join(h, 'conf', 'provider-key-wait.json')) || !Object.keys(JSON.parse(fs.readFileSync(path.join(h, 'conf', 'provider-key-wait.json'), 'utf8'))).length, 'the wait is forgotten');
  for (const x of [a, b, c, e]) sinSecretos(x.salida);
});

test('0.2.5 B-01: the key saved between two runs counts the same (the page still gets step 1)', { timeout: 60000 }, async () => {
  reiniciar();
  const p = proyectoSinClave();
  await hastaLaEspera(p);
  G.claveOpenai = true;
  const e = await correr(['--esperar', '0', '--idioma', 'es'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(e.codigo, 0, e.salida);
  assert.deepEqual(avances().map((x) => x.hechos), [0, 1, 2]);
});

test('0.2.5 B-01: 30 minutes without the key → exit 2 and a clear «tell me and I carry on»; the next run starts a new wait', { timeout: 60000 }, async () => {
  reiniciar();
  const p = proyectoSinClave();
  await hastaLaEspera(p, 'en');
  const f = path.join(p.h, 'conf', 'provider-key-wait.json');
  const w = JSON.parse(fs.readFileSync(f, 'utf8'));
  const k = Object.keys(w)[0];
  w[k].desde = Date.now() - 31 * 60000; fs.writeFileSync(f, JSON.stringify(w));
  const t = await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(t.codigo, 2, t.salida);
  assert.match(t.salida, /After 30 minutes your OpenAI key is still not in your Gateway, so I have stopped waiting\. Once you have saved it in your panel, tell me and I will carry on\./);
  assert.ok(!JSON.parse(fs.readFileSync(f, 'utf8'))[k], 'the wait is forgotten');
  const j = await correr(['--esperar', '0', '--idioma', 'en', '--json'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(JSON.parse(j.salida.trim().split('\n').at(-1)).status, 'waiting_for_the_provider_key', 'a new wait');
  assert.equal(abiertos(p.h).length, 2, 'a new wait opens the panel again');
});

test('0.2.5 compatibility: an old Gateway (no app keys) gets the main key; a Worker that refuses `motivo` changes nothing for the person', { timeout: 60000 }, async () => {
  reiniciar(); G.appsViejo = true; G.avanceViejo = true;
  const p = proyectoSinClave();
  const { b } = await hastaLaEspera(p, 'en');
  assert.equal(b.codigo, 2, b.salida);
  assert.match(fs.readFileSync(path.join(p.d, '.env'), 'utf8'), new RegExp(`NONIMO_GATEWAY_KEY=${ACCESO}\\n`), 'the main access key, as 0.2.4');
  assert.doesNotMatch(b.salida, /as the app/);
  assert.match(b.salida, /I have opened your Nonimo panel/);
  G.claveOpenai = true;
  const e = await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(e.codigo, 0, e.salida); assert.match(e.salida, /✓ Test through the Gateway: 3 items covered/);
  sinSecretos(b.salida); sinSecretos(e.salida);
});

test('0.2.5 B-05: a 2nd project of the same Gateway gets its own app key, with no `claves_ya_vistas`', { timeout: 60000 }, async () => {
  reiniciar(); G.claveOpenai = true;
  const p = proyectoSinClave('primero');
  await hastaLaEspera(p, 'en');
  assert.equal(G.recibido.filter((x) => x.cuerpo?.accion === 'claves').length, 1);
  const d2 = path.join(p.h, 'segundo'); fs.mkdirSync(d2); fs.writeFileSync(path.join(d2, 'app.py'), 'from openai import OpenAI\n');
  const a = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: d2 });
  const b = a.codigo === 2 ? await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: d2 }) : a;
  assert.equal(b.codigo, 0, b.salida);
  assert.equal(G.recibido.filter((x) => x.cuerpo?.accion === 'claves').length, 1, 'Nonimo is not asked for the keys again');
  assert.match(b.salida, /This project has its own access key in your Gateway, as the app segundo/);
  assert.notEqual(leerApp(d2), leerApp(p.d)); assert.match(leerApp(d2), /^nmo_/);
  sinSecretos(b.salida);
});

test('0.2.5 B-10: a folder with no app code → nothing to change, straight to --terminar', { timeout: 60000 }, async () => {
  reiniciar(); G.claveOpenai = true;
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-vacia-')));
  const d = path.join(h, 'prueba-gateway'); fs.mkdirSync(d);
  const r = await hastaLaEspera({ h, d }, 'es');
  assert.equal(r.b.codigo, 0, r.b.salida);
  assert.match(r.b.salida, /Esta carpeta aún no tiene el código de una aplicación, así que no hay nada que cambiar en ella/);
  assert.match(r.b.salida, /No app code in this folder: do not create or change any file\. Run now: npx -y @nonimo\/mcp@0\.2 conectar --terminar --idioma es/);
  assert.doesNotMatch(r.b.salida, /Now change the app|where it creates its AI client/);
});

test('0.2.5 Gateway 0.1.13: the message also says the other providers can be added right there', { timeout: 60000 }, async () => {
  reiniciar(); G.version = '0.1.13';
  const { b } = await hastaLaEspera(proyectoSinClave(), 'de');
  assert.match(b.salida, /Wenn Sie mehr als einen Anbieter einrichten möchten, fügen Sie die anderen gleich dort hinzu\./);
});

// (B-09) Every language: what the person reads in the whole «no key» flow comes from the catalogue; no English sentence of the catalogue
// is left in a non-English run. Lines for the assistant (English on purpose) are left out by their known starts.
test('0.2.5 B-09: in every language of the catalogue the person reads no English (code, panel, links, wait, test, «already uses»)', { timeout: 120000 }, async () => {
  const PARA_EL_ASISTENTE = /^(Code: |Tell the person \(already in their language\): |Then run|Show the person|Still waiting for the person|Run this|Now change the app|Base URL|Then: |Never delete|No app code|Do NOT|✗ )/;
  const trozos = (t) => t.split(/\{\w+\}/).map((x) => x.trim()).filter((x) => x.length >= 14);
  const ingles = clavesDelCatalogo().filter((k) => /^(cod_|c_|sk_|p_)/.test(k)).flatMap((k) => trozos(catalogo('en')[k]));
  for (const [idioma, lengua] of [['es', 'es'], ['es-AR', 'es-vos'], ['de', 'de'], ['fr', 'fr'], ['it', 'it'], ['pt', 'pt'], ['pt-BR', 'pt-br']]) {
    reiniciar();
    const p = proyectoSinClave();
    const { a, b } = await hastaLaEspera(p, idioma);
    G.claveOpenai = true;
    const e = await correr(['--esperar', '0', '--idioma', idioma], { h: p.h, cwd: p.d, extra: ABRE });
    assert.equal(e.codigo, 0, `${idioma}: ${e.salida}`);
    const paraLaPersona = [a, b, e].flatMap((x) => x.salida.split('\n')).map((l) => l.replace(/^Tell the person \(already in their language\): /, '')).filter((l) => l && !PARA_EL_ASISTENTE.test(l));
    for (const l of paraLaPersona) for (const t of ingles) assert.ok(!l.includes(t), `${idioma}: English left for the person: «${t}» in «${l}»`);
    for (const k of ['sk_crear', 'sk_pegar', 'sk_sigo', 'c_prov_lista', 'c_claves', 'c_enlazado']) assert.ok(paraLaPersona.some((l) => l.includes(trozos(catalogo(lengua)[k])[0] ?? catalogo(lengua)[k])), `${idioma}: ${k} shown in ${lengua}`);
  }
});

/** The 0.2.5 checks a planted red must break: no key → panel + wait (never «.env»), the contract with the page, app key, the 30-minute
 *  cap, the code in the person's language, an empty folder. → the list of what failed. */
async function comprobar025(bin) {
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  reiniciar();
  const p = proyectoSinClave();
  const { a, b } = await hastaLaEspera(p, 'es', ABRE, bin);
  ok(G.iniciar[0]?.proveedor === 'openai', 'B-01: the provider named when linking');
  ok(/Código de seguridad: KVNCXW\. Si tienes abierta la página «Tu Gateway»/.test(a.salida), 'B-03: the code in Spanish, both ways');
  ok(b.codigo === 2 && b.salida.includes('https://platform.openai.com/api-keys') && !/in \.env themselves/.test(b.salida), `B-01: panel + links + wait, never .env (got ${b.codigo})`);
  ok(JSON.stringify(avances().map((x) => [x.hechos, x.motivo ?? null])) === JSON.stringify([[0, 'sin_clave']]), `B-02: only «your turn», no false step 1: ${JSON.stringify(avances())}`);
  ok(/NONIMO_GATEWAY_KEY=nmo_/.test(fs.readFileSync(path.join(p.d, '.env'), 'utf8')), 'B-05: the app key in .env');
  const f = path.join(p.h, 'conf', 'provider-key-wait.json');
  try { const w = JSON.parse(fs.readFileSync(f, 'utf8')); for (const k of Object.keys(w)) w[k].desde = Date.now() - 31 * 60000; fs.writeFileSync(f, JSON.stringify(w)); } catch { mal.push('the wait is kept between runs'); }
  const t = await correr(['--esperar', '0', '--idioma', 'es'], { h: p.h, cwd: p.d, extra: ABRE, bin });
  ok(t.codigo === 2 && /Han pasado 30 minutos/.test(t.salida), 'the 30-minute cap');
  reiniciar(); G.claveOpenai = true;
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-vacia-')));
  const d = path.join(h, 'vacia'); fs.mkdirSync(d);
  const v = await hastaLaEspera({ h, d }, 'es', ABRE, bin);
  ok(/Esta carpeta aún no tiene el código/.test(v.b.salida) && !/Now change the app/.test(v.b.salida), 'B-10: an empty folder is not asked to change the app');
  return mal;
}

test('0.2.5 planted reds: «.env» again, no provider when linking, a false step 1, the main key, English code, no cap, «change the app» in an empty folder', { timeout: 240000 }, async () => {
  assert.deepEqual(await comprobar025(), [], 'the real code passes every check');
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  const muta = [
    ['B-01 vuelve a mandar al .env', 'src/conectar.mjs', "      const e = await esperarLaClave();\n      if (e !== null) return e;", "      alAsistente('! The openai key is not in this project. The person puts it in .env themselves (never in the chat), then run this command again.'); return fin(1, {});"],
    ['B-01 vincula sin proveedor', 'src/conectar.mjs', "const enlazar = { gateway: o.gateway, provider: prov, ", "const enlazar = { gateway: o.gateway, "],
    ['B-02 paso 1 falso al guardar las claves de Nonimo', 'src/mas.mjs', "    if (deNonimo) await c.w('claves_guardadas');", "    if (deNonimo) await c.w('claves_guardadas');\n    await avance(ctx, c.gw, { hechos: 1 });"],
    ['B-05 la clave principal en vez de la de la aplicación', 'src/mas.mjs', 'const clave = claveApp ?? acceso;', 'const clave = acceso ?? claveApp;'],
    ['B-03 el código en inglés fijo', 'src/confirmar.mjs', "tell_the_person: T(tl, esperando ? 'cod_espera' : 'cod_dos',", "tell_the_person: T({ NONIMO_LANG: 'en' }, esperando ? 'cod_espera' : 'cod_dos',"],
    ['tope de 30 minutos quitado', 'src/conectar.mjs', 'export const MINUTOS_ESPERANDO_LA_CLAVE = 30;', 'export const MINUTOS_ESPERANDO_LA_CLAVE = 3000;'],
    ['B-10 pide cambiar la app en una carpeta vacía', 'src/conectar.mjs', 'if (!ficheros.length && carpetaSinCodigo(dir)) {', 'if (false) {'],
  ];
  for (const [que, f, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-025-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      fs.cpSync(path.join(RAIZ, 'bin'), path.join(t, 'bin'), { recursive: true });
      fs.mkdirSync(path.join(t, 'test'));
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a));
      const mal = await comprobar025(path.join(t, 'bin', 'nonimo-mcp.mjs'));
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
});
