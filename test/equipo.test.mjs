// 0.2.10 · INVITAR-EQUIPO-15DIC · «Invite your team», end to end over stdio against a FAKE Gateway panel and a FAKE Nonimo on 127.0.0.1:
// one way, the holder's yes for THESE people, once; no code, no line and no other road, whatever goes wrong.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { gatewayDe, guardarPanel } from '../src/config.mjs';
import { guardarCuenta } from '../src/apoyo.mjs';
import { apuntarAprobada } from '../src/confirmar.mjs';
import { lenguaDeLaInvitacion } from '../src/equipo.mjs';
import { herramientas } from '../src/herramientas.mjs';

const PANEL = 'p'.repeat(30) + 'PANELX' + '2'.repeat(28), CODIGO = 'NGP-AAAA-BBBB-CCCC', OFICINA = 'NGO-AB12-CD34-EF56-GH78';
const LLAVE = `ag.NLG-aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa.${Date.now() + 40 * 86400000}.0c.${'f'.repeat(32)}`;
const LLENA = `ag.NLG-aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa.${Date.now() + 40 * 86400000}.0.${'e'.repeat(32)}`;
const N = {}, G = {};
let servidor, host, vivos = [];
const TEXTOS = { hecho_1: 'Invitación enviada a {quien}.', hecho_n: 'Invitaciones enviadas a {quien}.', quitado: 'He quitado a {quien} de tu equipo.', fallo: 'No he podido enviar la invitación a {quien}. ¿Lo intento otra vez?', puestos: 'No quedan puestos libres para {quien}.', ya: 'Ya está {quien}.', fallo_quitar: 'No hemos podido quitar a {quien}.' };
beforeEach(() => {
  Object.assign(N, { viejo: false, estado: 'pendiente', pedidas: [], mandado: [], avances: [], n: 0, tope: false, caida: false, lengua: 'es', claveVieja: false });
  Object.assign(G, { version: 14, tope: 5, gente: [{ id: 'p1', alias: 'Ana', correo: 'ana@empresa.example', estado: 'connected' }], n: 1, recibido: [], falla: {}, tarda: 0 });
});
before(async () => {
  servidor = http.createServer((q, r) => {
    let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
      const c = b ? JSON.parse(b) : null, j = (code, o) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
      if (q.url === '/v1/gwagente') {
        N.mandado.push(c);
        if (N.caida) return j(503, {});
        if (c.accion === 'iniciar') {
          const gente = c.invitados ?? c.quitar;
          if (!gente || N.viejo) return gente ? j(400, { ok: false, error: 'campo_desconocido' }) : j(200, { ok: true, dispositivo: 'c'.repeat(64), codigo: 'BCDFGH', caduca_ms: Date.now() + 900000, intervalo: 5 });
          if (c.testigo_agente !== LLAVE) return j(403, { ok: false, error: 'enlace_caducado' });
          if (N.tope) return j(429, { ok: false, error: 'tope', intervalo: 600 });
          const mal = c.invitados ? gente.filter((x) => !x.correo.endsWith('@empresa.example')) : [];
          if (mal.length) return j(422, { ok: false, error: 'invitados_no_validos', rechazados: mal.map((x) => ({ correo: x.correo, motivo: 'otro_dominio' })), dominio: 'empresa.example', lengua: 'es', texto: `No puedo invitar a ${mal[0].correo}: solo puedes invitar a correos de tu empresa (empresa.example).` });
          N.n += 1; N.pedidas.push({ gente, modo: c.invitados ? 'invitados' : 'quitar', estado: N.estado });
          return j(200, { ok: true, dispositivo: String(N.n).padStart(64, '0'), caduca_ms: Date.now() + (N.dura ?? 3600000), intervalo: 5, sin_codigo: true, equipo: 'invitar', lengua: N.lengua, texto: `Confirma que quieres invitar a ${gente.map((x) => x.nombre ?? x.correo).join(', ')}. Abre el correo de Nonimo «Confirma la invitación» y pulsa «Sí, enviar invitación».`, caducado: 'Esta confirmación ha caducado.', rechazado: 'No se ha enviado nada.' });
        }
        if (c.accion === 'recoger' && N.enMedio != null) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(N.enMedio); }
        if (c.accion === 'recoger') {
          if (/^c+$/.test(c.dispositivo)) return N.estado === 'si' ? j(200, { ok: true, confirmado_en_la_pagina: true, operacion: 'dar_acceso', ...(N.claveVieja ? { testigo_agente: LLENA, caduca_ms: Date.now() + 40 * 86400000 } : {}) }) : j(409, { ok: false, error: 'pendiente' });
          const p = N.pedidas[Number(c.dispositivo) - 1];
          if (N.estado === 'no') return j(403, { ok: false, error: 'rechazado' });
          if (N.estado === 'caducado') return j(410, { ok: false, error: 'caducado' });
          if (N.estado !== 'si') return j(409, { ok: false, error: 'pendiente' });
          if (p.usada) return j(409, { ok: false, error: 'ya_usado' });
          p.usada = true;
          return j(200, { ok: true, aprobada: true, confirmado_en_la_pagina: true, operacion: 'dar_acceso', [p.modo]: N.cambia ?? p.gente.map((x) => ({ correo: x.correo ?? null, nombre: x.nombre ?? null })), lengua: N.lengua, textos: TEXTOS });
        }
        if (c.accion === 'avance') { N.avances.push(c); return j(200, { ok: true }); }
        return j(400, { ok: false, error: 'accion_desconocida' });
      }
      if (q.url.startsWith('/api/')) {
        if (q.headers.authorization !== `Bearer ${PANEL}`) return j(401, { error: 'not_signed_in' });
        if (q.method === 'POST') G.recibido.push({ url: q.url, cuerpo: c });
        if (q.url === '/api/personas') return j(200, { tope: G.tope, personas: G.gente });
        if (q.url === '/api/personas/invitar') {
          if (G.version < 14) return j(404, { error: 'not_found' });
          if (q.method !== 'POST') { r.writeHead(405); return r.end(); }
          let p = c.id ? G.gente.find((x) => x.id === c.id) : null;
          if (!p && G.gente.length >= G.tope) return j(409, { error: 'seats_full' });
          if (G.version >= 15 && G.falla[c.correo] === 'other_domain') return j(422, { error: 'other_domain' });
          if (!p) { G.n += 1; p = { id: `p${G.n}`, alias: c.alias, estado: 'pending' }; G.gente.push(p); }
          const m = G.falla[c.correo];
          if (m) return j(200, { ok: true, id: p.id, enviado: false, motivo: m, ...(G.version === 14 ? { codigo: CODIGO } : {}) });
          Object.assign(p, { correo: c.correo, estado: 'invited' });
          return setTimeout(() => j(200, { ok: true, id: p.id, enviado: true }), G.tarda);
        }
        if (q.url === '/api/personas/baja') { if (G.bajaMal) return j(500, {}); G.gente = G.gente.filter((x) => x.id !== c.id); return j(200, { ok: true }); }
        if (q.url === '/api/personas/oficina') return j(200, c.accion === 'crear' ? { codigo: OFICINA } : { ok: true });
        return j(200, { ok: true, codigo: CODIGO });
      }
      return j(404, {});
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  host = `127.0.0.1:${servidor.address().port}`;
});
after(() => { for (const p of vivos) p.kill(); servidor.close(); });

/** A project already linked with ONE click (the trimmed key), on a computer in English, with an account in Spanish. */
function mundo({ enlazado = true, mercado = 'es', lang = 'en', extra = {} } = {}) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-eq-')), d = path.join(raiz, 'web'), conf = path.join(raiz, 'conf'); fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, '.env'), `NONIMO_GATEWAY_URL=http://${host}/v1\nNONIMO_GATEWAY_KEY=${'a'.repeat(40)}\n`); fs.writeFileSync(path.join(d, 'app.py'), 'x');
  const env = { ...process.env, NONIMO_LANG: lang, NONIMO_ALLOW_HOST: host, NONIMO_API: `http://${host}`, NONIMO_LINK_WAIT_MS: '250', NONIMO_CONFIG_DIR: conf, NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_TEST_CONFIRM: '', NONIMO_TEST_DIALOG: '', ...extra };
  const gw = gatewayDe(`http://${host}`, env); guardarPanel(env, gw, PANEL);
  const cuenta = enlazado ? guardarCuenta(env, gw, LLAVE, Date.now() + 40 * 86400000, null, null, { sinCodigo: true, mercado }) : null;
  const todo = [];
  const abrir = () => {
    const p = spawn(process.execPath, [new URL('../bin/nonimo-mcp.mjs', import.meta.url).pathname], { cwd: d, env, stdio: ['pipe', 'pipe', 'inherit'] }); vivos.push(p);
    let buf = '', id = 0; const w = new Map();
    p.stdout.on('data', (x) => { buf += x; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); todo.push(l); const m = JSON.parse(l); w.get(m.id)?.(m); } });
    const pedir = (method, params) => new Promise((ok) => { id += 1; w.set(id, ok); p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
    return { p, team: async (a) => JSON.parse((await pedir('tools/call', { name: 'team', arguments: a })).result.content[0].text) };
  };
  return { raiz, d, conf, env, gw, cuenta, todo, abrir, ...abrir() };
}
const puestos = () => G.recibido.filter((x) => ['/api/personas/alta', '/api/personas/codigo', '/api/personas/invitar'].includes(x.url));
const iniciadas = () => N.mandado.filter((x) => x.accion === 'iniciar');
const sinCodigos = (m) => { const t = m.todo.join('\n'); for (const s of [CODIGO, LLAVE, LLENA, PANEL, '0'.repeat(60)]) assert.ok(!t.includes(s), `reached the assistant: ${s}`); assert.ok(!/code_to_show|to_forward|line_to_paste/.test(t), 'a code or a line'); };
const INV = { action: 'invite', emails: 'Joaquin@Empresa.example', alias: 'Joaquín' };

