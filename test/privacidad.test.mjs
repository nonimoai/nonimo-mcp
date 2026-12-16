// 0.2.10 · The privacy answers for the assistant: the tool `privacy` and the resource nonimo://privacy say the same; what
// Nonimo receives is told in the 8 languages; no absolutes, no internals; the region is the account's, never guessed. Against a FAKE Worker on 127.0.0.1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PREGUNTAS, REGLAS, DEF_PRIVACIDAD, privacidad, privacidadEnMarkdown, leerRecurso, URI_PRIVACIDAD } from '../src/privacidad.mjs';
import { INSTRUCCIONES } from '../src/servidor.mjs';
import { IDIOMAS } from '../src/textos.mjs';

const BIN = fileURLToPath(new URL('../bin/nonimo-mcp.mjs', import.meta.url));
/** The MCP server over stdio: sends the lines, returns the answers by id. */
function mcp(lineas, extra = {}) {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-priv-'));
  return new Promise((ok) => {
    const p = spawn(process.execPath, [BIN], { cwd: casa, stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, NODE_TEST_CONTEXT: '1', NONIMO_CONFIG_DIR: path.join(casa, 'conf'), NONIMO_LANG: 'es',
      NONIMO_GATEWAY_URL: '', NONIMO_GATEWAY_KEY: '', NONIMO_PANEL_KEY: '', NONIMO_PROJECT_DIR: '', NONIMO_REGION: '', ...extra } });
    let s = ''; const r = {};
    p.stdout.on('data', (x) => {
      s += x; let i;
      while ((i = s.indexOf('\n')) >= 0) { const m = JSON.parse(s.slice(0, i)); s = s.slice(i + 1); if (m.id !== undefined) r[m.id] = m; if (Object.keys(r).length === lineas.filter((l) => l.id !== undefined).length) p.stdin.end(); }
    });
    p.on('close', () => ok(r));
    for (const l of lineas) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...l }) + '\n');
  });
}
const inicio = { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {} } };

for (const id of ['names', 'received']) test(`«${id}» is answered in the 8 languages, each with its own text, and nobody is sent to an email for it`, () => {
  const n = PREGUNTAS.find((p) => p.id === id);
  assert.deepEqual(IDIOMAS.filter((l) => !n[l]?.[0] || !n[l]?.[1]), []);
  assert.equal(new Set(IDIOMAS.map((l) => n[l][1])).size, IDIOMAS.length);
  for (const l of IDIOMAS) {
    const p = privacidad(l), a = p.answers.find((x) => x.id === id);
    assert.equal(a.answer, n[l][1], l);
    assert.equal(a.language, ['es', 'en'].includes(l) ? undefined : l);
    for (const x of p.answers) assert.ok(x.question && x.answer, x.id);
    assert.doesNotMatch(a.answer, /hello@/, l);
    assert.ok(privacidadEnMarkdown(l).includes(n[l][1]), l);
  }
});

test('who sees the names: what is not said, because it would not be exact, and the assistant is told so', () => {
  const n = PREGUNTAS[0];
  for (const l of IDIOMAS) assert.doesNotMatch(n[l][1], /imposib|impossib|impossív|unmöglich|no tenemos acceso|no access to|keinen Zugriff|aucun accès|nessun accesso|não temos acesso|ni nosotros|not even we|\b(solo|only|seulement|soltanto|apenas)\b/i, l);
  for (const l of IDIOMAS) assert.match(privacidad(l).answers[0].do_not, /"impossible", "we have no access" or "not even we can"/);
});

test('what the connector tells Nonimo when it asks for a permission is in that answer: if a field is added there, the answer changes too', () => {
  const src = fs.readFileSync(new URL('../src/confirmar.mjs', import.meta.url), 'utf8');
  const cuerpo = src.slice(src.indexOf("const cuerpo = { accion: 'iniciar'"));
  const trozo = cuerpo.slice(0, cuerpo.indexOf('};') + 1);
  const campos = [...new Set([...trozo.matchAll(/(?:^|[{,]\s*)([a-z_]+)(?=\s*[:,}])/g)].map((m) => m[1]))].sort();
  assert.deepEqual(campos, ['accion', 'cambia', 'carpeta', 'clave_en_proyecto', 'cliente', 'correo', 'gateway', 'lengua', 'operacion', 'proveedor']);
  const es = `${PREGUNTAS[1].es[1]}\n${PREGUNTAS[1].detail.es}`;
  for (const x of [/asistente/, /proveedor de IA/, /carpeta/, /archivos/, /cuenta/]) assert.match(es, x);
});

