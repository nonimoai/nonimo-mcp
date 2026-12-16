// 0.2.7 · decisión 27 (13-dic-2026) · Conectar con UN clic en «Tu Gateway», sin código de 6 letras. Contra un Worker y un Gateway FALSOS
// en 127.0.0.1. Lo que se comprueba: el camino nuevo entero (sin código → espera sola, la frase en cada vuelta → clic → claves → la clave
// en la MISMA tarjeta, sin abrir el panel → prueba → solo entonces «cambia la app» → el final con la oferta en llano); el Worker viejo
// (campo_desconocido → el código de siempre); gateway_no_listo; rechazado; caducado; el panel solo como en 0.2.6 cuando la tarjeta no
// pide la clave; la ruta MCP (link_account / install_keys); y que nada diga «te he abierto una página» ni enseñe un código.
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
const DISP = 'd'.repeat(64);
const TESTIGO = `ag.NLG-${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}.1765000000000.1c.${'e'.repeat(32)}`;   // (ensayo en los gemelos) el testigo de un clic lleva `c` tras la marca de prueba
const SECRETOS = [ACCESO, PANEL, OPENAI, DISP, TESTIGO];
const BIN = fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url));
let servidor, host;
const G = {};
// modo: 'nuevo' (Worker con decisión 27), 'viejo' (producción 38c8e6e60: 400 campo_desconocido), 'nuevo_con_codigo' (trae un código: se ignora).
// recogerFalla: un código HTTP (500, 400…) para recoger; despacio: 429 `despacio` en iniciar (un número = su `intervalo`, null = sin él).
const reiniciar = () => Object.assign(G, { modo: 'nuevo', noListo: false, estado: 'pendiente', respaldoTras: 2, recogidas: 0, pegarClave: true, caduca: 60 * 60000, recogerFalla: 0, recogerCuelga: false, despacio: undefined, motivo429: undefined, recortadas: [], despacioViejo: undefined, rechazaClave: false, caido: false, pruebas: 0, aplicando: false,
  recibido: [], iniciar: [], vistas: false, claveOpenai: false, nApps: 0, appKeys: new Set() });
reiniciar();

