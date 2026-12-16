// 0.2.5 (ORQ-53, B-09 + decisión 5 de Joaquín: «cero frases fijas en inglés») The guard, over the WHOLE package (src/, bin/, instalar/).
// THE CRITERION, the same everywhere:
//  · For the PERSON (8 languages, from src/textos.mjs through `texto`/`T` or `paraLaPersona`, or the two tables that are already per
//    language: final.mjs `mensajeFinal` and despliegue.mjs `leeme`): every field named `tell_the_person`, `message_for_the_person`, any
//    `…_for_the_person`, `say` (an amount said to the person), the questions of the confirmations, and what `conectar` prints with `decir`.
//  · For the ASSISTANT (English on purpose, never shown as it is): tool `title`/`description`, `next`, `hint`, `note`, `never`, `how_to_show`,
//    error codes, the server instructions, and what `conectar` prints with `alAsistente` (each line starts with a marker for the assistant).
// A fixed sentence for the person left in the code fails here (and planted ones are caught).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IDIOMAS, catalogo, texto, nombresDelMercado, NOMBRES_DEL_MERCADO, lenguaDelServidor } from '../src/textos.mjs';

const RAIZ = new URL('../', import.meta.url);
const FICHEROS = ['src', 'bin', 'instalar'].flatMap((d) => fs.readdirSync(new URL(`${d}/`, RAIZ)).filter((f) => f.endsWith('.mjs')).map((f) => `${d}/${f}`))
  .filter((f) => !['src/textos.mjs', 'src/textos-equipo.mjs'].includes(f));
