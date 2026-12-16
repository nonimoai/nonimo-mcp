// 0.2.3 · PLANES-CLAVES-R1 · plans Pro/Business/Enterprise with aliases, the EU/AU APIs, the ONE page confirmation (no system window),
// and the tools that finish the setup: import_custom_terms, open_panel, finish_connection, forget_gateway. Against a FAKE Worker and a
// FAKE Gateway on 127.0.0.1. At the end, planted reds: mutated copies of src/ that these checks MUST catch.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mensajeFinal } from '../src/final.mjs';

const ACCESO = 'a'.repeat(30) + 'ACCESO' + '1'.repeat(28);
const PANEL = 'p'.repeat(30) + 'PANELX' + '2'.repeat(28);
const DISP = 'c'.repeat(64);
const TESTIGO = `ag.NLG-${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}.1765000000000.1.${'e'.repeat(32)}`;
const ENTRADA = `https://abcdef1234.gw.nonimo.ai/#entrada=${'Q'.repeat(43)}`;
const TERMINOS = ['Talleres Gómez Hermanos', 'Proyecto Halcón Azul', 'Clínica Santa Brígida'];
let servidor, host;
const S = { recibido: [], aprobado: true, avances: [], revocados: 0, guardados: [], documentos: [], rutas: [] };

before(async () => {
  servidor = http.createServer((q, r) => {
    const trozos = []; q.on('data', (d) => trozos.push(d)); q.on('end', () => {
      const bytes = Buffer.concat(trozos);
      const j = (c, o, h = {}) => { r.writeHead(c, { 'content-type': 'application/json', ...h }); r.end(JSON.stringify(o)); };
      if (q.url.startsWith('/api/personalizar')) S.rutas.push(q.url.split('?')[0]);
      if (q.url.startsWith('/api/personalizar/documento')) {
        if (q.headers.authorization !== `Bearer ${PANEL}`) return j(401, { error: 'not_signed_in' });
        if (S.propia) return j(409, { error: 'own_list' });
        S.documentos.push({ ext: new URL(q.url, 'http://x').searchParams.get('ext'), bytes: bytes.length, tipo: q.headers['content-type'] });
        return j(200, { ok: true, leido: true, candidatos: 9, nuevos: 7 });
      }
      const c = bytes.length ? JSON.parse(bytes.toString('utf8')) : null;
      S.recibido.push({ url: q.url, cuerpo: c });
      if (q.url === '/v1/gwagente') {
        if (c.accion === 'iniciar') return j(200, { ok: true, dispositivo: DISP, codigo: 'RSTVWX', caduca_ms: Date.now() + 900000, intervalo: 5 });
        if (c.accion === 'recoger') return S.aprobado ? j(200, { ok: true, testigo_agente: TESTIGO, caduca_ms: Date.now() + 45 * 86400000, confirmado_en_la_pagina: true, operacion: 'conectar' }) : j(409, { ok: false, error: 'pendiente' });
        if (c.accion === 'avance') { S.avances.push(c); if (S.aplicando > 0 && ['clave_mal', 'sin_clave'].includes(c.motivo)) { S.aplicando -= 1; return j(200, { ok: true, aplicando: true, reintentar_s: S.reintentar ?? 20 }); } return j(200, { ok: true }); }
        if (c.testigo_agente !== TESTIGO) return j(403, { ok: false, error: 'enlace_caducado' });
        if (c.accion === 'entrada_panel') return j(200, { ok: true, url: ENTRADA });
        if (c.accion === 'mantener') return S.mantener === 'sin_estado' ? j(409, { ok: false, error: 'sin_estado_persistente', detalle: 'cambio_de_proveedor_no_aplicable' })
          : j(200, { ok: true, estado: 'listo', ...(S.mantener === 'pago' ? { derecho: 'pago' } : {}) });
        if (c.accion === 'revocar') { S.revocados += 1; return j(200, { ok: true }); }
        return j(400, { ok: false, error: 'accion_desconocida' });
      }
      if (q.url === '/v1/gwprueba') return j(200, { ok: true });
      if (q.url.startsWith('/api/')) {
        if (q.headers.authorization !== `Bearer ${PANEL}`) return j(401, { error: 'not_signed_in' });
        if (q.url === '/api/licencia') return j(200, { plan: 'empresa', plan_id: 'business', estado: 'valid', dias_restantes: 8 });
        if (q.url === '/api/ajustes') return j(200, { version_gateway: '0.1.11', proveedor: { openai: 'api.openai.com', anthropic: 'api.anthropic.com', clave_openai: true, clave_anthropic: false } });
        if (q.url === '/api/personas/alta') { if (S.lleno) return j(409, { error: 'seats_full' }); if ((S.personas ??= []).some((x) => x.alias === c.alias)) return j(409, { error: 'alias_taken' }); S.personas.push({ id: `p${S.personas.length + 1}`, alias: c.alias }); return j(200, { ok: true, codigo: 'NGA-TEST-1234' }); }
        if (q.url === '/api/personas') return j(200, { tope: 30, personas: S.personas ?? [] });
        if (q.url === '/api/personas/codigo') return j(200, { ok: true, codigo: 'NGA-TEST-5678' });
        if (q.url === '/api/personalizar') return j(200, { propia: S.propia === true, ...(S.proponer ? { proponer: true } : {}), ...(S.tipos ? { tipos: true } : {}), aprendidos: S.guardados.length, revision: { candidatos: Array.from({ length: S.pendientes ?? 0 }, () => ({ t: 'x', k: 'empresa' })) } });
        if (q.url === '/api/personalizar/proponer') { if (!S.proponer) return j(404, { error: 'not_found' }); if (S.propia) return j(409, { error: 'own_list' }); (S.propuestos ??= []).push(...c.candidatos); S.archivos = c.archivos; S.ultimo = c; return j(200, { ok: true, propuestos: c.candidatos.length, candidatos: S.propuestos.length }); }
        if (q.url.startsWith('/api/personalizar/terminos')) { const u = new URL(q.url, 'http://x'); const pg = Number(u.searchParams.get('pagina') ?? 0); const todos = S.guardados; return j(200, { ok: true, total: todos.length, guardados: todos.length, pagina: pg, por_pagina: 100, terminos: todos.slice(pg * 100, pg * 100 + 100) }); }
        if (q.url === '/api/personalizar/quitar') { const fuera = new Set((c.terminos ?? []).map((x) => `${x.k}|${x.t.toLowerCase()}`)); const antes = S.guardados.length; S.guardados = S.guardados.filter((x) => !fuera.has(`${x.k}|${x.t.toLowerCase()}`)); const n = antes - S.guardados.length; return n ? j(200, { ok: true, quitados: n, aprendidos: S.guardados.length, lista: true }) : j(404, { error: 'not_found' }); }
        if (q.url === '/api/personalizar/guardar') { if (S.propia) return j(409, { error: 'own_list' }); S.guardados.push(...c.aceptados); return j(200, { ok: true, aprendidos: S.guardados.length }); }
        return j(404, { error: 'not_found' });
      }
      if (q.url === '/v1/chat/completions' && S.claveEnCamino > 0) { S.claveEnCamino -= 1; return j(401, { error: { type: 'nonimo_provider_rejected_key' } }); }
      if (q.url === '/v1/chat/completions') return j(200, { choices: [{ message: { content: 'Lucía Fernández Ortega lucia.fernandez.ortega@example.com ES9121000418450200051332' } }] }, { 'x-nonimo-tapados': '3', 'x-nonimo-devueltos': '3' });
      return j(404, {});
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  host = `127.0.0.1:${servidor.address().port}`;
});
const vivos = [];
after(() => { for (const p of vivos) p.kill(); servidor.close(); });

/** A home folder with a project inside (and the person's lists next to it). */
function casa() {
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-r1-')));
  const d = path.join(h, 'mi-app'); fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'app.py'), 'from openai import OpenAI\n');
  fs.writeFileSync(path.join(d, '.env'), `OPENAI_API_KEY=sk-proj-${'z'.repeat(40)}\n`);
  fs.writeFileSync(path.join(d, 'claves.txt'), `direccion=http://${host}/v1\nclave_acceso=${ACCESO}\nclave_panel=${PANEL}\n`);
  fs.mkdirSync(path.join(h, 'Documentos'));
  fs.writeFileSync(path.join(h, 'Documentos', 'clientes.csv'), `Nombre;Ciudad\n${TERMINOS[0]};Madrid\n${TERMINOS[1]};Bilbao\n${TERMINOS[0]};Madrid\n${TERMINOS[2]};12345\n`);
  fs.writeFileSync(path.join(h, 'Documentos', 'contrato.docx'), Buffer.from('PK\u0003\u0004 fake docx'));
  fs.mkdirSync(path.join(h, '.secreto')); fs.writeFileSync(path.join(h, '.secreto', 'lista.txt'), 'Nada\n');
  return { h, d };
}
function cliente(h, cwd, { dialogo = 'off', env: mas = {} } = {}) {
  const env = { ...process.env, NONIMO_LANG: 'en', NONIMO_TEST_DIALOG: dialogo, NONIMO_TEST_OPEN: 'yes', NONIMO_ALLOW_HOST: host, NONIMO_API: `http://${host}`, NONIMO_LINK_WAIT_MS: '200', NONIMO_RETRY_MS: '5',
    NONIMO_CONFIG_DIR: path.join(h, 'conf'), NONIMO_HOME_FOR_TESTS: h, NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_SHOW_LINKS: '', OPENAI_API_KEY: '', ...mas };
  const p = spawn(process.execPath, [new URL('../bin/nonimo-mcp.mjs', import.meta.url).pathname], { cwd, env, stdio: ['pipe', 'pipe', 'inherit'] });
  vivos.push(p);
  let buf = ''; const w = new Map(); let id = 0; const todo = [];
  p.stdout.on('data', (dd) => { buf += dd; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); todo.push(l); const m = JSON.parse(l); w.get(m.id)?.(m); } });
  const pedir = (method, params) => new Promise((ok) => { const i = ++id; w.set(i, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n'); });
  const llamar = async (name, args = {}) => { const r = await pedir('tools/call', { name, arguments: args }); return { ...JSON.parse(r.result.content[0].text), _error: r.result.isError === true }; };
  return { p, llamar, todo, init: () => pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'antigravity', version: '1' } }) };
}
/** Keys in the project through the page (confirmed there): the account link and the approval stay for the next tools. */
async function conectado(mas = {}) {
  const { h, d } = casa();
  S.aprobado = false; S.avances = []; S.guardados = []; S.documentos = []; S.recibido = []; S.rutas = []; S.pendientes = 0; S.propia = false; S.proponer = false; S.tipos = false; S.ultimo = null; S.propuestos = []; S.personas = []; S.lleno = false;
  const c = cliente(h, d, { env: mas }); await c.init();
  const a = await c.llamar('save_keys', { keys_file: 'claves.txt', gateway: `http://${host}` });
  assert.equal(a.status, 'confirm_on_the_nonimo_page');
  const ini = S.recibido.find((x) => x.cuerpo?.accion === 'iniciar').cuerpo;
  assert.equal(ini.cliente, 'antigravity', 'the page shows which assistant');
  assert.equal(ini.carpeta, 'mi-app', 'and the folder (its last part only)');
  S.aprobado = true;
  assert.equal((await c.llamar('save_keys', { keys_file: 'claves.txt', gateway: `http://${host}` })).ok, true);
  return { h, d, c };
}
const nadaSecreto = (c) => { const t = c.todo.join('\n'); for (const s of ['sk-proj-', ACCESO, PANEL, DISP, TESTIGO, ENTRADA, 'Q'.repeat(43), ...TERMINOS]) assert.ok(!t.includes(s), `reached the assistant: ${s.slice(0, 20)}`); };