before(async () => {
  servidor = http.createServer((q, r) => {
    let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
      const c = b ? JSON.parse(b) : null;
      G.recibido.push({ url: q.url, cuerpo: c });
      const j = (code, o) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
      if (q.url === '/health') return G.noListo ? j(503, { status: 'starting' }) : j(200, { status: 'ok' });
      if (q.url === '/v1/gwagente') {
        if (c.accion === 'iniciar') {
          G.iniciar.push(c);
          if ('sin_codigo' in c && c.sin_codigo !== true) return j(400, { ok: false, error: 'campo_invalido' });
          if (!('sin_codigo' in c) && G.despacioViejo !== undefined) return j(429, { ok: false, error: 'despacio', reintentar: true, ...(G.despacioViejo ? { intervalo: G.despacioViejo } : {}) });
          if (G.modo === 'viejo') return 'sin_codigo' in c ? j(400, { ok: false, error: 'campo_desconocido' }) : j(200, { ok: true, dispositivo: DISP, codigo: 'KVNCXW', caduca_ms: Date.now() + 900000, intervalo: 5 });
          if (!c.sin_codigo) return j(200, { ok: true, dispositivo: DISP, codigo: 'KVNCXW', caduca_ms: Date.now() + 900000, intervalo: 5 });
          if (G.noListo) return j(409, { ok: false, error: 'gateway_no_listo' });
          if (G.despacio !== undefined) return j(429, { ok: false, error: G.motivo429 ?? 'despacio', reintentar: true, ...(G.despacio ? { intervalo: G.despacio } : {}) });
          G.recogidas = 0;
          return j(200, { ok: true, dispositivo: DISP, caduca_ms: Date.now() + G.caduca, intervalo: 5, sin_codigo: true, respaldo_ms: Date.now() + 120000, lengua: G.lengua ?? 'es',
            ...(G.modo === 'nuevo_con_codigo' ? { codigo: 'ZQXWVY' } : {}) });
        }
        if (c.accion === 'recoger') {
          G.recogidas += 1;
          if (G.recogerCuelga) return undefined;   // a network that hangs: no answer at all
          if (G.recogerFalla) return j(G.recogerFalla, { ok: false, error: G.recogerFalla >= 500 ? 'interno' : 'peticion_rara' });
          if (G.estado === 'aprobado') return j(200, { ok: true, testigo_agente: TESTIGO, caduca_ms: Date.now() + 45 * 86400000, confirmado_en_la_pagina: true, operacion: 'conectar', ...(G.pegarClave !== undefined ? { pegar_clave: G.pegarClave } : {}) });
          if (G.estado === 'rechazado') return j(403, { ok: false, error: 'rechazado' });
          if (G.estado === 'caducado') return j(410, { ok: false, error: 'caducado' });
          return j(409, { ok: false, error: 'pendiente', ...(G.recogidas >= G.respaldoTras ? { correo_respaldo: true } : {}) });
        }
        if (c.accion === 'avance') return G.aplicando && ['clave_mal', 'sin_clave'].includes(c.motivo) ? j(200, { ok: true, aplicando: true, reintentar_s: 20 }) : j(200, { ok: true });
        if (c.testigo_agente !== TESTIGO) return j(403, { ok: false, error: 'enlace_caducado' });
        if (['gestionar', 'pagar', 'pedir_baja', 'invitar'].includes(c.accion)) { G.recortadas.push(c.accion); return j(403, { ok: false, error: 'necesita_correo_del_titular' }); }
        if (c.accion === 'entrada_panel') return j(200, { ok: true, url: `http://${host}/#entrada=${'E'.repeat(32)}` });
        if (c.accion === 'estado') return j(200, { ok: true, estado: 'en_uso', url_base: `http://${host}/v1` });
        if (c.accion === 'claves') { if (G.vistas) return j(409, { ok: false, error: 'claves_ya_vistas' }); G.vistas = true; return j(200, { ok: true, clave_de_acceso: ACCESO, clave_del_panel: PANEL, url_base: `http://${host}/v1` }); }
        if (c.accion === 'claves_guardadas') return j(200, { ok: true });
        return j(400, { ok: false, error: 'accion_desconocida' });
      }
      if (q.url.startsWith('/api/')) {
        if (q.headers.authorization !== `Bearer ${PANEL}`) return j(401, { error: 'not_signed_in' });
        if (q.url === '/api/licencia') return j(200, { plan_id: 'pro', estado: 'valid', dias_restantes: 9 });
        if (q.url === '/api/personas') return j(200, { tope: 15, personas: [] });
        if (q.url === '/api/personas/alta') return j(200, { ok: true, codigo: 'NGP-PRUEBA-0001' });
        if (q.url === '/api/ajustes') return j(200, { version_gateway: '0.1.13', proveedor: { openai: 'api.openai.com', anthropic: 'api.anthropic.com', clave_openai: G.claveOpenai, clave_anthropic: false } });
        if (q.url === '/api/aplicaciones' && c?.accion === 'crear') { G.nApps += 1; const clave = `nmo_${String(G.nApps).padStart(40, '0')}`; G.appKeys.add(clave); return j(200, { ok: true, id: `app_${String(G.nApps).padStart(8, '0')}`, nombre: c.nombre, fin: clave.slice(-4), clave }); }
        if (q.url === '/api/aplicaciones') return j(200, { aplicaciones: [] });
        if (q.url === '/api/clave-proveedor') { G.claveOpenai = c.clave === OPENAI; return j(200, { ok: true }); }
        if (q.url.startsWith('/api/salud')) return j(200, { proveedores: { openai: { estado: 'ok' } } });
        return j(404, { error: 'not_found' });
      }
      if (q.url === '/v1/chat/completions') {
        const quien = String(q.headers.authorization ?? '').replace(/^Bearer /, '');
        if (quien !== ACCESO && !G.appKeys.has(quien)) return j(401, { error: { type: 'nonimo_unauthorized' } });
        G.pruebas += 1;
        if (G.caido) return j(502, { error: { type: 'provider_down' } });
        if (!G.claveOpenai || G.rechazaClave) return j(401, { error: { type: 'nonimo_provider_rejected_key' } });
        r.writeHead(200, { 'content-type': 'application/json', 'x-nonimo-tapados': '3', 'x-nonimo-devueltos': '3' });
        return r.end(JSON.stringify({ choices: [{ message: { content: 'Lucía Fernández Ortega lucia.fernandez.ortega@example.com ES9121000418450200051332' } }] }));
      }
      return j(404, {});
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  host = `127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

function proyecto({ conClave = false } = {}) {
  const h = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-unclic-')));
  const d = path.join(h, 'mi-app'); fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'app.py'), 'from openai import OpenAI\nclient = OpenAI()\n');
  if (conClave) fs.writeFileSync(path.join(d, '.env'), `OPENAI_API_KEY=${OPENAI}\n`);
  return { h, d };
}
/** The assistant-detection variables of the machine running the tests must not leak in (this suite runs inside assistants too). */
const SIN_ASISTENTE = Object.fromEntries(['AI_AGENT', 'CLAUDECODE', 'CLAUDE_CODE', 'ANTIGRAVITY_AGENT', 'GEMINI_CLI', 'CODEX_SANDBOX', 'CODEX_CI', 'CODEX_THREAD_ID',
  'COPILOT_MODEL', 'COPILOT_ALLOW_ALL', 'COPILOT_GITHUB_TOKEN', 'CURSOR_AGENT', 'CURSOR_TRACE_ID', 'CURSOR_EXTENSION_HOST_ROLE'].map((k) => [k, '']));
function correr(sub, args, { h, cwd, extra = {} }) {
  const env = { ...process.env, ...SIN_ASISTENTE, NONIMO_LANG: 'es', NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_CONFIG_DIR: path.join(h, 'conf'), NONIMO_LINK_WAIT_MS: '150',
    NODE_TEST_CONTEXT: '1', NONIMO_TEST_DIALOG: '', NONIMO_TEST_CONFIRM: '', NONIMO_TEST_OPEN: 'yes', NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_PROJECT_DIR: '', NONIMO_REGION: '', OPENAI_API_KEY: '',
    NONIMO_POLL_MS: '40', NONIMO_PICKUP_MS: '20', LANG: 'es_ES.UTF-8', LC_ALL: '', LC_MESSAGES: '', ...extra };
  return new Promise((ok) => {
    const p = spawn(process.execPath, [BIN, sub, ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = ''; p.stdout.on('data', (x) => (salida += x)); p.stderr.on('data', (x) => (salida += x));
    p.on('close', (codigo) => ok({ codigo, salida }));
  });
}
const conectar = (args, o) => correr('conectar', ['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'es', ...args], o);
const abiertos = (h) => { try { return fs.readFileSync(path.join(h, 'conf', 'opened.log'), 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
const sinSecretos = (t) => { for (const s of SECRETOS) assert.ok(!t.includes(s), `printed a secret: ${s.slice(0, 12)}`); assert.doesNotMatch(t, /nmo_[0-9a-f]{40}|#entrada=/); };
/** Never a code, never «I opened a page» (in any language), never an rm -rf, in the no-code way. */
export function sinCodigoNiPagina(t) {
  const mal = [];
  if (/KVNCXW|ZQXWVY|Code: |Código de seguridad|code_to_show_the_person/.test(t)) mal.push('a code');
  if (/(he abierto|te abrí|I have opened|I opened|ich habe .*geöffnet|j’ai ouvert|ti ho aperto|abri o|abri seu) (una |la |tu |a |the |your )?(página|pestaña|page|tab|Seite|pagina|página)/i.test(t)) mal.push('an opened page');
  if (/rm -rf/.test(t)) mal.push('rm -rf');
  return mal;
}
const NO_ABRIO = 'No browser tab was opened. Do NOT say you opened any page.';

test('0.2.7 el camino nuevo entero: sin código, espera sola con la frase en cada vuelta, clic, la clave en la tarjeta (sin panel), prueba, «cambia la app», final con la oferta', { timeout: 90000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  const app = fs.readFileSync(path.join(d, 'app.py'), 'utf8');
  // 1 · La primera vuelta vuelve en seguida (salida 2) con la frase para la persona; nada escrito ni abierto.
  const a = await conectar(['--asistente', 'antigravity'], { h, cwd: d });
  assert.equal(a.codigo, 2, a.salida);
  assert.equal(G.iniciar.length, 1); assert.equal(G.iniciar[0].sin_codigo, true, 'pide sin código (el booleano true)'); assert.equal(G.iniciar[0].cliente, 'antigravity');
  assert.ok(a.salida.includes('Vuelve a la pestaña «Tu Gateway» de Nonimo, donde copiaste esto, y haz clic en «Sí, conectar». Si la cerraste, en unos minutos te llegará un correo de Nonimo con un botón para abrirla. En cuanto hagas clic, sigo yo solo.'), a.salida);
  assert.ok(a.salida.includes(NO_ABRIO));
  assert.match(a.salida, /Run exactly the same command again right away.*Do not ask the person anything/);
  assert.doesNotMatch(a.salida, /--esperar 540/, 'la orden larga solo se ofrece a Claude Code (revisión M1)');
  assert.deepEqual(sinCodigoNiPagina(a.salida), []);
  assert.deepEqual(abiertos(h), [], 'no abre nada para enlazar');
  assert.ok(!fs.existsSync(path.join(d, '.env')), 'nada escrito antes del clic');
  // 2 · Vueltas de espera: recoger (para enterarse del clic y de `correo_respaldo`; el correo lo manda la cola del Worker, H3), y la MISMA frase otra vez en cada vuelta.
  const b = await conectar([], { h, cwd: d });
  assert.equal(b.codigo, 2, b.salida); assert.ok(b.salida.includes('en unos minutos te llegará un correo de Nonimo'), 'todavía no se habla del correo como si estuviera');
  assert.ok(b.salida.includes(NO_ABRIO)); assert.doesNotMatch(b.salida, /--esperar 540/, 'la oferta de la orden larga, solo la primera vez');
  const c = await conectar([], { h, cwd: d });
  assert.equal(c.codigo, 2, c.salida);
  // (ensayo) El correo de respaldo de un clic tiene OTRO asunto, pendiente de revisión nativa: nunca se cita literal en el camino sin código.
  assert.ok(c.salida.includes('Si la cerraste, abre el correo de Nonimo sobre tu asistente y haz clic en su botón.'), `correo_respaldo:true → el correo ya está: ${c.salida}`);
  assert.doesNotMatch(c.salida, /Conecta tu asistente de IA a tu Gateway|Tu asistente quiere conectarse/, 'sin el asunto literal');
  assert.equal(G.iniciar.length, 1, 'una sola petición en todas las vueltas');
  assert.ok(G.recogidas >= 2, 'sigue llamando a recoger');
  for (const x of [b, c]) assert.deepEqual(sinCodigoNiPagina(x.salida), []);
  // 3 · El clic («Sí, conectar»), la tarjeta pide la clave: claves al proyecto, y la espera de la clave EN LA TARJETA, sin abrir el panel.
  G.estado = 'aprobado';
  const e = await conectar([], { h, cwd: d });
  assert.equal(e.codigo, 2, e.salida);
  assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY=nmo_/);
  assert.ok(e.salida.includes('Ahora pega tu clave de OpenAI en la tarjeta de Nonimo, en la misma pestaña donde hiciste clic en «Sí, conectar» (nunca en este chat). Si aún no tienes una, créala aquí:'), e.salida);
  assert.ok(e.salida.includes('  • OpenAI: https://platform.openai.com/api-keys'));
  assert.ok(e.salida.includes('En cuanto la guardes, la pruebo y sigo yo solo.'));
  assert.match(e.salida, /Only if the person prefers their dashboard: npx -y @nonimo\/mcp@[0-9.]+ tool open_panel/);
  assert.deepEqual(abiertos(h), [], 'la tarjeta pide la clave: el panel NO se abre');
  assert.ok(!G.recibido.some((x) => x.cuerpo?.accion === 'entrada_panel'));
  assert.ok(G.recibido.some((x) => x.cuerpo?.accion === 'avance' && x.cuerpo.motivo === 'sin_clave' && x.cuerpo.espera === true));
  assert.doesNotMatch(e.salida, /Now change the app/, 'nunca la app antes de la clave (8-dic, 401)');
  // 4 · Sigue sin la clave: la frase entera otra vez (Antigravity borra lo anterior).
  const f = await conectar([], { h, cwd: d });
  assert.equal(f.codigo, 2, f.salida); assert.ok(f.salida.includes('Ahora pega tu clave de OpenAI en la tarjeta de Nonimo'));
  assert.deepEqual(abiertos(h), []);
  // 5 · La persona la pega en la tarjeta MIENTRAS espera: sigue sola, prueba, y solo entonces «cambia la app».
  setTimeout(() => { G.claveOpenai = true; }, 300);
  const g = await correr('conectar', ['--esperar', '5', '--idioma', 'es'], { h, cwd: d });
  assert.equal(g.codigo, 0, g.salida);
  const iPrueba = g.salida.indexOf('✓ Prueba a través del Gateway'); const iApp = g.salida.indexOf('Now change the app');
  assert.ok(iPrueba >= 0 && iApp > iPrueba, g.salida);
  assert.equal(fs.readFileSync(path.join(d, 'app.py'), 'utf8'), app, 'la orden nunca toca la app');
  // 6 · El final: la pregunta llana con la oferta, y cómo actuar si dice que sí.
  const t = await correr('conectar', ['--terminar', '--idioma', 'es'], { h, cwd: d });
  assert.equal(t.codigo, 0, t.salida);
  assert.match(t.salida, /¿Quieres que también tape los nombres propios de tu empresa \(clientes, proyectos, productos\) y te instale la extensión de Nonimo en el navegador\? Dime «sí» y me pongo\./);
  assert.match(t.salida, /If they answer yes to its question: .*tool import_custom_terms .*tool install_extension/);
  // (cuarta revisión M-2) Enlazado con un clic: la opción del equipo no promete lo que no se puede; dice quién invita.
  assert.ok(t.salida.includes('3. Invitar a tu equipo a la extensión.'), t.salida);   // (EXTENSION-CLIENTE-NUEVO-14DIC) con un clic también se invita: mensajes para reenviar
  for (const x of [a, b, c, e, f, g, t]) { sinSecretos(x.salida); assert.doesNotMatch(x.salida, /rm -rf/); }
  if (process.env.NONIMO_VER_SALIDA) for (const [n, x] of Object.entries({ a, b, c, e, f, g, t })) console.log(`\n===== ${n} (salida ${x.codigo}) =====\n${x.salida}`);
});

test('0.2.7 la tarjeta NO pide la clave (pegar_clave:false) o un Worker que no lo dice: el panel se abre, como en 0.2.6', { timeout: 60000 }, async () => {
  for (const pk of [false, undefined]) {
    reiniciar(); G.pegarClave = pk;
    const { h, d } = proyecto();
    assert.equal((await conectar([], { h, cwd: d })).codigo, 2);
    G.estado = 'aprobado';
    const e = await conectar([], { h, cwd: d });
    assert.equal(e.codigo, 2, e.salida);
    assert.equal(abiertos(h).length, 1, `pegar_clave ${pk}: el panel con sesión`); assert.match(abiertos(h)[0], /#entrada=/);
    assert.match(e.salida, /He abierto tu panel de Nonimo en el navegador/);
    assert.doesNotMatch(e.salida, /tarjeta de Nonimo/);
  }
});

test('0.2.7 con la clave en el proyecto: el clic y todo sigue solo (install_keys la pasa al Gateway), sin panel', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto({ conClave: true });
  const a = await conectar([], { h, cwd: d });
  assert.equal(a.codigo, 2); assert.equal(G.iniciar[0].clave_en_proyecto, true);
  G.estado = 'aprobado';
  const b = await conectar([], { h, cwd: d });
  assert.equal(b.codigo, 0, b.salida); assert.ok(G.claveOpenai); assert.match(b.salida, /Now change the app/); assert.deepEqual(abiertos(h), []);
});

test('0.2.7 Worker viejo (400 campo_desconocido): la misma petición sin sin_codigo y el código de 6 letras, todo como 0.2.6', { timeout: 60000 }, async () => {
  reiniciar(); G.modo = 'viejo';
  const { h, d } = proyecto({ conClave: true });
  const a = await conectar([], { h, cwd: d });
  assert.equal(a.codigo, 2, a.salida);
  assert.deepEqual(G.iniciar.map((x) => x.sin_codigo ?? null), [true, null], 'primero con sin_codigo, luego sin él');
  assert.match(a.salida, /Code: KVNCXW/); assert.match(a.salida, /Código de seguridad: KVNCXW/);
  assert.ok(a.salida.includes(NO_ABRIO), 'también en el camino viejo: no se abrió ninguna página');
  G.estado = 'aprobado';
  const b = await conectar([], { h, cwd: d });
  assert.equal(b.codigo, 0, b.salida); assert.equal(G.iniciar.length, 2);
});

test('0.2.7 un Worker nuevo que aún manda un código: se ignora y nunca se enseña', { timeout: 30000 }, async () => {
  reiniciar(); G.modo = 'nuevo_con_codigo';
  const { h, d } = proyecto();
  const a = await conectar(['--json'], { h, cwd: d });
  assert.equal(a.codigo, 2);
  assert.deepEqual(sinCodigoNiPagina(a.salida), []);
  const j = JSON.parse(a.salida.trim().split('\n').at(-1));
  assert.equal(j.no_code, true); assert.equal(j.code_to_show_the_person, undefined);
});

test('0.2.7 caduca_ms del Worker (60 min), con techo de 60 min; el camino viejo sigue en 15', { timeout: 30000 }, async () => {
  for (const [min, esperado] of [[60, 60], [45, 45], [300, 60]]) {
    reiniciar(); G.caduca = min * 60000;
    const { h, d } = proyecto();
    const j = JSON.parse((await conectar(['--json'], { h, cwd: d })).salida.trim().split('\n').at(-1));
    assert.ok(Math.abs(j.expires_in_minutes - esperado) <= 1, `${min} → ${j.expires_in_minutes}`);
  }
  reiniciar(); G.modo = 'viejo';
  const { h, d } = proyecto();
  const j = JSON.parse((await conectar(['--json'], { h, cwd: d })).salida.trim().split('\n').at(-1));
  assert.ok(j.expires_in_minutes <= 15, `camino viejo: ${j.expires_in_minutes}`);
});

test('0.2.7 gateway_no_listo: «se está preparando», espera sola sin gastar inicios mientras /health no responde; listo → la petición sin código', { timeout: 60000 }, async () => {
  reiniciar(); G.noListo = true;
  const { h, d } = proyecto();
  const extra = { NONIMO_TEST_MINUTE_MS: '150' };
  const a = await conectar([], { h, cwd: d, extra });
  assert.equal(a.codigo, 2, a.salida);
  assert.ok(a.salida.includes('Tu Gateway todavía se está preparando. Nonimo te mandará un correo cuando esté listo; mientras tanto, sigo esperando yo solo.'));
  assert.ok(a.salida.includes(NO_ABRIO)); assert.deepEqual(sinCodigoNiPagina(a.salida), []);
  const b = await conectar([], { h, cwd: d, extra });
  assert.equal(b.codigo, 2); assert.equal(G.iniciar.length, 1, 'no pide otra vez al Worker mientras no haya pasado el tiempo');
  await new Promise((ok) => setTimeout(ok, 400));
  const c = await conectar([], { h, cwd: d, extra });
  assert.equal(c.codigo, 2); assert.equal(G.iniciar.length, 1, '/health no responde: sigue sin gastar inicios');
  G.noListo = false;
  const e = await conectar([], { h, cwd: d, extra });
  assert.equal(e.codigo, 2, e.salida); assert.equal(G.iniciar.length, 2, 'listo → la petición');
  assert.ok(e.salida.includes('haz clic en «Sí, conectar»'), e.salida);
  // Tope: 30 «minutos» sin estar listo → salida 3, «dímelo cuando llegue el correo».
  reiniciar(); G.noListo = true;
  const p = proyecto();
  const x = { NONIMO_TEST_MINUTE_MS: '20' };
  await conectar([], { ...p, extra: x });
  await new Promise((ok) => setTimeout(ok, 700));
  const t = await conectar([], { ...p, extra: x });
  assert.equal(t.codigo, 3, t.salida);
  assert.ok(t.salida.includes('Tu Gateway sigue preparándose, así que dejo de esperar por ahora.'));
  assert.match(t.salida, /Do NOT run this command again on your own/);
});

test('0.2.7 «No he sido yo» → nada escrito, salida 1 con el siguiente paso en llano; caducada → salida 3 y la siguiente vez pide otra sola', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  await conectar([], { h, cwd: d });
  G.estado = 'rechazado';
  const r = await conectar([], { h, cwd: d });
  assert.equal(r.codigo, 1, r.salida);
  assert.ok(r.salida.includes('Has dicho que no en la página de Nonimo, así que no se ha conectado nada. Si fue un error, dímelo y lo pido otra vez.'), r.salida);
  assert.ok(!fs.existsSync(path.join(d, '.env')));
  reiniciar();
  const p = proyecto();
  await conectar([], p.h ? { h: p.h, cwd: p.d } : p);
  G.estado = 'caducado';
  const c = await conectar([], { h: p.h, cwd: p.d });
  assert.equal(c.codigo, 3, c.salida);
  assert.ok(c.salida.includes('La solicitud para conectar caducó sin que nadie hiciera clic en «Sí, conectar». No ha cambiado nada. Cuando quieras, dímelo y pido otra.'), c.salida);
  G.estado = 'pendiente';
  const n = await conectar([], { h: p.h, cwd: p.d });
  assert.equal(n.codigo, 2); assert.equal(G.iniciar.length, 2, 'al relanzar, una petición nueva sola');
  for (const x of [r, c, n]) assert.deepEqual(sinCodigoNiPagina(x.salida), []);
});

test('0.2.7 ruta MCP: link_account sin código (la frase, «no se abrió nada»), clic → enlazado; install_keys sin la clave → la tarjeta, sin panel', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  const tool = (n, a) => correr('tool', [n, JSON.stringify(a)], { h, cwd: d });
  const l1 = JSON.parse((await tool('link_account', { gateway: `http://${host}`, provider: 'openai', variable: 'OPENAI_API_KEY' })).salida);
  assert.equal(l1.status, 'confirm_on_the_nonimo_page'); assert.equal(l1.no_code, true); assert.equal(l1.code_to_show_the_person, undefined); assert.equal(l1.page_opened, false);
  assert.match(l1.tell_the_person, /^Vuelve a la pestaña «Tu Gateway» de Nonimo/);
  assert.match(l1.next, /did not open any page: never say you opened anything/); assert.match(l1.next, /again after every call/);
  assert.deepEqual(sinCodigoNiPagina(JSON.stringify(l1)), []);
  G.estado = 'aprobado';
  const l2 = JSON.parse((await tool('link_account', { gateway: `http://${host}`, provider: 'openai', variable: 'OPENAI_API_KEY' })).salida);
  assert.equal(l2.linked, true, JSON.stringify(l2));
  const k = JSON.parse((await tool('install_keys', { provider: 'openai', variable: 'OPENAI_API_KEY' })).salida);
  assert.equal(k.ok, true, JSON.stringify(k)); assert.equal(k.in_the_nonimo_card, true); assert.equal(k.panel_opened, false);
  assert.match(k.tell_the_person, /^Ahora pega tu clave de OpenAI en la tarjeta de Nonimo/);
  assert.match(k.next, /Only if the person prefers their dashboard: open_panel/);
  assert.equal(G.iniciar.length, 1, 'install_keys no pregunta otra vez'); assert.deepEqual(abiertos(h), []);
  // (revisión M3) 30 minutos sin la clave: «la tarjeta» en la frase de status, con el proveedor; sin proveedor, la frase general (_gen).
  const fm = path.join(h, 'conf', 'provider-key-wait-mcp.json');
  const vieja = (prov) => { const m = JSON.parse(fs.readFileSync(fm, 'utf8')); for (const x of Object.values(m)) Object.assign(x, { prov, desde: Date.now() - 31 * 60000, agotada: undefined }); fs.writeFileSync(fm, JSON.stringify(m)); };
  vieja('openai');
  const s1 = JSON.parse((await tool('status', {})).salida);
  assert.equal(s1.provider_key_wait_timed_out, true, JSON.stringify(s1));
  assert.match(s1.tell_the_person, /^Han pasado 30 minutos y tu clave de OpenAI aún no está en tu Gateway.*tarjeta de Nonimo/);
  vieja('');
  const s2 = JSON.parse((await tool('status', {})).salida);
  assert.match(String(s2.tell_the_person), /^Han pasado 30 minutos y la clave de tu proveedor de IA aún no está en tu Gateway.*tarjeta de Nonimo/, JSON.stringify(s2));
  assert.doesNotMatch(String(s2.tell_the_person), /\{prov\}|undefined|null/);
});

test('0.2.7 (H5) el asistente sale de las variables de su terminal si no hay --asistente; --asistente manda', { timeout: 60000 }, async () => {
  const { asistenteDelEntorno } = await import('../src/confirmar.mjs');
  for (const [e, n] of [[{ GEMINI_CLI: '1' }, 'gemini-cli'], [{ CURSOR_AGENT: '1' }, 'cursor'], [{ CURSOR_TRACE_ID: 'x', CLAUDECODE: '1' }, 'claude-code'], [{ CODEX_SANDBOX: 'seatbelt' }, 'codex'],
    [{ ANTIGRAVITY_AGENT: '1' }, 'antigravity'], [{ AI_AGENT: 'claude-code_2-1-345_agent' }, 'claude-code'], [{ AI_AGENT: 'github-copilot-cli' }, 'github-copilot'], [{ COPILOT_MODEL: 'x' }, 'github-copilot'], [{}, null]]) {
    assert.equal(asistenteDelEntorno(e), n, JSON.stringify(e));
  }
  reiniciar();
  const p = proyecto();
  await conectar([], { h: p.h, cwd: p.d, extra: { GEMINI_CLI: '1' } });
  assert.equal(G.iniciar[0].cliente, 'gemini-cli');
  reiniciar();
  const q = proyecto();
  await conectar(['--asistente', 'vibe'], { h: q.h, cwd: q.d, extra: { GEMINI_CLI: '1' } });
  assert.equal(G.iniciar[0].cliente, 'mistral-vibe');
});

test('0.2.7 frases nuevas: en los 8 idiomas, traducidas, sin rayas largas, sin «pulsa» en es, sin código y sin «te he abierto»', async () => {
  const { IDIOMAS, catalogo } = await import('../src/textos.mjs');
  const nuevas = Object.keys(catalogo('en')).filter((k) => /^(un|uk)_/.test(k));
  assert.equal(nuevas.length, 17, nuevas.join(','));   // (ensayo) un_correo_sin se fue: sin código, el correo nunca se cita por su asunto
  for (const l of IDIOMAS) for (const k of nuevas) {
    const t = catalogo(l)[k];
    assert.ok(typeof t === 'string' && t.length > 20, `${l}.${k}`);
    if (l !== 'en') assert.notEqual(t, catalogo('en')[k], `${l}.${k} traducida`);
    assert.doesNotMatch(t, /[—–]/, `${l}.${k}: sin rayas largas`);
    assert.deepEqual(sinCodigoNiPagina(t), [], `${l}.${k}`);
  }
  for (const k of ['un_dos', 'un_correo']) for (const l of IDIOMAS) assert.match(catalogo(l)[k], /\{pagina\}.*\{boton\}/, `${l}.${k}: el nombre REAL de la página y del botón`);
  for (const l of IDIOMAS) assert.doesNotMatch(catalogo(l).un_correo, /\{asunto\}/, `${l}: sin código, el correo de respaldo no se cita por su asunto (tiene otro y puede cambiar)`);
  // Planted reds: the checker catches a code, an opened page, an rm -rf.
  for (const malo of ['Código de seguridad: KVNCXW.', 'Te he abierto una página de Nonimo.', 'I have opened the page for you.', 'rm -rf ~/.config/nonimo']) assert.ok(sinCodigoNiPagina(malo).length > 0, malo);
});

// ───────── Revisión independiente de la rama 0.2.7 ─────────
const ultimaJson = (x) => JSON.parse(x.salida.trim().split('\n').at(-1));

test('revisión B1: un recoger que falla (500, sin red) NO borra la petición viva ni enseña «Code:»; un 4xx raro la deja, con no_code y salida 2 (M-a)', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  assert.equal((await conectar([], { h, cwd: d })).codigo, 2);
  G.recogerFalla = 500;
  const a = await conectar([], { h, cwd: d });
  assert.equal(a.codigo, 2, a.salida);
  assert.ok(a.salida.includes('haz clic en «Sí, conectar»'), 'la misma frase: sigue esperando el clic');
  assert.deepEqual(sinCodigoNiPagina(a.salida), []); assert.doesNotMatch(a.salida, /undefined/);
  const b = await conectar(['--json'], { h, cwd: d });
  assert.equal(b.codigo, 2, b.salida); assert.equal(ultimaJson(b).no_code, true);
  assert.equal(G.iniciar.length, 1, 'ni iniciar nuevo, ni tarjeta nueva, ni correo nuevo');
  // Se arregla el Worker y la persona hace clic: la MISMA petición sigue.
  G.recogerFalla = 0; G.estado = 'aprobado';
  const c = await conectar([], { h, cwd: d });
  assert.equal(c.codigo, 2, c.salida); assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY=nmo_/); assert.equal(G.iniciar.length, 1);
  // Sin red (código 0): tampoco es una respuesta. Un puerto cerrado como API de la petición guardada.
  reiniciar();
  const q = proyecto();
  assert.equal((await conectar([], { h: q.h, cwd: q.d })).codigo, 2);
  const nombre = path.join(q.h, 'conf', 'pending-confirmations.json');
  const pend = JSON.parse(fs.readFileSync(nombre, 'utf8'));
  for (const x of Object.values(pend)) x.api = 'http://127.0.0.1:9';
  fs.writeFileSync(nombre, JSON.stringify(pend));
  const sinRed = await conectar([], { h: q.h, cwd: q.d });
  assert.equal(sinRed.codigo, 2, sinRed.salida); assert.deepEqual(sinCodigoNiPagina(sinRed.salida), []); assert.equal(G.iniciar.length, 1);
  // Un 4xx que no es ninguno de los conocidos: se deja ESA petición, como error propio (salida 1), nunca por el camino del código.
  reiniciar();
  const r = proyecto();
  assert.equal((await conectar([], { h: r.h, cwd: r.d })).codigo, 2);
  G.recogerFalla = 400;
  const e = await conectar([], { h: r.h, cwd: r.d });
  // (segunda revisión M-a) Para la persona sigue siendo la espera («vuelvo a pedirlo yo solo»): salida 2 y relanzar en silencio.
  assert.equal(e.codigo, 2, e.salida);
  assert.match(e.salida, /Run exactly the same command again right away/); assert.doesNotMatch(e.salida, /✗|link_account:/);
  assert.ok(e.salida.includes(NO_ABRIO));
  assert.deepEqual(sinCodigoNiPagina(e.salida), []); assert.doesNotMatch(e.salida, /undefined/);
  assert.ok(e.salida.includes('No he podido comprobar si hiciste clic.'), e.salida);
  G.recogerFalla = 0;
  const n = await conectar([], { h: r.h, cwd: r.d });
  assert.equal(n.codigo, 2); assert.equal(G.iniciar.length, 2, 'la vez siguiente, una petición nueva');
});

