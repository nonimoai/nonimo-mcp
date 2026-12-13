// 0.2.3 · F08 / AG11-01 · `nonimo-mcp conectar`: the connection from the terminal (no MCP server loaded, no restart, no second paste).
// Against a FAKE Worker and a FAKE Gateway on 127.0.0.1 (no network to Nonimo). Order checked: the code → the holder confirms on the
// page → keys into .env + provider key into the Gateway → a test through the Gateway → ONLY THEN «change the app». Keys never printed.
// At the end, planted reds: mutated copies of bin/ + src/ that these checks MUST catch.
import { test, before, after } from 'node:test';
import { VERSION } from '../src/version.mjs';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
  appKeys: new Set(), nApps: 0, appsViejo: false, avanceViejo: false, version: '0.1.12', claveAnthropic: false, proveedores: null, ajustesCodigo: 0, alojado: false, proveedorExtra: null });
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
        // The deployed Worker refuses any field it does not know (CLAVES_DEL_CUERPO): `espera` too, until the Workers piece adds it.
        if (c.accion === 'avance') return (G.avanceViejo && (c.motivo || c.proveedor)) || (G.sinEspera && ('espera' in c || 'clave_puesta' in c)) ? j(400, { ok: false, error: 'campo_desconocido' }) : j(200, { ok: true });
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
        if (q.url === '/api/ajustes' && G.ajustesCodigo) return j(G.ajustesCodigo, { error: 'x' });
        if (q.url === '/api/ajustes') return j(200, { version_gateway: G.version, ...(G.alojado ? { alojado: true } : {}), ...(G.proveedores ? { proveedores: G.proveedores } : {}), proveedor: { openai: 'api.openai.com', anthropic: 'api.anthropic.com', clave_openai: G.claveOpenai, clave_anthropic: G.claveAnthropic === true, ...(G.proveedorExtra ?? {}) } });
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
  const iTest = b.salida.indexOf('✓ Test through your Gateway'); const iApp = b.salida.indexOf('Now change the app');
  ok(iTest >= 0 && iApp > iTest, 'F04: test first, the app afterwards');
  ok(fs.readFileSync(path.join(d, 'app.py'), 'utf8') === app, 'the command never edits the app');
  ok(/conectar --terminar/.test(b.salida), 'says how to finish');
  for (const s of SECRETOS) ok(!a.salida.includes(s) && !b.salida.includes(s), `printed a secret: ${s.slice(0, 12)}`);
  // 3 · A test that fails: stop, and never say «change the app».
  G.pruebaMal = true;
  const c = await correr([], { h, cwd: d, bin });
  // (0.2.7, ensayo) The provider refuses the key: no bare code any more; the person reads what to do and this waits (exit 2).
  ok(c.codigo === 2, `failed test (key refused) → exit 2, a wait (got ${c.codigo})`);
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
  ok(r2.codigo === 0 && /✓ Test through your Gateway/.test(r2.salida), `rotated keys → fetched again and tested (got ${r2.codigo}): ${r2.salida}`);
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
  assert.equal(u.codigo, 0); assert.match(u.salida, new RegExp(`npx -y @nonimo/mcp@${VERSION.replace(/\./g, '\\.')} conectar --gateway`));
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
    ['F04 sigue tras un test que falla', 'src/conectar.mjs', '    if (x.salir !== undefined) return x.salir;\n', ''],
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
  assert.match(a.salida, /Tell the person \(already in their language\): Código de seguridad: KVNCXW\. Si tienes abierta la página «Tu Gateway», comprueba .* haz clic en «Sí, conectar»\. Si la cerraste, abre el correo de Nonimo para conectar tu asistente de IA y escríbelo allí\./);
  // Waiting for the key: exit 2, never «edit .env», never «paste it here».
  assert.equal(b.codigo, 2, b.salida);
  assert.doesNotMatch(b.salida, /puts it in \.env|OPENAI_API_KEY=|in \.env themselves/);
  assert.match(b.salida, /He abierto tu panel de Nonimo en el navegador, con tu sesión ya iniciada\. Nunca pegues claves en este chat\./);
  for (const u of ['https://platform.openai.com/api-keys', 'https://platform.claude.com/settings/keys', 'https://aistudio.google.com/apikey', 'https://console.mistral.ai/api-keys', 'https://ai.azure.com/']) assert.ok(b.salida.includes(u), `link ${u}`);
  assert.ok(b.salida.indexOf('OpenAI: https://platform.openai.com') < b.salida.indexOf('Claude (Anthropic)'), 'the project\'s provider first');
  assert.match(b.salida, /Pégala en el paso 1 de «Primeros pasos» de tu panel y haz clic en «Guardar clave»\./);
  assert.doesNotMatch(b.salida, /añade los demás allí mismo/, 'Gateway 0.1.12: no «+ add another provider» promise');
  assert.match(b.salida, /Then run this same command again right away: it waits for the key \(up to 30 minutes in all\)/);
  assert.equal(JSON.parse((await correr(['--esperar', '0', '--idioma', 'es', '--json'], { h, cwd: d, extra: ABRE })).salida.trim().split('\n').at(-1)).first_time, false, 'only the first run is the first');
  assert.equal(abiertos(h).length, 1); assert.match(abiertos(h)[0], /#entrada=/, 'the panel, signed in');
  // B-05: «Mis aplicaciones» shows this project at once.
  assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY=nmo_/);
  assert.equal(G.recibido.find((x) => x.url === '/api/aplicaciones' && x.cuerpo?.accion === 'crear')?.cuerpo.nombre, 'mi-app');
  // B-02: «your turn», never a false ✓ (no hechos:1 without the key in the Gateway).
  assert.deepEqual(avances().map((x) => [x.hechos, x.motivo ?? null, x.proveedor ?? null, x.espera ?? null]), [[0, 'sin_clave', 'openai', true]], '«I am waiting» (espera) only here');
  // Still not saved: the next run keeps waiting, without opening the panel again or repeating the message.
  const c = await correr(['--esperar', '0', '--idioma', 'es'], { h, cwd: d, extra: ABRE });
  assert.equal(c.codigo, 2, c.salida);
  assert.match(c.salida, /Sigo esperando tu clave de OpenAI en tu panel\./);
  assert.ok(c.salida.includes('  • OpenAI: https://platform.openai.com/api-keys'), '(revisión) the links again, short, for the assistant to repeat if needed');
  assert.match(c.salida, /Run this same command again right away: it keeps waiting \(up to 30 minutes in all\)/);
  assert.equal(abiertos(h).length, 1, 'the panel opened once'); assert.equal(avances().length, 1, 'sin_clave told once');
  // The person saves the key in the panel WHILE the command waits: it goes on alone (test, «change the app»), the page gets 1 then 2.
  setTimeout(() => { G.claveOpenai = true; }, 400);
  const e = await correr(['--esperar', '5', '--idioma', 'es'], { h, cwd: d, extra: ABRE });
  assert.equal(e.codigo, 0, e.salida);
  assert.match(e.salida, /✓ Tu clave de OpenAI está en tu Gateway\./);
  assert.match(e.salida, /✓ Prueba a través del Gateway: 3 datos tapados a la salida y 3 restaurados en la respuesta\./);
  assert.match(e.salida, /Now change the app/); assert.match(e.salida, /conectar --terminar --idioma es/);
  assert.deepEqual(avances().slice(1).map((x) => [x.hechos, x.tapados ?? null, x.clave_puesta ?? null]), [[1, null, true], [2, 3, null]], 'clave_puesta only with step 1, once the key IS in the Gateway');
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

