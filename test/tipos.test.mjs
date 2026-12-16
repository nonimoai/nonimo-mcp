// ORQ-54 · S4 (15-dic-2026) · The kind of each name (project, machine, product, code) and what a letter or a note gives away, in the six
// languages. Made-up company, one folder per language (test/fixtures/idiomas), and Joaquín's Vallelozano folder for Spanish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pistasDelTexto, terminosDeFichero, tipoDeCabecera } from '../src/vocabulario.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'idiomas');

for (const l of ['en', 'de', 'fr', 'it', 'pt']) {
  test(`${l}: every name of the folder comes out, with its kind; nicknames and codes of the letter wait as «by its shape»`, () => {
    const D = path.join(DIR, l); const todo = new Map();
    for (const f of fs.readdirSync(D).filter((x) => !x.endsWith('.json')).sort()) {
      const t = fs.readFileSync(path.join(D, f), 'utf8'); const e = f.split('.').pop();
      const r = terminosDeFichero(t, e, { nombre: f });
      for (const x of r.terminos) { const k = x.toLowerCase(); todo.set(k, { ...todo.get(k), f: r.tipos[k] ?? todo.get(k)?.f }); }
      if (e !== 'csv') for (const p of pistasDelTexto(t)) { const k = p.t.toLowerCase(); todo.set(k, { f: p.f, ...todo.get(k), p: p.p }); }
    }
    const esperado = JSON.parse(fs.readFileSync(path.join(D, 'expected.json'), 'utf8'));
    for (const [k, ts] of Object.entries(esperado)) for (const t of ts) {
      const x = todo.get(t.toLowerCase()); assert.ok(x, `${l}: «${t}» leaks`);
      if (k !== 'codigo') assert.equal(x.f ?? 'empresa', k, `${l}: «${t}»`);
    }
    assert.ok([...todo.values()].some((x) => x.p === 'no_se_nombra'), 'the client the note says is never named');
  });
}

test('the hints of a text: a nickname only after a machine, a name only if the note says so, a code but never a numbering', () => {
  const p = (t) => pistasDelTexto(t).map((x) => [x.t, x.f, x.p]);
  assert.deepEqual(p('Llevad la excavadora «Pepa» y la EX-19.'), [['Pepa', 'maquina', 'por_forma'], ['EX-19', 'codigo', 'por_forma']]);
  assert.deepEqual(p('> «Cliente Delta» es el inversor del Plan Halcón y no se\n> nombra fuera de la casa.'.replace(/> /g, '')), [['Cliente Delta', null, 'no_se_nombra']]);
  assert.deepEqual(p('# Obras en curso · Construcciones Vallelozano (diciembre 2026)'), [['Construcciones Vallelozano', null, 'columna']]);
  for (const t of ['Dijo «Hola» y se fue.', 'El informe «Anual» ya está.', '# Notas de la reunión · Proyecto', 'Metallbau GmbH', 'The Removals',
    Array.from({ length: 14 }, (_, i) => `BT-${20 + i}`).join(' ')]) assert.deepEqual(p(t), [], t);
});

test('what a header says: the kind of its column', () => {
  for (const [c, k] of [['Nombre en clave', 'proyecto'], ['Code name', 'proyecto'], ['Nom de code', 'proyecto'], ['obra_actual', 'proyecto'], ['Producto', 'producto'], ['Maschine', 'maquina'], ['Cliente', null]]) assert.equal(tipoDeCabecera(c), k, c);
  assert.equal(tipoDeCabecera('mote', ['codigo', 'mote', 'operario']), 'maquina'); assert.equal(tipoDeCabecera('mote', ['cliente', 'mote']), null);
});

// In another process: a loop that grows with the square of the text never comes back, and a test cannot interrupt itself.
test('a text as big as the connector takes (20 MB) is read in seconds, however it is written', () => {
  const modulo = new URL('../src/vocabulario.mjs', import.meta.url).href;
  for (const trozo of ['"Aaa" ', '"Aaa" no se nombra ', 'A', 'Aa', '\\n', 'Aa de ']) {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', `const { pistasDelTexto } = await import('${modulo}');
      const n = 20 * 1024 * 1024; const v = '${trozo}'; pistasDelTexto('x. ' + v.repeat(Math.ceil(n / v.length)).slice(0, n)); console.log('done');`], { timeout: 60_000, encoding: 'utf8' });
    assert.equal(r.stdout.trim(), 'done', `20 MB of «${trozo}»: ${r.signal ?? r.stderr}`);
  }
});

test('a note reaches its own sentence, also in the middle of a long text, and not the next one', () => {
  const p = (t) => pistasDelTexto(t).filter((x) => x.p === 'no_se_nombra').map((x) => x.t);
  const relleno = 'Texto de relleno sin nada que ver. '.repeat(200);
  assert.deepEqual(p(`${relleno}El inversor, «Cliente Delta», no se nombra fuera. ${relleno}`), ['Cliente Delta']);
  assert.deepEqual(p(`${relleno}No se nombra a nadie. El inversor es «Cliente Delta». ${relleno}`), []);
});