test('invite: Nonimo is asked first, nothing is made before the yes; the whole sentence in every wait; then ONE invitation, and the page is told', async () => {
  const m = mundo();
  const a = await m.team(INV);
  assert.equal(a.status, 'confirm_on_the_nonimo_page'); assert.equal(a.no_code, true); assert.equal(a.waiting, false);
  assert.match(a.tell_the_person, /^Confirma que quieres invitar a Joaquín\. Abre el correo de Nonimo «Confirma la invitación» y pulsa «Sí, enviar invitación»\.$/, 'in the account\'s language on a computer in English');
  const i = iniciadas(); assert.equal(i.length, 1);
  assert.deepEqual([i[0].operacion, i[0].invitados, i[0].testigo_agente], ['dar_acceso', [{ correo: 'joaquin@empresa.example', nombre: 'Joaquín' }], LLAVE]); assert.ok(!('sin_codigo' in i[0]));
  const b = await m.team(INV), c = await m.team({ action: 'invite', emails: 'joaquin@empresa.example' });   // a call that drops the name is the same request
  for (const x of [b, c]) { assert.equal(x.tell_the_person, a.tell_the_person, 'the SAME whole sentence while it waits'); assert.equal(x.waiting_line, a.tell_the_person); assert.equal(x.waiting, true); assert.match(x.next, /WHOLE/); }
  assert.equal(iniciadas().length, 1, 'one email to the holder'); assert.equal(puestos().length, 0, 'no seat before the yes');
  N.estado = 'si';
  const r = await m.team(INV);
  assert.equal(r.ok, true, JSON.stringify(r)); assert.deepEqual(r.invited, ['joaquin@empresa.example']);
  assert.equal(r.tell_the_person, 'Invitación enviada a Joaquín (joaquin@empresa.example).');
  assert.deepEqual(puestos().map((x) => [x.url, x.cuerpo]), [['/api/personas/invitar', { correo: 'joaquin@empresa.example', idioma: 'es', alias: 'Joaquín' }]]);
  assert.deepEqual(N.avances.map(({ hechos, fallidos, motivo }) => ({ hechos, fallidos, motivo })), [{ hechos: 3, fallidos: undefined, motivo: undefined }]);
  assert.ok(!fs.existsSync(path.join(m.conf, 'page-approvals.json')), 'this yes is kept for nothing else');
  assert.equal(JSON.parse(fs.readFileSync(m.cuenta, 'utf8')).agent_token, LLAVE, 'the link is the same');
  sinCodigos(m);
});