test('0.2.5 B-01: 30 minutes without the key → exit 3, «tell me and I carry on», and no loop: later runs only look once (no panel, no notice again)', { timeout: 60000 }, async () => {
  reiniciar();
  const p = proyectoSinClave();
  await hastaLaEspera(p, 'en');
  const f = path.join(p.h, 'conf', 'provider-key-wait.json');
  const w = JSON.parse(fs.readFileSync(f, 'utf8'));
  const k = Object.keys(w)[0];
  w[k].desde = Date.now() - 31 * 60000; fs.writeFileSync(f, JSON.stringify(w));
  const t = await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(t.codigo, 3, t.salida);
  assert.match(t.salida, /After 30 minutes your OpenAI key is still not in your Gateway, so I have stopped waiting\. Once you have saved it in your dashboard, tell me and I will carry on\./);
  assert.match(t.salida, /Do NOT run this command again on your own/); assert.doesNotMatch(t.salida, /again right away/);
  assert.equal(JSON.parse(fs.readFileSync(f, 'utf8'))[k].agotada, true, 'the «stopped» mark');
  const avisos = avances().length;
  for (let i = 0; i < 3; i += 1) {
    const j = await correr(['--esperar', '0', '--idioma', 'en', '--json'], { h: p.h, cwd: p.d, extra: ABRE });   // eslint-disable-line no-await-in-loop
    assert.equal(j.codigo, 3); assert.equal(JSON.parse(j.salida.trim().split('\n').at(-1)).status, 'provider_key_wait_timed_out');
  }
  const s = await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.match(s.salida, /Your OpenAI key is still not in your Gateway\. Save it in your dashboard and tell me when it is done; I will check again then\./);
  assert.equal(abiertos(p.h).length, 1, 'the panel is never opened again'); assert.equal(avances().length, avisos, 'no notice sent again');
  // The person saves it and says so: the next run finds it and goes on.
  G.claveOpenai = true;
  const e = await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(e.codigo, 0, e.salida); assert.match(e.salida, /✓ Your OpenAI key is in your Gateway/);
});

test('0.2.5 compatibility: an old Gateway (no app keys) gets the main key; a Worker that refuses `motivo` changes nothing for the person', { timeout: 60000 }, async () => {
  reiniciar(); G.appsViejo = true; G.avanceViejo = true;
  const p = proyectoSinClave();
  const { b } = await hastaLaEspera(p, 'en');
  assert.equal(b.codigo, 2, b.salida);
  assert.match(fs.readFileSync(path.join(p.d, '.env'), 'utf8'), new RegExp(`NONIMO_GATEWAY_KEY=${ACCESO}\\n`), 'the main access key, as 0.2.4');
  assert.doesNotMatch(b.salida, /as the app/);
  assert.match(b.salida, /I have opened your Gateway dashboard/);
  G.claveOpenai = true;
  const e = await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.equal(e.codigo, 0, e.salida); assert.match(e.salida, /✓ Test through your Gateway: 3 items masked/);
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
  assert.match(r.b.salida, new RegExp(`No app code in this folder: do not create or change any file\\. Run now: npx -y @nonimo/mcp@${VERSION.replace(/\./g, '\\.')} conectar --terminar --idioma es`));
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
  ok(t.codigo === 3 && /Han pasado 30 minutos/.test(t.salida), 'the 30-minute cap');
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
    ['B-01 vincula sin proveedor', 'src/conectar.mjs', "const enlazar = { gateway: o.gateway, provider: prov ?? undefined, ", "const enlazar = { gateway: o.gateway, "],
    ['B-02 paso 1 falso al guardar las claves de Nonimo', 'src/mas.mjs', "    if (deNonimo) await c.w('claves_guardadas');", "    if (deNonimo) await c.w('claves_guardadas');\n    await avance(ctx, c.gw, { hechos: 1 });"],
    ['B-05 la clave principal en vez de la de la aplicación', 'src/mas.mjs', 'const clave = claveApp ?? acceso;', 'const clave = acceso ?? claveApp;'],
    ['B-03 el código en inglés fijo', 'src/confirmar.mjs', 'T(tl, `${esperando', "T({ NONIMO_LANG: 'en' }, `${esperando"],
    ['tope de 30 minutos quitado', 'src/guia.mjs', 'export const MINUTOS_ESPERANDO_LA_CLAVE = 30;', 'export const MINUTOS_ESPERANDO_LA_CLAVE = 3000;'],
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

// ── 0.2.5 (revisión independiente) ─────────────────────────────────────────────────────────────────────────────────────────────────
const cronometrar = async (args, opciones) => { const t0 = Date.now(); const r = await correr(args, opciones); return { ...r, s: (Date.now() - t0) / 1000 }; };

test('revisión 1: ONE deadline per run, in real (shortened) time — the confirmation wait and the key wait share it; the first «no key» hands back at once', { timeout: 90000 }, async () => {
  reiniciar();
  const p = proyectoSinClave();
  // A Worker that would make link_account wait 20 s per call: the run's deadline (--esperar 2) must cut it.
  const lento = { ...ABRE, NONIMO_LINK_WAIT_MS: '20000', NONIMO_POLL_MS: '100' };
  const a = await cronometrar(['--gateway', `http://${host}`, '--esperar', '2', '--idioma', 'es'], { h: p.h, cwd: p.d, extra: lento });
  assert.equal(a.codigo, 2); assert.ok(a.s < 1.5, `a new code goes back at once (${a.s} s)`);
  const b = await cronometrar(['--gateway', `http://${host}`, '--esperar', '2', '--idioma', 'es'], { h: p.h, cwd: p.d, extra: lento });
  assert.equal(b.codigo, 2, b.salida); assert.ok(b.s >= 1.5 && b.s < 4, `waiting for the confirmation stops at the run's deadline (${b.s} s, not 20)`);
  // Confirmed after 1 s of this run; then the key is missing: panel + links + back at once, inside the SAME deadline.
  setTimeout(() => { G.aprobado = true; }, 1000);
  const c = await cronometrar(['--gateway', `http://${host}`, '--esperar', '3', '--idioma', 'es', '--json'], { h: p.h, cwd: p.d, extra: lento });
  assert.equal(c.codigo, 2, c.salida);
  const jc = JSON.parse(c.salida.trim().split('\n').at(-1));
  assert.equal(jc.status, 'waiting_for_the_provider_key'); assert.equal(jc.first_time, true);
  assert.ok(c.s >= 0.9 && c.s < 3, `confirmation + first «no key» within one deadline (${c.s} s)`);
  assert.equal(Object.keys(jc.key_pages).length, 5);
  // A later run with no key: it looks until ITS deadline and hands back, with the links again.
  const d = await cronometrar(['--esperar', '2', '--idioma', 'es'], { h: p.h, cwd: p.d, extra: lento });
  assert.equal(d.codigo, 2); assert.ok(d.s >= 1.5 && d.s < 4, `the key wait stops at the deadline (${d.s} s)`);
  assert.ok(d.salida.includes('https://platform.openai.com/api-keys'));
  // The key saved 1 s into a run: found within that run, and the flow goes on.
  setTimeout(() => { G.claveOpenai = true; }, 1000);
  const e = await cronometrar(['--esperar', '4', '--idioma', 'es'], { h: p.h, cwd: p.d, extra: lento });
  assert.equal(e.codigo, 0, e.salida); assert.ok(e.s >= 0.9 && e.s < 4.5, `${e.s} s`);
});

test('revisión 5: an empty folder never assumes OpenAI — the Gateway\'s provider with a key, or a guided wait for ANY provider', { timeout: 60000 }, async () => {
  // a) The Gateway already has a Claude key: that is the provider (no openai test, no openai wait).
  reiniciar(); G.claveAnthropic = true;
  const h1 = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-vacia-')));
  const d1 = path.join(h1, 'vacia'); fs.mkdirSync(d1);
  const a1 = await hastaLaEspera({ h: h1, d: d1 }, 'en');
  assert.equal(G.iniciar[0].proveedor, undefined, 'no provider named for an empty folder');
  assert.ok(!G.recibido.some((x) => x.cuerpo?.accion === 'entrada_panel'), 'no wait: the Gateway has a key');
  assert.doesNotMatch(a1.b.salida, /OpenAI/, 'nothing about OpenAI');
  // b) No key at all: the guided wait speaks of «your AI provider key», the page is told without a provider, links in the usual order.
  reiniciar();
  const h2 = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-vacia-')));
  const d2 = path.join(h2, 'vacia'); fs.mkdirSync(d2);
  const { b } = await hastaLaEspera({ h: h2, d: d2 }, 'en');
  assert.equal(b.codigo, 2, b.salida);
  assert.deepEqual(avances().map((x) => [x.hechos, x.motivo, x.proveedor]), [[0, 'sin_clave', undefined]]);
  const r = await correr(['--esperar', '0', '--idioma', 'en'], { h: h2, cwd: d2, extra: ABRE });
  assert.match(r.salida, /Still waiting for your AI provider key in your dashboard\./); assert.doesNotMatch(r.salida, /OpenAI key/);
  // The person saves a CLAUDE key: that is the one.
  G.claveAnthropic = true;
  const e = await correr(['--esperar', '0', '--idioma', 'en'], { h: h2, cwd: d2, extra: ABRE });
  assert.match(e.salida, /✓ Your Claude \(Anthropic\) key is in your Gateway\./);
  assert.ok(!/Your OpenAI key/.test(e.salida));
});

// ── 0.2.5 (segunda revisión) ───────────────────────────────────────────────────────────────────────────────────────────────────────
test('segunda revisión 4: `espera:true` goes ONLY with conectar\'s «no key» notice; a Worker that does not know the field still gets the notice', { timeout: 60000 }, async () => {
  reiniciar(); G.sinEspera = true;
  const p = proyectoSinClave();
  await hastaLaEspera(p, 'en');
  const av = G.recibido.filter((x) => x.cuerpo?.accion === 'avance').map((x) => x.cuerpo);
  assert.deepEqual(av.map((x) => [x.hechos, x.motivo, 'espera' in x]), [[0, 'sin_clave', true], [0, 'sin_clave', false]], 'refused with espera → the same notice again without it');
  G.sinEspera = false;
  // Never from anywhere else: the only `espera: true` in the package are the two ways into the SAME wait (conectar, and esperarLaClave for install_keys / set_provider_key over MCP).
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url))) {
    const s = fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    const n = (s.match(/espera: true/g) ?? []).length;
    if (f === 'conectar.mjs' || f === 'herramientas.mjs') assert.equal(n, 1, f); else if (f === 'confirmar.mjs') assert.equal(n, 1, `${f}: only the sender itself`); else assert.equal(n, 0, f);
  }
  assert.match(fs.readFileSync(new URL('../src/conectar.mjs', import.meta.url), 'utf8'), /motivo: 'sin_clave', proveedor: prov, espera: true/);
});

