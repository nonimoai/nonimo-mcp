// Australia and the United States have their own words in English, and their own pages. Every other region and language reads the common texts,
// byte for byte: privacidad-regiones.json holds their fingerprints, so a change for one country never reaches the others.
// A change of the common texts changes them too: take them again with NONIMO_TAKE_FINGERPRINTS=yes, in the same commit as the texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { PREGUNTAS, REGLAS, privacidad, privacidadEnMarkdown, leerRecurso, URI_PRIVACIDAD, reglasDe, herramientaPrivacidad } from '../src/privacidad.mjs';
import { apiDelAlta, dondeDelAlta, MERCADOS } from '../src/herramientas.mjs';
import { texto } from '../src/textos.mjs';
import { guardarCuenta } from '../src/apoyo.mjs';

const F = new URL('./privacidad-regiones.json', import.meta.url);
const huella = (x) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 16);
const LENGUAS = ['en', 'es', 'es-vos', 'de', 'fr', 'it', 'pt', 'pt-br'];
const ahora = () => Object.fromEntries([
  ...LENGUAS.flatMap((l) => [null, 'eu', 'us'].filter((r) => r !== 'us' || l !== 'en').map((r) => [`tool ${l} ${r}`, huella(privacidad(l, r, r, true))])), ...['es', 'es-vos'].map((l) => [`tool ${l} au`, huella(privacidad(l, 'au', 'au', true))]),
  ...LENGUAS.map((l) => [`resource ${l}`, huella(privacidadEnMarkdown(l))]), ['rules', huella(REGLAS)],
]);
const EUROPEO = /GDPR|\bDPO\b|\bDPIA\b|\bDPA\b|IBAN|controller|sub-?processor|the processor|nonimo\.ai\/|nonimo\.eu|UK|Irish/;