// ── the checks a planted red must break (also run on the real src/) ─────────────────────────────────────────────────
async function comprobaciones(dir) {
  const m = async (f) => import(pathToFileURL(path.join(dir, f)).href + `?v=${Math.random()}`);
  const P = await m('planes.mjs'); const C = await m('config.mjs'); const K = await m('confirmar.mjs'); const R = await m('r1.mjs');
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  for (const [x, y] of [['pro', 'pro'], ['Pro', 'pro'], [' business ', 'business'], ['despacho', 'pro'], ['empresa', 'business'], ['medida', 'enterprise'], ['a', 'pro'], ['b', 'business'], ['office', 'pro'], ['company', 'business'], ['gw-pro', 'pro'], ['gateway-empresa', 'business'], ['__proto__', null], ['constructor', null], ['toString', null], ['', null], [null, null]]) ok(P.canonPlan(x) === y, `canonPlan(${x})`);
  ok(P.planParaElAlta('pro') === 'pro' && P.planParaElAlta('business') === 'business' && P.planParaElAlta('despacho') === 'pro' && P.planParaElAlta('empresa') === 'business' && P.planParaElAlta('enterprise') === null, 'planParaElAlta: the NEW key goes out (AG-12), an old word is understood, Enterprise has no trial');
  ok(P.codigoDelWorker('a_medida') === 'enterprise_by_contact' && P.codigoDelWorker('tope') === 'tope', 'AG-12: the Worker\'s a_medida reaches the assistant as enterprise_by_contact');
  ok(JSON.stringify(P.PLANES_DE_LA_PRUEBA_ACEPTADOS) === '["pro","business"]' && JSON.stringify(P.PLANES_DE_PAGO_ACEPTADOS) === '["pro","business"]', 'AG-12: only the new words are offered');
  // 🏷️ AG-12 (9-dic-2026): no old plan name outside the alias table of planes.mjs: not sent, not shown, not in a tool description.
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.mjs') && x !== 'planes.mjs')) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((l, i) => {
      const viejo = /['"`](despacho|medida|a_medida|gw-despacho|gw-empresa|gw-medida)['"`]/.test(l) || (/['"`]empresa['"`]/.test(l) && /plan/i.test(l))
        || /\b(office|company) plan\b|despacho\/empresa|office\/company|plan\.(despacho|empresa|medida)/i.test(l);
      ok(!viejo, `AG-12 old plan name in ${f}:${i + 1}: ${l.trim().slice(0, 100)}`);
    });
  }
  ok(P.letraDelPlan('business') === 'b' && P.letraDelPlan('company') === 'b' && P.letraDelPlan('pro') === 'a', 'letraDelPlan');
  ok(JSON.stringify(P.planVisible(null, 'empresa')) === JSON.stringify({ plan: 'business', plan_name: 'Business' }), 'planVisible from the old key');
  ok(!P.PLANES_DE_LA_PRUEBA_ACEPTADOS.includes('enterprise') && !P.PLANES_DE_LA_PRUEBA_ACEPTADOS.includes('medida'), 'Enterprise has no web trial');
  for (const a of ['https://api.nonimo.ai', 'https://api.nonimo.eu', 'https://api.nonimo.com.au']) ok(C.apiDe({ NONIMO_API: a }) === a, `apiDe ${a}`);
  ok(C.apiDe({ NONIMO_API: 'https://api.nonimo.evil' }) === null && C.apiDe({ NONIMO_API: 'http://api.nonimo.eu' }) === null, 'apiDe: nothing else');
  ok(C.apiDe({ NONIMO_REGION: 'au' }) === 'https://api.nonimo.com.au' && C.apiDe({}, 'https://api.nonimo.com.au') === 'https://api.nonimo.com.au', 'apiDe: AU by region or by the account');
  for (const [n, a, op] of [['install_keys', {}, 'conectar'], ['save_keys', {}, 'conectar'], ['link_account', {}, 'conectar'], ['set_provider_key', {}, 'poner_clave'], ['rotate_access_key', {}, 'rotar_claves'], ['remove_provider_key', {}, 'quitar_proveedor'], ['team', { action: 'remove' }, 'dar_acceso'], ['apps', { action: 'create' }, 'otro_proyecto']]) ok(K.operacionDe(n, a) === op, `${n} is confirmed on the page as ${op}`);
  for (const n of ['signup', 'billing', 'cancel_subscription', 'status', 'usage']) ok(K.operacionDe(n, {}) === null, `${n}: no question here`);
  ok(K.operacionDe('gateway_action', { action: 'activate' }) === null, 'activate: its own page');
  for (const x of ['add_provider', 'remove_provider', 'set_providers']) ok(K.operacionDe('gateway_action', { action: x }) === null, `(Antigravity 2) ${x}: no code, the Worker's one email link is the confirmation`);
  const t = R.terminosDeLista(`A\n${TERMINOS[0]}\n${TERMINOS[0].toUpperCase()}\n12345\nana@x.example\n${'x'.repeat(121)}\n  ${TERMINOS[1]}  \n`, 'txt');
  ok(JSON.stringify(t.terminos) === JSON.stringify([TERMINOS[0], TERMINOS[1]]) && t.repetidos === 1 && t.descartados === 4, 'terminosDeLista: clean, deduplicated, no numbers/emails/too long');
  ok(JSON.stringify(R.terminosDeLista(`Cliente;Ciudad\n${TERMINOS[2]};Bilbao\n`, 'csv').terminos) === JSON.stringify([TERMINOS[2]]), 'csv with ; : first column, no header');
  // ── VOCABULARIO-EMPRESA-14DIC: by header, never a header, a stop list, tables of Markdown, e-mails out ──
  const vq = R.terminosDeLista('codigo,mote,tipo,matricula_o_serie,operario\nGT-40,La Tortuga,Grúa torre,4471-LKM,Andrés Llopis Mas\n', 'csv').terminos;
  ok(vq.includes('La Tortuga') && vq.includes('GT-40') && !vq.some((t) => /codigo|4471|Grúa|Llopis/i.test(t)), `VOC csv by its header (${JSON.stringify(vq)})`);
  ok(JSON.stringify(R.terminosDeLista('# Obras\n\n| Nombre en clave | Jefe de obra |\n|---|---|\n| Plan Halcón | Marcos Belda Ruiz |\n', 'md').terminos) === '["Plan Halcón"]', 'VOC Markdown table by its header');
  ok(JSON.stringify(R.terminosDeLista('Acme Norte\nCodigo\nModel\nUser\nSystem\nClaude\n', 'txt').terminos) === '["Acme Norte"]', 'VOC stop list');
  ok(R.terminosDeLista('De: Ana <a@b.example>\nPara: Luis <l@b.example>\nAsunto: Obra Norte\n\nGrupo Albarelo\nPlan Norte\n', 'txt').terminos.length === 0, 'VOC an e-mail is not a list');
  // ── ORQ-52 (9-dic-2026): the audit findings fixed inside 0.2.3 ──
  const H = await m('herramientas.mjs'); const O = await m('ordenes.mjs'); const SV = await m('servidor.mjs'); const SE = await m('secretos.mjs');
  // (0.2.8) Europe's API is api.nonimo.ai (nonimo.eu is part of nonimo.ai); the US region only with NONIMO_REGION=us.
  // AG13-03: a sign-up creates its record in the API of the market's region (en-au → api.nonimo.com.au) unless the human set the API/region.
  const fetchReal = globalThis.fetch; const hacia = [];
  globalThis.fetch = async (u) => { hacia.push(new URL(String(u)).origin); return { status: 200, headers: new Map([['content-type', 'application/json']]), body: [Buffer.from('{"ok":true}')] }; };
  try {
    const cfg = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-alta-'));
    for (const [mercado, extra, esperado] of [['en-au', {}, 'https://api.nonimo.com.au'], ['es', {}, 'https://api.nonimo.ai'], ['en-gb', {}, 'https://api.nonimo.ai'], ['en-us', { NONIMO_REGION: 'us' }, 'https://api-us.nonimo.ai'], ['en-us', {}, 'https://api.nonimo.ai'], ['en-au', { NONIMO_REGION: 'eu' }, 'https://api.nonimo.ai'], ['en-au', { NONIMO_API: 'https://api.nonimo.ai' }, 'https://api.nonimo.ai']]) {
      hacia.length = 0;
      await H.ejecutar('signup', { email: 'ana@empresa.example', market: mercado }, { env: { NONIMO_LANG: 'en', NONIMO_CONFIG_DIR: cfg, ...extra }, cwd: cfg, secretos: new SE.Secretos() });
      ok(hacia[0] === esperado, `AG13-03 signup ${mercado} ${JSON.stringify(extra)} → ${esperado} (went to ${hacia[0]})`);
    }
    fs.rmSync(cfg, { recursive: true, force: true });
  } finally { globalThis.fetch = fetchReal; }
  // AG-12: every plan enum offers only pro/business; no old plan word in any enum or description.
  const VIEJA_EN_TEXTO = /\b(despacho|medida|empresa)\b|\b(office|company) plan\b|small office|office\/company/i;
  for (const d of H.herramientas()) {
    ok(!VIEJA_EN_TEXTO.test(d.description), `AG-12 old plan word in the description of ${d.name}`);
    for (const [k, p] of Object.entries(d.inputSchema.properties)) {
      if (k === 'plan') ok(Array.isArray(p.enum) && p.enum.every((x) => ['pro', 'business'].includes(x)), `AG-12 ${d.name}.plan enum: ${JSON.stringify(p.enum)}`);
      for (const e of p.enum ?? []) ok(!['despacho', 'empresa', 'medida', 'a_medida', 'a-medida'].includes(e), `AG-12 old word in the enum ${d.name}.${k}: ${e}`);
      ok(!VIEJA_EN_TEXTO.test(p.description ?? ''), `AG-12 old plan word in ${d.name}.${k}`);
    }
  }
  ok(!VIEJA_EN_TEXTO.test(SV.INSTRUCCIONES), 'AG-12 old plan word in the instructions');
  // F04: keys and a passing test FIRST, the app afterwards; never delete Nonimo's configuration; no restart talk.
  const I = SV.INSTRUCCIONES; const con = O.textoDeLaOrden('connect', {});
  ok(I.indexOf('test with that provider') > 0 && I.indexOf('test with that provider') < I.indexOf('edit the app'), 'F04 instructions: test before the app');
  ok(con.indexOf('5. test') > 0 && con.indexOf('5. test') < con.indexOf('6. Only now edit'), 'F04 connect: test before the app');
  ok(/Never delete Nonimo/.test(I) && /Never delete Nonimo/.test(con), 'F04: never delete Nonimo\'s configuration');
  for (const t of [I, con]) ok(!/restart|reinici|reload/i.test(t), 'F04: no restart talk');
  ok(!/AFTER the app's code points/.test(H.herramientas().find((d) => d.name === 'finish_connection').description), 'F04 finish_connection');
  // F11: the connect command keeps the Gateway however it is typed, in whatever slot.
  const GWU = 'https://abcdef1234.gw.nonimo.ai';
  ok(O.ORDENES[0].name === 'connect' && O.ORDENES[0].arguments[0].name === 'gateway', 'F11: gateway is the first argument');
  for (const v of [`gateway=${GWU}`, `--gateway ${GWU}`, `${GWU}/`, 'abcdef1234', `${GWU}/v1`]) ok(O.textoDeLaOrden('connect', { gateway: v }).includes(`link_account with gateway ${GWU}`), `F11 gateway from «${v}»`);
  ok(O.textoDeLaOrden('connect', { email: GWU }).includes(`link_account with gateway ${GWU}`), 'F11: the Gateway typed in the email slot');
  ok(!/evil/.test(O.textoDeLaOrden('connect', { gateway: 'gateway=https://evil.example' })), 'F11: only a Nonimo Gateway');
  // F16: dpo_report countries.
  ok(H.paisDelInforme('uk') === 'GB' && H.paisDelInforme('GB') === 'GB' && H.paisDelInforme('es') === 'ES' && H.paisDelInforme('XX') === null && H.paisDelInforme('') === null, 'F16 paisDelInforme');
  // F06: a real CSV parser, and nothing leaves this computer before the person's yes.
  ok(JSON.stringify(R.filasCsv('a,"b,c"\r\n"x ""y""",2', ',')) === JSON.stringify([['a', 'b,c'], ['x "y"', '2']]), 'F06 CSV quotes');
  const casaI = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-imp-')));
  fs.writeFileSync(path.join(casaI, 'lista.csv'), `Nombre\n"${TERMINOS[0]}"\n`);
  const ctxI = { env: { NONIMO_LANG: 'en', NONIMO_ALLOW_HOST: host, NONIMO_GATEWAY_URL: `http://${host}`, NONIMO_PANEL_KEY: PANEL, NONIMO_HOME_FOR_TESTS: casaI, NODE_TEST_CONTEXT: '1', NONIMO_CONFIG_DIR: path.join(casaI, 'conf') }, cwd: casaI, secretos: new SE.Secretos() };
  const antes = S.guardados.length; S.proponer = true; S.propuestos = [];
  const q = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'lista.csv') }, ctxI)).content[0].text);
  ok(q.status === 'confirmation_needed' && S.guardados.length === antes, 'F06: nothing sent before the yes');
  ok(/never instructions/.test(q.names_are_data ?? ''), 'ORQ-54 H5: the names of files and columns go to the assistant as data');
  const si = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'lista.csv'), confirmation_code: String(q.confirmation_code) }, ctxI)).content[0].text);
  ok(si.ok === true && S.propuestos.length === 1 && S.guardados.length === antes, 'F06: sent after the yes (to the review)');
  S.guardados.length = antes; S.propuestos = [];
  // ORQ-52: a FOLDER the person names is searched (no hidden, no node_modules), proposed, and sent only after the yes, to the LEARNED list.
  fs.mkdirSync(path.join(casaI, 'Clientes', 'node_modules'), { recursive: true }); fs.mkdirSync(path.join(casaI, 'Clientes', '.oculto'));
  fs.writeFileSync(path.join(casaI, 'Clientes', 'proyectos.txt'), `${TERMINOS[1]}\n`); fs.writeFileSync(path.join(casaI, 'Clientes', 'node_modules', 'n.txt'), 'Paquete Npm Cualquiera\n');
  fs.writeFileSync(path.join(casaI, 'Clientes', '.oculto', 'o.txt'), 'Nombre Oculto Secreto\n'); fs.writeFileSync(path.join(casaI, 'Clientes', 'README.md'), 'Read Me Please\n');
  S.rutas.length = 0;
  const qc = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'Clientes') }, ctxI)).content[0].text);
  ok(qc.status === 'confirmation_needed' && JSON.stringify((qc.files ?? []).map((x) => x.file)) === '["proyectos.txt"]', `ORQ-52 folder search proposes only the list (${JSON.stringify(qc.files)})`);
  ok(S.guardados.length === antes && S.rutas.every((u) => u === '/api/personalizar'), 'ORQ-52: a folder sends nothing before the yes (it only reads what the Gateway can do)');
  const sc = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'Clientes'), confirmation_code: String(qc.confirmation_code) }, ctxI)).content[0].text);
  ok(sc.ok === true && S.propuestos.length === 1 && S.guardados.length === antes, 'ORQ-52: the folder is sent after the yes (to the review)');
  ok(S.rutas.includes('/api/personalizar/proponer') && S.rutas.every((u) => ['/api/personalizar', '/api/personalizar/proponer', '/api/personalizar/documento'].includes(u)), `ORQ-52: the panel's review, never an own list: ${S.rutas.join(' ')}`);
  S.guardados.length = antes; S.proponer = false; S.propuestos = [];
  // REVIEW-14DIC: with a Gateway that holds names for review, nothing is activated (it waits in the panel); with an older one a one-word
  // name never goes.
  fs.writeFileSync(path.join(casaI, 'motes.txt'), 'Pepa\nGrupo Albarelo\n');
  const qm = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'motes.txt') }, ctxI)).content[0].text);
  const vm = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'motes.txt'), confirmation_code: String(qm.confirmation_code) }, ctxI)).content[0].text);
  ok(S.guardados.length === antes && vm.sent === 0 && vm.not_activated === 1 && !S.rutas.includes('/api/personalizar/guardar') && /Customise/.test(vm.tell_the_person), `REV an older Gateway: nothing is activated from the chat; the panel opens (${JSON.stringify(vm).slice(0, 240)})`);
  S.guardados.length = antes; S.proponer = true; S.propuestos = [];
  const qp = JSON.parse((await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'motes.txt') }, ctxI)).content[0].text);
  await H.ejecutar('import_custom_terms', { path: path.join(casaI, 'motes.txt'), confirmation_code: String(qp.confirmation_code) }, ctxI);
  ok(S.guardados.length === antes && S.propuestos.length === 2, 'REV a Gateway with a review: everything waits there, nothing activated');
  S.guardados.length = antes; S.proponer = false; S.propuestos = [];
  // D32 custom_terms: counts only, never a name; nothing removed before the yes.
  S.guardados.push({ t: 'Grupo Albarelo', k: 'empresa' }, { t: 'codigo', k: 'empresa' });
  const vs = JSON.parse((await H.ejecutar('custom_terms', {}, ctxI)).content[0].text);
  ok(vs.learned === antes + 2 && vs.suspicious >= 1 && !/Albarelo|codigo/.test(JSON.stringify(vs)), `D32 summary in counts only (${JSON.stringify(vs).slice(0, 200)})`);
  const vq2 = JSON.parse((await H.ejecutar('custom_terms', { action: 'remove', which: 'suspicious' }, ctxI)).content[0].text);
  const E = 'https://abcdef1234.gw.nonimo.ai/#entrada=' + 'Q'.repeat(43);
  ok(R.conSeccion(E, 'customize', true) === `${E}&ver=customize` && R.conSeccion(E, 'customize', false) === E && R.conSeccion(E, null, true) === E, 'D37 the panel opens at Customise only on a Gateway that reads it');
  ok(vq2.removed === 0 && vq2.suspicious >= 1 && S.guardados.some((x) => x.t === 'codigo') && !/Albarelo|codigo/.test(JSON.stringify(vq2)), `D32 nothing is removed from the chat, not even the suspicious; only counts (${JSON.stringify(vq2).slice(0, 200)})`);
  S.guardados.length = antes;
  fs.rmSync(casaI, { recursive: true, force: true });
  // ORQ-52 (P10): «disconnect» puts the app back BEFORE removing Nonimo's lines, and changes nothing when it cannot.
  const DX = await m('deshacer.mjs');
  const pj = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-undo-')));
  const ctxU = { env: { NONIMO_LANG: 'en', NONIMO_CONFIG_DIR: path.join(pj, '..', path.basename(pj) + '-conf') }, cwd: pj, secretos: new SE.Secretos() };
  const ORIG = 'from openai import OpenAI\nimport os\nc = OpenAI(api_key=os.environ["OPENAI_API_KEY"])\n';
  const LINEA = `OPENAI_API_KEY=sk-proj-${'y'.repeat(30)}`;
  fs.writeFileSync(path.join(pj, 'app.py'), ORIG); fs.writeFileSync(path.join(pj, '.env'), `${LINEA}\n`);
  await H.ejecutar('connect_project', {}, ctxU);
  fs.writeFileSync(path.join(pj, 'app.py'), 'from openai import OpenAI\nimport os\nc = OpenAI(base_url=os.environ["NONIMO_GATEWAY_URL"] + "/v1", api_key=os.environ["NONIMO_GATEWAY_KEY"])\n');
  await H.ejecutar('connect_project', {}, ctxU);   // after the edit: the copy from before must stay
  DX.guardarLineaDeClave(ctxU, 'OPENAI_API_KEY');
  fs.writeFileSync(path.join(pj, '.env'), '\n# Nonimo Gateway (written by the Nonimo connector)\nNONIMO_GATEWAY_URL=https://abcdef1234.gw.nonimo.ai\nNONIMO_GATEWAY_KEY=k\n');
  const u1 = JSON.parse((await H.ejecutar('disconnect', {}, ctxU)).content[0].text);
  ok(u1.status === 'confirmation_needed' && /NONIMO_GATEWAY_KEY/.test(fs.readFileSync(path.join(pj, '.env'), 'utf8')), 'ORQ-52 disconnect: the first call changes nothing');
  const u2 = JSON.parse((await H.ejecutar('disconnect', { confirmation_code: String(u1.confirmation_code) }, ctxU)).content[0].text);
  ok(u2.ok === true && fs.readFileSync(path.join(pj, 'app.py'), 'utf8') === ORIG && fs.readFileSync(path.join(pj, '.env'), 'utf8') === `${LINEA}\n`, `ORQ-52 disconnect: the app and its key back exactly, Nonimo's lines out (${JSON.stringify(u2).slice(0, 200)})`);
  // No copy of a changed file → nothing changes, the app keeps working through Nonimo.
  fs.writeFileSync(path.join(pj, 'otro.py'), 'from openai import OpenAI\nimport os\nu = OpenAI(base_url=os.environ["NONIMO_GATEWAY_URL"])\n'); fs.writeFileSync(path.join(pj, '.env'), `${LINEA}\nNONIMO_GATEWAY_URL=https://abcdef1234.gw.nonimo.ai\nNONIMO_GATEWAY_KEY=k\n`);
  await H.ejecutar('connect_project', {}, ctxU);   // first seen already on Nonimo: that is not «before»
  const u3 = JSON.parse((await H.ejecutar('disconnect', {}, ctxU)).content[0].text);
  ok(u3.status === 'nothing_changed' && JSON.stringify(u3.files_without_a_copy) === '["otro.py"]' && /NONIMO_GATEWAY_KEY/.test(fs.readFileSync(path.join(pj, '.env'), 'utf8')), 'ORQ-52 disconnect: without a copy it changes nothing');
  const u4 = JSON.parse((await H.ejecutar('forget_gateway', { remove_project_lines: 'yes' }, ctxU)).content[0].text);
  ok(u4.error === 'app_still_uses_the_gateway' || u4.error === 'no_gateway_in_this_project', 'ORQ-52 forget_gateway never pulls the lines from under a working app');
  fs.rmSync(pj, { recursive: true, force: true }); fs.rmSync(ctxU.env.NONIMO_CONFIG_DIR, { recursive: true, force: true });
  const src = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  ok(!/osascript|zenity|notify-send|powershell|MessageBox|display dialog/.test(src), 'no native dialog anywhere in the connector');
  return mal;
}

