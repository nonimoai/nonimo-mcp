// 0.2.10 · «1 personas», «1 minutos», «1 datos»: never. The number 1 goes through EVERY sentence for the person that has a number, in the 8 languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IDIOMAS, claves, catalogo, texto } from '../src/textos.mjs';
import { CON_NUMERO, TEXTOS_DE_UNO } from '../src/textos-uno.mjs';
import { IDIOMAS_FINALES, mensajeFinal } from '../src/final.mjs';

// Every {hole} of the catalogue is one or the other: a new one has to be put here, and its sentence looked at with a 1.
const NUMEROS = ['n', 'l', 'd', 's', 'min', 'minutos', 'tapados', 'devueltos', 'usadas', 'total'];
const TEXTOS = ['navegador', 'linea', 'tienda', 'host', 'plan', 'donde', 'prov', 'correo', 'accion', 'gw', 'carpeta', 'antes', 'final', 'variable', 'origen', 'cual', 'cuenta', 'nombre', 'fin', 'lista', 'claude', 'cambio', 'id',
  'sistema', 'p', 'despues', 'codigo', 'pagina', 'boton', 'asunto', 'error', 'que', 'f', 'enlace', 'importe', 'moneda', 'quien', 'variables', 'ficheros', 'claves', 'hora', 'opcion', 'actualizar', 'ajustes', 'seccion', 'apartado',
  'activar', 'regenerar', 'defecto', 'siguiente', 'opciones', 'alias', 'ruta'];
// Sentences that never get a 1, because their caller has another one for it (im_un_nombre, im_docs_1, im_en_uno), or where it is a fraction («1 de 1»).
const NUNCA_UNO = { im_en_varios: ['n'], im_nombres_1: ['n'], im_nombres_n: ['n', 'l'], im_docs_n: ['d'], eq_sin_puestos: ['usadas', 'total'] };
const agujeros = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

// What may come after «1», and the words that speak of several things in the sentences of CON_NUMERO.
const TRAS_EL_1 = { en: /^(name|possible|more minute\b|one-word)/, es: /^(nombre\b|posible nombre\b|minuto\b)/, 'es-vos': /^(nombre\b|posible nombre\b|minuto\b)/, de: /^(Name\b|möglicher Name\b|Minute\b)/,
  fr: /^(nom\b|minute\b)/, it: /^(nome\b|possibile nome\b|minuto\b)/, pt: /^(nome\b|possível nome\b|minuto\b)/, 'pt-br': /^(nome\b|possível nome\b|minuto\b)/ };
const VARIOS = { en: /\b(names|them|they|minutes|which ones|these terms)\b/i, es: /\b(nombres|minutos|los que|añadirlos|cuáles|todos|estos términos|los (añado|veo)|se tapan|taparían|de ellos)\b/i,
  'es-vos': /\b(nombres|minutos|los que|agregarlos|cuáles|todos|estos términos|los (agrego|veo)|se tapan|taparían|de ellos)\b/i, de: /\b(Minuten|die gewünschten|welche|werden sie|diese Begriffe|Mögliche Namen|warten \d|warten: )\b/,
  fr: /\b(noms|minutes|ceux à|lesquels|ces termes|ils|les ajoute)\b/i, it: /\b(nomi|minuti|quelli|quali|questi termini|aggiungerli|vengono|li)\b/i, pt: /\b(nomes|minutos|quais|estes termos|adicioná-los|os que|ficarem|seriam)\b/i,
  'pt-br': /\b(nomes|minutos|quais|estes termos|adicioná-los|os que|eles|sejam|seriam)\b/i };

test('every hole of the catalogue is known as a number or as a text, and every sentence with a number has its «one»', () => {
  for (const k of claves()) for (const a of agujeros(catalogo('en')[k])) {
    assert.ok(NUMEROS.includes(a) !== TEXTOS.includes(a), `${k}: is {${a}} a number? Put it in this test and, if it is, its sentence in src/textos-uno.mjs`);
    if (NUMEROS.includes(a) && !/_1$/.test(k) && !NUNCA_UNO[k]?.includes(a) && !/^pf_resumen/.test(k) && a !== 's') assert.ok(CON_NUMERO[k]?.includes(a), `${k} {${a}}: what does it say with 1?`);
  }
  for (const k of Object.keys(CON_NUMERO)) for (const l of IDIOMAS) assert.ok(catalogo(l)[`${k}_1`], `${l}.${k}_1`);
  for (const l of IDIOMAS) assert.deepEqual(Object.keys(TEXTOS_DE_UNO[l]).sort(), Object.keys(TEXTOS_DE_UNO.en).sort(), l);
});

test('with 1, no sentence speaks of several, in any language; with 0, 2 and 15 it is the usual one', () => {
  let vistas = 0;
  for (const l of IDIOMAS) for (const k of claves()) {
    const suyos = agujeros(catalogo(l)[k]).filter((a) => NUMEROS.includes(a) && !NUNCA_UNO[k]?.includes(a));
    const todos = [...new Set([...suyos, ...(CON_NUMERO[k] ?? [])])];
    if (!todos.length) continue;
    const relleno = { f: 'a.txt', lista: 'Acme', donde: 'X', que: 'Y' };
    for (const uno of todos) {
      const t = texto({ lang: l }, k, { ...Object.fromEntries(todos.map((a) => [a, 7])), ...relleno, [uno]: 1 });
      vistas += 1;
      for (const m of t.matchAll(/(?<![\d.,])1 (\p{L}.*)$/gu)) assert.match(m[1], TRAS_EL_1[l], `${l}.${k}: «${t}»`);
      if (CON_NUMERO[k]?.includes(uno)) assert.doesNotMatch(t, VARIOS[l], `${l}.${k}`);
    }
    for (const n of [0, 2, 15]) assert.equal(texto({ lang: l }, k, { ...relleno, ...Object.fromEntries(todos.map((a) => [a, n])) }), catalogo(l)[k].replace(/\{(\w+)\}/g, (_, a) => relleno[a] ?? n), `${l}.${k} ${n}`);
  }
  assert.ok(vistas >= 8 * 15, `${vistas}`);
});

test('the closing message says one detail with 1, in every language', () => {
  for (const l of IDIOMAS_FINALES) {
    const t = JSON.stringify(mensajeFinal(l, 1) ?? ''); assert.doesNotMatch(t, /(?<!\d)1 (personal details|datos personales|personenbezogene Angaben|données|dati|dados)/, l);
  }
});

test('no sentence for the person is built by hand around a number outside the catalogue', () => {
  const PLURAL = /\$\{[^}]+\} (?:personas|minutos|datos|nombres|archivos|people|persone|pessoas|personnes|Personen|minuti|Minuten|noms|nomi|nomes)\b/;
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter((x) => x.endsWith('.mjs') && x !== 'final.mjs')) {
    fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n').forEach((x, i) => assert.doesNotMatch(x, PLURAL, `${f}:${i + 1}`));
  }
});