test('revisión B1: «Code:» solo con un código de 6 letras de verdad (el camino viejo sigue igual)', { timeout: 30000 }, async () => {
  const fuente = fs.readFileSync(fileURLToPath(new URL('../src/conectar.mjs', import.meta.url)), 'utf8');
  for (const linea of fuente.split('\n').filter((x) => x.includes('`Code: ${'))) {
    const i = fuente.indexOf(linea); const antes = fuente.slice(Math.max(0, i - 600), i);
    assert.match(antes + linea, /\/\^\[A-Z\]\{6\}\$\/\.test\(/, `«Code:» sin comprobar el código: ${linea.trim().slice(0, 80)}`);
  }
});

test('revisión I1: la petición sin código caduca de verdad (sin 410 anticipado): salida 3 sin volver a preguntar; la siguiente, una nueva', { timeout: 60000 }, async () => {
  reiniciar(); G.caduca = 1200;
  const { h, d } = proyecto();
  assert.equal((await conectar([], { h, cwd: d })).codigo, 2);
  await new Promise((ok) => setTimeout(ok, 1500));
  const n0 = G.recibido.length;
  const c = await conectar([], { h, cwd: d });
  assert.equal(c.codigo, 3, c.salida);
  assert.ok(c.salida.includes('La solicitud para conectar caducó sin que nadie hiciera clic en «Sí, conectar».'), c.salida);
  assert.match(c.salida, /Do NOT run this command again on your own/);
  assert.equal(G.iniciar.length, 1, 'caducada: ninguna petición nueva en silencio');
  assert.equal(G.recibido.slice(n0).filter((x) => x.cuerpo?.accion === 'recoger').length, 1, 'un único recoger, el último (M-d)');
  assert.deepEqual(sinCodigoNiPagina(c.salida), []);
  G.caduca = 60 * 60000;
  const n = await conectar([], { h, cwd: d });
  assert.equal(n.codigo, 2, n.salida); assert.equal(G.iniciar.length, 2, 'cuando la persona dice que sí, una nueva');
  // Caduca MIENTRAS espera dentro de una vuelta: también salida 3.
  reiniciar(); G.caduca = 600;
  const q = proyecto();
  assert.equal((await conectar([], { h: q.h, cwd: q.d })).codigo, 2);
  const w = await correr('conectar', ['--gateway', `http://${host}`, '--esperar', '3', '--idioma', 'es'], { h: q.h, cwd: q.d });
  assert.equal(w.codigo, 3, w.salida); assert.equal(G.iniciar.length, 1);
});

test('revisión I2: 429 `despacio` con `intervalo` al iniciar → espera en silencio (salida 2) y vuelve a pedir pasado el intervalo; sin `intervalo`, «una hora»', { timeout: 60000 }, async () => {
  reiniciar(); G.despacio = 2;   // segundos, siempre
  const { h, d } = proyecto();
  const a = await conectar([], { h, cwd: d });
  assert.equal(a.codigo, 2, a.salida);
  assert.ok(a.salida.includes('Nonimo me pide esperar un momento antes de mandar una nueva solicitud.'), a.salida);
  assert.ok(a.salida.includes(NO_ABRIO)); assert.match(a.salida, /Run exactly the same command again right away/);
  assert.doesNotMatch(a.salida, /una hora/); assert.deepEqual(sinCodigoNiPagina(a.salida), []);
  G.despacio = undefined;
  const b = await conectar([], { h, cwd: d });
  assert.equal(b.codigo, 2, b.salida); assert.equal(G.iniciar.length, 1, 'dentro del intervalo no vuelve a preguntar');
  await new Promise((ok) => setTimeout(ok, 2100));
  const c = await conectar([], { h, cwd: d });
  assert.equal(c.codigo, 2, c.salida); assert.equal(G.iniciar.length, 2, 'pasado el intervalo, la petición');
  assert.ok(c.salida.includes('haz clic en «Sí, conectar»'), c.salida);
  // Sin intervalo: el tope de la hora, como siempre.
  reiniciar(); G.despacio = null;
  const q = proyecto();
  const t = await conectar([], { h: q.h, cwd: q.d });
  assert.equal(t.codigo, 1, t.salida); assert.match(t.salida, /Prueba dentro de una hora/);
});

test('corrección del contrato: `intervalo` siempre en segundos (1500 no son 1,5 s), hasta 60 min; más de 5 min → salida 3 con los minutos (I-C); `tope` con intervalo se espera en silencio, sin él «una hora»', { timeout: 60000 }, async () => {
  reiniciar(); G.despacio = 1500;   // 1500 s = 25 minutos, nunca 1,5 s
  const p = proyecto();
  const l1 = await conectar([], { h: p.h, cwd: p.d });
  assert.equal(l1.codigo, 3, l1.salida);
  assert.ok(l1.salida.includes('Nonimo me pide esperar unos 25 minutos antes de volver a pedirlo. Cuando pasen, dímelo y sigo.'), l1.salida);
  assert.match(l1.salida, /Do NOT run this command again on your own/); assert.doesNotMatch(l1.salida, /again right away/);
  assert.deepEqual(sinCodigoNiPagina(l1.salida), []);
  G.despacio = undefined;
  await new Promise((ok) => setTimeout(ok, 1700));
  const l2 = await conectar(['--json'], { h: p.h, cwd: p.d });
  assert.equal(l2.codigo, 3, l2.salida); assert.equal(ultimaJson(l2).retry_in_minutes, 25);
  assert.equal(G.iniciar.length, 1, 'antes de tiempo, ni pregunta: no adivina milisegundos por el tamaño');
  // (cuarta revisión M-1) Queda un minuto: en singular.
  const fp = path.join(p.h, 'conf', 'pending-confirmations.json');
  const pend = JSON.parse(fs.readFileSync(fp, 'utf8')); for (const x of Object.values(pend)) x.reintentar = Date.now() + 40000; fs.writeFileSync(fp, JSON.stringify(pend));
  const l3 = await conectar([], { h: p.h, cwd: p.d });
  assert.equal(l3.codigo, 3, l3.salida); assert.ok(l3.salida.includes('Nonimo me pide esperar un minuto antes de volver a pedirlo. Cuando pase, dímelo y sigo.'), l3.salida);
  const { catalogo, IDIOMAS } = await import('../src/textos.mjs');
  for (const l of IDIOMAS) { assert.ok(catalogo(l).un_despacio_largo.includes('{minutos}'), l); assert.ok(!catalogo(l).un_despacio_largo_1.includes('{minutos}'), l); }
  const { msDelIntervalo } = await import('../src/confirmar.mjs');
  assert.deepEqual([5, 30, 0.2, 1500, 5000, 0, -3, 'x', undefined].map(msDelIntervalo), [5000, 30000, 1000, 1500000, 3600000, 0, 0, 0, 0]);
  // 5 minutos justos: todavía la espera callada.
  reiniciar(); G.despacio = 300;
  const p5 = proyecto();
  const c5 = await conectar([], { h: p5.h, cwd: p5.d });
  assert.equal(c5.codigo, 2, c5.salida); assert.ok(c5.salida.includes('Nonimo me pide esperar un momento'));
  // Un Worker que aún diga `tope` en el camino sin código: con intervalo, la misma espera callada; sin él, la frase de la hora.
  reiniciar(); G.despacio = 1; G.motivo429 = 'tope';
  const q = proyecto();
  const a = await conectar([], { h: q.h, cwd: q.d });
  assert.equal(a.codigo, 2, a.salida); assert.ok(a.salida.includes('Nonimo me pide esperar un momento'), a.salida); assert.doesNotMatch(a.salida, /una hora/);
  reiniciar(); G.despacio = null; G.motivo429 = 'tope';
  const r = proyecto();
  const b = await conectar([], { h: r.h, cwd: r.d });
  assert.equal(b.codigo, 1, b.salida); assert.match(b.salida, /Prueba dentro de una hora/);
});

test('segunda revisión M-d: caducada en el reloj de aquí pero el Worker ya tiene el clic → sigue (un reloj adelantado no pierde el clic)', { timeout: 60000 }, async () => {
  reiniciar(); G.caduca = 800;
  const { h, d } = proyecto();
  assert.equal((await conectar([], { h, cwd: d })).codigo, 2);
  await new Promise((ok) => setTimeout(ok, 1000));
  G.estado = 'aprobado';
  const a = await conectar([], { h, cwd: d });
  assert.equal(a.codigo, 2, a.salida);
  assert.doesNotMatch(a.salida, /caducó/);
  assert.match(fs.readFileSync(path.join(d, '.env'), 'utf8'), /NONIMO_GATEWAY_KEY=nmo_/, 'enlazado con el último recoger');
  assert.ok(a.salida.includes('Ahora pega tu clave de OpenAI en la tarjeta de Nonimo'), a.salida);
  assert.equal(G.iniciar.length, 1);
});

test('segunda revisión M-c: un recoger colgado no alarga la vuelta (tiempo corto), y la petición sigue viva', { timeout: 30000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  assert.equal((await conectar([], { h, cwd: d })).codigo, 2);
  G.recogerCuelga = true;
  const t0 = Date.now();
  const a = await conectar([], { h, cwd: d, extra: { NONIMO_TEST_PICKUP_S: '1' } });
  assert.equal(a.codigo, 2, a.salida); assert.ok(Date.now() - t0 < 6000, `tardó ${Date.now() - t0} ms`);
  assert.deepEqual(sinCodigoNiPagina(a.salida), []);
  G.recogerCuelga = false; G.estado = 'aprobado';
  assert.equal((await conectar([], { h, cwd: d })).codigo, 2); assert.equal(G.iniciar.length, 1, 'la misma petición');
  const fuente = fs.readFileSync(fileURLToPath(new URL('../src/confirmar.mjs', import.meta.url)), 'utf8');
  assert.match(fuente, /accion: 'recoger'[^\n]*\n[^\n]*: 10 \}\);/, 'el recoger de la espera lleva 10 s de tope');
});

