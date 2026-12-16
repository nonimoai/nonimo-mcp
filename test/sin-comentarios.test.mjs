// What npm gets has no comments and the same code. Works on a copy: the repository is never rewritten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const correr = (...a) => spawnSync(process.execPath, [join(RAIZ, 'publicar', 'sin-comentarios.mjs'), ...a], { encoding: 'utf8' });
const carpeta = (t) => { const d = mkdtempSync(join(tmpdir(), 'nonimo-sc-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };

test('package without comments: the real bin/ and src/, and it still starts', (t) => {
  const d = carpeta(t);
  for (const x of ['bin', 'src', 'package.json', 'llms.txt', 'README.md']) cpSync(join(RAIZ, x), join(d, x), { recursive: true });
  const r = correr(d);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /same syntax tree/);
  assert.equal(correr('--check', d).status, 0);
  assert.ok(readFileSync(join(d, 'bin', 'nonimo-mcp.mjs'), 'utf8').startsWith('#!/usr/bin/env node\n'), 'the shebang stays');
  const v = spawnSync(process.execPath, [join(d, 'bin', 'nonimo-mcp.mjs'), '--version'], { encoding: 'utf8', timeout: 10000, input: '' });
  assert.equal(v.status, 0, v.stderr);
});

test('package without comments: strings, templates and regular expressions that look like comments stay', (t) => {
  const d = carpeta(t);
  mkdirSync(join(d, 'src')); writeFileSync(join(d, 'package.json'), '{}');
  const f = join(d, 'src', 'a.mjs');
  writeFileSync(f, "#!/usr/bin/env node\n// fuera\nexport const u = 'https://nonimo.ai'; // fuera\nexport const r = /[/]\\/\\*/g;\n"
    + "export const p = `a // dentro\n   \n/* dentro */ ${ /* fuera */ 1 }`;\nexport function x() {\n  return /* fuera\n  */ 5;\n}\n");
  assert.equal(correr('--check', d).status, 1, 'comments are seen');
  assert.equal(correr(d).status, 0);
  const s = readFileSync(f, 'utf8');
  assert.ok(!s.includes('fuera'), s);
  assert.ok(s.includes("'https://nonimo.ai'") && s.includes('/[/]\\/\\*/g') && s.includes('a // dentro\n   \n/* dentro */'), s);
  assert.match(s, /return\s*\n/, 'the line break after return stays');
});

test('package without comments: a file that does not parse stops everything, nothing is written', (t) => {
  const d = carpeta(t);
  mkdirSync(join(d, 'src')); writeFileSync(join(d, 'package.json'), '{}');
  writeFileSync(join(d, 'src', 'a.mjs'), '// a\nexport const a = 1;\n'); writeFileSync(join(d, 'src', 'b.mjs'), 'export const = ;\n');
  assert.equal(correr(d).status, 1);
  assert.equal(readFileSync(join(d, 'src', 'a.mjs'), 'utf8'), '// a\nexport const a = 1;\n');
});

test('package without comments: both published files (npm and .mcpb) go through it', () => {
  const w = readFileSync(join(RAIZ, '.github', 'workflows', 'npm-publicar.yml'), 'utf8');
  const [npm, mcpb] = [w.slice(w.indexOf('\n  publish:'), w.indexOf('\n  mcpb:')), w.slice(w.indexOf('\n  mcpb:'), w.indexOf('\n  registry:'))];
  for (const [trozo, antesDe] of [[npm, 'npm publish --provenance'], [mcpb, 'cp -R bin src']]) {
    const i = trozo.indexOf('sin-comentarios.mjs .');
    assert.ok(i > 0 && i < trozo.indexOf(antesDe), `before «${antesDe}»`);
    assert.ok(trozo.includes('sin-comentarios.mjs --check .'));
  }
});

test('package without comments: called through a symbolic link (folder or file) it still looks and cleans', { skip: process.platform === 'win32' }, (t) => {
  const d = carpeta(t);
  symlinkSync(join(RAIZ, 'publicar'), join(d, 'enlace'));
  symlinkSync(join(RAIZ, 'publicar', 'sin-comentarios.mjs'), join(d, 'otro-nombre.mjs'));
  for (const guion of [join(d, 'enlace', 'sin-comentarios.mjs'), join(d, 'otro-nombre.mjs')]) {
    const p = mkdtempSync(join(d, 'paquete-')); mkdirSync(join(p, 'src')); writeFileSync(join(p, 'package.json'), '{}');
    writeFileSync(join(p, 'src', 'a.mjs'), '// fuera\nexport const a = 1;\n');
    const por = (...a) => spawnSync(process.execPath, [guion, ...a], { encoding: 'utf8' });
    assert.equal(por('--check', p).status, 1, `${guion}: a comment is there and it must say so`);
    assert.equal(por(p).status, 0);
    assert.equal(readFileSync(join(p, 'src', 'a.mjs'), 'utf8'), 'export const a = 1;\n');
    assert.equal(por('--check', p).status, 0);
  }
});

test('package without comments: npm publish stops by itself when a comment is left (prepublishOnly), before the tests', () => {
  const s = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).scripts;
  const pasos = s.prepublishOnly.split(' && ');
  const i = pasos.indexOf('node publicar/sin-comentarios.mjs --check .');
  assert.ok(i > 0 && i < pasos.indexOf('npm test'), s.prepublishOnly);
  assert.ok(!s.test.includes('sin-comentarios'), 'local tests run with the comments in place');
});