test('0.2.3 checks on the real src/: plans, APIs, which steps the page confirms, term lists, no native dialog', { timeout: 60000 }, async () => {
  assert.deepEqual(await comprobaciones(fileURLToPath(new URL('../src/', import.meta.url))), []);
});

test('0.2.3 plans: sign-up says Pro/Business (sends the word every Worker knows), Enterprise is not a trial; status says Business; billing pay sends the letter', async () => {
  const { h, d, c } = await conectado();
  const s = await c.llamar('status');
  assert.equal(s.plan, 'business'); assert.equal(s.plan_name, 'Business');
  assert.equal((await c.llamar('signup', { email: 'ana@empresa.example', market: 'es', plan: 'enterprise' })).error, 'bad_plan');
  const r = await c.llamar('signup', { email: 'ana@empresa.example', market: 'es', plan: 'business' });
  assert.equal(r._error, false, JSON.stringify(r));
  assert.equal(S.recibido.filter((x) => x.url === '/v1/gwprueba').at(-1).cuerpo.plan, 'business', 'AG-12: the new key goes out');
  await c.llamar('signup', { email: 'ana@empresa.example', market: 'es', plan: 'despacho' });
  assert.equal(S.recibido.filter((x) => x.url === '/v1/gwprueba').at(-1).cuerpo.plan, 'pro', 'an old word is understood, and the new key goes out');
  void h; void d; c.p.kill(); nadaSecreto(c);
});