test('outside Australia and the United States, and in Spanish, the common texts and nothing else', () => {
  if (process.env.NONIMO_TAKE_FINGERPRINTS === 'yes') fs.writeFileSync(F, JSON.stringify(ahora(), null, 1) + '\n');
  assert.deepEqual(ahora(), JSON.parse(fs.readFileSync(F, 'utf8')));
  for (const r of [null, 'eu']) assert.equal(reglasDe('en', r, true), REGLAS);
  for (const r of ['au', 'us']) assert.equal(reglasDe('es', r, true), REGLAS);
});
test('an Australian account reads about its own law, its own pages and its own banks', () => {
  const p = privacidad('en', 'au'); assert.match(p.answers.find((x) => x.id === 'gdpr').do_not, /Do not say that the Gateway, or their organisation, complies/);
  const t = JSON.stringify([p, reglasDe('en', 'au').filter((r) => !r.startsWith('The person is in Australia'))]);
  assert.doesNotMatch(t, EUROPEO); assert.doesNotMatch(t, /\(Ireland\)|Virginia/); assert.match(p.answers.find((x) => x.id === 'sheet').answer, /in Sydney \(Azure’s Australia East region\)/);
  assert.match(privacidad('en', null, 'au').answers.find((x) => x.id === 'sheet').answer, /For an account with nonimo\.com\.au, it is in Sydney/);   // not linked: not «yours is in Sydney»
  assert.deepEqual(p.links, { security: 'https://nonimo.com.au/security/', white_paper: 'https://nonimo.com.au/white-papers/gateway-security/' });
  for (const x of [/Privacy Act 1988/, /Australian Privacy Principles/, /privacy officer/, /BSBs/]) assert.match(t, x);
  assert.deepEqual(p.answers.map((a) => a.id), PREGUNTAS.map((x) => x.id));
  // The same answers, no more and no fewer limits: only these five say something else.
  const e = privacidad('en', 'eu'); assert.deepEqual(p.answers.filter((a, i) => JSON.stringify(a) !== JSON.stringify(e.answers[i])).map((a) => a.id), ['microsoft', 'deletion', 'gdpr', 'sheet', 'covered']);
});
test('the resource: Australia by the API of the linked account, by NONIMO_REGION or by this computer; a European account stays European', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-au-')); const gw = { id: 'abcdefgh12', base: 'https://abcdefgh12.gw.nonimo.ai' };
  const cuenta = (api) => { fs.mkdirSync(path.join(d, 'accounts'), { recursive: true }); fs.writeFileSync(path.join(d, 'accounts', `${gw.id}.json`), JSON.stringify({ url: gw.base, api })); };
  const lee = (env, g = null) => leerRecurso(URI_PRIVACIDAD, { NONIMO_CONFIG_DIR: d, NONIMO_LANG: 'en', TZ: 'Europe/Madrid', ...env }, g).text;
  try {
    const hoy = privacidadEnMarkdown('en');
    assert.equal(lee({}), hoy); for (const TZ of ['America/Toronto', 'America/Mexico_City', 'Europe/London']) assert.equal(lee({ TZ }), hoy, TZ);
    for (const env of [{ NONIMO_REGION: 'us' }, { TZ: 'America/New_York' }, { TZ: 'Pacific/Honolulu' }]) { const t = lee(env); assert.match(t, /US privacy laws/); assert.doesNotMatch(t, /runs in the United States|\(Virginia\)/); }
    assert.equal(lee({ NONIMO_REGION: 'eu', TZ: 'America/New_York' }), hoy);
    for (const env of [{ NONIMO_REGION: 'au' }, { TZ: 'Australia/Sydney' }, { TZ: 'Australia/Perth' }]) {
      const t = lee(env); assert.match(t, /Privacy Act 1988/); assert.match(t, /nonimo\.com\.au\/white-papers\/gateway-security\//); assert.doesNotMatch(t, EUROPEO);
      assert.doesNotMatch(t, /Your Gateway runs in Australia/);   // where it runs is said only by a linked account
    }
    cuenta('https://api.nonimo.com.au'); assert.match(lee({}, gw), /Your Gateway runs in Australia[\s\S]*Privacy Act 1988/);
    cuenta('https://api.nonimo.ai'); assert.equal(lee({ TZ: 'Australia/Sydney' }, gw), hoy);
    assert.equal(lee({ NONIMO_REGION: 'au', NONIMO_LANG: 'es' }), privacidadEnMarkdown('es'));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('an account of the United States reads the words of its dashboard: no controller, no processor, no Ireland', () => {
  for (const [region, pais] of [['us', 'us'], [null, 'us'], ['eu', 'us']]) {
    const p = privacidad('en', region, pais, true); const t = JSON.stringify({ ...p, answers: p.answers.filter((a) => a.id !== 'languages').map(({ id, do_not, ...a }) => a) });
    assert.doesNotMatch(t, /GDPR|\bDPO\b|DPIA|controller|processor|organisation|Customise|\blicence|white.paper/i);
    if (region !== 'eu') assert.doesNotMatch(t, /Ireland/);
    assert.match(t, /US privacy laws/); assert.match(t, /For your privacy or security lead → Save as PDF/); assert.deepEqual(p.links, { security: 'https://nonimo.ai/security/' });
    assert.match(p.answers.find((a) => a.id === 'gdpr').do_not, /Do not say that the Gateway, or their company, complies/);
  }
  const donde = (region) => privacidad('en', region, 'us').answers.find((a) => a.id === 'sheet').answer;
  assert.match(donde('us'), /in the United States \(Virginia\)/); assert.match(donde('eu'), /in the European Union \(Ireland\)/); assert.match(donde(null), /Your Nonimo account shows its region/);
  assert.doesNotMatch(reglasDe('en', 'us').slice(1).join(' '), /DPO|the white paper/); assert.ok(reglasDe('en', 'us').some((x) => /If they ask for a white paper, there is one/.test(x)));   // never denied
});
test('the market of the linked account chooses the words, whatever this computer says; without it, as before', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-mercado-')); const gw = { id: 'abcdefgh12', base: 'https://abcdefgh12.gw.nonimo.ai' };
  const lee = (mercado, env) => {
    const e = { NONIMO_CONFIG_DIR: d, NONIMO_LANG: 'en', ...env }; guardarCuenta(e, gw, `ag.NLG-${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}.1900000000000.0.${'a'.repeat(32)}`, Date.now() + 3600000, 'ana@empresa.example', 'https://api.nonimo.ai', { mercado });
    const t = leerRecurso(URI_PRIVACIDAD, e, gw).text; return /US privacy laws/.test(t) ? 'us' : /Privacy Act 1988/.test(t) ? 'au' : /GDPR/.test(t) ? 'eu' : '?';
  };
  try {
    for (const env of [{ TZ: 'UTC' }, { TZ: 'Europe/Madrid' }, { TZ: 'America/New_York' }, { TZ: 'UTC', NONIMO_REGION: 'eu' }]) {
      assert.equal(lee('en-us', env), 'us'); assert.equal(lee('en-au', env), 'au'); for (const m of ['en-gb', 'en-ie', 'de']) assert.equal(lee(m, env), 'eu', m);
    }
    // Linked: the time zone of this computer is not looked at, whether the market is another one, the root `en`, or was not kept.
    for (const m of [null, 'en', 'es', 'en-gb']) for (const TZ of ['America/New_York', 'Australia/Sydney', 'UTC']) assert.equal(lee(m, { TZ }), 'eu', `${m} ${TZ}`);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
const CASOS = [['en', null, null], ['en', 'eu', 'eu'], ['en', 'au', 'au'], ['en', 'us', 'us'], ['en', null, 'au'], ['en', null, 'us'], ['es', 'eu', 'eu'], ['es', null, null], ['de', 'eu', 'eu']];
test('a Gateway with no Privacy page, or of an unknown version: nobody is sent there, and nobody is told to update', () => {
  for (const [l, g, p] of CASOS) {
    const sin = JSON.stringify(privacidad(l, g, p).answers.map(({ do_not, ...a }) => a)); const con = JSON.stringify(privacidad(l, g, p, true).answers);
    assert.doesNotMatch(sin, /Save as PDF|Guardar en PDF|Privacy →|Privacidad →|data sheet|ficha técnica|update your Gateway|actualiza/i, `${l} ${g} ${p}`);
    assert.match(sin, /your Gateway’s monthly report|el informe mensual de tu Gateway/); assert.match(sin, /security white paper|security page|white paper de seguridad/);
    assert.equal(con.match(/Save as PDF|Guardar en PDF/g).length, 2); assert.doesNotMatch(con, /update your Gateway|actualiza/i);
    const R = reglasDe(l, p); assert.doesNotMatch(R.slice(0, -1).join(' '), /data sheet|Privacy tab/); assert.match(R.at(-1), /do not send the person there, and do not tell them to update/);
    assert.doesNotMatch(privacidadEnMarkdown(l, g, p), /Save as PDF|Guardar en PDF|data sheet|ficha técnica/);   // the resource does not know the version
  }
});
test('a region that the account has not said: no list of places, only where to see it', () => {
  const hoja = (l, g, p) => privacidad(l, g, p).answers.find((a) => a.id === 'sheet').answer;
  for (const l of ['en', 'es', 'de']) assert.doesNotMatch(hoja(l, null, null), /Ireland|Irlanda|Virginia|Sydney|Sídney/, l);
  assert.match(hoja('en', null, null), /in the region shown on your Nonimo account\. The connection/); assert.match(hoja('es', null, null), /en la región que sale en tu cuenta de Nonimo\. La conexión/);
});
test('the security page and the white paper, in the language of whoever asks', () => {
  const de = (l) => privacidad(l, 'eu').links;
  assert.deepEqual(['en', 'es', 'es-vos', 'de', 'fr', 'it', 'pt', 'pt-br'].map((l) => new URL(de(l).security).pathname), ['/security/', '/es/seguridad/', '/es/seguridad/', '/de/sicherheit/', '/fr/securite/', '/it/sicurezza/', '/pt/seguranca/', '/pt/seguranca/']);
  assert.deepEqual(['en', 'es', 'de', 'fr', 'it', 'pt'].map((l) => new URL(de(l).white_paper).pathname), ['/white-paper/gateway-security/', '/es/white-paper/seguridad-gateway/', '/de/whitepaper/sicherheit-gateway/', '/fr/livre-blanc/securite-gateway/', '/it/white-paper/sicurezza-gateway/', '/pt/white-paper/seguranca-gateway/']);
});
test('the tool asks the Gateway itself for its version: from 0.1.15 on the Privacy page is named; older, unknown, or no answer, it is not', async () => {
  let version; const s = http.createServer((q, res) => { res.writeHead(version === 'mal' ? 500 : 200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ version_gateway: version })); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${s.address().port}`;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-version-'));
  const pide = (panelKey) => herramientaPrivacidad({ env: { NONIMO_CONFIG_DIR: d, NONIMO_LANG: 'en', TZ: 'UTC', NODE_TEST_CONTEXT: '1', NONIMO_ALLOW_HOST: new URL(base).host }, idioma: null }, {}, { proyecto: () => ({ gw: { id: 'abcdefgh12', base }, panelKey }), res: (_c, x) => x });
  const va = async (v, k = 'x') => { version = v; return /Save as PDF/.test(JSON.stringify((await pide(k)).answers)); };
  try {
    for (const v of ['0.1.15', '0.1.16', '0.2.0']) assert.equal(await va(v), true, v);
    for (const v of ['0.1.14', '0.1.9', undefined, null, '', 'mal']) assert.equal(await va(v), false, String(v));
    assert.equal(await va('0.1.15', null), false);   // no panel key: not known
  } finally { s.close(); fs.rmSync(d, { recursive: true, force: true }); }
});
test('signup: only the Australian market goes to the Australian API by itself, on an Australian computer too', () => {
  for (const env of [{}, { TZ: 'Australia/Sydney', LANG: 'en_AU.UTF-8' }, { TZ: 'America/New_York', LANG: 'en_US.UTF-8' }]) for (const m of MERCADOS) {
    assert.equal(apiDelAlta(env, m), m === 'en-au' ? 'https://api.nonimo.com.au' : 'https://api.nonimo.ai', `${m} ${JSON.stringify(env)}`);
  }
});
test('signup says Australia whenever the record is created in the Australian API', () => {
  const donde = (env, m) => texto({ NONIMO_LANG: 'en' }, dondeDelAlta(apiDelAlta(env, m), m));
  for (const m of ['en', 'en-au', 'en-gb']) assert.equal(donde({ NONIMO_REGION: 'au' }, m), 'Australia', m);
  assert.equal(donde({ TZ: 'Europe/Madrid' }, 'en-au'), 'Australia');
  for (const [env, m] of [[{ TZ: 'Europe/Madrid' }, 'en-gb'], [{ TZ: 'Europe/Madrid' }, 'es'], [{ NONIMO_REGION: 'eu' }, 'en-ie'], [{ TZ: 'Australia/Sydney' }, 'en-gb']]) assert.equal(donde(env, m), 'the EU (Ireland)', m);
});