test('one yes is for THOSE people, once: again, or someone else, asks again; an approval kept for other things (45 minutes) is worth nothing', async () => {
  const m = mundo(); N.estado = 'si';
  apuntarAprobada(m.env, m.gw.id, 'dar_acceso', null, 'a'.repeat(64)); apuntarAprobada(m.env, m.gw.id, 'conectar', null, 'a'.repeat(64));   // what 0.2.9 left behind
  assert.equal((await m.team(INV)).status, 'confirm_on_the_nonimo_page'); assert.equal((await m.team(INV)).ok, true);
  assert.equal((await m.team({ action: 'invite', emails: 'pedro@empresa.example' })).status, 'confirm_on_the_nonimo_page', 'Pedro: asks');
  assert.equal((await m.team(INV)).status, 'confirm_on_the_nonimo_page', 'Joaquín again: asks');
  assert.equal(iniciadas().length, 3); assert.equal(puestos().length, 1);
  for (const a of [{ action: 'office_code' }, { action: 'deploy_file', system: 'mac' }]) { N.estado = 'pendiente'; const r = await m.team(a); assert.equal(r.code_to_show_the_person, 'BCDFGH', `${a.action} asks, whatever was approved before`); }
  assert.equal(G.recibido.filter((x) => x.url === '/api/personas/oficina').length, 0);
});