test('no absolutes, no internals, no other product, no promise about the person\'s country; the same answers in both languages', () => {
  const todo = [...PREGUNTAS.flatMap((p) => [...Object.values(p).filter(Array.isArray).flat(), ...Object.values(p.detail ?? {})]), ...['es', 'en'].flatMap((l) => [null, 'eu', 'au', 'us'].map((r) => privacidad(l, r).where))];
  for (const t of todo) {
    assert.doesNotMatch(t, /\b(nadie|jamás|imposible|infalible|100\s?%|garantiza|nobody|never ever|impossible|guarantee|tamper|inalterable|todo lo)\b/i, t);
    assert.doesNotMatch(t, /\b(BERT|NER|regex|modelo propio|umbral|threshold|transformer|checksum|Nitro|enclave|AWS|KMS)\b/i, t);
    assert.doesNotMatch(t, /Nonimo App|región de (tu|su) país|region of your country|[—–]/i, t);
  }
  for (const p of PREGUNTAS) { assert.equal(Boolean(p.es[1]), Boolean(p.en[1]), p.id); assert.equal(Boolean(p.detail?.es), Boolean(p.detail?.en), p.id); }
  for (const l of ['es', 'en']) for (const a of privacidad(l, 'eu', 'eu', true).answers) assert.equal(a.detail, PREGUNTAS.find((p) => p.id === a.id).detail?.[l], a.id);
  assert.equal(new Set(PREGUNTAS.map((p) => p.id)).size, PREGUNTAS.length);
  assert.ok(REGLAS.some((r) => /hosted/.test(r)));
});

test('the region is the one given by the account; without it, it says where to find it', () => {
  assert.match(privacidad('es', 'eu').where, /UE \(Irlanda\)/);
  assert.match(privacidad('en', 'au').where, /Australia/);
  for (const r of [null, 'xx', '__proto__', 'constructor']) assert.match(privacidad('es', r).where, /Su región aparece en tu cuenta/);
  assert.equal(privacidad('en', 'au').links.security, 'https://nonimo.com.au/security/');
});

test('by MCP: the resource is announced, read, and says the same as the tool; another address does not exist; French asks for a translation', async () => {
  const r = await mcp([inicio, { method: 'notifications/initialized' }, { id: 2, method: 'resources/list' }, { id: 3, method: 'resources/read', params: { uri: URI_PRIVACIDAD } },
    { id: 4, method: 'resources/read', params: { uri: 'file:///etc/passwd' } }, { id: 5, method: 'tools/call', params: { name: 'privacy', arguments: {} } },
    { id: 6, method: 'tools/call', params: { name: 'privacy', arguments: { language: 'fr' } } }, { id: 7, method: 'resources/templates/list' }, { id: 8, method: 'resources/read' }]);
  assert.ok(r[1].result.capabilities.resources && r[1].result.capabilities.tools && r[1].result.capabilities.prompts);
  assert.deepEqual(r[2].result.resources.map((x) => x.uri), [URI_PRIVACIDAD]);
  assert.equal(r[3].result.contents[0].text, privacidadEnMarkdown('es'));
  assert.ok(JSON.parse(r[5].result.content[0].text).rules.length > 10);   // the rules go with the tool
  assert.equal(r[4].error.code, -32002); assert.equal(r[8].error.code, -32002);
  const t = JSON.parse(r[5].result.content[0].text);
  assert.equal(t.language, 'es'); assert.equal(t.translate, undefined);
  for (const a of t.answers) assert.ok(r[3].result.contents[0].text.includes(a.answer), a.id);
  assert.equal(t.answers[0].answer, PREGUNTAS[0].es[1]);
  const fr = JSON.parse(r[6].result.content[0].text);
  assert.equal(fr.language, 'en'); assert.match(fr.translate, /Translate the answer faithfully/);
  assert.equal(fr.answers[0].answer, PREGUNTAS[0].fr[1]); assert.equal(fr.answers[0].language, 'fr'); assert.equal(fr.answers[2].language, undefined);
  assert.deepEqual(r[7].result.resourceTemplates, []);
});

test('a photo reaches the AI as it is: the answer says so, with the solution, and the assistant says it when it is about to happen; amounts are not brought up', () => {
  const im = PREGUNTAS.find((p) => p.id === 'images');
  assert.match(im.es[1], /llegan a tu IA tal cual, sin tapar/); assert.match(im.en[1], /reaches your AI as it is, unmasked/);
  assert.ok(REGLAS.some((r) => /about to send something the Gateway does not mask/.test(r))); assert.ok(REGLAS.some((r) => /Never deny or hide/.test(r)));
  for (const p of PREGUNTAS) assert.doesNotMatch(`${p.es[1]} ${p.en[1]}`, /importes|amounts/i, p.id);
});