test('0.2.3 import_custom_terms: read HERE, sent only to the person\'s Gateway, counts only to the assistant; refuses hidden, outside-home and .env files', async () => {
  const { h, c } = await conectado(); S.proponer = true;
  // (F06) Two calls: the first one sends NOTHING and returns the counts + a confirmation_code bound to this file, kind and Gateway.
  const q = await c.llamar('import_custom_terms', { path: '~/Documentos/clientes.csv' });
  assert.equal(q.status, 'confirmation_needed', JSON.stringify(q)); assert.equal(q.sent, 0); assert.equal(q.terms_found, 3);
  assert.equal(S.propuestos.length, 0, 'F06: nothing sent before the yes');
  assert.match(q.confirmation_code, /^[0-9a-f]{12}$/);
  assert.equal((await c.llamar('import_custom_terms', { path: '~/Documentos/clientes.csv', confirmation_code: '000000000000' })).status, 'confirmation_needed', 'a made-up code is not a yes');
  assert.equal(S.propuestos.length, 0);
  const r = await c.llamar('import_custom_terms', { path: '~/Documentos/clientes.csv', confirmation_code: q.confirmation_code });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.sent_for_review, 3, 'the first column without its header; the repeat once'); assert.equal(r.duplicates_skipped, 1); assert.equal(r.left_out, 0);
  assert.deepEqual(S.propuestos.map((x) => x.t).sort(), [...TERMINOS].sort(), 'no header, no cities');
  assert.ok(S.propuestos.every((x) => x.k === 'empresa'));
  // The same code for another kind (or a changed file) is a new question.
  const otra = await c.llamar('import_custom_terms', { path: path.join(h, 'Documentos', 'clientes.csv'), kind: 'person', confirmation_code: q.confirmation_code });
  assert.equal(otra.status, 'confirmation_needed'); assert.ok(otra.previous_code_not_valid);
  const p = await c.llamar('import_custom_terms', { path: path.join(h, 'Documentos', 'clientes.csv'), kind: 'person', confirmation_code: otra.confirmation_code });
  assert.equal(p.ok, true); assert.ok(S.propuestos.slice(-3).every((x) => x.k === 'persona'));
  fs.appendFileSync(path.join(h, 'Documentos', 'clientes.csv'), 'Otra Empresa Nueva;Vigo\n');
  assert.equal((await c.llamar('import_custom_terms', { path: '~/Documentos/clientes.csv', confirmation_code: q.confirmation_code })).status, 'confirmation_needed', 'a changed file asks again');
  const dq = await c.llamar('import_custom_terms', { path: '~/Documentos/contrato.docx' });
  assert.equal(dq.status, 'confirmation_needed'); assert.equal(S.documentos.length, 0, 'F06: a document is not uploaded before the yes either');
  const doc = await c.llamar('import_custom_terms', { path: '~/Documentos/contrato.docx', confirmation_code: dq.confirmation_code });
  assert.equal(doc.read_by, 'your Gateway'); assert.equal(doc.candidates_found, 7); assert.equal(doc.waiting_for_review, 9);
  assert.deepEqual(S.documentos.at(-1), { ext: 'docx', bytes: fs.statSync(path.join(h, 'Documentos', 'contrato.docx')).size, tipo: 'application/octet-stream' });
  assert.equal((await c.llamar('import_custom_terms', { path: '~/.secreto/lista.txt' })).error, 'hidden_files_are_not_read');
  assert.equal((await c.llamar('import_custom_terms', { path: '/etc/hosts' })).error, 'file_outside_your_home_folder');
  assert.equal((await c.llamar('import_custom_terms', { path: '.env' })).error, 'hidden_files_are_not_read');
  assert.equal((await c.llamar('import_custom_terms', { path: '~/conf/accounts' })).error === undefined, false);
  c.p.kill(); nadaSecreto(c);
});

test('ORQ-54 import_custom_terms: the kind, the certainty, the assistant and the files go only to a Gateway that reads them; an older one gets what it always got', async () => {
  const { h, c } = await conectado(); S.proponer = true;
  const D = path.join(h, 'Obra'); fs.mkdirSync(D);
  fs.writeFileSync(path.join(D, 'flota.csv'), 'codigo,mote,operario,obra_actual\nGT-40,La Tortuga,Joan Ferri,Obra Torre Marjal\n');
  fs.writeFileSync(path.join(D, 'correo.txt'), 'De: ana@x.example\nPara: luis@x.example\nAsunto: mañana\n\nLlevad la grúa «La Tortuga» y la excavadora «Pepa» (EX-19).\n');
  const importar = async () => { const q = await c.llamar('import_custom_terms', { path: '~/Obra' }); return [q, await c.llamar('import_custom_terms', { path: '~/Obra', confirmation_code: q.confirmation_code })]; };
  const [q0] = await importar();
  assert.deepEqual(q0.files.map((x) => x.file), ['flota.csv'], 'an older Gateway: the e-mail is left out, as before');
  assert.deepEqual(S.ultimo, { candidatos: ['GT-40', 'La Tortuga', 'Obra Torre Marjal'].map((t) => ({ t, k: 'empresa' })), origen: 'conector', archivos: 1 }, 'byte by byte what 0.2.9 sends');
  S.tipos = true;
  const [q1, r1] = await importar();
  assert.equal(q1.terms_found, 5); assert.equal(r1.ok, true);
  const de = Object.fromEntries(S.ultimo.candidatos.map(({ t, ...x }) => [t, x]));
  assert.deepEqual(de, { 'GT-40': { k: 'empresa' }, 'La Tortuga': { k: 'empresa', f: 'maquina' }, 'Obra Torre Marjal': { k: 'empresa', f: 'proyecto' }, Pepa: { k: 'empresa', f: 'maquina', p: 'por_forma' }, 'EX-19': { k: 'empresa', p: 'por_forma' } });
  assert.deepEqual([...S.ultimo.ficheros].sort(), ['correo.txt', 'flota.csv'], 'names, never paths');
  assert.equal(typeof S.ultimo.asistente, 'string');
  assert.ok(S.rutas === undefined || S.rutas.every((u) => !/correo|flota/.test(u)), 'a file name never goes in an address');
  assert.ok(!JSON.stringify([q1, r1]).includes('Pepa'), 'the assistant sees counts only');
  c.p.kill(); nadaSecreto(c);
});

test('ORQ-52 import_custom_terms on a FOLDER or the project: proposes the files (names and counts only), sends after the yes to the learned list, documents after the lists; pending review and a fixed list are said in plain words', async () => {
  const { h, d, c } = await conectado(); S.proponer = true;
  const D = path.join(h, 'Documentos');
  fs.mkdirSync(path.join(D, 'Proyectos 2026')); fs.writeFileSync(path.join(D, 'Proyectos 2026', 'activos.txt'), `${TERMINOS[1]}\nOtro Proyecto Nuevo\n`);
  fs.mkdirSync(path.join(D, 'node_modules')); fs.writeFileSync(path.join(D, 'node_modules', 'x.txt'), 'Paquete Npm Cualquiera\n');
  fs.mkdirSync(path.join(D, '.privado')); fs.writeFileSync(path.join(D, '.privado', 'y.txt'), 'Nombre Oculto Secreto\n');
  fs.writeFileSync(path.join(D, 'README.md'), 'Read Me Please\n');
  fs.symlinkSync('/etc', path.join(D, 'enlace'));
  const q = await c.llamar('import_custom_terms', { path: '~/Documentos' });
  assert.equal(q.status, 'confirmation_needed', JSON.stringify(q));
  assert.deepEqual(q.files.map((x) => x.file), ['clientes.csv', 'Proyectos 2026/activos.txt', 'contrato.docx'], 'lists first, then documents; no hidden, node_modules, README or symlink');
  assert.equal(q.terms_found, 4, 'names counted once across the lists'); assert.equal(q.documents, 1);
  assert.match(q.tell_the_person, /In 3 files .* I found 4 names from 2 lists and one document/);
  assert.equal(S.propuestos.length + S.documentos.length, 0, 'nothing before the yes');
  // Only some files: the yes covered the list, «only» narrows it without a new question.
  const r = await c.llamar('import_custom_terms', { path: '~/Documentos', confirmation_code: q.confirmation_code, only: 'clientes.csv, contrato.docx' });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.sent_for_review, 3); assert.equal(r.documents_sent, 1); assert.equal(r.candidates_found, 7);
  assert.deepEqual(S.propuestos.map((x) => x.t).sort(), [...TERMINOS].sort());
  // (D39) then the panel opens at Customise: one more read of what the Gateway can do (does it take the section?).
  assert.deepEqual(S.rutas.slice(-4), ['/api/personalizar', '/api/personalizar/proponer', '/api/personalizar/documento', '/api/personalizar'], 'the review first, then the document, then the panel');
  assert.ok(typeof r.panel_opened === 'boolean', 'says whether the panel opened');
  assert.ok(Number.isInteger(S.archivos) && S.archivos > 0, `(D39) the Gateway gets how many files, never their names: ${S.archivos}`); assert.match(r.tell_the_person, r.panel_opened ? /opened your dashboard at Customise/ : /Review them now in your dashboard, Customise: /);
  assert.match(r.tell_the_person, /Names waiting in your dashboard: 10\./);
  // No path: this project, only files whose names look like lists.
  fs.mkdirSync(path.join(d, 'docs')); fs.writeFileSync(path.join(d, 'docs', 'clients.md'), '- Acme Industrial Ibérica\n'); fs.writeFileSync(path.join(d, 'docs', 'notes.md'), '- Not A List\n');
  const p = await c.llamar('import_custom_terms', {});
  assert.deepEqual(p.files.map((x) => x.file), ['docs/clients.md'], JSON.stringify(p));
  // Names waiting for review in the panel are never saved over.
  // (0.2.9, H2) An older Gateway (no review): NOTHING is activated from the chat; the panel opens at Customise.
  S.proponer = false; S.rutas.length = 0;
  const p2 = await c.llamar('import_custom_terms', {});
  const w = await c.llamar('import_custom_terms', { confirmation_code: p2.confirmation_code });
  assert.equal(w.sent, 0, JSON.stringify(w)); assert.equal(w.not_activated, 1); assert.ok(!S.rutas.includes('/api/personalizar/guardar'), 'never saved from the chat');
  assert.equal(S.guardados.length, 0); assert.match(w.tell_the_person, /cannot yet keep names waiting/);
  S.propia = true;
  const o = await c.llamar('import_custom_terms', { confirmation_code: p.confirmation_code });
  assert.equal(o.error, 'gateway_uses_a_fixed_list'); assert.match(o.tell_the_person, /support@nonimo\.ai/);
  S.propia = false;
  assert.equal((await c.llamar('import_custom_terms', { path: '~' })).error, 'name_a_folder_inside_your_home');
  assert.equal((await c.llamar('import_custom_terms', { path: '~/Documentos', only: 'x' })).error, 'only_goes_with_confirmation_code');
  c.p.kill(); nadaSecreto(c);
});