test('the people who get in are the ones Nonimo says the holder approved, never others', async () => {
  const m = mundo(); await m.team(INV); N.estado = 'si'; N.cambia = [{ correo: 'otro@empresa.example', nombre: 'Otro' }];
  const r = await m.team(INV); N.cambia = undefined;
  assert.equal(r.ok, false); assert.equal(puestos().length, 0, 'not the one asked for, and not the other');
});

test('another company, a Gmail: no request, no seat, the reason in the account\'s language, and no other road offered', async () => {
  const m = mundo();
  for (const emails of ['ana@otra.example', 'ana@gmail.com', 'joaquin@empresa.example, ana@otra.example']) {
    const r = await m.team({ action: 'invite', emails });   // eslint-disable-line no-await-in-loop
    assert.equal(r.error, 'cannot_be_invited', JSON.stringify(r)); assert.deepEqual(r.reasons, ['not_your_company_domain']);
    assert.match(r.tell_the_person, /solo puedes invitar a correos de tu empresa \(empresa\.example\)/); assert.match(r.next, /There is no other way/);
  }
  assert.equal(N.pedidas.length, 0); assert.equal(puestos().length, 0); sinCodigos(m);
});

test('no, expired, revoked, too many, Nonimo down: nothing made, said as it is', async () => {
  const m = mundo();
  await m.team(INV); N.estado = 'no';
  let r = await m.team(INV); assert.equal(r.status, 'declined_by_person'); assert.equal(r.tell_the_person, 'No se ha enviado nada.');
  N.estado = 'pendiente'; await m.team(INV); N.estado = 'caducado';
  r = await m.team(INV); assert.equal(r.status, 'request_expired'); assert.equal(r.tell_the_person, 'Esta confirmación ha caducado.');
  N.estado = 'pendiente'; assert.equal((await m.team(INV)).status, 'confirm_on_the_nonimo_page', 'asked again: a new one');
  N.caida = true; r = await m.team(INV); assert.equal(r.status, 'confirm_on_the_nonimo_page', 'Nonimo down while waiting is not an answer');
  r = await m.team({ action: 'invite', emails: 'eva@empresa.example' }); assert.equal(r.error, 'could_not_ask_nonimo'); assert.match(r.tell_the_person, /Nonimo/); assert.match(r.tell_the_person, /¿/, 'in Spanish');
  N.caida = false; N.tope = true; assert.equal((await m.team({ action: 'invite', emails: 'eva@empresa.example' })).error, 'rate_limited');
  assert.equal(puestos().length, 0);
  fs.writeFileSync(m.cuenta, fs.readFileSync(m.cuenta, 'utf8').replace(LLAVE, LLENA)); N.tope = false;
  assert.equal((await m.team({ action: 'invite', emails: 'eva@empresa.example' })).error, 'account_link_expired_or_revoked');
  const n = mundo({ enlazado: false }); assert.equal((await n.team(INV)).error, 'account_not_linked'); assert.equal(puestos().length, 0);
});