test('revisión M1: --esperar 540 solo se ofrece a Claude Code; M7: «1 second», en singular', { timeout: 30000 }, async () => {
  reiniciar();
  const p = proyecto();
  const a = await conectar([], { h: p.h, cwd: p.d, extra: { CLAUDECODE: '1' } });
  assert.equal(a.codigo, 2); assert.match(a.salida, /--esperar 540/);
  reiniciar();
  for (const extra of [{ CURSOR_AGENT: '1' }, { GEMINI_CLI: '1' }, {}]) {
    const q = proyecto();
    const b = await conectar([], { h: q.h, cwd: q.d, extra });
    assert.equal(b.codigo, 2); assert.doesNotMatch(b.salida, /--esperar 540/, JSON.stringify(extra));
  }
  reiniciar();
  const r = proyecto();
  await conectar([], { h: r.h, cwd: r.d });
  const c = await correr('conectar', ['--gateway', `http://${host}`, '--esperar', '1', '--idioma', 'es'], { h: r.h, cwd: r.d });
  assert.match(c.salida, /each run waits up to 1 second by itself/); assert.doesNotMatch(c.salida, /1 seconds/);
});

test('revisión M2: la tarjeta pide la clave solo si lo dijo el dispositivo aprobado el ÚLTIMO para ese Gateway', async () => {
  const { apuntarAprobada, tarjetaPideLaClave } = await import('../src/confirmar.mjs');
  const env = { NONIMO_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-m2-')) };
  const d1 = '1'.repeat(64); const d2 = '2'.repeat(64);
  assert.equal(tarjetaPideLaClave(env, 'gwuno01'), false);
  apuntarAprobada(env, 'gwuno01', 'conectar', null, d1, null, { sinCodigo: true, pegarClave: true });
  assert.equal(tarjetaPideLaClave(env, 'gwuno01'), true);
  await new Promise((ok) => setTimeout(ok, 5));
  apuntarAprobada(env, 'gwuno01', 'conectar', null, d2, null, { sinCodigo: true, pegarClave: false });
  assert.equal(tarjetaPideLaClave(env, 'gwuno01'), false, 'el último dispositivo no la pide: el panel, aunque otro anterior sí');
  apuntarAprobada(env, 'gwdos02', 'conectar', null, d1, null, { sinCodigo: true, pegarClave: true });
  assert.equal(tarjetaPideLaClave(env, 'gwuno01'), false, 'otro Gateway no cuenta');
  assert.equal(tarjetaPideLaClave(env, 'gwdos02'), true);
});

test('revisión M7: la petición pendiente es de ESA carpeta y ese asistente: otra carpeta u otro asistente es otra tarjeta; volver (o relanzar sin --asistente) la reutiliza', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  const d2 = path.join(h, 'otra-app'); fs.mkdirSync(d2); fs.writeFileSync(path.join(d2, 'app.py'), 'from openai import OpenAI\n');
  const ag = ['--asistente', 'antigravity'];
  assert.equal((await conectar(ag, { h, cwd: d })).codigo, 2);
  assert.equal((await conectar(ag, { h, cwd: d2 })).codigo, 2);
  assert.equal(G.iniciar.length, 2, 'otra carpeta, otra petición');
  assert.deepEqual(G.iniciar.map((x) => x.carpeta), ['mi-app', 'otra-app']);
  assert.equal((await conectar(ag, { h, cwd: d })).codigo, 2);
  assert.equal(G.iniciar.length, 2, 'la primera carpeta sigue con su petición');
  assert.equal((await conectar([], { h, cwd: d })).codigo, 2);
  assert.equal(G.iniciar.length, 2, 'relanzada sin --asistente: la misma petición (ni tarjeta ni correo nuevos)');
  // (segunda revisión I1′) Un asistente solo detectado por las variables (CLAUDECODE=1) no cuenta como «nombrado»: la misma petición.
  assert.equal((await conectar([], { h, cwd: d, extra: { CLAUDECODE: '1' } })).codigo, 2);
  assert.equal(G.iniciar.length, 2, 'sin --asistente pero con CLAUDECODE=1: la misma petición');
  assert.equal((await conectar(['--asistente', 'cursor'], { h, cwd: d })).codigo, 2);
  assert.equal(G.iniciar.length, 3, 'otro asistente, otra petición'); assert.equal(G.iniciar[2].cliente, 'cursor');
  // Por la ruta MCP (link_account), igual: otra carpeta, otra petición.
  reiniciar();
  const q = proyecto();
  const q2 = path.join(q.h, 'otra-app'); fs.mkdirSync(q2);
  const tool = (cwd) => correr('tool', ['link_account', JSON.stringify({ gateway: `http://${host}`, provider: 'openai' })], { h: q.h, cwd });
  await tool(q.d); await tool(q.d);
  assert.equal(G.iniciar.length, 1);
  await tool(q2);
  assert.equal(G.iniciar.length, 2, 'link_account desde otra carpeta: su propia petición');
});