const leer = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
/** A string literal that reads like a sentence (3+ words): what must not be handed to the person. */
const FRASE = /(['"`])(?=[^'"`\n]*?\p{L}{2,}[\s,]+\p{L}{2,}[\s,]+\p{L}{2,})[^'"`\n]*\1/u;

/** The fixed sentences for the person in a source file: `tell_the_person:` (or `.tell_the_person = …`) that is not the catalogue (`T(…)`) or a
 *  pass-through of another tool's (`x.tell_the_person`), and, in conectar.mjs, `decir(` with a literal (its English lines go by `alAsistente`). */
/** The whole value expression that starts at `desde`: up to a top-level `,` `;` or a closing bracket (strings and brackets respected). */
function expresion(src, desde) {
  let prof = 0; let q = null;
  for (let i = desde; i < src.length && i < desde + 2000; i += 1) {
    const ch = src[i];
    if (q) { if (ch === '\\') i += 1; else if (ch === q) q = null; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
    if ('([{'.includes(ch)) prof += 1;
    else if (')]}'.includes(ch)) { if (prof === 0) return src.slice(desde, i); prof -= 1; } else if ((ch === ',' || ch === ';') && prof === 0) return src.slice(desde, i);
  }
  return src.slice(desde, desde + 2000);
}
const linea = (src, i) => src.slice(0, i).split('\n').length;
/** Inside a string literal of its own line (a text for the assistant that names the field)? */
const enUnTexto = (src, i) => { const antes = src.slice(src.lastIndexOf('\n', i) + 1, i).replace(/\\./g, ''); return (antes.match(/'/g) ?? []).length % 2 === 1 || (antes.match(/`/g) ?? []).length % 2 === 1; };
const PERMITIDO = /^\s*(T\(|paraLaPersona\(|limpio\((T|paraLaPersona)\(|fraseDelEquipo\(|deNonimo\(|conQuien\(|mensajeFinal\(|leeme\(|gastoVisible\(|guia\.lineas\.join\(|\[|[a-z]\w*(\?)?\.(tell_the_person|message_for_the_person|waiting_line)\b)/;
const PARA_DECIR = /^\s*(P\(|Pk\(|T\(|paraLaPersona\(|lineaDeProveedor\(|guia\.lineas\.join\(|''\s*$|[a-z]\w*(\?)?\.(tell_the_person|message_for_the_person|waiting_line)\s*$)/;

export function frasesFijas(src) {
  const malas = [];
  const sinComentarios = src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, (x) => ' '.repeat(x.length));
  // 1 · Every field for the person: from the catalogue (an allowed start) and NO sentence literal anywhere in its whole value (also after
  //     the first 60 characters, inside a + or a ternary, or as an argument).
  for (const m of sinComentarios.matchAll(/\b(tell_the_person|\w*_for_the_person|waiting_line|say)\s*(?::|=(?!=))\s*/g)) {
    if (enUnTexto(sinComentarios, m.index)) continue;
    const v = expresion(sinComentarios, m.index + m[0].length);
    if (!PERMITIDO.test(v) || FRASE.test(v)) malas.push(`${linea(src, m.index)}: ${v.trim().slice(0, 140)}`);
  }
  // 2 · What `decir` prints (the person reads it): the catalogue or another tool's sentence for the person, never a literal or a variable
  //     that could hold one.
  for (const m of sinComentarios.matchAll(/\bdecir\(/g)) {
    if (enUnTexto(sinComentarios, m.index)) continue;
    const v = expresion(sinComentarios, m.index + m[0].length);
    if (!PARA_DECIR.test(v) || FRASE.test(v)) malas.push(`${linea(src, m.index)}: decir(${v.trim().slice(0, 140)})`);
  }
  // 3 · (0.2.5, Antigravity 2) `guia` is ONLY the guided message of src/guia.mjs (built from the catalogue), never a variable of its own.
  for (const m of sinComentarios.matchAll(/\b(?:const|let|var)\s+guia\s*=\s*/g)) {
    if (!/^guia(SinClave|CambiarClave|Tarjeta)\(/.test(sinComentarios.slice(m.index + m[0].length))) malas.push(`${linea(src, m.index)}: guia = ${expresion(sinComentarios, m.index + m[0].length).trim().slice(0, 100)}`);
  }
  for (const m of sinComentarios.matchAll(/\bguia\s*=(?!=)/g)) if (!/(const|let|var)\s+$/.test(sinComentarios.slice(Math.max(0, m.index - 8), m.index))) malas.push(`${linea(src, m.index)}: guia reassigned`);
  return malas;
}
/** src/guia.mjs builds the guided message: it may hold names and links, never a sentence of its own (all from the catalogue). */
export function frasesEnLaGuia(src) {
  const sinComentarios = src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, (x) => ' '.repeat(x.length)).replace(/\/\/.*$/gm, '');
  return [...sinComentarios.matchAll(new RegExp(FRASE.source, 'gu'))].map((m) => m[0]).filter((x) => !/^['"`](provider-key-wait-mcp\.json|utf8)['"`]$/.test(x));
}

test('decisión 5: no fixed sentence for the person in ANY file of the package (all through the catalogue)', () => {
  assert.ok(FICHEROS.length >= 18 && FICHEROS.includes('src/herramientas.mjs') && FICHEROS.includes('src/mas.mjs') && FICHEROS.includes('bin/nonimo-mcp.mjs'), FICHEROS.join(' '));
  for (const f of FICHEROS) assert.deepEqual(frasesFijas(leer(f)), [], f);
  // The errors the assistant passes on to the person: from the catalogue (no table of fixed English sentences in herramientas.mjs).
  assert.doesNotMatch(leer('src/herramientas.mjs'), /PARA_LA_PERSONA = Object\.freeze\(\{/);
});

test('B-09 planted reds: a fixed English tell_the_person, a person line printed as a literal, an English array element are caught', () => {
  const r1 = leer('src/r1.mjs');
  for (const [de, a] of [
    ["tell_the_person: T(lenguaDe(ctx), 'ext_lleno')", "tell_the_person: 'All the seats of your plan are taken.'"],
    ["tell_the_person: T(lenguaDe(ctx), 'p_abierto')", 'tell_the_person: `Your Gateway panel is open.`'],
    ['    viejo,\n', "    viejo ? 'Nothing was activated: paste the list in your dashboard.' : null,\n"],
  ]) { assert.equal(r1.split(de).length, 2, de); assert.ok(frasesFijas(r1.replace(de, a)).length > 0, `🌱 ${a} → NOT caught`); }
  const c = leer('src/conectar.mjs');
  const de = "decir(P('c_claves'));";
  assert.equal(c.split(de).length, 2);
  assert.ok(frasesFijas(c.replace(de, "decir('✓ Gateway keys saved in .env.');")).length > 0, '🌱 decir with a literal → NOT caught');
  // (decisión 5) The rest of the package: an error for the person, the disconnect question, an amount, a multi-line value, a `_for_the_person`.
  for (const [f, de, a] of [
    ['src/mas.mjs', "tell_the_person: paraLaPersona(ctx, 'err_not_available_yet')", 'tell_the_person: \'This is not available yet. Use the "Your Gateway" page.\''],
    ['src/deshacer.mjs', "tell_the_person: [paraLaPersona(ctx, 'des_hecho'), anulada", "tell_the_person: ['Done: your app is back to how it was before Nonimo.', anulada"],
    // (revisión 8) A sentence glued on after the first 60 characters, inside a ternary, or as a hole's value.
    ['src/mas.mjs', "tell_the_person: paraLaPersona(ctx, 'eq_despliegue') });", "tell_the_person: paraLaPersona(ctx, 'eq_despliegue') + ' Your IT person has everything they need now.' });"],
    ['src/mas.mjs', "hoyNo.length ? fraseDelEquipo(ctx, k.gw, 'inv_hoy_no', { quien: a(hoyNo) }, P.lengua) : null", "hoyNo.length ? 'Too many invitations went out today.' : null"],
    ['src/herramientas.mjs', "tell_the_person: paraLaPersona(ctx, 'vn_no_esta', { variable: nombre })", "tell_the_person: paraLaPersona(ctx, 'vn_no_esta', { variable: 'the key of your provider' })"],
    // decir() with a variable that holds a fixed sentence.
    ['src/conectar.mjs', "decir(P('c_enlazado', { gw: l.gateway }));", "const aviso = 'I will carry on by myself.'; decir(aviso);"],
    // (0.2.5, Antigravity 2) The guided message is ONLY src/guia.mjs's: a `guia` of one's own, or one changed afterwards, is caught.
    ['src/conectar.mjs', "const guia = guiaSinClave(", "const guia = { lineas: ['Paste your key in the panel please.'] } || guiaSinClave("],
    ['src/herramientas.mjs', "\n    tell_the_person: guia.lineas.join('\\n'),", "\n    tell_the_person: guia.lineas.join('\\n') + ' Then tell me when you are done.',"],
    ['src/conectar.mjs', "decir(guia.lineas.join('\\n'));", "guia = { lineas: ['Paste it in the panel please.'] }; decir(guia.lineas.join('\\n'));"],
    ['src/mas.mjs', "say: paraLaPersona(ctx, 'gasto_aprox',", "say: `about ${importe(usd)} ${L.currency}`, x: ('gasto_aprox',"],
    ['src/mas.mjs', "total_for_the_person: gastoVisible(ctx, Number(total.usd), L)", "total_for_the_person: `About ${total.usd} USD this month`"],
    ['src/herramientas.mjs', "tell_the_person: paraLaPersona(ctx, 'vn_no_esta', { variable: nombre })", "tell_the_person: `I can't find ${nombre} in this project.`"],
  ]) { const src = leer(f); assert.equal(src.split(de).length, 2, de); assert.ok(frasesFijas(src.replace(de, a)).length > 0, `🌱 ${f}: ${a} → NOT caught`); }
  const k = leer('src/confirmar.mjs');
  const dw = "waiting_line: T(tl, 'un_linea', nombresPara(p))";   // the line shown while waiting is the person's too
  assert.equal(k.split(dw).length, 2);
  assert.ok(frasesFijas(k.replace(dw, "waiting_line: 'Waiting for your click on the page'")).length > 0, '🌱 waiting_line literal → NOT caught');
  const dk = "tell_the_person: T(tl, op === 'conectar' ? 'cod_rechazado' : 'cod_rechazado_otro')";
  assert.equal(k.split(dk).length, 2);
  assert.ok(frasesFijas(k.replace(dk, "tell_the_person: 'Nothing was done.'")).length > 0, '🌱 confirmar literal → NOT caught');
});

const NUEVAS = Object.keys(catalogo('en')).filter((k) => /^(cod_|tope_|c_|sk_|p_|im_|ext_tope|ext_lleno|err_|ab_|la_que|rot_hecho|gasto_|eq_|des_|vn_|rot_app|rotate_app|rot_reconexion|install_keys_rota)/.test(k));
// The same words in English and in that language (a preposition and a file name), checked by hand: not English left over.
const IGUALES = new Set(['de:im_en_uno', 'it:im_en_uno']);

test('0.2.5 texts: every new text exists in every language, translated (not the English), with its holes', () => {
  assert.ok(NUEVAS.length >= 70, `new texts: ${NUEVAS.length}`);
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
  assert.deepEqual(nombresDelMercado({}, 'es'), { pagina: 'Tu Gateway', boton: 'Sí, conectar', asunto: 'Conecta tu asistente de IA a tu Gateway', actualizar: 'Actualizar', regenerar: 'Generar claves nuevas' });
  assert.deepEqual(nombresDelMercado({ LANG: 'es_MX.UTF-8' }), { pagina: 'Tu Gateway', boton: 'Sí, conéctalo', asunto: 'Vincula tu asistente de IA con tu Gateway', actualizar: 'Actualizar', regenerar: 'Generar claves nuevas' });
  assert.deepEqual(nombresDelMercado({}, 'en-AU'), { pagina: 'Your Nonimo Gateway', boton: 'Yep, connect it', asunto: 'Connect your AI assistant to your Gateway', actualizar: 'Update', regenerar: 'Generate new keys' });
  assert.equal(nombresDelMercado({}, 'en-gb').actualizar, 'Update now', 'the en-gb page says «Update now»');
  assert.deepEqual(nombresDelMercado({}, 'nl'), nombresDelMercado({}, 'en'), 'unknown → English');
  for (const l of IDIOMAS) {
    const t = texto({ NONIMO_LANG: l }, 'cod_dos', { codigo: 'ABCDEF', ...nombresDelMercado({}, l === 'es-vos' ? 'es-ar' : l) });
    assert.ok(t.includes('ABCDEF') && !/Connect your AI assistant"|\{/.test(t), `${l}: ${t}`);
  }
});

test('decisión 5 at run time: an error passed on to the person and the disconnect answers come in the person\'s language', async () => {
  const { mal, PARA_LA_PERSONA } = await import('../src/herramientas.mjs');
  const ctx = (l) => ({ env: { NONIMO_LANG: l }, secretos: { tapar: (t) => t } });
  const leerR = (r) => JSON.parse(r.content[0].text);
  assert.equal(leerR(mal(ctx('en'), 'trial_ended')).tell_the_person, PARA_LA_PERSONA.trial_ended);
  assert.equal(leerR(mal(ctx('en'), 'trial_ended')).tell_the_person, 'Your trial has ended. To keep going, add a payment method on the “Your Gateway” page.');
  assert.equal(leerR(mal(ctx('de'), 'trial_ended')).tell_the_person, 'Ihr Testzeitraum ist abgelaufen. Um weiterzumachen, hinterlegen Sie auf der Seite „Ihr Gateway“ eine Zahlungsmethode.');
  assert.match(leerR(mal(ctx('fr'), 'gateway_unreachable')).tell_the_person, /^Votre Gateway ne répond pas/);
  assert.match(leerR(mal({ ...ctx('en'), idioma: 'it' }, 'rate_limited_here')).tell_the_person, /^Riprova domani o fallo nella pagina «Il tuo Gateway»\.$/, '--idioma wins');
  for (const l of IDIOMAS) for (const e of Object.keys(PARA_LA_PERSONA)) {
    const t = leerR(mal(ctx(l), e)).tell_the_person;
    assert.ok(t && !t.includes('{'), `${l}.${e}`);
    if (l !== 'en') assert.notEqual(t, PARA_LA_PERSONA[e], `${l}.${e} is English`);
  }
});

test('0.2.5 Antigravity 2: src/guia.mjs (the guided message for both ways in) holds no sentence of its own; a planted one is caught', () => {
  const g = leer('src/guia.mjs');
  assert.deepEqual(frasesEnLaGuia(g), []);
  const de = "P('sk_crear'), ...orden.map(lineaDeProveedor),";
  assert.equal(g.split(de).length, 2);
  assert.ok(frasesEnLaGuia(g.replace(de, "'Create a key on the provider page first.', ...orden.map(lineaDeProveedor),")).length > 0, '🌱 a sentence in guia.mjs → NOT caught');
  const m = leer('src/herramientas.mjs');   // (revisión de 782abfa) esperarLaClave, for install_keys and set_provider_key
  const dm = 'guia.lineas.join';
  assert.ok(m.includes(dm));
  assert.ok(frasesFijas(m.replace("  const guia = guiaSinClave(", "  const guia = { lineas: ['Paste it in your panel now please.'] } ?? guiaSinClave(")).length > 0, '🌱 a guia of its own in herramientas.mjs → NOT caught');
});