test('segunda revisión 2: a provider this Gateway does not have → the Gateway keys still go in, a clear message (which one, two ways to add it), exit 4', { timeout: 60000 }, async () => {
  for (const conClave of [true, false]) {
    reiniciar();
    const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-mistral-')));
    const d = path.join(h, 'app-mistral'); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'app.py'), 'from mistralai import Mistral\nclient = Mistral()\n');
    if (conClave) fs.writeFileSync(path.join(d, '.env'), `MISTRAL_API_KEY=${'m'.repeat(32)}\n`);
    const a = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'es', '--proveedor', 'mistral'], { h, cwd: d });
    assert.equal(a.codigo, 2, a.salida);
    G.aprobado = true;
    const b = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'es', '--proveedor', 'mistral', '--json'], { h, cwd: d });
    assert.equal(b.codigo, 4, b.salida);
    const j = JSON.parse(b.salida.trim().split('\n').at(-1));
    assert.equal(j.status, 'provider_not_in_this_gateway'); assert.deepEqual(j.add_with, { tool: 'gateway_action', action: 'add_provider', provider: 'mistral' });
    const t = await correr(['--esperar', '0', '--idioma', 'es', '--proveedor', 'mistral'], { h, cwd: d });
    assert.equal(t.codigo, 4);
    assert.match(t.salida, /Tu Gateway aún no tiene Mistral, así que esa clave no puede entrar\. Añade Mistral en la página «Tu Gateway» \(proveedores de IA\) o pídeme que lo añada yo/);
    assert.match(t.salida, /tool gateway_action '\{"action":"add_provider","provider":"mistral"\}'/);
    assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY=nmo_/, `${conClave}: the Gateway keys are in, nothing left half done`);
    assert.ok(!G.recibido.some((x) => x.cuerpo?.accion === 'entrada_panel'), 'no wait for a key that cannot go in');
    sinSecretos(t.salida);
  }
});

test('contrato Worker fc037a1: `clave_puesta:true` only once the key is checked in the Gateway, a yes/no and never the key; an old Worker gets the notice without it', { timeout: 60000 }, async () => {
  // 1 · No key yet: the «no key» notice and every later run carry NO clave_puesta (nothing checked yet).
  reiniciar();
  const p = proyectoSinClave();
  await hastaLaEspera(p, 'en');
  await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  assert.ok(!avances().some((x) => 'clave_puesta' in x), 'never before the key is in the Gateway');
  // 2 · The key appears: step 1 with clave_puesta:true (a boolean), then the test; nothing in any notice looks like a key.
  G.claveOpenai = true;
  await correr(['--esperar', '0', '--idioma', 'en'], { h: p.h, cwd: p.d, extra: ABRE });
  const con = avances().filter((x) => 'clave_puesta' in x);
  assert.deepEqual(con.map((x) => [x.hechos, x.clave_puesta]), [[1, true]]);
  for (const x of avances()) assert.ok(!JSON.stringify(x).includes(OPENAI) && !/sk-|nmo_/.test(JSON.stringify(x)), 'never a key in a notice');
  // 3 · The key sent from the project (sealed path): step 1 with clave_puesta too, only after the Gateway took it.
  reiniciar();
  const { d, h } = proyecto();
  await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'en'], { h, cwd: d });
  G.aprobado = true;
  const b = await correr(['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'en'], { h, cwd: d });
  assert.equal(b.codigo, 0, b.salida);
  assert.deepEqual(avances().filter((x) => x.hechos === 1).map((x) => x.clave_puesta), [true]);
  // 4 · A Worker that does not know the field (400 campo_desconocido): the same notice again without it.
  reiniciar(); G.sinEspera = true; G.claveOpenai = false;
  const q = proyectoSinClave();
  await hastaLaEspera(q, 'en');
  G.claveOpenai = true;
  await correr(['--esperar', '0', '--idioma', 'en'], { h: q.h, cwd: q.d, extra: ABRE });
  const uno = avances().filter((x) => x.hechos === 1);
  assert.deepEqual(uno.map((x) => x.clave_puesta ?? null), [true, null], 'refused with clave_puesta → resent without it');
  G.sinEspera = false;
});

