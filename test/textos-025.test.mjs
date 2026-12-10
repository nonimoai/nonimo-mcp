// 0.2.5 (ORQ-53, B-09) The guard: what the PERSON reads in confirmar.mjs, conectar.mjs and r1.mjs comes from the catalogue (src/textos.mjs),
// in every language of the catalogue. A fixed sentence for the person left in the code fails here (and a planted one is caught).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IDIOMAS, catalogo, texto, nombresDelMercado, NOMBRES_DEL_MERCADO, lenguaDelServidor } from '../src/textos.mjs';

const FICHEROS = ['src/confirmar.mjs', 'src/conectar.mjs', 'src/r1.mjs'];
const leer = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

/** The fixed sentences for the person in a source file: `tell_the_person:` (or `.tell_the_person = …`) that is not the catalogue (`T(…)`) or a
 *  pass-through of another tool's (`x.tell_the_person`), and, in conectar.mjs, `decir(` with a literal (its English lines go by `alAsistente`). */
export function frasesFijas(src) {
  const malas = [];
  src.split('\n').forEach((l, i) => {
    for (const m of l.matchAll(/tell_the_person\s*[:=]\s*(.{0,40})/g)) if (!/^(T\(|[a-z]\w*\.tell_the_person\b|\[$)/.test(m[1])) malas.push(`${i + 1}: ${l.trim().slice(0, 120)}`);
    if (/\bdecir\(\s*(['"`])(?!\1\))/.test(l)) malas.push(`${i + 1}: ${l.trim().slice(0, 120)}`);
  });
  // An array of sentences (r1 import_custom_terms): every element must be T(…) or null.
  for (const m of src.matchAll(/tell_the_person = \[([\s\S]*?)\]\.filter/g)) for (const e of m[1].split('\n').map((x) => x.trim()).filter(Boolean)) if (!/T\(/.test(e)) malas.push(`array: ${e.slice(0, 120)}`);
  return malas;
}

test('B-09: no fixed sentence for the person in confirmar.mjs, conectar.mjs or r1.mjs (all through the catalogue)', () => {
  for (const f of FICHEROS) assert.deepEqual(frasesFijas(leer(f)), [], f);
});

test('B-09 planted reds: a fixed English tell_the_person, a person line printed as a literal, an English array element are caught', () => {
  const r1 = leer('src/r1.mjs');
  for (const [de, a] of [
    ["tell_the_person: T(lenguaDe(ctx), 'ext_lleno')", "tell_the_person: 'All the seats of your plan are taken.'"],
    ["tell_the_person: T(lenguaDe(ctx), 'p_abierto')", 'tell_the_person: `Your Gateway panel is open.`'],
    ["listas.length ? T(lenguaDe(ctx), 'im_anadidos', { n: out.sent }) : null,", 'listas.length ? `Added ${out.sent} names to your Gateway.` : null,'],
  ]) { assert.equal(r1.split(de).length, 2, de); assert.ok(frasesFijas(r1.replace(de, a)).length > 0, `🌱 ${a} → NOT caught`); }
  const c = leer('src/conectar.mjs');
  const de = "decir(P('c_claves'));";
  assert.equal(c.split(de).length, 2);
  assert.ok(frasesFijas(c.replace(de, "decir('✓ Gateway keys saved in .env.');")).length > 0, '🌱 decir with a literal → NOT caught');
  const k = leer('src/confirmar.mjs');
  const dk = "tell_the_person: T(tl, 'cod_rechazado')";
  assert.equal(k.split(dk).length, 2);
  assert.ok(frasesFijas(k.replace(dk, "tell_the_person: 'Nothing was done.'")).length > 0, '🌱 confirmar literal → NOT caught');
});

const NUEVAS = Object.keys(catalogo('en')).filter((k) => /^(cod_|tope_|c_|sk_|p_|im_|ext_tope|ext_lleno)/.test(k));
// The same words in English and in that language (a preposition and a file name), checked by hand: not English left over.
const IGUALES = new Set(['de:im_en_uno', 'it:im_en_uno']);

test('0.2.5 texts: every new text exists in every language, translated (not the English), with its holes', () => {
  assert.ok(NUEVAS.length >= 40, `new texts: ${NUEVAS.length}`);
  for (const l of IDIOMAS) for (const k of NUEVAS) {
    assert.equal(typeof catalogo(l)[k], 'string', `${l}.${k}`);
    if (l !== 'en' && !IGUALES.has(`${l}:${k}`)) assert.notEqual(catalogo(l)[k], catalogo('en')[k], `${l}.${k} is still English`);
  }
  for (const k of NUEVAS) assert.notEqual(catalogo('es-vos')[k] === undefined, true);
  // voseo where the person is spoken to
  assert.match(catalogo('es-vos').cod_dos, /tenés|hacé clic/); assert.match(catalogo('es-vos').sk_pegar, /Pegala .* hacé clic/);
});

test('0.2.5 the code sentence: both ways, the market\'s REAL page, button and email subject (nonimo-web orq53-salida), never the old subject', () => {
  assert.equal(Object.keys(NOMBRES_DEL_MERCADO).length, 22);
  for (const [m, [pagina, boton, asunto]] of Object.entries(NOMBRES_DEL_MERCADO)) {
    assert.ok(pagina && boton && asunto, m);
    assert.equal(lenguaDelServidor({}, m), m, `${m} is a market the Worker knows`);
  }
  assert.deepEqual(nombresDelMercado({}, 'es'), { pagina: 'Tu Gateway', boton: 'Sí, conectar', asunto: 'Conecta tu asistente de IA a tu Gateway' });
  assert.deepEqual(nombresDelMercado({ LANG: 'es_MX.UTF-8' }), { pagina: 'Tu Gateway', boton: 'Sí, conéctalo', asunto: 'Vincula tu asistente de IA con tu Gateway' });
  assert.deepEqual(nombresDelMercado({}, 'en-AU'), { pagina: 'Your Nonimo Gateway', boton: 'Yep, connect it', asunto: 'Connect your AI assistant to your Gateway' });
  assert.deepEqual(nombresDelMercado({}, 'nl'), nombresDelMercado({}, 'en'), 'unknown → English');
  for (const l of IDIOMAS) {
    const t = texto({ NONIMO_LANG: l }, 'cod_dos', { codigo: 'ABCDEF', ...nombresDelMercado({}, l === 'es-vos' ? 'es-ar' : l) });
    assert.ok(t.includes('ABCDEF') && !/Connect your AI assistant"|\{/.test(t), `${l}: ${t}`);
  }
});