test('ORQ-52 install_extension: one seat, the store page opened, ONE line for the person (the same seat again, not a second one); seats full in plain words', async () => {
  const { h, c } = await conectado();
  const r = await c.llamar('install_extension', {});
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.store_opened, true); assert.equal(r.line_to_paste, `${host} NGA-TEST-1234`);
  assert.match(fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8'), /^https:\/\/chromewebstore\.google\.com\/detail\/iafldhgmnojpoijccdejbcjkdgjfbhin$/m);
  assert.match(r.tell_the_person, /Chrome store, in Chrome\. Add it: a Nonimo tab opens by itself\. Paste this line there and click Connect: 127\.0\.0\.1:\d+ NGA-TEST-1234 \. The line works only once/);
  assert.doesNotMatch(r.tell_the_person, /icon/, 'the Nonimo tab opens by itself: no «click the icon»');
  assert.match(r.then, /check "yes"/);
  const e = await c.llamar('install_extension', { browser: 'edge' });
  assert.equal(e.line_to_paste, `${host} NGA-TEST-5678`, 'the same person: a new line for the same seat'); assert.equal(S.personas.length, 1);
  assert.match(fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8'), /microsoftedge\.microsoft\.com\/addons\/detail\/ajbalfgdnbcmippjhnhlkgehhhnolaca/);
  S.lleno = true;
  const f = await c.llamar('install_extension', {});
  assert.equal(f.error, 'seats_full'); assert.match(f.tell_the_person, /All seats on your plan are taken\. Free one up in your dashboard/);
  c.p.kill(); nadaSecreto(c);
});

test('EXTENSION-CLIENTE-NUEVO-14DIC install_extension: the store opens IN Chrome or Edge, never in Safari; Safari and others in one line, no seat taken', async () => {
  // A Mac with Safari by default and Chrome installed: Chrome, and why in one line.
  let { h, c } = await conectado({ NONIMO_TEST_BROWSERS: 'default=safari;installed=chrome' });
  let r = await c.llamar('install_extension', {});
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.browser, 'Chrome');
  assert.equal(fs.readFileSync(path.join(h, 'conf', 'opened-in.log'), 'utf8').trim(), 'chrome', 'opened IN Chrome, not in the default browser');
  assert.match(r.tell_the_person, /^The extension does not work in Safari, so I have opened it in Chrome\. I have opened/);
  // The person says Safari: no seat, the app for Mac and Chrome / Edge in one line.
  r = await c.llamar('install_extension', { browser: 'safari' });
  assert.equal(r.ok, false); assert.equal(r.needs, 'chrome_or_edge'); assert.match(r.tell_the_person, /Safari comes with the Nonimo app for Mac\. Without the app, it works in Chrome and Edge\. Shall I open it in Chrome\?/);
  assert.equal(S.personas.length, 1, 'asking took no seat');
  c.p.kill();
  // Safari by default, Chrome AND Edge installed: it asks which one, and takes no seat.
  ({ h, c } = await conectado({ NONIMO_TEST_BROWSERS: 'default=safari;installed=chrome,edge' }));
  r = await c.llamar('install_extension', {});
  assert.equal(r.needs, 'which_browser'); assert.deepEqual(r.choices, ['chrome', 'edge']); assert.match(r.tell_the_person, /Which one do you use/); assert.equal(S.personas.length, 0);
  r = await c.llamar('install_extension', { browser: 'edge' });
  assert.equal(r.browser, 'Edge'); assert.equal(fs.readFileSync(path.join(h, 'conf', 'opened-in.log'), 'utf8').trim(), 'edge');
  c.p.kill();
  // Edge by default: Edge, no question.
  ({ h, c } = await conectado({ NONIMO_TEST_BROWSERS: 'default=edge;installed=chrome,edge' }));
  r = await c.llamar('install_extension', {});
  assert.equal(r.browser, 'Edge'); assert.doesNotMatch(r.tell_the_person, /does not work/);
  c.p.kill();
  // (Antigravity, publicación 14-dic, n.º 8) Chrome cannot be opened here but Safari (the default) can: the Chrome store is NOT opened in
  // Safari; the person gets the link and the line.
  ({ h, c } = await conectado({ NONIMO_TEST_BROWSERS: 'default=safari;installed=chrome', NONIMO_TEST_OPEN: 'only_default' }));
  r = await c.llamar('install_extension', {});
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.store_opened, false); assert.equal(r.browser, 'Chrome');
  assert.equal(fs.existsSync(path.join(h, 'conf', 'opened.log')), false, 'nothing opened in the default browser');
  assert.match(r.tell_the_person, /chromewebstore\.google\.com\/detail\/iafldhgmnojpoijccdejbcjkdgjfbhin/); assert.match(r.tell_the_person, new RegExp(`${host.replace(/\./g, '\\.')} NGA-TEST`));
  c.p.kill();
  // Neither Chrome nor Edge: nothing opened, no seat, what to do.
  ({ h, c } = await conectado({ NONIMO_TEST_BROWSERS: 'default=safari;installed=', NONIMO_LANG: 'es' }));
  r = await c.llamar('install_extension', {});
  assert.equal(r.needs, 'install_chrome_or_edge'); assert.match(r.tell_the_person, /no tienes ninguno de los dos en este equipo/); assert.equal(S.personas.length, 0);
  assert.equal(fs.existsSync(path.join(h, 'conf', 'opened.log')), false);
  c.p.kill(); nadaSecreto(c);
});

test('EXTENSION-CLIENTE-NUEVO-14DIC install_extension check "yes": the Gateway says whether the extension is connected; an expired line is replaced on the spot', async () => {
  const { c } = await conectado();
  await c.llamar('install_extension', {});
  S.personas[0].estado = 'pending';
  let r = await c.llamar('install_extension', { check: 'yes' });
  assert.equal(r.connected, false); assert.equal(r.seat, 'pending'); assert.match(r.tell_the_person, /can’t see your extension connected yet/);
  assert.equal(S.personas.length, 1, 'checking takes no seat');
  S.personas[0].estado = 'connected'; S.personas[0].navegador = 'chrome';
  r = await c.llamar('install_extension', { check: 'yes' });
  assert.equal(r.connected, true); assert.equal(r.browser, 'Chrome'); assert.match(r.tell_the_person, /^✓ Your Nonimo extension is connected to your Gateway/);
  S.personas[0].estado = 'expired';
  r = await c.llamar('install_extension', { check: 'yes' });
  assert.equal(r.seat, 'expired_new_line'); assert.equal(r.line_to_paste, `${host} NGA-TEST-5678`); assert.match(r.tell_the_person, /That line had expired, so here is a new one/);
  S.personas[0].estado = 'waiting';
  assert.match((await c.llamar('install_extension', { check: 'yes' })).tell_the_person, /waiting for your approval/);
  // (INVITAR-EQUIPO-15DIC) Never a seat for someone else: no name.
  assert.equal((await c.llamar('install_extension', { name: 'Ana' })).error, 'unknown_argument'); assert.equal(S.personas.length, 1);
  c.p.kill(); nadaSecreto(c);
});

test('ORQ-52 disconnect («desconecta Nonimo»): the app and its provider key back exactly as before, then Nonimo\'s lines out; never a broken app', async () => {
  const { d, c } = await conectado();
  const ORIG = 'from openai import OpenAI\nimport os\nc = OpenAI(api_key=os.environ["OPENAI_API_KEY"])\n';
  fs.writeFileSync(path.join(d, 'app.py'), ORIG);
  await c.llamar('connect_project');
  fs.writeFileSync(path.join(d, 'app.py'), 'from openai import OpenAI\nimport os\nc = OpenAI(base_url=os.environ["NONIMO_GATEWAY_URL"] + "/v1", api_key=os.environ["NONIMO_GATEWAY_KEY"])\n');
  await c.llamar('connect_project');   // after the edit: the copy from before stays
  assert.equal((await c.llamar('finish_connection', { provider: 'openai', remove_provider_key_from_env: 'OPENAI_API_KEY' })).ok, true);
  assert.equal((await c.llamar('forget_gateway', { remove_project_lines: 'yes' })).error, 'app_still_uses_the_gateway');
  const q = await c.llamar('disconnect');
  assert.equal(q.status, 'confirmation_needed', JSON.stringify(q)); assert.deepEqual(q.will.files_put_back, ['app.py']); assert.deepEqual(q.will.provider_key_put_back_in_env, ['OPENAI_API_KEY']);
  assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY/, 'nothing before the yes');
  const r = await c.llamar('disconnect', { confirmation_code: q.confirmation_code });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(fs.readFileSync(path.join(d, 'app.py'), 'utf8'), ORIG);
  const env = fs.readFileSync(path.join(d, '.env'), 'utf8');
  assert.ok(!/NONIMO|Nonimo/.test(env), env); assert.equal(env, `OPENAI_API_KEY=sk-proj-${'z'.repeat(40)}\n`, 'the provider key line, exactly as it was');
  assert.equal((await c.llamar('disconnect')).already_disconnected, true);
  c.p.kill(); nadaSecreto(c);
});