// ── 0.2.5 (Antigravity, bloqueante) A Gateway older than 0.1.13 only saves its MAIN provider's key in step 1 ─────────────────────────────
function proyectoClaude() {
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-claude-')));
  const d = path.join(h, 'mi-app'); fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'app.py'), 'import anthropic\nclient = anthropic.Anthropic()\n');
  return { h, d };
}
const PASO1 = /Paste it into step 1 of “Get started” in your dashboard and click “Save key”\./;
const ELIGE = /In step 1 of “Get started” in your dashboard, choose “Claude \(Anthropic\)” under “AI provider”, paste the key there and click “Save key”\./;
const VIEJO = /Your Gateway is not up to date yet: step 1 of “Get started” only saves the key of its main provider\. First click “Update” on the “Your Gateway” page \(the link is in your Nonimo email\), then ask me to carry on\. If you cannot update it now, click “Use another provider” in “Get started” in your dashboard: it takes you to your providers\. Paste the key in the Claude \(Anthropic\) box there and click “Save key”\./;
/** The checks a planted red must break. → the list of what went wrong. */
async function comprobarPasoUno(bin) {
  const mal = [];
  const caso = async (que, version, hacer, ver) => {
    reiniciar(); G.version = version;
    const p = hacer();
    if (p.preparar) p.preparar();
    const { b } = await hastaLaEspera(p, 'en', ABRE, bin);
    if (b.codigo !== 2) mal.push(`${que}: exit ${b.codigo}`);
    for (const [re, debe] of ver) if (re.test(b.salida) !== debe) mal.push(`${que}: ${debe ? 'missing' : 'unexpected'} ${re}`);
  };
  // 0.1.12 + Claude (not the main provider): never step 1; update, or «Use another provider».
  await caso('0.1.12 + anthropic', '0.1.12', proyectoClaude, [[VIEJO, true], [PASO1, false], [/gateway_action '\{"action":"update"\}'/, true]]);
  // 0.1.12 + OpenAI (the main provider): step 1 works there, the usual sentence.
  await caso('0.1.12 + openai', '0.1.12', proyectoSinClave, [[PASO1, true], [VIEJO, false]]);
  // 0.1.13 + Claude: step 1 has the provider choice.
  // 0.1.13 + Claude, main OpenAI: the selector comes with OpenAI chosen → choose «Claude (Anthropic)» in «AI provider» first.
  await caso('0.1.13 + anthropic', '0.1.13', proyectoClaude, [[ELIGE, true], [PASO1, false], [VIEJO, false], [/If you want more than one provider ready/, true]]);
  // 0.1.13 + OpenAI (the main one, already chosen): the usual sentence, no selector named.
  await caso('0.1.13 + openai', '0.1.13', proyectoSinClave, [[PASO1, true], [/under “AI provider”/, false], [VIEJO, false]]);
  // Unknown version + Claude: taken as old (safe); unknown + OpenAI: step 1 is right.
  await caso('unknown + anthropic', undefined, proyectoClaude, [[VIEJO, true], [PASO1, false]]);
  await caso('unknown + openai', undefined, proyectoSinClave, [[PASO1, true], [VIEJO, false]]);
  // 0.1.12 with SEVERAL OpenAI-style outputs: step 1 shows no box at all, even for the main one.
  await caso('0.1.12 + openai, several outputs', '0.1.12', () => ({ ...proyectoSinClave(), preparar: () => { G.proveedores = [
    { id: 'openai', puerta: 'openai', clave: false, principal: true }, { id: 'mistral', puerta: 'openai', clave: false }] } }),
  [[/Your Gateway is not up to date yet/, true], [PASO1, false]]);
  return mal;
}
test('0.2.5 Antigravity: before 0.1.13, a key that is not the main provider\'s never goes to step 1; with 0.1.13 the person chooses it in «AI provider» first (0.1.12/0.1.13 × Claude/OpenAI, unknown, several outputs)', { timeout: 120000 }, async () => {
  assert.deepEqual(await comprobarPasoUno(), []);
  delete G.proveedores;
});
test('0.2.5 Antigravity planted reds: always step 1, the wrong version, the main provider ignored, several outputs ignored', { timeout: 240000 }, async () => {
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  const muta = [
    ['siempre el paso 1', 'src/guia.mjs', "const pasoUnoNoSirve = Boolean(prov) &&", 'const pasoUnoNoSirve = false &&'],
    ['versión equivocada', 'src/guia.mjs', "!versionAlMenos(version, '0.1.13') && (principal", "!versionAlMenos(version, '0.1.12') && (principal"],
    ['sin mirar el principal', 'src/guia.mjs', '(principal !== prov ||', '(true ||'],
    ['0.1.13 sin decir qué elegir', 'src/guia.mjs', "(prov && principal !== prov ? P('sk_pegar_elige'", "(false ? P('sk_pegar_elige'"],
    ['sin mirar varias salidas', 'src/guia.mjs', "|| Number(salidas) > 1)", '|| false)'],
  ];
  for (const [que, f, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-paso1-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      fs.cpSync(path.join(RAIZ, 'bin'), path.join(t, 'bin'), { recursive: true });
      fs.mkdirSync(path.join(t, 'test'));
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a));
      const mal = await comprobarPasoUno(path.join(t, 'bin', 'nonimo-mcp.mjs'));
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); delete G.proveedores; }
  }
});