test('leerRecurso: only its own address', () => { assert.equal(leerRecurso('nonimo://privacy/x', {}), null); assert.equal(leerRecurso(undefined, {}), null); });

test('the tool asks the account for its region (with the saved token), and a Worker that does not answer changes nothing else', async () => {
  let modo = 'northeurope'; const visto = [];
  const s = http.createServer((q, res) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { visto.push(JSON.parse(b)); res.writeHead(modo === 'mal' ? 500 : 200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, region: modo })); }); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const host = `127.0.0.1:${s.address().port}`;
  try {
    const { herramientaPrivacidad } = await import('../src/privacidad.mjs');
    const { guardarCuenta } = await import('../src/apoyo.mjs');
    const env = { NODE_TEST_CONTEXT: '1', NONIMO_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-priv-')), NONIMO_API: `http://${host}`, NONIMO_ALLOW_HOST: host, NONIMO_LANG: 'es' };
    const { gatewayDe } = await import('../src/config.mjs');
    const gw = gatewayDe(`http://${host}`, env);
    guardarCuenta(env, gw, `ag.NLG-${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}.1765000000000.1.${'e'.repeat(32)}`, Date.now() + 1e7, null, `http://${host}`);
    const h = { proyecto: () => ({ gw }), res: (_c, x) => x };
    const ctx = { env, idioma: null };
    assert.match((await herramientaPrivacidad(ctx, {}, h)).where, /UE \(Irlanda\)/);
    assert.equal(visto[0].accion, 'estado');
    modo = 'australiaeast';
    assert.match((await herramientaPrivacidad(ctx, {}, h)).where, /Australia/);
    modo = 'mars1';   // a region this version does not know: not said, never guessed
    assert.match((await herramientaPrivacidad(ctx, {}, h)).where, /Su región aparece en tu cuenta/);
    modo = 'mal';
    assert.match((await herramientaPrivacidad(ctx, {}, h)).where, /Su región aparece en tu cuenta/);
  } finally { s.close(); }
});

test('the resource, which the person may open, has no rule for the assistant; the tool has them', () => {
  for (const l of ['es', 'en', 'de']) for (const x of [null, 'eu', 'au', 'us']) {
    const t = privacidadEnMarkdown(l, x);
    assert.doesNotMatch(t, /for the assistant|only if they ask|do not (say|offer|open|quote|describe)|\brules?\b/i, `${l} ${x}`);
    for (const q of [...REGLAS, ...PREGUNTAS.map((p) => p.do_not).filter(Boolean)]) assert.ok(!t.includes(q), q);
    for (const a of privacidad(l, x).answers) assert.ok(t.includes(a.answer) && (!a.detail || t.includes(a.detail)), a.id);
  }
});
test('photos, scans and audio about to be sent: said in the instructions and in the description of the tool, with the solution', () => {
  const linea = INSTRUCCIONES.split('\n')[1];   // near the beginning: some clients cut long instructions
  for (const x of [/does NOT mask photos, scanned images or audio/, /without waiting to be asked/, /OCR or a transcription/]) assert.match(linea, x);
  assert.match(linea, /the scanned pages are not sent/); assert.match(INSTRUCCIONES.split('\n')[2], /no requests in its first two days[\s\S]*Anthropic API/);
  assert.match(DEF_PRIVACIDAD.description, /about to send photos, scans or audio, even if they do not ask/);
});
test('a PDF that mixes text and scans, when a trial is deleted, Claude with its own API, and the test with a connected Gateway', () => {
  const p = Object.fromEntries(PREGUNTAS.map((x) => [x.id, x]));
  assert.match(p.unreadable.detail.en, /only the text that could be read/); assert.match(p.unreadable.detail.es, /solo el texto que se ha podido leer/);
  for (const x of [null, 'au', 'us']) assert.match(privacidad('en', x).answers.find((a) => a.id === 'deletion').detail, /cancel during the trial[\s\S]*first two days/, x);
  assert.match(p.deletion.detail.es, /Si cancelas durante la prueba[\s\S]*dos primeros días/);
  assert.match(p.models.en[1], /use the Anthropic API, not the OpenAI one/); assert.match(p.models.es[1], /usa la API de Anthropic, no la de OpenAI/);
  for (const id of ['names', 'misses', 'why_nonimo']) { assert.match(p[id].en[1], /Gateway (is )?connected/, id); assert.match(p[id].es[1], /Gateway (esté )?conectado/, id); }
});