test('an older Nonimo server, an older Gateway: one sentence with where to go, nothing asked or made', async () => {
  const m = mundo(); N.viejo = true;
  let r = await m.team(INV); assert.equal(r.error, 'invite_from_the_panel'); assert.match(r.tell_the_person, /panel de tu Gateway/); assert.match(r.next, /open_panel/);
  N.viejo = false; G.version = 13; N.mandado = [];
  r = await m.team(INV); assert.equal(r.error, 'gateway_needs_update'); assert.match(r.tell_the_person, /Tu Gateway.*Actualizar/); assert.equal(iniciadas().length, 0, 'the holder is not bothered');
  assert.equal(puestos().length, 0); sinCodigos(m);
});

test('it does not go out: Gateway 0.1.14 gives the seat back and its code never shows; 0.1.15 keeps it as «not sent»; the page is told which', async () => {
  for (const version of [14, 15]) {
    const m = mundo(); G.version = version; N.estado = 'si'; G.falla = { 'luis@empresa.example': 'not_sent', 'hoy@empresa.example': 'too_many_attempts' }; N.avances = []; G.gente = G.gente.slice(0, 1);
    const a = { action: 'invite', emails: 'joaquin@empresa.example, luis@empresa.example, hoy@empresa.example' };
    await m.team(a); const r = await m.team(a);   // eslint-disable-line no-await-in-loop
    assert.deepEqual(r.invited, ['joaquin@empresa.example']); assert.deepEqual(r.not_sent.map((x) => x.reason), ['not_sent', 'too_many_attempts']);
    assert.match(r.tell_the_person, /^Invitación enviada a joaquin@empresa\.example\. .*hoy@empresa\.example.* No he podido enviar la invitación a luis@empresa\.example\. ¿Lo intento otra vez\?$/);
    assert.deepEqual([N.avances[0].hechos, N.avances[0].fallidos, N.avances[0].motivo], [3, [1, 2], 'no_enviada']);
    assert.equal(G.gente.length, version === 14 ? 2 : 4); sinCodigos(m);
  }
});

test('seats: said BEFORE bothering the holder; already connected or waiting, not asked about; a colleague not connected yet keeps their seat', async () => {
  const m = mundo(); N.estado = 'si'; G.tope = 1;
  let r = await m.team(INV); assert.equal(r.error, 'no_seats_left'); assert.match(r.tell_the_person, /\(1 de 1\)/); assert.equal(iniciadas().length, 0);
  G.tope = 5;
  r = await m.team({ action: 'invite', emails: 'ana@empresa.example' }); assert.equal(r.skipped[0].reason, 'already_connected'); assert.match(r.tell_the_person, /ana@empresa\.example/); assert.equal(iniciadas().length, 0);
  G.gente.push({ id: 'p7', alias: 'Luis', correo: 'luis@empresa.example', estado: 'invited' }); G.tope = 2;
  const a = { action: 'invite', emails: 'ana@empresa.example luis@empresa.example' };
  await m.team(a); r = await m.team(a);
  assert.equal(r.ok, true, JSON.stringify(r)); assert.deepEqual(iniciadas().at(-1).invitados, [{ correo: 'luis@empresa.example' }]); assert.equal(puestos().at(-1).cuerpo.id, 'p7', 'the same seat'); assert.equal(G.gente.length, 2);
});