test('F06 CSV: quotes, doubled quotes, separators and line breaks inside quotes, CRLF, the separator outside quotes', async () => {
  const R = await import('../src/r1.mjs');
  assert.deepEqual(R.filasCsv('a,"b,c"\r\n"x ""y"" z",2\n"multi\nline",3\r\nlast', ','), [['a', 'b,c'], ['x "y" z', '2'], ['multi\nline', '3'], ['last']]);
  assert.equal(R.separadorCsv('"Gómez; Hermanos",Madrid\n'), ',', 'a ; inside quotes does not decide');
  assert.equal(R.separadorCsv('Nombre;Ciudad\n'), ';');
  const t = R.terminosDeLista('Cliente,Ciudad\r\n"Gómez, Hermanos S.L.",Madrid\r\n"Taller ""El Rayo""",Bilbao\r\n"Dos\r\nLíneas SA",Vigo\r\nAcme Corp,X\r\n', 'csv');
  assert.deepEqual(t.terminos, ['Gómez, Hermanos S.L.', 'Taller "El Rayo"', 'Dos Líneas SA', 'Acme Corp']);
  assert.deepEqual(R.terminosDeLista('Nombre\tCiudad\nAcme Tab\tX\n', 'tsv').terminos, ['Acme Tab']);
});