test('corrección del contrato: testigo recortado → 403 necesita_correo_del_titular en pagar, gestionar, invitar y pedir_baja: en llano, sin reintentar', { timeout: 60000 }, async () => {
  // Las cuatro acciones, en los 8 idiomas: su propia frase, con el nombre real de «Tu Gateway», y el error claro para el asistente.
  const { errorDeCuenta } = await import('../src/mas.mjs');
  const { IDIOMAS, catalogo } = await import('../src/textos.mjs');
  const h = { mal: (ctx, error, mas) => ({ error, ...mas }) };
  const r = { codigo: 403, json: { ok: false, error: 'necesita_correo_del_titular' } };
  const frases = new Set();
  for (const accion of ['pagar', 'gestionar', 'invitar', 'pedir_baja']) {
    for (const l of IDIOMAS) {
      const ll = l === 'es-vos' ? 'es-AR' : l;   // es-vos se elige por la región (es-AR, es-UY)
      const x = errorDeCuenta({ env: { NONIMO_LANG: ll }, idioma: ll }, h, null, r, accion);
      assert.equal(x.error, 'needs_account_holder_email'); assert.equal(x.retry, false); assert.equal(x.nothing_changed, true);
      assert.match(x.next, /Do not retry/);
      assert.ok(typeof x.tell_the_person === 'string' && x.tell_the_person.length > 60 && !/\{|\}/.test(x.tell_the_person), `${l}.${accion}: ${x.tell_the_person}`);
      assert.ok(catalogo(l)[`tit_${accion}`] && (l === 'en' || catalogo(l)[`tit_${accion}`] !== catalogo('en')[`tit_${accion}`]), `${l}.tit_${accion} traducida`);
      frases.add(x.tell_the_person);
    }
  }
  assert.equal(frases.size, 32, 'una frase por acción y por idioma');
  const es = (a) => errorDeCuenta({ env: { NONIMO_LANG: 'es' }, idioma: 'es' }, h, null, r, a);
  assert.equal(es('pagar').tell_the_person, 'Por seguridad, el pago solo lo puede hacer el titular de la cuenta, no yo. Si eres tú, entra en «Gestionar o cancelar la suscripción», al pie de la web de Nonimo, y te llegará un enlace a tu correo; si no, pídeselo al titular. Si eres el titular, también puedo hacerlo desde aquí: vuelvo a conectarme con un código de 6 letras que confirmas en la página de Nonimo, y después lo hago.');
  assert.equal(es('invitar').tell_the_person, 'Invitar a tu equipo no se puede con esta conexión rápida, por seguridad. No he enviado ninguna invitación.');
  assert.match(es('invitar').next, /Only if the person then asks to invite their team anyway, offer the classic link .*link_account with classic "true".*Never offer it on your own/);
  // (0.2.9, promesa 2) Paying offers the way that works from here: the classic link with a code, only if the person says they are the holder.
  assert.match(es('pagar').next, /no email was sent/); assert.match(es('pagar').next, /Only if the person then says they are the account holder.*link_account with classic "true"/);
  assert.doesNotMatch(es('invitar').tell_the_person, /código de 6 letras/, 'inviting keeps its own rule: the code only if the person asks');
  // «Tu Gateway» no tiene pagar, gestionar, invitar ni baja (respuestas del Worker): ninguna frase lo nombra, ni dice que ya se mandó un correo.
  const { NOMBRES_DEL_MERCADO } = await import('../src/textos.mjs');
  const paginas = Object.values(NOMBRES_DEL_MERCADO).map((x) => x[0]);
  for (const t of frases) { for (const n of paginas) assert.ok(!t.includes(n), `nombra «${n}»: ${t}`); }
  // El nombre del enlace del pie (nonimo-web src/textos/<idioma>.ts footer.subscription + las excepciones de index.ts), sin mercado conocido.
  const SUSCRIPCION = { en: 'Manage or cancel subscription', es: 'Gestionar o cancelar la suscripción', 'es-vos': 'Gestionar o cancelar la suscripción', de: 'Verträge hier kündigen', fr: 'Gérer ou résilier l’abonnement', it: 'Gestisci o disdici l’abbonamento', pt: 'Gerir ou cancelar a subscrição', 'pt-br': 'Gerenciar ou cancelar a assinatura' };
  for (const l of IDIOMAS) for (const a of ['tit_pagar', 'tit_gestionar', 'tit_pedir_baja']) {
    assert.ok(catalogo(l)[a].includes('{enlace}'), `${l}.${a}: {enlace}`);
    const ll = l === 'es-vos' ? 'es-AR' : l;
    assert.ok(errorDeCuenta({ env: { NONIMO_LANG: ll }, idioma: ll }, h, null, r, a.slice(4)).tell_the_person.includes(SUSCRIPCION[l]), `${l}.${a}: la página «${SUSCRIPCION[l]}»`);
  }
  for (const l of IDIOMAS) assert.ok(!Object.values(SUSCRIPCION).some((n) => catalogo(l).tit_invitar.includes(n)), `${l}.tit_invitar no manda a la página de la suscripción`);
  // De punta a punta: enlazado con UN clic, billing portal y cancel_subscription → la frase y el error, una sola llamada al Worker cada una.
  reiniciar();
  const { h: home, d } = proyecto();
  const tool = (n, a) => correr('tool', [n, JSON.stringify(a)], { h: home, cwd: d, extra: { NONIMO_TEST_CONFIRM: 'yes' } });
  await correr('tool', ['link_account', JSON.stringify({ gateway: `http://${host}`, provider: 'openai' })], { h: home, cwd: d });
  G.estado = 'aprobado';
  const l2 = JSON.parse((await correr('tool', ['link_account', JSON.stringify({ gateway: `http://${host}`, provider: 'openai' })], { h: home, cwd: d })).salida);
  assert.equal(l2.linked, true, JSON.stringify(l2));
  const p = JSON.parse((await tool('billing', { action: 'portal' })).salida);
  assert.equal(p.error, 'needs_account_holder_email', JSON.stringify(p));
  assert.match(p.tell_the_person, /^Por seguridad, la suscripción \(plan, tarjeta y facturas\) solo la puede gestionar el titular de la cuenta, no yo\. Si eres tú, entra en «Gestionar o cancelar la suscripción»/);
  const b = JSON.parse((await tool('cancel_subscription', {})).salida);
  assert.equal(b.error, 'needs_account_holder_email', JSON.stringify(b));
  assert.match(b.tell_the_person, /^Por seguridad, la baja solo la puede pedir el titular de la cuenta, no yo, así que no ha cambiado nada\./);
  assert.deepEqual(G.recortadas, [], 'enlazado sin código en este ordenador: ni se pregunta al Worker (tercera revisión I-A)');
  assert.equal(G.iniciar.length, 1, 'ningún código pedido');
  assert.deepEqual(abiertos(home), [], 'nada abierto');
});

