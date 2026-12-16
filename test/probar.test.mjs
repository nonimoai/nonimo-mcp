// 0.2.10 · Test with ONE file: the tool `test_file` and `nonimo-mcp probar --fichero`. Against a FAKE Gateway on 127.0.0.1. What matters most:
// the assistant never gets the person's text or the names left in view, in no answer and no error; nothing goes to the AI provider unless asked; nothing is added without `add`; a Gateway that
// cannot do it says so; the files that must never be read are not.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { nombresALaVista, MAX_BYTES_PRUEBA } from '../src/probar.mjs';
import { leerOpcionesDeProbar } from '../src/terminal-probar.mjs';
import { herramientas, ejecutar } from '../src/herramientas.mjs';
import { Secretos } from '../src/secretos.mjs';
import { borrarUltimaPrueba, MS_ULTIMA_PRUEBA } from '../src/config.mjs';
import { NUEVOS_0210 } from '../src/textos-0210.mjs';
import { IDIOMAS, texto } from '../src/textos.mjs';

const ACCESO = 'nmo_' + 'a'.repeat(40);
const PANEL = 'p'.repeat(30) + 'PANELX' + '2'.repeat(28);
const BIN = fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url));
const TEXTO = 'Hola Lucía Ferrándiz Mora:\nEl delegado de UGT pide el informe EX-19 del Hospital La Fe.\nEl presupuesto del Plan Halcón sale el lunes. IVA aparte.\n';
let servidor, host; const G = {};
beforeEach(() => Object.assign(G, { recibido: [], version: 'nueva', proponer: true, propia: false, propuestos: [], ya: false, claveOpenai: true, http: 200, bloqueada: false, ejemplo429: false, hostil: null }));
before(async () => {
  servidor = http.createServer((q, r) => {
    let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
      const c = b ? JSON.parse(b) : null; G.recibido.push({ url: q.url, c, auth: q.headers.authorization });
      const j = (n, o, h = {}) => { r.writeHead(n, { 'content-type': 'application/json', ...h }); r.end(JSON.stringify(o)); };
      if (G.hostil && q.url === G.hostil.url) return j(G.hostil.http, G.hostil.json(c));
      if (q.url === '/v1/chat/completions') return G.http === 200
        ? j(200, { choices: [{ message: { content: 'Resumen para Lucía Ferrándiz Mora' } }] }, { 'x-nonimo-tapados': '1', 'x-nonimo-devueltos': '1' }) : j(G.http, { error: { type: 'provider_down' } });
      if (q.headers.authorization !== `Bearer ${PANEL}`) return j(401, { error: 'not_signed_in' });
      if (q.url === '/api/ejemplo') {
        if (G.ejemplo429) return j(429, { error: 'too_many_attempts' });
        if (Buffer.byteLength(c.texto) > 4096) return j(413, { error: 'too_big' });
        if (G.version === 'vieja') return j(200, { antes: 'Hi, I am Ana', despues: 'Hi, I am [PERSON_1]', tapados_por_tipo: { persona: 1 } });
        return j(200, { antes: c.texto, despues: c.texto.replaceAll('Lucía Ferrándiz Mora', '[PERSONA_1]'), bloqueada: G.bloqueada, tapados_por_tipo: c.texto.includes('Ferrándiz') ? { persona: 1 } : {} });
      }
      if (q.url === '/api/ajustes') return j(200, { version_gateway: '0.1.14', proveedor: { openai: 'api.openai.com', anthropic: 'api.anthropic.com', clave_openai: G.claveOpenai, clave_anthropic: false } });
      if (q.url === '/api/personalizar') return j(200, { propia: G.propia, ...(G.proponer ? { proponer: true } : {}) });
      if (q.url === '/api/personalizar/proponer') { G.propuestos.push(...c.candidatos); return j(200, { ok: true, propuestos: G.ya ? 0 : c.candidatos.length }); }
      return j(404, { error: 'not_found' });
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  host = `127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

function casa(texto = TEXTO, nombre = 'carta.txt') {
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-probar-')));
  fs.writeFileSync(path.join(h, nombre), texto);
  return { h, f: path.join(h, nombre), resultado: path.join(h, '.conf', 'last-file-test.txt') };
}
function correr(args, { h, extra = {} }) {
  const env = { PATH: process.env.PATH, HOME: h, NODE_TEST_CONTEXT: '1', NONIMO_HOME_FOR_TESTS: h, NONIMO_CONFIG_DIR: path.join(h, '.conf'), NONIMO_LANG: 'es', NONIMO_TEST_OPEN: 'yes',
    NONIMO_ALLOW_HOST: host, NONIMO_API: `http://${host}`, NONIMO_GATEWAY_URL: `http://${host}`, NONIMO_GATEWAY_KEY: ACCESO, NONIMO_PANEL_KEY: PANEL, ...extra };
  return new Promise((ok) => {
    const p = spawn(process.execPath, [BIN, ...args], { cwd: h, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let s = ''; p.stdout.on('data', (x) => (s += x)); p.stderr.on('data', (x) => (s += x));
    p.on('close', (codigo) => ok({ codigo, s }));
  });
}
const probar = (args, c, extra) => correr(['probar', ...args], { h: c.h, extra });
const deLaPersona = /Ferrándiz|UGT|EX-19|Hospital La Fe|Plan Halcón/;

test('--enviar: counts for the assistant, the result for the person (0600, opened), the real request made, nothing added', async () => {
  const c = casa();
  const r = await probar(['--fichero', c.f, '--enviar'], c);
  assert.equal(r.codigo, 0, r.s);
  assert.doesNotMatch(r.s, deLaPersona, 'the assistant that runs this must not get the text or the names');
  assert.ok(r.s.includes('Prueba con carta.txt. Datos tapados antes de llegar a tu proveedor de IA: 1. Restaurados en la respuesta: 1.'), r.s);
  assert.ok(r.s.includes('Te he abierto el resultado.'));
  assert.ok(r.s.includes('Posibles nombres que siguen a la vista: 4.') && r.s.includes('¿Quieres añadirlos a tu vocabulario?'), r.s);
  const t = fs.readFileSync(c.resultado, 'utf8');
  assert.match(t, /Lo que recibe tu proveedor de IA[^]*\[PERSONA_1\][^]*Lo que recibe tu aplicación[^]*Resumen para Lucía Ferrándiz Mora[^]*a la vista[^]*UGT/);
  if (process.platform !== 'win32') assert.equal(fs.statSync(c.resultado).mode & 0o777, 0o600);
  assert.equal(fs.readFileSync(path.join(c.h, '.conf', 'opened.log'), 'utf8').trim(), c.resultado);
  assert.equal(G.recibido.filter((x) => x.url === '/v1/chat/completions').length, 1);
  assert.equal(G.propuestos.length, 0);
});

test('a key the Gateway does not know is hidden in the file of the result too', async () => {
  const suelta = 'AQ.Ab8RN6J_d5xX.yZ9_1234567890abcdef', propia = 'valor_de_esta_casa_99887766';
  const c = casa(`${TEXTO}\nClaves: ${suelta} y ${propia}\n`); fs.writeFileSync(path.join(c.h, '.env'), `CUSTOM_API_KEY=${propia}\n`);
  const r = await probar(['--fichero', c.f], c); assert.equal(r.codigo, 0, r.s);
  const t = fs.readFileSync(c.resultado, 'utf8');
  assert.ok(t.includes('Claves: [hidden] y [hidden]'), t); assert.ok(!t.includes(suelta) && !t.includes(propia));
});

test('not opened (no browser): the path, never «te he abierto»', async () => {
  const c = casa(); const r = await probar([c.f], c, { NONIMO_TEST_OPEN: 'no' });
  assert.equal(r.codigo, 0, r.s); assert.doesNotMatch(r.s, /Te he abierto/); assert.ok(r.s.includes(c.resultado));
});

test('by default nothing goes to the provider, and it says so', async () => {
  const c = casa(); const r = await probar(['--fichero', c.f], c);
  assert.doesNotMatch(r.s, deLaPersona);
  assert.equal(r.codigo, 0, r.s); assert.ok(r.s.includes('No se ha enviado nada a tu proveedor de IA.'));
  assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/')));
});

test('--mostrar is for a person in their own terminal: never in a pipe, never with an assistant behind it', async () => {
  const c = casa();
  for (const extra of [{}, { NONIMO_TEST_TTY: 'no' }, { NONIMO_TEST_TTY: 'yes', CLAUDECODE: '1' }, { NONIMO_TEST_TTY: 'yes', AI_AGENT: 'cursor' }]) {
    const r = await probar(['--fichero', c.f, '--mostrar', '--enviar'], c, extra);
    assert.equal(r.codigo, 1, r.s); assert.match(r.s, /show_only_in_your_terminal/); assert.doesNotMatch(r.s, deLaPersona);
  }
  assert.equal(G.recibido.length, 0);
  const j = await probar(['--fichero', c.f, '--mostrar', '--json'], c, { NONIMO_TEST_TTY: 'yes' });
  assert.doesNotMatch(j.s.slice(j.s.indexOf('{\n')), deLaPersona, 'the result itself never has the text');
});

test('--mostrar: the two texts and the question with the names; nothing saved', async () => {
  const c = casa(); const r = await probar(['--fichero', c.f, '--mostrar', '--enviar'], c, { NONIMO_TEST_TTY: 'yes' });
  assert.equal(r.codigo, 0, r.s);
  assert.match(r.s, /\[PERSONA_1\][^]*Resumen para Lucía/);
  assert.ok(r.s.includes('¿Quieres añadir estos términos a tu vocabulario? EX-19, Hospital La Fe, Plan Halcón, UGT.'), r.s);
  assert.ok(!fs.existsSync(c.resultado));
});

test('--anadir: after the yes, all or the chosen ones wait in the dashboard; no provider call; never a name that is not in the file', async () => {
  const c = casa();
  const a = await probar(['--fichero', c.f, '--anadir', 'todos'], c);
  assert.equal(a.codigo, 0, a.s); assert.deepEqual(G.propuestos.map((x) => x.t).sort(), ['EX-19', 'Hospital La Fe', 'Plan Halcón', 'UGT']);
  assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/'))); assert.match(a.s, /No se tapa nada hasta que guardes/);
  G.propuestos = [];
  const b = await probar(['--fichero', c.f, '--anadir', 'UGT, Nombre Que No Está'], c);
  assert.equal(b.codigo, 0, b.s); assert.deepEqual(G.propuestos.map((x) => x.t), ['UGT']);
  G.propuestos = [];
  const d = await probar(['--fichero', c.f, '--anadir', 'Nombre Que No Está'], c);
  assert.equal(d.codigo, 1); assert.match(d.s, /nothing_to_add/); assert.equal(G.propuestos.length, 0);
  G.ya = true;
  const e = await probar(['--fichero', c.f, '--anadir', 'UGT'], c);
  assert.equal(e.codigo, 0, e.s); assert.doesNotMatch(e.s, /undefined|: 0\./); assert.match(e.s, /already/);
});

test('other Gateways: one that ignores the text is never shown as if it were the person\'s; one without the review sends nothing; a fixed list says so', async () => {
  const c = casa(); G.version = 'vieja';
  const a = await probar(['--fichero', c.f], c);
  assert.equal(a.codigo, 1); assert.match(a.s, /this_gateway_cannot_show_it/); assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/')));
  G.version = 'nueva'; G.proponer = false;
  const b = await probar(['--fichero', c.f, '--anadir', 'todos'], c);
  assert.equal(b.codigo, 1); assert.equal(G.propuestos.length, 0); assert.ok(b.s.includes('not_added'));
  G.proponer = true; G.propia = true;
  const d = await probar(['--fichero', c.f, '--anadir', 'todos'], c);
  assert.equal(d.codigo, 1); assert.equal(G.propuestos.length, 0); assert.match(d.s, /gateway_uses_a_fixed_list/);
});

test('what goes wrong says why, and nothing reaches the provider before its turn', async () => {
  const c = casa();
  G.claveOpenai = false; assert.match((await probar([c.f, '--enviar'], c)).s, /provider_key_missing_in_gateway/);
  G.claveOpenai = true; G.bloqueada = true; assert.match((await probar([c.f], c)).s, /blocked_by_the_gateway_rules/);
  G.bloqueada = false; G.ejemplo429 = true; assert.match((await probar([c.f], c)).s, /too_many_tests_in_a_minute/);
  assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/')));
  G.ejemplo429 = false; G.http = 502; const r = await probar([c.f, '--enviar'], c); assert.equal(r.codigo, 1); assert.match(r.s, /test_failed/); assert.doesNotMatch(r.s, deLaPersona);
});

test('the files that are never read: hidden, .env, our own folder, outside the home, links to them, other types, big, empty, binary', async () => {
  const c = casa();
  const pon = (n, t) => { fs.mkdirSync(path.dirname(path.join(c.h, n)), { recursive: true }); fs.writeFileSync(path.join(c.h, n), t); return path.join(c.h, n); };
  const fuera = path.join(fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-fuera-'))), 'x.txt'); fs.writeFileSync(fuera, 'x');
  fs.symlinkSync(fuera, path.join(c.h, 'enlace.txt'));
  for (const [f, e] of [[pon('.env', 'A=1'), 'hidden_files'], [pon('prod.env', 'A=1'), 'hidden_files'], [pon('.ssh/clave.txt', 'x'), 'hidden_files'], [pon('.conf/a.txt', 'x'), 'hidden_files'], [fuera, 'outside_your_home'], [path.join(c.h, 'enlace.txt'), 'outside_your_home'],
    [pon('a.pdf', 'x'), 'file_type_not_supported'], [pon('gordo.txt', 'a'.repeat(MAX_BYTES_PRUEBA + 1)), 'file_too_big'], [pon('vacio.txt', ' \n'), 'empty_file'], [pon('bin.txt', 'a\u0000b'), 'not_a_text_file'], [path.join(c.h, 'no-esta.txt'), 'file_not_found']]) {
    const r = await probar(['--fichero', f], c); assert.equal(r.codigo, 1, f); assert.ok(r.s.includes(e), `${f}: ${r.s}`);
  }
  assert.equal(G.recibido.length, 0);
});

test('the text goes WHOLE (what is shown is what leaves); longer than the Gateway shows: it says so, and nothing is sent', async () => {
  const justo = casa('Ana Ruiz y Gil. '.repeat(250)); let r = await probar(['--fichero', justo.f], justo);
  assert.equal(r.codigo, 0, r.s); assert.equal(G.recibido.filter((x) => x.url === '/api/ejemplo').length, 1);
  const largo = casa('Ana Ruiz y Gil. '.repeat(400)); r = await probar(['--fichero', largo.f, '--enviar'], largo);
  assert.equal(r.codigo, 1); assert.match(r.s, /text_too_long_for_this_gateway/); assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/')));
});

test('--anadir empty adds nothing and sends nothing; pieces of words and common words are not names', async () => {
  const c = casa();
  for (const a of ['', ' ', 'la, ol, del', 'Halc']) {
    const r = await probar(['--fichero', c.f, `--anadir=${a}`], c);
    assert.equal(r.codigo, 1, a); assert.match(r.s, /nothing_to_add/, a);
  }
  assert.equal(G.propuestos.length, 0); assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/')));
});

test('names left in view: what is the company\'s, not greetings, days, common acronyms or labels', () => {
  assert.deepEqual(nombresALaVista('Hola [PERSONA_1]. El IVA del lunes lo lleva UGT con el Hospital La Fe.').sort(), ['Hospital La Fe', 'UGT']);
  assert.deepEqual(nombresALaVista('The GT-40 goes to St Mary Hospital on Monday, says [PERSON_2].').sort(), ['GT-40', 'St Mary Hospital']);
  const de = nombresALaVista('Der Bericht ist für das Projekt „Falke Nord“ und die IG BCE, nicht mit der Rechnung.');
  assert.deepEqual([...de].sort(), ['Falke Nord', 'IG BCE'], 'in German a capital is not a name');
  assert.deepEqual(nombresALaVista('[PERSONA_1] [EMPRESA_2] [IBAN_1]'), []);
  assert.ok(nombresALaVista(Array.from({ length: 60 }, (_, i) => `AB-${i}`).join(' ')).length <= 20);
});

test('the options of the terminal, and the new texts in the 8 languages with the same holes', () => {
  assert.deepEqual(leerOpcionesDeProbar(['--fichero=a b.txt', '--enviar']), { path: 'a b.txt', enviar: true });
  assert.ok(leerOpcionesDeProbar(['--fichero']).error && leerOpcionesDeProbar(['--otra']).error && leerOpcionesDeProbar(['a.txt', 'b.txt']).error);
  const huecos = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const l of IDIOMAS) for (const k of Object.keys(NUEVOS_0210.en)) {
    const t = NUEVOS_0210[l][k]; assert.ok(t, `${l}.${k}`); assert.deepEqual(huecos(t), huecos(NUEVOS_0210.en[k]), `${l}.${k}`); assert.doesNotMatch(t, /[—–]/);
    if (l !== 'en') assert.notEqual(t, NUEVOS_0210.en[k], `${l}.${k}`);
    assert.equal(texto({ NONIMO_LANG: l }, k, {}).length > 5, true);
  }
});

test('a Gateway customer is never offered the Nonimo app instead: no sentence of the catalogue asks to download it', async () => {
  const { catalogo } = await import('../src/textos.mjs');
  for (const l of IDIOMAS) for (const [k, v] of Object.entries(catalogo(l))) assert.doesNotMatch(v, /(download|descarg|herunter|télécharg|scaric|transfira|baix)[^.]*(app|aplicativo)[^.]*Nonimo|(app|aplicativo)[^.]*Nonimo[^.]*(download|descarg|herunter|télécharg|scaric|transfira|baix)/i, `${l}.${k}`);
});

// ── what the assistant gets, over MCP: the WHOLE answer is looked at ──────────────────────────────────────────────────
// Every word of this file is made up, so any of them in an answer came from the file.
const INVENTADO = 'Zorbelina Quintrófez pide a Brumaltek el Plan Vexadrún para Olkendária; código ZX-4471, correo zorbelina@brumaltek.example.';
const PALABRAS = [...new Set(INVENTADO.match(/[\p{L}\d-]{4,}/gu))].filter((x) => !['pide', 'Plan', 'para', 'código', 'correo', 'example'].includes(x));
const plano = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** The words of the file found anywhere in an answer: keys, values, texts inside texts, escaped or not, with or without accents. */
export function delFichero(r) {
  const t = plano(JSON.stringify(r) + JSON.stringify(r).replace(/\\+u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
  return PALABRAS.filter((p) => t.includes(plano(p)));
}
/** One tools/call to the real server over stdio → every message it wrote. */
function porMcp(c, args, extra = {}) {
  const env = { PATH: process.env.PATH, HOME: c.h, NODE_TEST_CONTEXT: '1', NONIMO_HOME_FOR_TESTS: c.h, NONIMO_CONFIG_DIR: path.join(c.h, '.conf'), NONIMO_LANG: 'es', NONIMO_TEST_OPEN: 'yes',
    NONIMO_ALLOW_HOST: host, NONIMO_API: `http://${host}`, NONIMO_GATEWAY_URL: `http://${host}`, NONIMO_GATEWAY_KEY: ACCESO, NONIMO_PANEL_KEY: PANEL, ...extra };
  return new Promise((ok) => {
    const p = spawn(process.execPath, [BIN], { cwd: c.h, env, stdio: ['pipe', 'pipe', 'pipe'] });
    let s = ''; p.stderr.on('data', (x) => (s += x));
    p.stdout.on('data', (x) => { s += x; if (/"id":2[,}]/.test(s) && s.endsWith('\n')) p.kill(); });
    p.on('close', () => ok(s));
    p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x' } } })}\n${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'test_file', arguments: args } })}\n`);
  });
}

test('test_file never gives the assistant a word of the file: every answer and every error, also from a Gateway or a provider that repeats it', async () => {
  assert.ok(!Object.hasOwn(herramientas().find((d) => d.name === 'test_file').inputSchema.properties, 'show'));
  const c = casa(INVENTADO); const eco = { error: { type: INVENTADO, message: INVENTADO, code: INVENTADO }, [INVENTADO]: INVENTADO };
  const casos = [
    ['default', {}, null, '"ok\\": true'], ['send', { send: 'yes' }, null, 'returned_in_the_answer'], ['not opened', {}, null, 'result_file', { NONIMO_TEST_OPEN: 'no' }],
    ['show is gone', { show: 'yes' }, null, 'unknown_argument'], ['add', { add: 'all' }, null, 'waiting_in_the_dashboard'], ['add none', { add: 'nada-de-eso' }, null, 'nothing_to_add'],
    ...[400, 401, 413, 429, 500].map((http) => [`sample ${http}`, {}, { url: '/api/ejemplo', http, json: () => eco }, '"ok\\": false']),
    ['sample, types as keys', {}, { url: '/api/ejemplo', http: 200, json: (x) => ({ antes: x.texto, despues: x.texto, tapados_por_tipo: { Zorbelina: 1, [INVENTADO]: 2, person: 3 } }) }, 'person'],
    ['sample, another text', {}, { url: '/api/ejemplo', http: 200, json: () => ({ antes: 'x', despues: INVENTADO }) }, 'this_gateway_cannot_show_it'],
    ...[400, 401, 429, 500].map((http) => [`provider ${http}`, { send: 'yes' }, { url: '/v1/chat/completions', http, json: () => eco }, 'test_failed']),
    ['provider, odd answer', { send: 'yes' }, { url: '/v1/chat/completions', http: 200, json: () => ({ choices: INVENTADO }) }, '"ok\\"'],
    ...[200, 500].map((http) => [`settings ${http}`, { send: 'yes' }, { url: '/api/ajustes', http, json: () => eco }, '"ok\\": false']),
    ...[200, 400, 500].map((http) => [`review ${http}`, { add: 'all' }, { url: '/api/personalizar/proponer', http, json: () => eco }, '"ok\\": false']),
    ['customise', { add: 'all' }, { url: '/api/personalizar', http: 500, json: () => eco }, '"ok\\": false'],
  ];
  for (const [que, args, hostil, sale, extra] of casos) {
    G.hostil = hostil; const s = await porMcp(c, { path: c.f, ...args }, extra);
    assert.ok(s.includes(sale), `${que}: ${s.slice(-700)}`); assert.deepEqual(delFichero(s), [], que);
  }
  // A link: the name of the file behind it is not told either.
  G.hostil = null; const d = casa(INVENTADO, 'Zorbelina Quintrófez.txt'); fs.symlinkSync(d.f, path.join(d.h, 'nota.txt'));
  const s = await porMcp(d, { path: path.join(d.h, 'nota.txt') }); assert.ok(s.includes('nota.txt')); assert.deepEqual(delFichero(s), []);
  // 🌱 the detector sees it in a key, in a text inside a text, escaped, and without accents.
  for (const x of [{ Brumaltek: 1 }, { a: JSON.stringify({ b: 'x Quintrófez' }) }, 'Quintr\\u00f3fez', { a: ['olkendaria'] }]) assert.ok(delFichero(x).length > 0, `🌱 ${JSON.stringify(x)} → NOT caught`);
});

test('nothing reaches the AI provider over MCP unless send is "yes"', async () => {
  const c = casa();
  for (const a of [{}, { send: 'no' }, { add: 'all' }, { add: 'all', send: 'yes' }]) { await porMcp(c, { path: c.f, ...a }); assert.ok(!G.recibido.some((x) => x.url.startsWith('/v1/')), JSON.stringify(a)); }
  await porMcp(c, { path: c.f, send: 'yes' }); assert.equal(G.recibido.filter((x) => x.url.startsWith('/v1/')).length, 1);
});

test('the saved result goes: when old, with forget_gateway and with disconnect; a recent one stays for the person', async () => {
  const c = casa(); await probar([c.f], c); assert.ok(fs.existsSync(c.resultado));
  const env = { NODE_TEST_CONTEXT: '1', NONIMO_CONFIG_DIR: path.join(c.h, '.conf'), NONIMO_LANG: 'es', NONIMO_ALLOW_HOST: host, NONIMO_GATEWAY_URL: `http://${host}`, NONIMO_API: `http://${host}` };
  const ctx = () => ({ env, cwd: c.h, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null });
  await ejecutar('privacy', {}, ctx()); assert.ok(fs.existsSync(c.resultado), 'recent: it stays');
  const viejo = new Date(Date.now() - MS_ULTIMA_PRUEBA - 1000); fs.utimesSync(c.resultado, viejo, viejo);
  await ejecutar('privacy', {}, ctx()); assert.ok(!fs.existsSync(c.resultado), 'old: any tool removes it');
  for (const n of ['forget_gateway', 'disconnect']) { fs.writeFileSync(c.resultado, 'x'); await ejecutar(n, {}, ctx()); assert.ok(!fs.existsSync(c.resultado), n); }
  borrarUltimaPrueba(env);   // none: nothing happens
});

test('the published package (no test/ beside it) ignores our test variables: no file outside the home, in import_custom_terms and in test_file', async () => {
  const t = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-publicado-')));
  const raiz = fileURLToPath(new URL('../', import.meta.url));
  for (const d of ['bin', 'src', 'package.json']) fs.cpSync(path.join(raiz, d), path.join(t, d), { recursive: true });
  const c = casa(TEXTO, 'clientes.txt'); const suCasa = path.join(t, 'casa'); fs.mkdirSync(suCasa);
  const mira = (bin, herramienta) => new Promise((ok) => {
    const p = spawn(process.execPath, [bin, 'tool', herramienta, JSON.stringify({ path: c.f })], { cwd: suCasa, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH, HOME: suCasa, NODE_TEST_CONTEXT: '1', NONIMO_HOME_FOR_TESTS: c.h, NONIMO_NO_BROWSER: '1', NONIMO_CONFIG_DIR: path.join(t, 'conf'), NONIMO_LANG: 'es', NONIMO_ALLOW_HOST: host, NONIMO_GATEWAY_URL: `http://${host}`, NONIMO_GATEWAY_KEY: ACCESO, NONIMO_PANEL_KEY: PANEL } });
    let s = ''; p.stdout.on('data', (x) => (s += x)); p.stderr.on('data', (x) => (s += x)); p.on('close', () => ok(s));
  });
  for (const h of ['import_custom_terms', 'test_file']) {
    assert.match(await mira(path.join(t, 'bin', 'nonimo-mcp.mjs'), h), /file_outside_your_home_folder/, h);
    assert.doesNotMatch(await mira(BIN, h), /file_outside_your_home_folder/, `${h}: in the repo the hook does work (else this proves nothing)`);
  }
});

test('every provider key of the project is registered before any tool runs: .env, environment and our copy, with no known prefix', async () => {
  const c = casa(); const K = { MISTRAL_API_KEY: 'Mq7'.repeat(10) + 'zz', AZURE_OPENAI_API_KEY: 'a1b2c3d4'.repeat(4), AZURE_OPENAI_KEY_2: 'Zx9w'.repeat(8) };
  fs.writeFileSync(path.join(c.h, '.env'), `MISTRAL_API_KEY="${K.MISTRAL_API_KEY}"\nexport AZURE_OPENAI_KEY_2=${K.AZURE_OPENAI_KEY_2}\nPROJECT_KEY=/Users/ana/mi-app/carpeta\n`);
  const env = { NONIMO_CONFIG_DIR: path.join(c.h, '.conf'), AZURE_OPENAI_API_KEY: K.AZURE_OPENAI_API_KEY, MISTRAL_BASE_URL: 'https://api.mistral.ai/v1/x/y/z' };
  for (const [n, a] of [['privacy', {}], ['status', {}], ['set_provider_key', { provider: 'mistral', variable: 'NO_ESTA' }], ['set_provider_key', { provider: 'x' }], ['disconnect', {}], ['test_file', { path: 'no-esta' }]]) {
    const ctx = { env, cwd: c.h, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null };
    const r = await ejecutar(n, a, ctx);
    for (const [k, v] of Object.entries(K)) { assert.equal(ctx.secretos.tapar(`x ${v} y`), 'x [hidden] y', `${n}: ${k}`); assert.ok(!JSON.stringify(r).includes(v)); }
    assert.equal(ctx.secretos.tapar('/Users/ana/mi-app/carpeta https://api.mistral.ai/v1/x/y/z'), '/Users/ana/mi-app/carpeta https://api.mistral.ai/v1/x/y/z', 'a path or an address is not a key');
  }
  // Also when the key left the .env and only our copy for «disconnect» has it.
  const { guardarLineaDeClave } = await import('../src/deshacer.mjs');
  guardarLineaDeClave({ env, cwd: c.h }, 'MISTRAL_API_KEY'); fs.writeFileSync(path.join(c.h, '.env'), '');
  const ctx = { env, cwd: c.h, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null };
  await ejecutar('privacy', {}, ctx); assert.equal(ctx.secretos.tapar(K.MISTRAL_API_KEY), '[hidden]');
});