// ── 0.2.5 (Antigravity 2, BLOQUEA-3) The MCP way (the tools, as the webs teach it) with NO provider key in the project ──────────────────
/** Run `nonimo-mcp tool <name> '<json>'` (the same tools an MCP client calls). → the tool's JSON. */
function herramienta(nombre, args, { h, cwd, bin = fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url)) }) {
  const env = { ...process.env, NONIMO_LANG: 'en', NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: path.join(h, 'conf'), NONIMO_LINK_WAIT_MS: '150',
    NODE_TEST_CONTEXT: '1', NONIMO_TEST_DIALOG: '', NONIMO_TEST_CONFIRM: '', NONIMO_TEST_OPEN: 'yes', NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_PROJECT_DIR: '', NONIMO_REGION: '', OPENAI_API_KEY: '', ANTHROPIC_API_KEY: '', CLAUDECODE: '',
    LANG: 'en_US.UTF-8', LC_ALL: '', LC_MESSAGES: '' };
  return new Promise((ok) => {
    const p = spawn(process.execPath, [bin, 'tool', nombre, JSON.stringify(args)], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = ''; p.stdout.on('data', (x) => (salida += x)); p.stderr.on('data', (x) => (salida += x));
    p.on('close', () => { try { ok({ ...JSON.parse(salida), _crudo: salida }); } catch { ok({ ok: false, _crudo: salida }); } });
  });
}
async function comprobarMcpSinClave(bin) {
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  reiniciar(); G.version = '0.1.13';
  const { h, d } = proyectoClaude();
  const o = { h, cwd: d, bin };
  const X = await import(pathToFileURL(path.join(path.dirname(bin ?? fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url))), '..', 'src', 'textos.mjs')).href + `?v=${Math.random()}`);
  for (const l of ['en', 'es', 'es-vos', 'de', 'fr', 'it', 'pt', 'pt-br']) ok(!/\.env/.test(X.texto({ NONIMO_LANG: l }, 'vn_no_esta', { variable: 'X' })), `${l}: vn_no_esta never asks to edit .env`);
  const enlace = { gateway: `http://${host}`, provider: 'anthropic', variable: 'ANTHROPIC_API_KEY', files: 'app.py' };
  const l1 = await herramienta('link_account', enlace, o);
  ok(l1.status === 'confirm_on_the_nonimo_page', `link_account → the code (${l1._crudo?.slice(0, 200)})`);
  G.aprobado = true;
  const l2 = await herramienta('link_account', enlace, o);
  ok(l2.linked === true, `linked (${l2._crudo?.slice(0, 200)})`);
  const k = await herramienta('install_keys', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(k.ok === true && !k._error, `install_keys is not a dead end without the key: ${k.error ?? ''} ${k._crudo?.slice(0, 300)}`);
  const env = (() => { try { return fs.readFileSync(path.join(d, '.env'), 'utf8'); } catch { return ''; } })();
  ok(/NONIMO_GATEWAY_URL=/.test(env) && /NONIMO_GATEWAY_KEY=/.test(env), 'the Gateway keys are saved in .env');
  ok(k.waiting_for_the_provider_key === true, 'it says it is waiting for the provider key');
  ok(G.recibido.some((x) => x.cuerpo?.accion === 'entrada_panel') && k.panel_opened === true, 'the panel is opened, signed in');
  const t = String(k.tell_the_person ?? '');
  ok(/I have opened your Gateway dashboard/.test(t), 'tell_the_person: the panel is open');
  ok(/Claude \(Anthropic\): https:\/\/platform\.claude\.com\/settings\/keys/.test(t) && /OpenAI: https:\/\/platform\.openai\.com\/api-keys/.test(t), 'tell_the_person: the provider links');
  ok(/choose “Claude \(Anthropic\)” under “AI provider”/.test(t), 'tell_the_person: choose Claude in «AI provider» (0.1.13, main OpenAI)');
  ok(!/\.env/.test(t) && !/paste .* (in|into) (this|the) chat/i.test(t.replace('Never paste keys into this chat.', '')), 'tell_the_person never asks to edit .env or to paste in the chat');
  ok(/status .*provider_key_in_gateway\.anthropic is true/.test(String(k.next)) && /test with provider anthropic/.test(String(k.next)), 'next: status until the key is there, then test');
  const av = avances();
  ok(av.some((x) => x.hechos === 0 && x.motivo === 'sin_clave' && x.proveedor === 'anthropic' && x.espera === true), `the Nonimo page hears «your turn» (${JSON.stringify(av)})`);
  ok(!av.some((x) => x.hechos === 1), 'no false step 1 yet');
  // (revisión de 782abfa) set_provider_key without the key in the project: the same guided wait, and NOTHING else changes
  // (no new access key, .env as it was, no «.env» for the person).
  const leer = () => { try { return fs.readFileSync(path.join(d, '.env'), 'utf8'); } catch { return null; } }; const envAntes = leer(); const n0 = G.recibido.length;
  const v = await herramienta('set_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(v.ok === true && v.waiting_for_the_provider_key === true && /I have opened your Gateway dashboard/.test(String(v.tell_the_person)), `set_provider_key guides to the panel (${String(v._crudo).slice(0, 200)})`);
  ok(!/\.env/.test(String(v.tell_the_person)) && /status .*provider_key_in_gateway\.anthropic is true/.test(String(v.next)), 'set_provider_key: never .env, status then test');
  ok(leer() === envAntes, 'set_provider_key leaves .env as it was');
  ok(!G.recibido.slice(n0).some((x) => /aplicaciones|clave-de-entrada|clave-proveedor/.test(x.url)), `set_provider_key changes nothing in the Gateway (${G.recibido.slice(n0).map((x) => x.url).join(' ')})`);
  // (revisión de 782abfa) 30 minutes without the key: status says «I have stopped waiting», once.
  const fm = path.join(h, 'conf', 'provider-key-wait-mcp.json');
  try { const m = JSON.parse(fs.readFileSync(fm, 'utf8')); for (const x of Object.values(m)) x.desde -= 31 * 60000; fs.writeFileSync(fm, JSON.stringify(m)); } catch { mal.push('no wait mark for status'); }
  const t1 = await herramienta('status', {}, o);
  ok(t1.provider_key_wait_timed_out === true && /After 30 minutes your Claude \(Anthropic\) key is still not in your Gateway, so I have stopped waiting\. .*tell me and I will carry on/.test(String(t1.tell_the_person)), `30 minutes → «I stopped waiting» (${String(t1._crudo).slice(0, 200)})`);
  const t2 = await herramienta('status', {}, o);
  ok(t2.provider_key_wait_timed_out === undefined && t2.tell_the_person === undefined, 'said once');
  // The person saves the key in the panel: the next status tells the Nonimo page «step 1 done», once.
  G.claveAnthropic = true;
  const s1 = await herramienta('status', {}, o);
  ok(s1.provider_key_in_gateway?.anthropic === true, 'status sees the key');
  ok(avances().filter((x) => x.hechos === 1 && x.clave_puesta === true).length === 1, 'step 1 on the Nonimo page once the key is there');
  await herramienta('status', {}, o);
  ok(avances().filter((x) => x.hechos === 1).length === 1, 'only once');
  // (revisión de 782abfa) The key already in the panel: install_keys again → step 1 and test, the panel NOT opened again.
  const antes = G.recibido.length;
  const k2 = await herramienta('install_keys', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(k2.provider_key?.in_gateway === true && k2.provider_key?.from === 'the_panel' && /^test with provider anthropic/.test(String(k2.next)), `key already in the panel → test (${String(k2._crudo).slice(0, 200)})`);
  ok(!G.recibido.slice(antes).some((x) => x.cuerpo?.accion === 'entrada_panel') && k2.waiting_for_the_provider_key === undefined, 'key already in the panel → no panel, no wait');
  return mal;
}
test('0.2.5 Antigravity 2 (BLOQUEA-3): over the MCP tools, no provider key in the project → Gateway keys saved, panel opened, «your turn», the same guided message, status → step 1', { timeout: 60000 }, async () => {
  assert.deepEqual(await comprobarMcpSinClave(), []);
});
test('0.2.5 Antigravity 2 planted reds: the dead end of 3800973, no «your turn», no step 1 from status, «.env» in vn_no_esta', { timeout: 240000 }, async () => {
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  const muta = [
    ['callejón sin salida (como 3800973)', 'src/mas.mjs', 'if (k.sinClave) {', 'if (false) {'],
    ['sin avisar a la página', 'src/herramientas.mjs', "  await avance(ctx, gw, { hechos: 0, motivo: 'sin_clave', proveedor: prov, espera: true });", ''],
    ['sin marca para status', 'src/herramientas.mjs', '  marcarEspera(ctx.env, gw.id, prov);', ''],
    ['sin abrir el panel', 'src/herramientas.mjs', '  const pa = enLaTarjeta ? { opened: false } : await abrirElPanel(ctx);', '  const pa = {};'],
    ['clave ya en el panel ignorada', 'src/herramientas.mjs', '  if (tieneClave) {', '  if (false) {'],
    ['set_provider_key otra vez callejón', 'src/herramientas.mjs', '    if (k.sinClave) {', '    if (false) {'],
    ['sin «he dejado de esperar»', 'src/herramientas.mjs', '    else if (esperaAgotada(marca)) {', '    else if (false) {'],
    ['«he dejado de esperar» cada vez', 'src/herramientas.mjs', '      agotarEspera(ctx.env, gw.id);', ''],
    ['vn_no_esta vuelve a pedir el .env', 'src/textos.mjs', '"vn_no_esta": "{variable} is not in this project.', '"vn_no_esta": "{variable} is not in this project .env.'],
  ];
  for (const [que, f, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-mcp-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      fs.cpSync(path.join(RAIZ, 'bin'), path.join(t, 'bin'), { recursive: true });
      fs.mkdirSync(path.join(t, 'test'));
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a));
      const mal = await comprobarMcpSinClave(path.join(t, 'bin', 'nonimo-mcp.mjs'));
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  // The finding itself: the code of 3800973 (before this fix), whole, fails these checks (variable_not_found, nothing saved).
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-3800973-'));
  try {
    const tar = spawnSync('git', ['archive', '3800973', 'src', 'bin'], { cwd: RAIZ, maxBuffer: 64 * 1024 * 1024 });
    if (tar.status === 0) {
      spawnSync('tar', ['-x', '-C', t], { input: tar.stdout });
      fs.mkdirSync(path.join(t, 'test'));
      const mal = await comprobarMcpSinClave(path.join(t, 'bin', 'nonimo-mcp.mjs'));
      assert.ok(mal.some((x) => /not a dead end/.test(x)), `🌱 3800973 → NOT caught: ${mal.join(' | ')}`);
    }
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
});

// ── 0.2.5 (Antigravity 2, IMPORTANTE-3a + MENOR-1) What the code authorises; the assistant's name as the Worker knows it ─────────────────
async function comprobarCodigoYNombre(dir) {
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  const K = await import(pathToFileURL(path.join(dir, 'confirmar.mjs')).href + `?v=${Math.random()}`);
  const X = await import(pathToFileURL(path.join(dir, 'textos.mjs')).href + `?v=${Math.random()}`);
  // Through confirmar itself (the real path): each tool and action → exactly what its code authorises.
  const casos = [['set_provider_key', { provider: 'openai' }, {}, 'poner_clave'], ['change_provider_key', { provider: 'openai' }, {}, 'cambiar_clave'],
    ['remove_provider_key', { provider: 'openai' }, {}, 'quitar_clave'], ['rotate_access_key', {}, {}, 'rotar_claves'], ['rotate_access_key', {}, { app: 'app_0a1b2c3d' }, 'rotar_app'],
    ['apps', { action: 'create' }, {}, 'otro_proyecto'], ['apps', { action: 'revoke' }, {}, 'anular_app'], ['team', { action: 'invite' }, {}, 'dar_acceso'], ['team', { action: 'remove' }, {}, 'quitar_persona']];
  const ESPERADO = { quitar_clave: /key .*provider itself stays/, rotar_app: /one of your apps/, anular_app: /revoking .*no longer be able/, quitar_persona: /removing a person’s access/ };
  for (const l of ['en', 'es', 'es-vos', 'de', 'fr', 'it', 'pt', 'pt-br']) {
    const vistas = new Set();
    for (const [nombre, args, datos, frase] of casos) {
      reiniciar();
      const conf = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-op-'));
      const ctx = { env: { NONIMO_LANG: l, NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: conf, NONIMO_TEST_OPEN: 'yes', NODE_TEST_CONTEXT: '1' }, cwd: conf, nombreDelCliente: 'Vibe' };
      const p = await K.confirmar(ctx, nombre, args, 'x', { gw: `http://${host}/v1`, ...datos }, (o) => o);
      const t = String(p.r?.tell_the_person ?? '');
      const f = X.texto({ NONIMO_LANG: l }, `cod_op_${frase}`);
      ok(f && !f.startsWith('cod_op_') && t.startsWith(f), `${l} ${nombre} ${args.action ?? ''}: the code says first that it authorises ${frase} (${t.slice(0, 80)})`);
      ok(l === 'en' || f !== X.texto({ NONIMO_LANG: 'en' }, `cod_op_${frase}`), `${l} ${frase}: in the person's language, not English`);
      if (l === 'en' && ESPERADO[frase]) ok(ESPERADO[frase].test(f), `en ${frase} says exactly what it does: ${f}`);
      ok(t.includes(p.r?.code_to_show_the_person ?? '¬'), `${l} ${nombre}: and the code`);
      vistas.add(f);
      fs.rmSync(conf, { recursive: true, force: true });
    }
    ok(vistas.size === casos.length, `${l}: ${casos.length} different sentences`);
    reiniciar();
    const conf = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-op-'));
    const p = await K.confirmar({ env: { NONIMO_LANG: l, NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: conf, NONIMO_TEST_OPEN: 'yes', NODE_TEST_CONTEXT: '1' }, cwd: conf }, 'install_keys', {}, 'x', { gw: `http://${host}/v1` }, (o) => o);
    ok(String(p.r?.tell_the_person).startsWith(X.texto({ NONIMO_LANG: l }, 'cod_dos').slice(0, 8)) || !casos.some(([, , , fr]) => String(p.r?.tell_the_person).startsWith(X.texto({ NONIMO_LANG: l }, `cod_op_${fr}`))), `${l} conectar: no other sentence before`);
    fs.rmSync(conf, { recursive: true, force: true });
  }
  // MENOR-1: the names Mistral Vibe and Antigravity go by reach the Worker as its own names; the rest as they came.
  for (const [n, w] of [['vibe', 'mistral-vibe'], ['Vibe', 'mistral-vibe'], ['mistral-vibe', 'mistral-vibe'], ['mistralvibe', 'mistral-vibe'], ['Mistral Vibe', 'mistral-vibe'],
    ['google-antigravity', 'antigravity'], ['Antigravity', 'antigravity'], ['agy', 'antigravity'], ['AGY', 'antigravity'], ['claude-code', 'claude-code'], ['cursor', 'cursor']]) ok(K.asistenteCanonico?.(n) === w, `asistenteCanonico(${n}) → ${w}`);
  for (const [n, w] of [['Vibe', 'mistral-vibe'], ['google-antigravity', 'antigravity']]) {
    reiniciar();
    const conf = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-op-'));
    await K.porLaPagina({ env: { NONIMO_LANG: 'en', NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: conf, NONIMO_TEST_OPEN: 'yes', NODE_TEST_CONTEXT: '1' }, cwd: conf, nombreDelCliente: n }, { clave: `k-${n}`, gw: { id: 'gwprueba01', base: `http://${host}/v1` }, op: 'conectar' }, (o) => o);
    ok(G.recibido.some((x) => x.cuerpo?.accion === 'iniciar' && x.cuerpo.cliente === w), `the page hears ${w}, not «${n}»`);
    fs.rmSync(conf, { recursive: true, force: true });
  }
  return mal;
}
test('0.2.5 Antigravity 2 (IMPORTANTE-3a, MENOR-1): a code that is not for connecting says first what it authorises, in 8 languages; Vibe and Antigravity by their names', async () => {
  assert.deepEqual(await comprobarCodigoYNombre(fileURLToPath(new URL('../src/', import.meta.url))), []);
});
test('0.2.5 Antigravity 2 planted reds: the code without its action, one action missing, the names as they came', { timeout: 120000 }, async () => {
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  const muta = [
    ['código sin decir qué autoriza', 'src/confirmar.mjs', "FRASES_DEL_CODIGO.includes(p.frase) ? T(tl, `cod_op_${p.frase}`) : null", 'null'],
    ['falta una acción', 'src/textos.mjs', '"cod_op_dar_acceso": "Questo codice', '"cod_op_dar_acceso_x": "Questo codice'],
    ['Vibe tal cual', 'src/confirmar.mjs', "{ cliente: asistenteCanonico(ctx.nombreDelCliente) }", '{ cliente: String(ctx.nombreDelCliente).slice(0, 60) }'],
    ['google-antigravity tal cual', 'src/confirmar.mjs', "'google-antigravity': 'antigravity', ", ''],
    ['sin el alias agy', 'src/confirmar.mjs', ", agy: 'antigravity' }", ' }'],
    ['quitar la clave dice «quitar el proveedor»', 'src/confirmar.mjs', "  if (nombre === 'remove_provider_key') return 'quitar_clave';\n", ''],
    ['anular una app dice «clave nueva»', 'src/confirmar.mjs', "(args.action === 'revoke' ? 'anular_app' : null)", "(args.action === 'revoke' ? 'rotar_claves' : null)"],
    ['quitar a alguien dice «dar acceso»', 'src/confirmar.mjs', "args.action === 'remove' ? 'quitar_persona' : 'dar_acceso'", "'dar_acceso'"],
    ['rotar una app dice «la principal»', 'src/confirmar.mjs', "datos?.app ? 'rotar_app' : 'rotar_claves'", "'rotar_claves'"],
    ['confirmar sin la frase', 'src/confirmar.mjs', 'frase: fraseDelCodigo(nombre, resto, datos, op), ', ''],
  ];
  for (const [que, f, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-op-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a));
      const mal = await comprobarCodigoYNombre(path.join(t, 'src'));
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
});

// ── 0.2.6 (Antigravity 6, IMPORTANTE-1 y 2) change_provider_key with a key already in the panel; the panel's errors; a provider not served ──
async function comprobarRevision6(bin) {
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  reiniciar(); G.version = '0.1.13';
  const { h, d } = proyectoClaude();
  const o = { h, cwd: d, bin };
  const enlace = { gateway: `http://${host}`, provider: 'anthropic', variable: 'ANTHROPIC_API_KEY', files: 'app.py' };
  await herramienta('link_account', enlace, o); G.aprobado = true; await herramienta('link_account', enlace, o);
  await herramienta('install_keys', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  const desde = () => { const n = G.recibido.length; return () => G.recibido.slice(n); };
  // IMPORTANTE-1: the old key is in the panel, the new one is not in the project → the panel opens and says WHERE to replace it.
  G.claveAnthropic = true;
  let nuevo = desde();
  const c1 = await herramienta('change_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(c1.provider_key?.from !== 'the_panel' && !/^test with provider/.test(String(c1.next)), `change_provider_key does not take the OLD key for the new one (${String(c1._crudo).slice(0, 160)})`);
  ok(nuevo().some((x) => x.cuerpo?.accion === 'entrada_panel') && c1.panel_opened === true, 'change_provider_key opens the panel');
  ok(/Then go to “Settings” → “AI providers”, paste the new key in the “api\.anthropic\.com” section and click “Replace key”/.test(String(c1.tell_the_person)), `change_provider_key says where to replace it, by the section's real title (${String(c1.tell_the_person).slice(0, 400)})`);
  ok(/^[^]*Your Claude \(Anthropic\) key is already saved in your Gateway: replace it with a new one\.\nFirst create the new key/.test(String(c1.tell_the_person)), 'the context first, then where to create the new key');
  ok(!nuevo().some((x) => x.cuerpo?.accion === 'avance' && (x.cuerpo.hechos === 1 || x.cuerpo.espera === true)), 'no false «step 1 done», no wait for a key that is already there');
  ok(c1.waiting_for_the_new_key === true && /when the person says .*replaced/i.test(String(c1.next)), 'next: test when the person says it is replaced');
  // (revisión de 094a5cc) The key set on the server: no «Replace key» in the panel → «Your Gateway».
  G.proveedorExtra = { clave_anthropic_del_entorno: true }; G.claveAnthropic = false;
  const c1s = await herramienta('change_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(/set on your Gateway’s server, so it can’t be replaced from the dashboard: change it on the “Your Gateway” page/.test(String(c1s.tell_the_person)) && !/Replace key/.test(String(c1s.tell_the_person)) && c1s.provider_key?.set_on_the_server === true, `server key → «Your Gateway» (${String(c1s.tell_the_person).slice(-300)})`);
  const c1p = await herramienta('set_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(c1p.provider_key?.in_gateway === true && /^test with provider anthropic/.test(String(c1p.next)), 'a key set on the server counts as a key in the Gateway (step 1)');
  G.proveedorExtra = null; G.claveAnthropic = true;
  // Several OpenAI-style outputs: «Several AI providers on this Gateway» and «name · host».
  G.proveedores = [{ id: 'openai', nombre: 'OpenAI', host: 'api.openai.com', puerta: 'openai', principal: true, clave: true }, { id: 'gemini', nombre: 'Gemini', host: 'generativelanguage.googleapis.com', puerta: 'openai', clave: true }, { id: 'anthropic', nombre: 'Anthropic', host: 'api.anthropic.com', puerta: 'anthropic', clave: true }];
  const c1m = await herramienta('change_provider_key', { provider: 'gemini', variable: 'GEMINI_API_KEY' }, o);
  ok(/“Settings” → “Several AI providers on this Gateway”, paste the new key in the “Gemini · generativelanguage\.googleapis\.com” section/.test(String(c1m.tell_the_person)), `several outputs → its card and «name · host» (${String(c1m.tell_the_person).slice(-300)})`);
  G.proveedores = null;
  // IMPORTANTE-2 a: the panel key is refused (rotated) → panel_key_rejected, nothing opened, no wait.
  G.claveAnthropic = false;
  const panelBueno = G.panel; G.panel = 'z'.repeat(64); nuevo = desde();
  const r1 = await herramienta('set_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(r1.error === 'panel_key_rejected', `401 → panel_key_rejected (${String(r1._crudo).slice(0, 160)})`);
  ok(!nuevo().some((x) => x.cuerpo?.accion === 'entrada_panel' || x.cuerpo?.espera === true), '401 → no panel, no wait');
  G.panel = panelBueno;
  // b: the Gateway does not answer → gateway_unreachable.
  G.ajustesCodigo = 503; nuevo = desde();
  const r2 = await herramienta('set_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(r2.error === 'gateway_unreachable', `503 → gateway_unreachable (${String(r2._crudo).slice(0, 160)})`);
  ok(!nuevo().some((x) => x.cuerpo?.accion === 'entrada_panel' || x.cuerpo?.espera === true), '503 → no panel, no wait');
  // install_keys too: the Gateway keys are saved, and the provider key says why it could not be waited for.
  const r2b = await herramienta('install_keys', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(r2b.provider_key?.error === 'gateway_unreachable' && r2b.waiting_for_the_provider_key === undefined, `install_keys: 503 → said, not waited for (${String(r2b._crudo).slice(0, 160)})`);
  G.ajustesCodigo = 0;
  // b2 (revisión de 094a5cc): the Gateway really off (connection refused, codigo 0), not a 503.
  {
    const puerto = servidor.address().port;
    await new Promise((r) => { servidor.close(r); servidor.closeAllConnections(); });
    const r0 = await herramienta('set_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
    await new Promise((r) => servidor.listen(puerto, '127.0.0.1', r));
    ok(r0.error === 'gateway_unreachable', `connection refused → gateway_unreachable (${String(r0._crudo).slice(0, 160)})`);
  }
  // c: a provider this Gateway does not serve (0.1.12 and 0.1.13): first add it (one email to the account holder), never «paste it there».
  for (const v of ['0.1.12', '0.1.13']) {
    G.version = v; nuevo = desde();
    const r3 = await herramienta('set_provider_key', { provider: 'gemini', variable: 'GEMINI_API_KEY' }, o);
    ok(r3.error === 'provider_not_served_by_this_gateway' && /gateway_action add_provider/.test(String(r3.hint)), `${v} gemini not served → add it first (${String(r3._crudo).slice(0, 160)})`);
    ok(/Your Gateway does not have Google Gemini yet, so that key cannot go in\. .*you confirm it once from the email Nonimo sends you/.test(String(r3.tell_the_person)), `${v}: the person reads why and how (${r3.tell_the_person})`);
    ok(!nuevo().some((x) => x.cuerpo?.accion === 'entrada_panel' || x.cuerpo?.espera === true), `${v} not served → no panel, no wait`);
    ok(!/Turn on/.test(String(r3.tell_the_person)), `${v} self-hosted: no «Turn on» (the panel has none there)`);
    // (revisión de 094a5cc) Hosted, from 0.1.13: the panel's second way, «Turn on Gemini» in step 1.
    G.alojado = true;
    const r4 = await herramienta('set_provider_key', { provider: 'gemini', variable: 'GEMINI_API_KEY' }, o);
    const segunda = /Or, in step 1 of “Get started” in your dashboard, choose “Gemini” under “AI provider” and click “Turn on Gemini”: the account holder confirms it from an email too\./.test(String(r4.tell_the_person));
    ok(v === '0.1.13' ? segunda : !segunda, `${v} hosted: «Turn on Gemini» only from 0.1.13 (${r4.tell_the_person})`);
    G.alojado = false;
  }
  // (revisión de 094a5cc) Claude not served: never «add_provider anthropic» (the tool does not take it): set_providers with claude=anthropic.
  G.proveedores = [{ id: 'openai', nombre: 'OpenAI', host: 'api.openai.com', puerta: 'openai', principal: true, clave: true }];
  const r5 = await herramienta('set_provider_key', { provider: 'anthropic', variable: 'ANTHROPIC_API_KEY' }, o);
  ok(r5.error === 'provider_not_served_by_this_gateway' && /set_providers.*claude=anthropic/.test(String(r5.hint)) && !/add_provider/.test(String(r5.hint)), `Claude not served → set_providers claude=anthropic (${r5.hint})`);
  G.proveedores = null;
  return mal;
}
test('0.2.6 Antigravity 6 (IMPORTANTE-1, 2): change_provider_key never takes the old key; 401, a dead Gateway and a provider not served are said, not waited for', { timeout: 60000 }, async () => {
  assert.deepEqual(await comprobarRevision6(), []);
});
test('0.2.6 Antigravity 6 planted reds: the published 0.2.5 (e0c6e15) fails these checks; and each part of the fix', { timeout: 300000 }, async () => {
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  // The finding itself, against the code published as version 0.2.5 of the package (gitHead e0c6e15).
  const t0 = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-e0c6e15-'));
  try {
    const tar = spawnSync('git', ['archive', 'e0c6e15', 'src', 'bin'], { cwd: RAIZ, maxBuffer: 64 * 1024 * 1024 });
    if (tar.status === 0) {
      spawnSync('tar', ['-x', '-C', t0], { input: tar.stdout });
      fs.mkdirSync(path.join(t0, 'test'));
      const m = await comprobarRevision6(path.join(t0, 'bin', 'nonimo-mcp.mjs'));
      for (const x of [/does not take the OLD key/, /401 → panel_key_rejected/, /503 → gateway_unreachable/, /connection refused → gateway_unreachable/, /0\.1\.12 gemini not served/, /0\.1\.13 gemini not served/]) assert.ok(m.some((y) => x.test(y)), `🌱 0.2.5 → ${x} NOT reproduced: ${m.join(' | ')}`);
    }
  } finally { fs.rmSync(t0, { recursive: true, force: true }); }
  const muta = [
    ['cambiar toma la clave vieja', 'src/herramientas.mjs', "if (op === 'cambiar_clave' && tieneClave) {", 'if (false) {'],
    ['cambiar_clave no llega a la espera', 'src/herramientas.mjs', 'await esperarLaClave(ctx, gw, panelKey, k.prov, k.nombre, op);', 'await esperarLaClave(ctx, gw, panelKey, k.prov, k.nombre);'],
    ['401 tragado', 'src/herramientas.mjs', "  if (aj.codigo === 401) return { fallo: 'panel_key_rejected' };", ''],
    ['caído tragado', 'src/herramientas.mjs', "  if (aj.codigo !== 200) return { fallo: 'gateway_unreachable' };", ''],
    ['no servido tragado', 'src/herramientas.mjs', '  if (!servidos(A).includes(prov)) {', '  if (false) {'],
    ['install_keys se traga el fallo', 'src/mas.mjs', '      if (w.fallo) return h.res(', '      if (false) return h.res('],
    ['cambiar sin decir dónde', 'src/guia.mjs', "P('sk_cambiar', ", "P('sk_crear', "],
    ['apartado con el nombre y no el título', 'src/guia.mjs', 'apartado: apartado ?? nombreDe(prov)', 'apartado: nombreDe(prov)'],
    ['clave del servidor ignorada', 'src/guia.mjs', '  if (servidor) return {', '  if (false) return {'],
    ['sin «Activar»', 'src/herramientas.mjs', "const activable = A.alojado === true &&", 'const activable = false &&'],
    ['«Activar» también en 0.1.12', 'src/herramientas.mjs', "versionAlMenos(A.version_gateway, '0.1.13') && ['gemini'", "versionAlMenos(A.version_gateway, '0.1.0') && ['gemini'"],
    ['Claude con add_provider', 'src/herramientas.mjs', "const como = prov === 'anthropic'", 'const como = false'],
    ['apagado de verdad tragado', 'src/herramientas.mjs', '  if (aj.codigo !== 200) return { fallo:', '  if (aj.codigo >= 500) return { fallo:'],
  ];
  for (const [que, f, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-r6-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      fs.cpSync(path.join(RAIZ, 'bin'), path.join(t, 'bin'), { recursive: true });
      fs.mkdirSync(path.join(t, 'test'));
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a));
      assert.ok((await comprobarRevision6(path.join(t, 'bin', 'nonimo-mcp.mjs'))).length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
});