test('respuestas del Worker: link_account classic "true" pide el enlace clásico con código (sin sin_codigo), con su propia petición; el normal no cambia', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  const tool = (a) => correr('tool', ['link_account', JSON.stringify(a)], { h, cwd: d });
  const n = JSON.parse((await tool({ gateway: `http://${host}` })).salida);
  assert.equal(n.no_code, true); assert.equal(G.iniciar[0].sin_codigo, true, 'el normal sigue sin código');
  const c = JSON.parse((await tool({ gateway: `http://${host}`, classic: 'true' })).salida);
  assert.equal(G.iniciar.length, 2, 'su propia petición, no la del clic'); assert.ok(!('sin_codigo' in G.iniciar[1]), 'el clásico, sin sin_codigo');
  assert.equal(c.code_to_show_the_person, 'KVNCXW', JSON.stringify(c)); assert.equal(c.no_code, undefined);
  const c2 = JSON.parse((await tool({ gateway: `http://${host}`, classic: 'true' })).salida);
  assert.equal(c2.code_to_show_the_person, 'KVNCXW'); assert.equal(G.iniciar.length, 2, 'la misma petición clásica al repetir');
  G.estado = 'aprobado';
  const l = JSON.parse((await tool({ gateway: `http://${host}`, classic: 'true' })).salida);
  assert.equal(l.linked, true, JSON.stringify(l));
  const mal = JSON.parse((await tool({ gateway: `http://${host}`, classic: 'yes' })).salida);
  assert.equal(mal.error, 'bad_argument_value', JSON.stringify(mal)); assert.equal(G.iniciar.length, 2, 'nada pedido');
  const { DEFS_MAS } = await import('../src/mas.mjs');
  const def = DEFS_MAS.find((x) => x.name === 'link_account');
  assert.deepEqual(def.inputSchema.properties.classic.enum, ['true']); assert.match(def.inputSchema.properties.classic.description, /Never on your own/);
});

test('respuestas del Worker: camino viejo con código, 429 despacio con intervalo → espera callada (salida 2) y reintenta; sin intervalo, «una hora»', { timeout: 60000 }, async () => {
  reiniciar(); G.modo = 'viejo'; G.despacioViejo = 1;
  const { h, d } = proyecto({ conClave: true });
  const a = await conectar([], { h, cwd: d });
  assert.equal(a.codigo, 2, a.salida);
  assert.ok(a.salida.includes('Nonimo me pide esperar un momento antes de mandar una nueva solicitud.'), a.salida);
  assert.match(a.salida, /again right away/); assert.doesNotMatch(a.salida, /una hora|Code: /);
  assert.equal(G.iniciar.length, 2, 'con sin_codigo (400) y sin él (429)');
  G.despacioViejo = undefined;
  const b = await conectar([], { h, cwd: d });
  assert.equal(b.codigo, 2, b.salida); assert.equal(G.iniciar.length, 2, 'dentro del intervalo no pregunta');
  await new Promise((ok) => setTimeout(ok, 1100));
  const c = await conectar([], { h, cwd: d });
  assert.equal(c.codigo, 2, c.salida); assert.match(c.salida, /Code: KVNCXW/, 'pasado el intervalo, el código de siempre');
  reiniciar(); G.modo = 'viejo'; G.despacioViejo = null;
  const q = proyecto({ conClave: true });
  const t = await conectar([], { h: q.h, cwd: q.d });
  assert.equal(t.codigo, 1, t.salida); assert.match(t.salida, /Prueba dentro de una hora/);
});

test('tercera revisión I-A: enlazado sin código → team invite, billing pay/portal y cancel_subscription lo dicen ANTES de pedir código o llamar; con el enlace clásico la marca se va', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  const tool = (n, a) => correr('tool', [n, JSON.stringify(a)], { h, cwd: d });
  await tool('link_account', { gateway: `http://${host}`, provider: 'openai' });
  G.estado = 'aprobado';
  assert.equal(JSON.parse((await tool('link_account', { gateway: `http://${host}`, provider: 'openai' })).salida).linked, true);
  const k = JSON.parse((await tool('install_keys', { provider: 'openai', variable: 'OPENAI_API_KEY' })).salida);
  assert.equal(k.ok, true, JSON.stringify(k));
  const dc = path.join(h, 'conf', 'accounts');
  const cuenta = JSON.parse(fs.readFileSync(path.join(dc, fs.readdirSync(dc)[0]), 'utf8'));
  assert.equal(cuenta.sin_codigo, true, 'la marca va con la cuenta (dura lo que el testigo)'); assert.equal(cuenta.mercado, 'es');
  const n0 = G.recibido.length;
  const pay = JSON.parse((await tool('billing', { action: 'pay' })).salida);
  assert.equal(pay.error, 'needs_account_holder_email', JSON.stringify(pay)); assert.match(pay.tell_the_person, /^Por seguridad, el pago solo lo puede hacer el titular/);
  const nuevas = G.recibido.slice(n0).map((x) => x.cuerpo?.accion).filter(Boolean);
  // (INVITAR-EQUIPO-15DIC) Invitar con un clic, en equipo.test.mjs. El pago no llega al Worker.
  assert.deepEqual(nuevas, [], nuevas.join(','));
  assert.equal(G.iniciar.length, 1);
  // La persona pide el camino clásico y enlaza con código: la marca desaparece y portal ya llega al Worker.
  G.estado = 'pendiente';
  await tool('link_account', { gateway: `http://${host}`, classic: 'true' });
  G.estado = 'aprobado';
  assert.equal(JSON.parse((await tool('link_account', { gateway: `http://${host}`, classic: 'true' })).salida).linked, true);
  const p2 = JSON.parse((await correr('tool', ['billing', JSON.stringify({ action: 'portal' })], { h, cwd: d })).salida);
  assert.deepEqual(G.recortadas, ['gestionar'], `con el enlace clásico pregunta al Worker (${JSON.stringify(p2)})`);
});

test('tercera revisión I-B: el nombre del enlace de la página de la suscripción, por mercado del titular (de/de-at «Verträge hier kündigen», de-ch/de-lu «Abo verwalten oder kündigen»)', async () => {
  const { enlaceDeSuscripcion } = await import('../src/textos.mjs');
  const casos = [['de', 'de', 'Verträge hier kündigen'], ['de', 'de-at', 'Verträge hier kündigen'], ['de', null, 'Verträge hier kündigen'], ['de', 'de-ch', 'Abo verwalten oder kündigen'],
    ['de', 'de-lu', 'Abo verwalten oder kündigen'], ['de', 'fr-ch', 'Verträge hier kündigen'], ['fr', 'fr-ch', 'Gérer ou résilier l’abonnement'], ['pt-br', null, 'Gerenciar ou cancelar a assinatura'],
    ['pt', 'pt', 'Gerir ou cancelar a subscrição'], ['es-vos', 'es-ar', 'Gestionar o cancelar la suscripción'], ['es', 'es-mx', 'Gestionar o cancelar la suscripción'], ['en', 'en-au', 'Manage or cancel subscription'], ['it', null, 'Gestisci o disdici l’abbonamento']];
  for (const [i, m, n] of casos) assert.equal(enlaceDeSuscripcion(i, m), n, `${i} ${m}`);
  // De la cuenta guardada: un titular de Luxemburgo, en alemán.
  const { guardarCuenta } = await import('../src/apoyo.mjs');
  const { errorDeCuenta } = await import('../src/mas.mjs');
  const env = { NONIMO_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-ib-')), NONIMO_LANG: 'de' };
  const gw = { id: 'abcdef123', base: 'https://abcdef123.gw.nonimo.ai' };
  guardarCuenta(env, gw, TESTIGO, Date.now() + 86400000, null, null, { sinCodigo: true, mercado: 'de-lu' });
  const x = errorDeCuenta({ env, idioma: 'de' }, { mal: (c, e, m) => m }, gw, { codigo: 403, json: { error: 'necesita_correo_del_titular' } }, 'pedir_baja');
  assert.match(x.tell_the_person, /„Abo verwalten oder kündigen“/, x.tell_the_person);
  guardarCuenta(env, gw, TESTIGO, Date.now() + 86400000, null, null, { sinCodigo: true, mercado: 'de' });
  const y = errorDeCuenta({ env, idioma: 'de' }, { mal: (c, e, m) => m }, gw, { codigo: 403, json: { error: 'necesita_correo_del_titular' } }, 'pedir_baja');
  assert.match(y.tell_the_person, /„Verträge hier kündigen“/, y.tell_the_person);
});

test('tercera revisión M-a: classic como booleano → el error dice exactamente cómo pasarlo; M-b: install_keys y set_provider_key con las esperas del 429', { timeout: 30000 }, async () => {
  reiniciar();
  const { h, d } = proyecto();
  const r = JSON.parse((await correr('tool', ['link_account', JSON.stringify({ gateway: `http://${host}`, classic: true })], { h, cwd: d })).salida);
  assert.equal(r.error, 'bad_argument_value'); assert.equal(r.argument, 'classic'); assert.equal(r.hint, 'Pass it as text: "classic":"true"');
  assert.equal(G.iniciar.length, 0, 'nada pedido');
  // Por MCP (sin la lectura de la terminal), la guarda de argumentos de siempre, con la misma pista.
  const { ejecutar } = await import('../src/herramientas.mjs');
  const { Secretos } = await import('../src/secretos.mjs');
  const crudo = await ejecutar('link_account', { gateway: `http://${host}`, classic: true }, { env: { NONIMO_CONFIG_DIR: path.join(h, 'conf') }, cwd: d, secretos: new Secretos(), pendientes: new Map() });
  const m = JSON.parse(crudo.content?.[0]?.text ?? JSON.stringify(crudo));
  assert.equal(m.error, 'arguments_must_be_short_strings', JSON.stringify(m)); assert.equal(m.hint, 'Pass it as text: "classic":"true"');
  const fuente = fs.readFileSync(fileURLToPath(new URL('../src/conectar.mjs', import.meta.url)), 'utf8');
  for (const t of ["let k = await llamar('install_keys', conProv);", "const p = await llamar('set_provider_key',"]) {
    const i = fuente.indexOf(t); assert.ok(i > 0, t);
    const tras = fuente.slice(i, i + 1500);
    assert.match(tras, /asking_again_soon'\) return dentroDeUnRato/, `${t}: espera callada`); assert.match(tras, /asking_again_later'\) return masTarde/, `${t}: la larga`);
    assert.ok(tras.indexOf('dentroDeUnRato') < tras.indexOf('fallo('), `${t}: antes de fallo`);
  }
});

test('cuarta revisión M-2: el mensaje final con la marca sin_codigo: la opción 3 dice quién invita; las 7 opciones, en su orden y sin nombres de herramientas', async () => {
  const { IDIOMAS_FINALES, mensajeFinal, opcionesDe } = await import('../src/final.mjs');
  const lineas = (m) => m.split('\n').filter((x) => /^[1-7]\. /.test(x));
  for (const l of IDIOMAS_FINALES) {
    const normal = lineas(mensajeFinal(l, 3)); const sc = lineas(mensajeFinal(l, 3, { sinCodigo: true }));
    assert.equal(sc.length, 7, l);
    for (const i of [0, 1, 3, 4, 5, 6]) assert.equal(sc[i], normal[i], `${l}: la opción ${i + 1} no cambia`);
    // (EXTENSION-CLIENTE-NUEVO-14DIC) Con un clic también se invita (mensajes para reenviar): la 3 ya no cambia.
    assert.equal(sc[2], normal[2], `${l}: la 3 no cambia`); assert.ok(sc[2].includes(opcionesDe(l)[2]), l);
    assert.ok(mensajeFinal(l, 3, { sinCodigo: true }).length < 1000, `${l}: corto`);
  }
  const { readFileSync } = await import('node:fs');
  const r1 = readFileSync(fileURLToPath(new URL('../src/r1.mjs', import.meta.url)), 'utf8');
  assert.match(r1, /mensajeFinal\(l, t\.covered, \{ sinCodigo \}\)/); assert.doesNotMatch(r1, /ready-to-forward/);
});

test('cuarta revisión M-3: la descripción de classic y el CHANGELOG dicen que volver a enlazar sin código cambia el testigo completo por el recortado', async () => {
  const { DEFS_MAS } = await import('../src/mas.mjs');
  assert.match(DEFS_MAS.find((x) => x.name === 'link_account').inputSchema.properties.classic.description, /Linking again later WITHOUT classic replaces this full link with the quick one, which only connects and tests/);
  assert.match(fs.readFileSync(fileURLToPath(new URL('../CHANGELOG.md', import.meta.url)), 'utf8'), /Linking again later without `classic` replaces that full agent token with the quick one again/);
});