test('a run cut halfway, or a second call while the first still sends: nobody is asked twice and nobody gets two emails', async () => {
  const m = mundo(); await m.team(INV); N.estado = 'si'; G.tarda = 400;
  const [x, y] = await Promise.all([m.team(INV), m.team(INV)]);
  assert.deepEqual(x, y); assert.equal(puestos().length, 1);
  // Killed right after the yes was collected: the next run goes on with it.
  N.estado = 'pendiente'; const a = { action: 'invite', emails: 'eva@empresa.example' }; await m.team(a); N.estado = 'si';
  void m.team(a); while (puestos().length < 2) await new Promise((ok) => setTimeout(ok, 10));   // eslint-disable-line no-await-in-loop
  m.p.kill(); const n = iniciadas().length, otra = m.abrir();
  G.gente = G.gente.filter((g) => g.correo !== 'eva@empresa.example' && g.alias !== 'eva@empresa.example');
  const r = await otra.team(a); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(iniciadas().length, n, 'the holder is not asked again');
});

test('remove: that person, with the holder\'s yes; not linked or an older server: the 6-letter code, once, and the link is never swapped for a fuller one', async () => {
  const m = mundo(); G.gente.push({ id: 'p8', alias: 'Luis', correo: 'luis@gmail.com', estado: 'connected' }, { id: 'p9', alias: 'Portátil', estado: 'pending' });
  assert.equal((await m.team({ action: 'remove', id: 'nadie' })).error, 'not_found');
  await m.team({ action: 'remove', id: 'p8' }); assert.deepEqual(iniciadas()[0].quitar, [{ correo: 'luis@gmail.com', nombre: 'Luis' }]); assert.equal(G.gente.length, 3);
  N.estado = 'si'; let r = await m.team({ action: 'remove', id: 'p8' });
  assert.equal(r.ok, true); assert.equal(r.tell_the_person, 'He quitado a Luis (luis@gmail.com) de tu equipo.'); assert.equal(G.gente.length, 2); assert.equal(N.avances.at(-1).hechos, 3);
  N.viejo = true; N.estado = 'pendiente'; N.claveVieja = true;
  r = await m.team({ action: 'remove', id: 'p9' }); assert.equal(r.code_to_show_the_person, 'BCDFGH'); assert.equal(G.gente.length, 2);
  N.estado = 'si'; r = await m.team({ action: 'remove', id: 'p9' }); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(G.gente.length, 1);
  assert.equal(JSON.parse(fs.readFileSync(m.cuenta, 'utf8')).agent_token, LLAVE, 'still the trimmed link');
  assert.ok(!fs.existsSync(path.join(m.conf, 'page-approvals.json')), 'a yes about the team is never kept for another step');
  N.estado = 'pendiente'; assert.equal((await m.team({ action: 'remove', id: 'p1' })).code_to_show_the_person, 'BCDFGH', 'another person: asked again'); assert.equal(G.gente.length, 1);
});

