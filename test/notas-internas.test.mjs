// 0.2.10 · What ships without comments still ships its STRINGS, and some go to the assistants (the server's instructions, the tool
// descriptions). None may carry an internal note: a decision («D40»), a session («ORQ-…»), a finding («H4»), a name. The strings and the
// templates are taken with the JavaScript parser inside Node, so a comment never counts, here or in the clean package.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const NOTA = /\bORQ[-\s]?\d|\bORQ\b|\((?:[A-Z]{1,2}-?\d{1,3}[a-z]?)(?:[,)\s])|\b[DH]\d{1,2}\b(?!:)|\b(?:decisi[oó]n|revisi[oó]n|hallazgo|promesa|ensayo) (?:[A-Z]?-?\d|[A-Z]{1,2}-)|\bJoaqu[ií]n\b|\bAntigravity \d|\bVERIF-|\b(?:S\d{1,2}b?) ?(?:→|·)/;
/** Runs in a child with --expose-internals: prints every string and template piece of the given sources, as JSON. */
const HIJO = `const a=require('internal/deps/acorn/acorn/dist/acorn');const o={};for(const [f,t] of Object.entries(JSON.parse(require('fs').readFileSync(0,'utf8')))){o[f]=[];for(const k of a.tokenizer(t,{ecmaVersion:'latest',sourceType:'module',allowHashBang:true}))if(k.type.label==='string'||k.type.label==='template')o[f].push(k.value)}console.log(JSON.stringify(o))`;
function cadenas(fuentes) {
  const r = spawnSync(process.execPath, ['--expose-internals', '-e', HIJO], { input: JSON.stringify(fuentes), encoding: 'utf8', maxBuffer: 64 << 20 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
const notas = (fuentes) => Object.entries(cadenas(fuentes)).flatMap(([f, xs]) => xs.filter((x) => NOTA.test(x)).map((x) => `${f}: ${x.slice(0, 120)}`));
const fuentes = Object.fromEntries(['bin', 'src'].flatMap((d) => fs.readdirSync(`${RAIZ}${d}`).filter((f) => f.endsWith('.mjs')).map((f) => [`${d}/${f}`, fs.readFileSync(`${RAIZ}${d}/${f}`, 'utf8')])));

test('no string that ships carries an internal note (comments do not count); planted ones are caught', () => {
  assert.ok(Object.keys(fuentes).length >= 20);
  assert.deepEqual(notas(fuentes), []);
  const s = fuentes['src/servidor.mjs']; const de = "'- This conversation with you does NOT go"; assert.equal(s.split(de).length, 2);
  for (const n of ['(D40)', '(ORQ-54)', '(H4)', 'ORQ53', 'decisión 27:', '(revisión M1)', 'Joaquín:']) assert.equal(notas({ x: s.replace(de, `'- ${n} This conversation with you does NOT go`) }).length, 1, `🌱 ${n} → NOT caught`);
  assert.equal(notas({ x: 'const a = `uno ${1} (D40) dos`;' }).length, 1, '🌱 in a template');
  assert.deepEqual(notas({ x: "// (D40) a comment\nconst a = 'EX-19 and GT-40, a Gateway H100, your code ABCDEF';" }), []);
});

test('what the assistants really receive is clean too: the instructions and the tools, as the server gives them', async () => {
  const { INSTRUCCIONES } = await import('../src/servidor.mjs'); const { herramientas } = await import('../src/herramientas.mjs');
  for (const t of [INSTRUCCIONES, JSON.stringify(herramientas()), fs.readFileSync(`${RAIZ}llms.txt`, 'utf8')]) assert.doesNotMatch(t, NOTA);
});