test('0.2.7 ensayo en los gemelos: la cuenta se guarda con el testigo de un clic (`…1c.…`) y con el clásico (`…1.…`); nada más', async () => {
  const { guardarCuenta } = await import('../src/apoyo.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-testigo-'));
  const env = { NONIMO_CONFIG_DIR: dir };
  const gw = { id: 'abcdef1234', base: 'https://abcdef1234.gw.nonimo.ai' };
  const n = `NLG-${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}`;
  for (const t of [`ag.${n}.1765000000000.0c.${'e'.repeat(32)}`, `ag.${n}.1765000000000.1.${'e'.repeat(32)}`]) assert.ok(guardarCuenta(env, gw, t, Date.now() + 1000), t.slice(-40));
  for (const t of [`ag.${n}.1765000000000.0x.${'e'.repeat(32)}`, `ag.${n}.1765000000000.0cc.${'e'.repeat(32)}`, 'basura']) assert.equal(guardarCuenta(env, gw, t, Date.now() + 1000), null, t.slice(-40));
});

// ───────── Ensayo en los gemelos (Worker real, Gateway real): cada fallo con un siguiente paso en llano ─────────

const CLAVE_MALA_ES = 'OpenAI no ha aceptado la clave que había en tu proyecto, así que no he cambiado nada en tu app. Pega una clave buena en la tarjeta de Nonimo, donde hiciste clic en «Sí, conectar» (nunca en este chat); si no tienes una, créala aquí: https://platform.openai.com/api-keys. En cuanto la guardes, la pruebo y sigo yo solo.';
const fEsperas = (h) => path.join(h, 'conf', 'provider-key-wait.json');
const leerEsperasDe = (h) => { try { return JSON.parse(fs.readFileSync(fEsperas(h), 'utf8')); } catch { return {}; } };
/** Code-free link with the key in the project: the click, then the run that installs the keys and tests. */
async function hastaLaPrueba(o = {}) {
  G.estado = 'pendiente';   // a new computer: a new link (and, unless the test says so, keys not handed over yet)
  const q = proyecto({ conClave: true });
  const a = await conectar([], { h: q.h, cwd: q.d, ...o });
  assert.equal(a.codigo, 2, a.salida);
  G.estado = 'aprobado';
  return { ...q, b: await conectar([], { h: q.h, cwd: q.d, ...o }) };
}

test('ensayo 1: clave mala en el proyecto → la app sin tocar, avance clave_mal, la frase llana (la tarjeta), salida 2; luego prueba cada pocos segundos y sigue sola', { timeout: 60000 }, async () => {
  reiniciar(); G.rechazaClave = true;
  const { h, d, b } = await hastaLaPrueba();
  const app = fs.readFileSync(path.join(d, 'app.py'), 'utf8');
  assert.equal(b.codigo, 2, b.salida);
  assert.ok(b.salida.includes(CLAVE_MALA_ES), b.salida);
  assert.ok(b.salida.includes(NO_ABRIO)); assert.match(b.salida, /Do NOT change the app/); assert.match(b.salida, /run this same command again right away/);
  assert.doesNotMatch(b.salida, /Now change the app|test_failed|The provider rejected/);
  assert.deepEqual(abiertos(h), [], 'con la tarjeta no se abre nada');
  assert.ok(G.recibido.some((x) => x.cuerpo?.accion === 'avance' && x.cuerpo?.motivo === 'clave_mal'), 'la página sabe que la clave no vale (pide otra en la tarjeta)');
  assert.ok(Object.keys(leerEsperasDe(h)).some((k) => k.endsWith('|mala')));
  sinSecretos(b.salida); assert.deepEqual(sinCodigoNiPagina(b.salida), []);
  // Otra vuelta, la clave sigue mala: prueba varias veces dentro de su plazo y vuelve con la MISMA frase.
  const n0 = G.pruebas;
  const c = await conectar(['--esperar', '1'], { h, cwd: d });
  assert.equal(c.codigo, 2, c.salida); assert.ok(c.salida.includes(CLAVE_MALA_ES), c.salida);
  assert.ok(G.pruebas - n0 >= 3, `prueba otra vez mientras espera (${G.pruebas - n0})`);
  // La persona guarda una buena en la tarjeta: la siguiente vuelta lo ve, lo dice y sigue como siempre.
  G.rechazaClave = false;
  const e = await conectar([], { h, cwd: d });
  assert.equal(e.codigo, 0, e.salida);
  assert.ok(e.salida.includes('✓ OpenAI ha aceptado la clave nueva.'), e.salida);
  assert.ok(e.salida.indexOf('✓ Prueba a través del Gateway') < e.salida.indexOf('Now change the app'), 'la prueba antes que la app');
  assert.ok(!Object.keys(leerEsperasDe(h)).some((k) => k.endsWith('|mala')), 'la espera se borra');
  assert.equal(fs.readFileSync(path.join(d, 'app.py'), 'utf8'), app, 'el comando nunca toca la app');
});

test('ensayo 1: dentro de la vuelta, la clave buena llega mientras espera → sigue en la misma vuelta; a los 30 minutos, salida 3 y no insiste', { timeout: 60000 }, async () => {
  reiniciar(); G.rechazaClave = true;
  const { h, d } = await hastaLaPrueba();
  setTimeout(() => { G.rechazaClave = false; }, 300);
  const c = await conectar(['--esperar', '3'], { h, cwd: d });
  assert.equal(c.codigo, 0, c.salida); assert.match(c.salida, /✓ OpenAI ha aceptado la clave nueva\.[\s\S]*Now change the app/);
  // Otra vez mala y el tope pasado: salida 3, la frase del tope y no relanzar solo.
  G.rechazaClave = true; G.vistas = false;
  const q = await hastaLaPrueba();
  const w = leerEsperasDe(q.h); const k = Object.keys(w).find((x) => x.endsWith('|mala'));
  w[k].desde = Date.now() - 31 * 60000; fs.writeFileSync(fEsperas(q.h), JSON.stringify(w));
  const t = await conectar([], { h: q.h, cwd: q.d });
  assert.equal(t.codigo, 3, t.salida);
  assert.ok(t.salida.includes('Han pasado 30 minutos y OpenAI sigue sin aceptar la clave de tu Gateway, así que he dejado de esperar; tu app sigue sin cambios.'), t.salida);
  assert.match(t.salida, /Do NOT run this command again on your own/); assert.doesNotMatch(t.salida, /Now change the app/);
  const n0 = G.pruebas;
  const t2 = await conectar(['--esperar', '1'], { h: q.h, cwd: q.d });
  assert.equal(t2.codigo, 3, t2.salida); assert.ok(G.pruebas - n0 <= 2, 'tras el tope, una prueba (y la de comprobar el acceso), sin bucle');
  G.rechazaClave = false;
  assert.equal((await conectar([], { h: q.h, cwd: q.d })).codigo, 0);
});

test('ensayo 1: sin pegar_clave, el panel como plan B; proveedor caído → su frase y salida 3, sin reintentar; la ruta MCP con la frase llana', { timeout: 60000 }, async () => {
  reiniciar(); G.rechazaClave = true; G.pegarClave = false;
  const { h, d, b } = await hastaLaPrueba();
  assert.equal(b.codigo, 2, b.salida);
  assert.equal(abiertos(h).length, 1, 'el panel, ya con la sesión iniciada');
  assert.ok(b.salida.includes('He abierto tu panel de Nonimo en el navegador'), b.salida);
  assert.ok(b.salida.includes('OpenAI no ha aceptado la clave que había en tu proyecto, así que no he cambiado nada en tu app. Guarda una clave buena de OpenAI en tu panel de Nonimo (nunca en este chat); si no tienes una, créala aquí: https://platform.openai.com/api-keys.'), b.salida);
  // Proveedor caído: una frase, nada de esperas ni bucles.
  G.rechazaClave = false; G.caido = true;
  const n0 = G.pruebas;
  const c = await conectar(['--esperar', '1'], { h, cwd: d });
  assert.equal(c.codigo, 3, c.salida);
  assert.ok(c.salida.includes('OpenAI no responde ahora mismo, así que no he cambiado nada en tu app.'), c.salida);
  assert.match(c.salida, /Do NOT run this command again on your own/); assert.ok(G.pruebas - n0 <= 2, 'sin reintentar a lo loco');
  G.caido = false;
  // Por MCP: test con la clave mala trae la frase llana y qué hacer (probar cada ~15 s, 30 minutos), nunca solo el código.
  G.rechazaClave = true; G.pegarClave = true; G.vistas = false;
  const m = await hastaLaPrueba();
  const r = JSON.parse((await correr('tool', ['test', JSON.stringify({ provider: 'openai' })], { h: m.h, cwd: m.d })).salida);
  assert.equal(r.error, 'test_failed'); assert.equal(r.app_changed, false);
  assert.equal(r.tell_the_person, 'OpenAI no ha aceptado la clave guardada en tu Gateway, así que no he cambiado nada en tu app. Pega una clave buena en la tarjeta de Nonimo, donde hiciste clic en «Sí, conectar» (nunca en este chat); si no tienes una, créala aquí: https://platform.openai.com/api-keys. En cuanto la guardes, la pruebo y sigo yo solo.');
  assert.match(r.next, /every 15 seconds or so, for up to 30 minutes/); assert.match(r.next, /Do NOT change the app/);
  G.rechazaClave = false; G.caido = true;
  const r2 = JSON.parse((await correr('tool', ['test', JSON.stringify({ provider: 'openai' })], { h: m.h, cwd: m.d })).salida);
  assert.match(r2.tell_the_person, /^OpenAI no responde ahora mismo/); assert.match(r2.next, /Do not call test again on your own/);
  const { motivoDelFallo } = await import('../src/herramientas.mjs');
  assert.deepEqual(['nonimo_provider_rejected_key', 'authentication_error', 'provider_key', 'provider_down', 'overloaded_error', 'nonimo_provider_unavailable', 'model'].map(motivoDelFallo),
    ['clave_mal', 'clave_mal', 'sin_clave', 'proveedor_caido', 'proveedor_caido', 'proveedor_caido', 'otro']);
});

test('ensayo 2: claves ya entregadas (otro equipo) → frase llana con el botón REAL de «Tu Gateway», save_keys o regenerar, salida 3; nada de rm -rf', { timeout: 60000 }, async () => {
  reiniciar(); G.vistas = true;
  const { h, d, b } = await hastaLaPrueba();
  assert.equal(b.codigo, 3, b.salida);
  assert.ok(b.salida.includes('Las claves de tu Gateway ya se entregaron (en otro equipo o para otra conexión), así que Nonimo no puede volver a mostrarlas aquí. Donde ya está conectado, todo sigue funcionando.'), b.salida);
  assert.ok(b.salida.includes('el titular de la cuenta puede hacer clic en «Generar claves nuevas» en «Tu Gateway»'), b.salida);
  assert.match(b.salida, /las de antes dejan de funcionar en unos minutos, también donde ya estaba conectado/);
  assert.match(b.salida, /tool save_keys '\{"keys_file":"<its path>"\}', then run this same command again/);
  assert.doesNotMatch(b.salida, /rm -rf|Nonimo shows the keys once/); sinSecretos(b.salida);
  const k = JSON.parse((await correr('tool', ['install_keys', '{}'], { h, cwd: d })).salida);
  assert.equal(k.error, 'keys_already_shown_once'); assert.match(k.tell_the_person, /«Generar claves nuevas» en «Tu Gateway»/); assert.match(k.next, /save_keys/);
  const { IDIOMAS, catalogo, BOTON_REGENERAR, NOMBRES_DEL_MERCADO, nombresDelMercado } = await import('../src/textos.mjs');
  assert.deepEqual(Object.keys(BOTON_REGENERAR).sort(), Object.keys(NOMBRES_DEL_MERCADO).sort(), 'los 22 mercados');
  assert.equal(nombresDelMercado({}, 'de-ch').regenerar, 'Neue Schlüssel anlegen'); assert.equal(nombresDelMercado({}, 'en-ie').regenerar, 'Get new keys');
  for (const l of IDIOMAS) {
    assert.match(catalogo(l).kv_ya_vistas, /\{regenerar\}[\s\S]*\{pagina\}|\{pagina\}[\s\S]*\{regenerar\}/, `${l}: el botón y la página reales`);
    if (l !== 'en') assert.notEqual(catalogo(l).kv_ya_vistas, catalogo('en').kv_ya_vistas, `${l} traducida`);
    assert.doesNotMatch(catalogo(l).kv_ya_vistas, /[—–]|rm -rf/, l);
  }
});