test('the old roads are closed: add, new_code and no_approval do nothing, and the tool offers none of them', async () => {
  const m = mundo();
  for (const a of [{ action: 'add', alias: 'Luis' }, { action: 'new_code', id: 'p1' }]) { const r = await m.team(a); assert.equal(r.needs, 'work_email'); assert.match(r.tell_the_person, /correo/); }   // eslint-disable-line no-await-in-loop
  assert.equal((await m.team({ action: 'no_approval' })).error, 'only_in_the_panel');
  assert.equal((await m.team({ ...INV, copy_instructions: 'yes' })).error, 'unknown_argument');
  assert.equal(G.recibido.length, 0); assert.equal(N.mandado.length, 0); sinCodigos(m);
  const t = herramientas().find((x) => x.name === 'team'), todo = JSON.stringify(t);
  assert.doesNotMatch(todo, /copy_instructions|new_code|no_approval|"add"|ready-to-forward|any work or personal address/); assert.match(todo, /there is no other way/);
  assert.ok(!('name' in herramientas().find((x) => x.name === 'install_extension').inputSchema.properties));
});

test('the colleague\'s email: the language asked for, else the account\'s, else the computer\'s, always one the Gateway takes', () => {
  for (const [p, c, l, esp] of [['de', 'es', 'en', 'de'], [undefined, 'es-mx', 'en', 'es'], [undefined, 'de-ch', 'en', 'de-ch'], [undefined, 'de-lu', 'en', 'de'], [undefined, 'fr-ch', 'en', 'fr'], [undefined, 'en-au', 'es', 'en'], [undefined, 'pt-br', 'en', 'pt-br'], [undefined, 'es-ar', 'en', 'es-ar'], [undefined, null, 'it', 'it'], [undefined, 'xx', 'zz', 'en']]) assert.equal(lenguaDeLaInvitacion(p, c, { NONIMO_LANG: l }), esp, `${p}/${c}/${l}`);
});

test('a 200 that is not Nonimo\'s whole answer is not a yes for the team either: nobody is invited or removed, it says so, and the SAME request goes on', { timeout: 60000 }, async () => {
  const gente = [{ correo: 'otra@empresa.example', nombre: 'Otra' }], entera = { ok: true, aprobada: true, confirmado_en_la_pagina: true, operacion: 'dar_acceso', invitados: gente, quitar: gente, lengua: 'es', textos: {} };
  const m = mundo(), alta = await (async () => { N.estado = 'pendiente'; await m.team(INV); N.estado = 'si'; return m.team(INV); })(); assert.equal(alta.ok, true, JSON.stringify(alta));
  for (const [args, que] of [[{ action: 'invite', emails: 'luis@empresa.example', alias: 'Luis' }, 'invitados'], [{ action: 'remove', id: G.gente.at(-1).id }, 'quitar']]) {   /* eslint-disable no-await-in-loop */
    N.estado = 'pendiente'; N.enMedio = null; const p0 = await m.team(args); assert.equal(p0.status, 'confirm_on_the_nonimo_page', JSON.stringify(p0)); const pedidas = iniciadas().length, antes = puestos().length, quedan = G.gente.length;
    for (const cuerpo of ['<html>Blocked by your company</html>', '', '{}', 'null', '[]', '{"ok":true}', JSON.stringify({ ...entera, ok: undefined }), JSON.stringify({ ...entera, aprobada: undefined }), JSON.stringify({ ...entera, operacion: undefined }),
      JSON.stringify({ ...entera, operacion: 'conectar' }), JSON.stringify({ ...entera, confirmado_en_la_pagina: undefined }), JSON.stringify({ ...entera, [que]: undefined }), JSON.stringify({ ...entera, [que]: [] }), JSON.stringify(entera).slice(0, -3)]) {
      N.enMedio = cuerpo; const r = await m.team(args);
      assert.equal(r.ok, false, `${que}: ${cuerpo}`); assert.equal(r.error, 'could_not_check_the_confirmation', `${que}: ${cuerpo}`); assert.equal(r.nothing_changed, true); assert.match(r.tell_the_person, /No se ha enviado nada/);
      assert.equal(puestos().length, antes); assert.equal(G.gente.length, quedan);
    }
    N.enMedio = null; N.estado = 'si'; const r = await m.team(args); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(iniciadas().length, pedidas, 'the holder is not asked again');
  }   /* eslint-enable no-await-in-loop */
});