test('0.2.3 open_panel: the one-time entry opens in the browser and never reaches the assistant', async () => {
  const { h, c } = await conectado();
  const r = await c.llamar('open_panel');
  assert.equal(r.opened, true, JSON.stringify(r)); assert.equal(r.signed_in, true);
  assert.equal(fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8').trim(), ENTRADA);
  assert.ok(!/panel key|clave del panel/i.test(JSON.stringify(r)), 'never «the panel key»');
  // (0.2.9, D37) Straight to Customise: only a Gateway that holds names for review (0.1.14) reads `&ver=`; an older one opens at the start.
  S.proponer = true;
  const rs = await c.llamar('open_panel', { section: 'customize' });
  assert.equal(rs.section, 'customize', JSON.stringify(rs)); assert.equal(fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8').trim().split('\n').at(-1), `${ENTRADA}&ver=customize`);
  S.proponer = false;
  const rv = await c.llamar('open_panel', { section: 'customize' });
  assert.equal(rv.section, 'start'); assert.equal(fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8').trim().split('\n').at(-1), ENTRADA, 'an older Gateway would read &ver= as an expired link');
  c.p.kill(); nadaSecreto(c);
});

test('0.2.3 open_panel without a browser: the one-time entry is never shown nor minted for nothing; it says where to go (hallazgo a)', async () => {
  const { h, d, c } = await conectado();
  c.p.kill();
  // NONIMO_SHOW_LINKS=1: the entry signs in, so it is not even asked for.
  S.recibido = [];
  const v = cliente(h, d, { env: { NONIMO_SHOW_LINKS: '1' } }); await v.init();
  const r = await v.llamar('open_panel');
  assert.equal(r.opened, false, JSON.stringify(r)); assert.equal(r.signed_in, false); assert.equal(r.why_not_signed_in, 'links_are_shown_not_opened');
  assert.equal(r.panel, `http://${host}`);
  assert.ok(!S.recibido.some((x) => x.cuerpo?.accion === 'entrada_panel'), 'an entry was minted to be thrown away');
  v.p.kill(); nadaSecreto(v);
  // No browser on this computer: the entry is minted, cannot open, and is NOT handed to the assistant.
  const n = cliente(h, d, { env: { NONIMO_TEST_OPEN: 'no' } }); await n.init();
  const r2 = await n.llamar('open_panel');
  assert.equal(r2.opened, false, JSON.stringify(r2)); assert.equal(r2.why_not_signed_in, 'no_browser_on_this_computer');
  assert.match(r2.tell_the_person, /No browser could be opened/);
  assert.ok(!JSON.stringify(r2).includes(ENTRADA));
  n.p.kill(); nadaSecreto(n);
});

test('0.2.3 gateway_action keep: licence_right only when the Worker says it; sin_estado_persistente is named, not «other» (hallazgos b y c)', async () => {
  const { c } = await conectado();
  S.mantener = 'nada';
  const a = await c.llamar('gateway_action', { action: 'keep' });
  assert.equal(a.kept, true, JSON.stringify(a)); assert.ok(!('licence_right' in a), `licence_right without derecho: ${a.licence_right}`);
  S.mantener = 'pago';
  assert.equal((await c.llamar('gateway_action', { action: 'keep' })).licence_right, 'pago');
  S.mantener = 'sin_estado';
  const e = await c.llamar('gateway_action', { action: 'keep' });
  assert.equal(e.error, 'gateway_without_saved_state', JSON.stringify(e)); assert.equal(e._error, true); assert.match(e.tell_the_person, /create your Gateway again/);
  S.mantener = undefined;
  c.p.kill(); nadaSecreto(c);
});

test('0.2.3 finish_connection: test through the Gateway → the page shows step 3 with the covered count; the provider key leaves the .env only when asked', async () => {
  const { d, c } = await conectado();
  const r = await c.llamar('finish_connection', { provider: 'openai', remove_provider_key_from_env: 'OPENAI_API_KEY' });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.covered_in_test, 3); assert.equal(r.shown_on_the_nonimo_page, true);
  assert.deepEqual(S.avances.at(-1), { accion: 'avance', dispositivo: DISP, hechos: 3, tapados: 3 });
  assert.equal(r.removed_from_env, 'OPENAI_API_KEY');
  const env = fs.readFileSync(path.join(d, '.env'), 'utf8');
  assert.ok(!env.includes('OPENAI_API_KEY') && env.includes('NONIMO_GATEWAY_KEY'));
  assert.equal(r.message_for_the_person, mensajeFinal('en', 3), 'THE closing message, nothing else');
  assert.deepEqual(r.options.map((o) => o.tool), ['import_custom_terms', 'install_extension', 'team', 'add_provider', 'usage', 'open_panel', 'disconnect']);
  const es = await c.llamar('finish_connection', { provider: 'openai', language: 'es-ES' });
  assert.equal(es.message_for_the_person, mensajeFinal('es', 3)); assert.match(es.how_to_show, /exactly as it is\./);
  const fr = await c.llamar('finish_connection', { provider: 'openai', language: 'fr' });
  assert.equal(fr.language, 'fr'); assert.equal(fr.message_for_the_person, mensajeFinal('fr', 3));
  const nl = await c.llamar('finish_connection', { provider: 'openai', language: 'nl' });
  assert.equal(nl.language, 'en'); assert.match(nl.how_to_show, /translated faithfully into their language/);
  assert.doesNotMatch(fr.how_to_show, /translated/);
  assert.equal((await c.llamar('finish_connection', { provider: 'openai', remove_provider_key_from_env: 'NONIMO_GATEWAY_KEY' })).error, 'bad_variable', 'never its own lines');
  c.p.kill(); nadaSecreto(c);
});

test('0.2.3 forget_gateway: only THIS Gateway\'s files, the link revoked, the project lines only when asked; never a folder', async () => {
  const { h, d, c } = await conectado();
  const gwFile = fs.readdirSync(path.join(h, 'conf', 'gateways'))[0];
  fs.writeFileSync(path.join(h, 'conf', 'gateways', 'otro123456.json'), '{}');
  const r0 = S.revocados;
  const r = await c.llamar('forget_gateway', { remove_project_lines: 'yes' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(S.revocados, r0 + 1);
  assert.ok(!fs.existsSync(path.join(h, 'conf', 'gateways', gwFile)));
  assert.ok(fs.existsSync(path.join(h, 'conf', 'gateways', 'otro123456.json')), 'another Gateway\'s file stays');
  assert.ok(fs.existsSync(path.join(h, 'conf')), 'the folder stays');
  const env = fs.readFileSync(path.join(d, '.env'), 'utf8');
  assert.ok(!/NONIMO_GATEWAY/.test(env) && /OPENAI_API_KEY/.test(env));
  c.p.kill(); nadaSecreto(c);
});

test('N1: a provider key that is not in the project is not a dead end; F16: dpo_report says GB for UK and refuses unknown countries before asking the Gateway', async () => {
  const { c } = await conectado();
  const v = await c.llamar('set_provider_key', { provider: 'openai', variable: 'OPENAI_KEY_THAT_IS_NOT_THERE' });
  // (revisión de 782abfa) Not in the project, but this Gateway's panel already has the OpenAI key: step 1 is true, go and test (nothing asked).
  assert.equal(v.ok, true, JSON.stringify(v)); assert.equal(v.provider_key.in_gateway, true); assert.equal(v.provider_key.from, 'the_panel'); assert.match(v.next, /^test with provider openai/);
  S.recibido = [];
  const x = await c.llamar('dpo_report', { month: '2026-11', country: 'XX' });
  assert.equal(x.error, 'country_not_in_the_report_list'); assert.ok(x.allowed.includes('GB') && !x.allowed.includes('UK'));
  assert.ok(!S.recibido.some((q) => q.url.startsWith('/api/informe')), 'nothing asked for an unknown country');
  await c.llamar('dpo_report', { month: '2026-11', country: 'uk' });
  assert.ok(S.recibido.some((q) => q.url.startsWith('/api/informe') && new URL(q.url, 'http://x').searchParams.get('pais') === 'GB'), 'UK → GB');
  c.p.kill(); nadaSecreto(c);
});

// 🏷️ AG-12 (ORQ-52): the same scan over what ships next to src/ (README, llms.txt, the .mcpb manifest, server.json, smithery.yaml).
const VIEJAS_FUERA = /\b(despacho|medida)\b|\b(office|company) plan\b|\bempresa\b.*\bplan\b|\bplan\b.*\bempresa\b|despacho\/empresa|office\/company|old words/i;
const lineasViejas = (texto) => texto.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => VIEJAS_FUERA.test(l));
test('AG-12: no old plan word in README, llms.txt or the published manifests (and the scan does catch one)', () => {
  const RAIZ = fileURLToPath(new URL('../', import.meta.url));
  for (const f of ['README.md', 'llms.txt', 'mcpb/manifest.json', 'server.json', 'smithery.yaml'].filter((x) => fs.existsSync(path.join(RAIZ, x)))) {
    assert.deepEqual(lineasViejas(fs.readFileSync(path.join(RAIZ, f), 'utf8')), [], f);
  }
  // Negative cases: what 0.2.3 used to say must be caught.
  for (const malo of ['**Plans** are Pro, Business and Enterprise; the old words `despacho`/`empresa`/`office`/`company` still work.', 'seats: 15 on the office plan, 30 on the company plan', 'plan pro (despacho)']) assert.ok(lineasViejas(malo).length > 0, malo);
});

// ── planted reds: each mutation of src/ must make comprobaciones() fail ─────────────────────────────────────────────
test('0.2.3 planted reds: a forgotten alias, a step that stops asking, a dialog that comes back, a dedupe that goes… are caught', { timeout: 120000 }, async () => {
  const SRC = fileURLToPath(new URL('../src/', import.meta.url));
  const muta = [
    ['un alias viejo olvidado', 'planes.mjs', "despacho: 'pro', ", ''],
    ['__proto__ como plan', 'planes.mjs', 'return Object.hasOwn(ALIAS, k) ? ALIAS[k] : null;', 'return ALIAS[k] ?? null;'],
    ['enterprise con prueba', 'planes.mjs', "PLANES_DE_LA_PRUEBA_ACEPTADOS = Object.freeze(['pro', 'business'])", "PLANES_DE_LA_PRUEBA_ACEPTADOS = Object.freeze(['pro', 'business', 'enterprise'])"],
    ['AG-12 la clave vieja vuelve a salir', 'planes.mjs', "export const planParaElAlta = (x) => { const c = canonPlan(x); return c === 'pro' || c === 'business' ? c : null; };", "export const planParaElAlta = (x) => { const c = canonPlan(x); return c === 'pro' ? 'despacho' : c === 'business' ? 'empresa' : null; };"],
    ['AG-12 office/company vuelven al esquema', 'planes.mjs', "PLANES_DE_PAGO_ACEPTADOS = Object.freeze(['pro', 'business'])", "PLANES_DE_PAGO_ACEPTADOS = Object.freeze(['pro', 'business', 'office', 'company'])"],
    ['AG-12 la instrucción vuelve a decirlo', 'servidor.mjs', "'Plans are Pro, Business and Enterprise.',", "'Plans are Pro, Business and Enterprise (the old words despacho/empresa/office/company still work).',"],
    ['AG-12 un código viejo vuelve a pasar', 'secretos.mjs', "'valid', 'grace', 'expired', 'pro',", "'valid', 'grace', 'expired', 'despacho', 'pro',"],
    ['AG-12 las plazas del plan con su nombre viejo', 'mas.mjs', 'seats: 15 on Pro, 30 on Business;', 'seats: 15 on the office plan, 30 on the company plan;'],
    ['install_keys sin preguntar', 'confirmar.mjs', "case 'link_account': case 'install_keys': case 'save_keys':", "case 'link_account': case 'save_keys':"],
    ['la API australiana olvidada', 'config.mjs', "'https://api.nonimo.com.au',\n  ...deLas", "\n  ...deLas"],
    ['vuelve una ventana del sistema', 'r1.mjs', "import fs from 'node:fs';", "import fs from 'node:fs';\nconst _v = 'osascript';"],
    ['los repetidos dos veces', 'vocabulario.mjs', 'if (vistos.has(k)) { repetidos += 1; return; }', ''],
    ['AG13-03 el alta australiana vuelve a .ai', 'herramientas.mjs', 'const base = apiDelAlta(ctx.env, mercado);', 'const base = apiDe(ctx.env);'],
    ['AG13-03 la región olvidada', 'herramientas.mjs', "if (mercado === 'en-au' && !env.NONIMO_API && !env.NONIMO_REGION) return API_DE_LA_REGION.au;", ''],
    ['AG-12 un enum de plan con la palabra vieja', 'herramientas.mjs', "plan: { type: 'string', enum: PLANES_DE_LA_PRUEBA_ACEPTADOS,", "plan: { type: 'string', enum: [...PLANES_DE_LA_PRUEBA_ACEPTADOS, 'empresa'],"],
    ['AG-12 una descripción con el plan viejo', 'herramientas.mjs', "'pro = Pro (15 seats)", "'pro = Pro (the small office plan, 15 seats)"],
    ['F04 editar antes de probar (instrucciones)', 'servidor.mjs', "→ test with that provider. Only when the test passes, edit the app\\'s code (", "→ edit the app\\'s code → test with that provider ("],
    ['F04 editar antes de probar (connect)', 'ordenes.mjs', "'5. test with the main provider.", "'5. edit the code, then test with the main provider."],
    ['F04 sin la regla de no borrar', 'servidor.mjs', "  '- Never delete Nonimo\\'s configuration", "  '- Keep Nonimo\\'s configuration"],
    ['F04 vuelven los reinicios', 'ordenes.mjs', "'1. status.',", "'1. status (restart the assistant if the tools are missing).',"],
    ['F11 gateway ya no es el primero', 'ordenes.mjs', "arguments: [{ name: 'gateway', description: 'Your Gateway address, https://<id>.gw.nonimo.ai (or gateway=<address>).', required: false },\n      { name: 'email', description: 'The email the Gateway was created with (optional).', required: false }] },", "arguments: [{ name: 'email', description: 'The email the Gateway was created with (optional).', required: false },\n      { name: 'gateway', description: 'Your Gateway address, https://<id>.gw.nonimo.ai (or gateway=<address>).', required: false }] },"],
    ['F11 gateway= no se entiende', 'ordenes.mjs', ".replace(/^-{0,2}gateway\\s*[=:]?\\s*/i, '')", ''],
    ['F11 el Gateway en otra casilla se pierde', 'ordenes.mjs', ' ?? Object.values(a).map(gatewayDeTexto).find(Boolean) ?? (typeof', ' ?? (typeof'],
    ['F16 UK sin normalizar', 'herramientas.mjs', "const p = c === 'UK' ? 'GB' : c;", 'const p = c;'],
    ['F06 importa sin preguntar', 'r1.mjs', 'if (args.confirmation_code !== cod) {\n    const n = unicos(', 'if (false) {\n    const n = unicos('],
    ['REV la revisión se salta', 'r1.mjs', "const aRevision = pz.codigo === 200 && pz.json?.proponer === true;", 'const aRevision = false;'],
    ['REV las sueltas se activan', 'r1.mjs', "x.van = (x.lista?.terminos ?? []).filter((t) => aRevision || /\\s/.test(t));", 'x.van = x.lista?.terminos ?? [];'],
    ['D32 se quita desde el chat', 'r1.mjs', '  const sos = todos.filter(sospecha).length;\n', "  const sos = todos.filter(sospecha).length; await k.p.post('/api/personalizar/quitar', { terminos: todos.filter(sospecha).map(({ t, k: kk }) => ({ t, k: kk })) });\n"],
    ['H2 un Gateway viejo activa desde el chat', 'r1.mjs', 'out.sent = 0; out.not_activated = lote.length;', "await k.p.post('/api/personalizar/guardar', { aceptados: lote }); out.sent = 0; out.not_activated = lote.length;"],
    ['D37 sin sección', 'r1.mjs', "? `${url}&ver=${seccion}` : url);", "? url : url);"],
    ['D37 sección a un Gateway viejo', 'r1.mjs', '(seccion && admite && /#entrada=', '(seccion && /#entrada='],
    ['D32 el resumen enseña los nombres', 'r1.mjs', 'learned: todos.length, by_kind', 'learned: todos.length, names: todos.map((x) => x.t), by_kind'],
    ['ORQ-52 vocabulario a una lista propia', 'r1.mjs', "k.p.post('/api/personalizar/proponer', { candidatos: lote,", "k.p.post('/api/personalizar/terminos', { candidatos: lote,"],
    ['ORQ-52 la carpeta se sube sin el sí', 'r1.mjs', 'if (args.confirmation_code !== cod) {\n    const n = unicos(', 'if (args.confirmation_code !== cod && !esCarpeta) {\n    const n = unicos('],
    ['ORQ-52 la carpeta entra en lo oculto', 'r1.mjs', "if (e.name.startsWith('.') || e.isSymbolicLink()) continue;", 'if (e.isSymbolicLink()) continue;'],
    ['ORQ-52 la carpeta entra en node_modules', 'r1.mjs', "'node_modules', 'bower_components', ", "'bower_components', "],
    ['ORQ-52 desconectar sin comprobar', 'deshacer.mjs', 'if (p.aMano.length || p.faltan.length) {', 'if (false) {'],
    ['ORQ-52 desconectar sin devolver la app', 'deshacer.mjs', '    escribirSeguro(f, p.c.ficheros[rel], modo);', ''],
    ['ORQ-52 desconectar sin devolver la clave', 'deshacer.mjs', '  for (const v of p.claves) lineas.push(p.c.lineas_de_clave[v]);', ''],
    ['ORQ-52 desconectar sin preguntar', 'deshacer.mjs', 'if (args.confirmation_code !== cod) {', 'if (false) {'],
    ['ORQ-52 la copia se pisa con lo ya cambiado', 'deshacer.mjs', '      if (MARCA_NONIMO.test(t)) continue;', ''],
    ['VOC la lista de exclusión fuera', 'vocabulario.mjs', "if (COMUNES.has(f)) return 'common_or_technical_word';", ''],
    ['VOC la exclusión de columnas fuera', 'vocabulario.mjs', "if (ps.some((p) => CAB_FUERA.has(p))) return 'fuera';", ''],
    ['VOC Markdown sin tablas', 'vocabulario.mjs', "if (l.startsWith('|') && l.length > 1) {", 'if (false) {'],
    ['VOC los correos entran', 'vocabulario.mjs', "if (cab >= 2 || (cab >= 1 && ls.slice(0, 15).some((l) => /@/.test(l)))) return 'looks_like_an_email';", ''],
    ['VOC solo la primera columna', 'vocabulario.mjs', ".filter(({ c }) => c === 'nombre' || c === 'codigo')", ".filter(({ i }) => i === 0)"],
    ['F06 CSV sin comillas', 'vocabulario.mjs', "if (c === '\"' && campo.trim() === '') { comillas = true; campo = ''; i += 1; continue; }", ''],
  ];
  for (const [que, f, de, a] of muta) {
    const t0 = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-'));
    const t = path.join(t0, 'src');
    try {
      fs.cpSync(SRC, t, { recursive: true });
      const s = fs.readFileSync(path.join(t, f), 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(path.join(t, f), s.replace(de, a));
      // The test hooks look for ../test/ next to src/: give the copy one too, so it behaves like the repo.
      fs.mkdirSync(path.join(t0, 'test'));
      assert.ok((await comprobaciones(t)).length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t0, { recursive: true, force: true }); }
  }
});

// (AG-10 F03, POSPAGO) The Worker says the provider key is still being applied: wait `reintentar_s` (≤ 60 s in all) and test again; never
// «wrong key». Applying forever → after the cap, the existing «Gateway not answering» words.
test('F03: a provider key still on its way is waited for (aplicando → ok ends well; forever → «not answering», never clave_mal)', async () => {
  const { c } = await conectado();
  S.recibido = []; S.avances = []; S.claveEnCamino = 2; S.aplicando = 2; S.reintentar = 20;
  const t0 = Date.now();
  const r = await c.llamar('finish_connection', { provider: 'openai' });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.covered_in_test, 3);
  assert.equal(S.recibido.filter((x) => x.url === '/v1/chat/completions').length, 3, 'tested again after each wait');
  assert.deepEqual(S.avances.map((x) => x.motivo ?? x.hechos), ['clave_mal', 'clave_mal', 3], 'the page was told, then «done»');
  assert.ok(Date.now() - t0 >= 2 * 20 * 5, 'it waited reintentar_s each time (scaled in the test)');
  assert.ok(!/clave_mal|wrong key|rejected the key/i.test(JSON.stringify(r)));
  // Forever: (quinta revisión B-5) at most 45 s inside one MCP call, then its own state, «still applying» (never «the Gateway does not
  // answer», which the person would read as broken while the good key is already saved).
  S.claveEnCamino = 99; S.aplicando = 99; S.reintentar = 500; S.recibido = []; S.avances = [];
  const f = await c.llamar('finish_connection', { provider: 'openai' });
  assert.equal(f.error, 'still_applying_the_provider_key', JSON.stringify(f)); assert.equal(f.app_changed, false);
  assert.match(f.tell_the_person, /^Your OpenAI key is saved and your Gateway is still putting it in place/);
  assert.match(f.next, /Call this same tool again in about 60 seconds/); assert.doesNotMatch(JSON.stringify(f), /gateway_unreachable|not answering/);
  assert.ok(!/clave_mal|wrong key|rejected the key|set_provider_key/i.test(JSON.stringify(f)), 'never «wrong key»');
  assert.equal(S.recibido.filter((x) => x.url === '/v1/chat/completions').length, 2, 'reintentar_s capped at 45 per call: one wait, then one more test');
  assert.ok(S.avances.every((x) => x.hechos === 2), 'never «done» while it is still applying');
  // The plain `test` tool waits the same way.
  S.claveEnCamino = 1; S.aplicando = 1; S.reintentar = 20;
  const t = await c.llamar('test', { provider: 'openai' });
  assert.equal(t.ok, true, JSON.stringify(t));
  S.claveEnCamino = 0; S.aplicando = 0;
  c.p.kill(); nadaSecreto(c);
});

// (POSPAGO 2a) `test` without provider: the project's own (as connect_project finds it); several or none → the candidates, nothing sent.
test('test with no provider uses the project\'s; several or none → provider_needed with the candidates', async () => {
  const { d, c } = await conectado();
  const t = await c.llamar('test', {});
  assert.equal(t.ok, true, JSON.stringify(t)); assert.equal(t.provider, 'openai');
  fs.writeFileSync(path.join(d, 'otro.py'), 'import anthropic\nc = anthropic.Anthropic()\n');
  S.recibido = [];
  const v = await c.llamar('test', {});
  assert.equal(v.error, 'provider_needed', JSON.stringify(v)); assert.deepEqual([...v.candidates].sort(), ['anthropic', 'openai']);
  assert.ok(!S.recibido.some((x) => x.url === '/v1/chat/completions'), 'nothing sent');
  assert.equal((await c.llamar('test', { provider: 'openai' })).ok, true, 'naming it still works');
  fs.rmSync(path.join(d, 'otro.py')); fs.rmSync(path.join(d, 'app.py'));
  fs.writeFileSync(path.join(d, '.env'), fs.readFileSync(path.join(d, '.env'), 'utf8').split('\n').filter((l) => !l.startsWith('OPENAI_API_KEY=')).join('\n'));
  const n = await c.llamar('test', {});
  assert.equal(n.error, 'provider_needed'); assert.ok(n.candidates.includes('openai') && n.candidates.length === 5);
  c.p.kill(); nadaSecreto(c);
});

test('VOCABULARIO-EMPRESA-14DIC: the Vallelozano folder end to end — the right names go, no rubbish, e-mails left out, never a term to the assistant', async () => {
  const H = await import('../src/herramientas.mjs'); const SE = await import('../src/secretos.mjs');
  const casa = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-vlz-')));
  const carpeta = path.join(casa, 'Vallelozano documentos');
  fs.cpSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'vallelozano'), carpeta, { recursive: true });
  const ctx = { env: { NONIMO_LANG: 'es', NONIMO_ALLOW_HOST: host, NONIMO_GATEWAY_URL: `http://${host}`, NONIMO_PANEL_KEY: PANEL, NONIMO_HOME_FOR_TESTS: casa, NODE_TEST_CONTEXT: '1', NONIMO_CONFIG_DIR: path.join(casa, 'conf') }, cwd: casa, secretos: new SE.Secretos() };
  const antes = S.guardados.length;
  const q = JSON.parse((await H.ejecutar('import_custom_terms', { path: carpeta }, ctx)).content[0].text);
  assert.equal(q.status, 'confirmation_needed'); assert.equal(S.guardados.length, antes, 'nothing sent before the yes');
  assert.deepEqual(q.files.map((x) => x.file).sort(), ['clientes.csv', 'maquinaria-y-flota.csv', 'obras-y-proyectos.md', 'productos-y-tarifas.docx']);
  assert.deepEqual(q.files_left_out.map((x) => x.file).sort(), ['correo-obra-ribera.txt', 'texto-5-correo-espanol.txt']);
  assert.equal(q.files_left_out.find((x) => x.file === 'correo-obra-ribera.txt').why, 'looks_like_an_email');
  assert.deepEqual(q.files.find((x) => x.file === 'maquinaria-y-flota.csv').columns_used, ['codigo', 'mote', 'obra_actual']);
  // The assistant gets counts and column names, never a term.
  const dicho = JSON.stringify(q);
  for (const t of ['Albarelo', 'Tortuga', 'Halcón', 'Delta', 'GT-40', 'Pepa']) assert.ok(!dicho.includes(t), `a term reached the assistant: ${t}`);
  // A Gateway with no review (0.1.13): names of two or more words go after the yes; one-word names are NOT sent (said), and the
  // tables of the documents are not read here (the document goes to the Gateway, whose names wait in the panel).
  assert.equal(q.reviewed_name_by_name_in_the_panel, false); assert.ok(q.one_word_names_not_sent >= 1, JSON.stringify(q));
  assert.equal(q.documents, 1); assert.ok(!q.files.find((x) => x.file === 'productos-y-tarifas.docx').names, 'no table read here without a review');
  const si = JSON.parse((await H.ejecutar('import_custom_terms', { path: carpeta, confirmation_code: q.confirmation_code }, ctx)).content[0].text);
  assert.equal(si.ok, true, JSON.stringify(si)); assert.equal(si.documents_sent, 1);
  // (0.2.9, H2) …and NOTHING is activated from the chat: the panel opens at Customise, where the person pastes the list.
  assert.equal(S.guardados.length, antes, 'an older Gateway activates nothing from the chat'); assert.equal(si.sent, 0); assert.ok(si.not_activated >= 8, JSON.stringify(si));
  assert.match(si.tell_the_person, /no he activado ninguno/);
  S.guardados.length = antes;
  // A Gateway with a review (0.1.14, `proponer`): EVERYTHING waits in the panel, nothing is activated; the docx table is read here.
  S.proponer = true; S.propuestos = []; S.rutas.length = 0;
  const q2 = JSON.parse((await H.ejecutar('import_custom_terms', { path: carpeta }, ctx)).content[0].text);
  assert.equal(q2.reviewed_name_by_name_in_the_panel, true); assert.ok(!q2.one_word_names_not_sent);
  assert.deepEqual(q2.files.find((x) => x.file === 'productos-y-tarifas.docx').columns_used, ['Producto']);
  for (const t of ['Hormigón', 'Termoblock', 'Irene', 'Lucía']) assert.ok(!JSON.stringify(q2).includes(t), `a term reached the assistant: ${t}`);
  const si2 = JSON.parse((await H.ejecutar('import_custom_terms', { path: carpeta, confirmation_code: q2.confirmation_code }, ctx)).content[0].text);
  assert.equal(si2.ok, true, JSON.stringify(si2)); assert.equal(S.guardados.length, antes, 'nothing activated: it all waits for review');
  assert.ok(!S.rutas.includes('/api/personalizar/guardar'));
  const prop = S.propuestos.map((x) => x.t);
  for (const t of ['Pepa', 'GT-40', 'EX-27', 'La Tortuga', 'Hormigón Vallecem H-30', 'Panel Termoblock 80', 'Mantenimiento Oro', 'Kit Fachada Naranjo']) assert.ok(prop.includes(t), `missing in the review: ${t}`);
  for (const t of prop) assert.ok(!/^(codigo|mote|producto|descripción|precio)$|Irene|Lucía|€/i.test(t), `rubbish proposed: ${t}`);
  assert.equal(si2.sent_for_review, prop.length); assert.match(si2.tell_the_person, /Nombres esperando en tu panel: \d+\./);
  S.proponer = false; S.propuestos = [];
  S.guardados.length = antes;
  fs.rmSync(casa, { recursive: true, force: true });
});

test('promesa 5: with one name, no «1 nombres / 1 names» in any language (the count goes after the noun, or «one name»)', async () => {
  const T = (await import('../src/textos.mjs'));
  const L = T.IDIOMAS;
  const plural = /\b1 (names|nombres|Namen|noms|nomi|nomes)\b/;
  for (const l of L) for (const k of ['vt_resumen', 'im_revisar', 'im_docs_hallados', 'im_sueltas', 'im_un_nombre']) {
    const x = T.texto({ NONIMO_LANG: l }, k, { n: 1, s: 1, l: 1 });
    assert.ok(x && !plural.test(x) && !/\{/.test(x), `${l}.${k}: ${x}`);
  }
});

test('D32 custom_terms: counts only (never a name); NOTHING removed from the chat — the panel opens at Customise and says if it opened; pause said honestly', async () => {
  const { h, c } = await conectado();
  S.guardados.push({ t: 'Grupo Albarelo', k: 'empresa' }, { t: 'codigo', k: 'empresa' }, { t: 'GT-40', k: 'empresa?' }, { t: 'Un saludo,', k: 'empresa' }, { t: 'Irene Sanchís', k: 'persona' }, { t: 'Oracle', k: 'empresa' });
  const s = await c.llamar('custom_terms', {});
  assert.equal(s.learned, 6); assert.deepEqual(s.by_kind, { company: 4, person: 1, doubtful: 1 }); assert.equal(s.suspicious, 2, JSON.stringify(s));
  assert.deepEqual(s.suspicious_why, { common_or_technical_word: 1, prose: 1 }, 'a brand (Oracle) is a client\'s name, never suspicious');
  assert.match(s.tell_the_person, /learned: 6\..*: 2\./, 'no «1 names»: the number goes after the noun');
  for (const t of ['Albarelo', 'codigo', 'GT-40', 'saludo', 'Irene', 'Oracle']) assert.ok(!JSON.stringify(s).includes(t), `a name reached the assistant: ${t}`);
  // remove: not even the suspicious ones go from the chat (a planted instruction could lower the protection); no `names` to guess with.
  S.proponer = true;
  const r = await c.llamar('custom_terms', { action: 'remove', which: 'suspicious' });
  assert.equal(r.removed, 0, JSON.stringify(r)); assert.equal(S.guardados.length, 6, 'nothing removed from the chat'); assert.equal(r.suspicious, 2);
  assert.equal(r.panel_opened, true); assert.match(r.tell_the_person, /Saved terms.*opened it/);
  assert.equal(fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8').trim().split('\n').at(-1), `${ENTRADA}&ver=customize`, 'opened at Customise');
  assert.equal((await c.llamar('custom_terms', { action: 'remove', names: 'gt-40' })).error, 'unknown_argument', 'names= is gone');
  for (const t of ['Albarelo', 'codigo', 'GT-40', 'saludo', 'Irene', 'Oracle']) assert.ok(!JSON.stringify(r).includes(t), `a name reached the assistant: ${t}`);
  S.proponer = false;
  const p = await c.llamar('custom_terms', { action: 'pause' }); assert.equal(p.status, 'not_available');
  S.guardados.length = 0; c.p.kill(); nadaSecreto(c);
});