test('ensayo 1: las frases de cada fallo de la prueba, en los 8 idiomas, traducidas, sin rayas largas', async () => {
  const { IDIOMAS, catalogo } = await import('../src/textos.mjs');
  for (const l of IDIOMAS) for (const c of ['cm_proyecto', 'cm_gateway', 'cm_falta', 'cm_tarjeta', 'cm_panel', 'cm_tope', 'cm_ok', 'cf_caido', 'cf_gateway', 'cf_plan', 'cf_licencia', 'cf_otro']) {
    if (l !== 'en') assert.notEqual(catalogo(l)[c], catalogo('en')[c], `${l}.${c} traducida`);
    assert.doesNotMatch(catalogo(l)[c], /[—–]|rm -rf/, `${l}.${c}`);
  }
});

test('quinta revisión M-2: una suscripción cancelada o caducada tiene su frase (reactivarla en «Tu Gateway» o el titular), no la del periodo de prueba', async () => {
  const { fraseDelFallo } = await import('../src/herramientas.mjs');
  const { IDIOMAS, catalogo, texto, nombresDelMercado } = await import('../src/textos.mjs');
  for (const r of ['nonimo_license_cancelled', 'nonimo_license_expired', 'nonimo_license_not_renewed', 'licence']) assert.equal(fraseDelFallo({ error: 'test_failed', http: 402, reason: r }), 'cf_licencia', r);
  for (const r of ['nonimo_trial_ended', 'trial_ended']) assert.equal(fraseDelFallo({ error: 'test_failed', http: 402, reason: r }), 'cf_plan', r);
  assert.equal(fraseDelFallo({ error: 'test_failed', http: 502, reason: 'provider_down' }), 'cf_caido');
  assert.equal(fraseDelFallo({ error: 'gateway_unreachable' }), 'cf_gateway');
  assert.equal(fraseDelFallo({ error: 'test_failed', http: 404, reason: 'model' }), 'cf_otro');
  assert.equal(texto({ NONIMO_LANG: 'es' }, 'cf_licencia', nombresDelMercado({}, 'es')), 'La suscripción de tu Gateway está cancelada o ha caducado, así que no he cambiado nada en tu app. Para reactivarla, entra en «Tu Gateway» (o pídeselo al titular de la cuenta) y luego dímelo y lo vuelvo a probar.');
  for (const l of IDIOMAS) {
    assert.match(catalogo(l).cf_licencia, /\{pagina\}/, l);
    assert.doesNotMatch(catalogo(l).cf_licencia, /periodo de prueba|período de prueba|\btrial\b|Testzeitraum|période d’essai|periodo di prova|período de teste|período experimental|\b(pro|business|enterprise|personal)\b/i, `${l}: ni periodo de prueba ni nombres de plan`);
  }
});

test('quinta revisión B-5: la clave buena ya pegada y todavía «aplicando» → nunca más allá del plazo de la vuelta, «sigo esperando» (salida 2), nunca «no consigo hablar con tu Gateway»', { timeout: 60000 }, async () => {
  reiniciar(); G.rechazaClave = true;
  const { h, d, b } = await hastaLaPrueba();
  assert.equal(b.codigo, 2, b.salida);
  G.aplicando = true;   // the person pasted a good key in the card: the Worker says it is on its way (reintentar_s 20)
  const t0 = Date.now();
  const c = await conectar(['--esperar', '3'], { h, cwd: d });
  const s = (Date.now() - t0) / 1000;
  assert.equal(c.codigo, 2, c.salida);
  assert.ok(s < 12, `la vuelta respeta su plazo (${s} s)`);
  assert.ok(c.salida.includes('Tu clave de OpenAI ya está guardada y tu Gateway la está terminando de aplicar, así que todavía no he cambiado nada en tu app. La vuelvo a probar yo solo en un momento; no tienes que hacer nada.'), c.salida);
  assert.match(c.salida, /run this same command again right away/);
  assert.doesNotMatch(c.salida, /no consigo hablar|Gateway no responde|gateway_unreachable|Now change the app/);
  // Por MCP, sin plazo de vuelta: un tope por llamada y el mismo estado propio.
  const r = JSON.parse((await correr('tool', ['test', JSON.stringify({ provider: 'openai' })], { h, cwd: d, extra: { NONIMO_RETRY_MS: '5' } })).salida);
  assert.equal(r.error, 'still_applying_the_provider_key', JSON.stringify(r)); assert.equal(r.app_changed, false);
  assert.match(r.tell_the_person, /^Tu clave de OpenAI ya está guardada/); assert.match(r.next, /Call this same tool again in about 20 seconds/);
  // Ya aplicada: la siguiente vuelta lo ve y sigue sola.
  G.aplicando = false; G.rechazaClave = false;
  const e = await conectar([], { h, cwd: d });
  assert.equal(e.codigo, 0, e.salida); assert.match(e.salida, /✓ OpenAI ha aceptado la clave nueva\.[\s\S]*Now change the app/);
});

test('quinta revisión M-1: en el bucle de la clave mala, el aviso a la página va una vez por vuelta (o si cambia el motivo), no en cada prueba fallida', { timeout: 60000 }, async () => {
  reiniciar(); G.rechazaClave = true;
  const { h, d, b } = await hastaLaPrueba();
  assert.equal(b.codigo, 2, b.salida);
  const avisos = () => G.recibido.filter((x) => x.cuerpo?.accion === 'avance' && x.cuerpo?.motivo === 'clave_mal').length;
  const n0 = avisos(); const p0 = G.pruebas;
  const c = await conectar(['--esperar', '1'], { h, cwd: d });
  assert.equal(c.codigo, 2, c.salida);
  assert.ok(G.pruebas - p0 >= 4, `varias pruebas en la vuelta (${G.pruebas - p0})`);
  assert.equal(avisos() - n0, 1, 'un solo aviso clave_mal en toda la vuelta');
});

// 0.2.10 · The line shown while waiting: some assistants show only the last line of a run (or the last one printed so far), so it is there
// BEFORE waiting (from the second run on) and is the LAST of every run that waits, and it always says where to click.
const ultima = (s) => s.trimEnd().split('\n').at(-1);
test('0.2.10 la línea de espera: dice dónde hacer clic, es la última de cada vuelta y sale también antes de esperar; en los 8 idiomas', { timeout: 90000 }, async () => {
  const { IDIOMAS, texto, nombresDelMercado } = await import('../src/textos.mjs');
  for (const l of IDIOMAS) {
    reiniciar(); G.lengua = l;   // the account's page is in that language: the button is named as the person sees it
    const { h, d } = proyecto();
    const args = ['--gateway', `http://${host}`, '--esperar', '0', '--idioma', l];
    const linea = texto({ NONIMO_LANG: l }, 'un_linea', nombresDelMercado({}, l));
    const a = await correr('conectar', args, { h, cwd: d });
    assert.equal(a.codigo, 2, a.salida); assert.equal(ultima(a.salida), linea, l);
    assert.ok(linea.includes(nombresDelMercado({}, l).boton) && linea.includes(nombresDelMercado({}, l).pagina), `${l}: names the button and the page`);
    const b = await correr('conectar', args, { h, cwd: d });
    assert.equal(b.codigo, 2, b.salida); assert.equal(ultima(b.salida), linea, l);
    assert.equal(b.salida.split(linea).length, 3, `${l}: before waiting and at the end`);
    assert.deepEqual(sinCodigoNiPagina(b.salida), []); sinSecretos(b.salida);
  }
  G.lengua = undefined;
});

test('0.2.10 la línea de espera de la clave: en la tarjeta, en el panel y con una clave rechazada; con el código de siempre, el código', { timeout: 90000 }, async () => {
  const { texto, nombresDelMercado } = await import('../src/textos.mjs');
  const es = { NONIMO_LANG: 'es' }; const tarjeta = texto(es, 'uk_linea', { boton: nombresDelMercado({}, 'es').boton });
  reiniciar(); G.estado = 'aprobado';
  const q = proyecto(); await conectar([], { h: q.h, cwd: q.d }); let r = await conectar([], { h: q.h, cwd: q.d });
  assert.equal(r.codigo, 2, r.salida); assert.equal(ultima(r.salida), tarjeta);
  r = await conectar([], { h: q.h, cwd: q.d }); assert.equal(r.codigo, 2, r.salida); assert.equal(ultima(r.salida), tarjeta);
  reiniciar(); G.estado = 'aprobado'; G.pegarClave = false;
  const p = proyecto(); await conectar([], { h: p.h, cwd: p.d }); r = await conectar([], { h: p.h, cwd: p.d });
  assert.equal(r.codigo, 2, r.salida); assert.match(ultima(r.salida), /OpenAI/); assert.match(ultima(r.salida), /panel/);
  reiniciar(); G.estado = 'aprobado'; G.rechazaClave = true;
  const m = proyecto({ conClave: true }); await conectar([], { h: m.h, cwd: m.d }); r = await conectar([], { h: m.h, cwd: m.d });
  assert.equal(r.codigo, 2, r.salida); assert.equal(ultima(r.salida), tarjeta); assert.match(r.salida, /Do NOT change the app/);
  reiniciar(); G.modo = 'viejo';
  const v = proyecto(); r = await conectar([], { h: v.h, cwd: v.d });
  assert.equal(r.codigo, 2, r.salida); assert.match(ultima(r.salida), /KVNCXW/);
});

test('0.2.10 la línea de espera es de ESTA carpeta y de la página del titular: otra carpeta sin petición no la ve; el botón, en la lengua de su cuenta', { timeout: 60000 }, async () => {
  reiniciar();
  const { h, d } = proyecto(); const otra = path.join(h, 'otra'); fs.mkdirSync(otra); fs.writeFileSync(path.join(otra, 'app.py'), 'from openai import OpenAI\n');
  await conectar([], { h, cwd: d });
  G.noListo = true;   // the other folder's request cannot even start: no card to click
  const b = await conectar([], { h, cwd: otra });
  assert.doesNotMatch(b.salida, /Esperando: haz clic/, b.salida);
  reiniciar(); G.estado = 'aprobado';   // the account is in Spanish; the person talks in German
  const q = proyecto(); const de = ['--gateway', `http://${host}`, '--esperar', '0', '--idioma', 'de'];
  await correr('conectar', de, { h: q.h, cwd: q.d }); const r = await correr('conectar', de, { h: q.h, cwd: q.d });
  assert.equal(r.codigo, 2, r.salida); assert.match(ultima(r.salida), /„Sí, conectar“/); assert.doesNotMatch(r.salida, /Ja, verbinden/);
});
