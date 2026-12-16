// Takes the comments out of bin/ and src/ before publishing. Not shipped (`files` leaves publicar/ out). The repository keeps them.
//   node publicar/sin-comentarios.mjs <folder>           rewrites <folder>/bin/*.mjs and <folder>/src/**/*.mjs without comments
//   node publicar/sin-comentarios.mjs --check <folder>   changes nothing; exit 1 if a comment is left
// The code does not change: each file is parsed before and after, and both syntax trees must be the same, or nothing is written.
// The parser is the acorn inside Node (the package has no dependencies); without it, this stops and nothing is published.
import { readFileSync, writeFileSync, readdirSync, existsSync, realpathSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const YO = fileURLToPath(import.meta.url);

export const ficheros = (raiz) => ['bin', 'src'].flatMap((d) => existsSync(join(raiz, d))
  ? readdirSync(join(raiz, d), { recursive: true }).filter((f) => /\.m?js$/.test(f)).map((f) => join(raiz, d, f)) : []).sort();

const leer = (acorn, texto) => {
  const comentarios = [];
  const arbol = acorn.parse(texto, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true,
    onComment: (bloque, dentro, a, b) => { if (!(a === 0 && texto.startsWith('#!'))) comentarios.push([a, b]); } });
  return { comentarios, arbol: JSON.stringify(arbol, (k, v) => (k === 'start' || k === 'end' ? undefined : typeof v === 'bigint' ? `${v}n` : v)) };
};

export function limpiar(acorn, texto) {
  const antes = leer(acorn, texto);
  let t = '', i = 0;
  // a comment becomes a space, or its own line breaks, so two words never join and automatic semicolons stay where they were
  for (const [a, b] of antes.comentarios) { t += texto.slice(i, a) + (texto.slice(a, b).replace(/[^\n]/g, '') || ' '); i = b; }
  t += texto.slice(i);
  // Only the lines a comment touched are tidied: text inside a template literal is never looked at.
  const tocadas = new Set();
  for (const [a, b] of antes.comentarios) {
    const n = texto.slice(0, a).split('\n').length - 1;
    for (let x = n; x <= n + texto.slice(a, b).split('\n').length - 1; x++) tocadas.add(x);
  }
  const limpio = t.split('\n').map((l, n) => (tocadas.has(n) ? l.trimEnd() : l)).filter((l, n) => l !== '' || !tocadas.has(n)).join('\n');
  const despues = leer(acorn, limpio);
  if (despues.comentarios.length) throw new Error('a comment is left');
  if (despues.arbol !== antes.arbol) throw new Error('the code would change');
  return { limpio, quitados: antes.comentarios.length };
}

function principal(args) {
  const soloMirar = args[0] === '--check';
  const raiz = args[soloMirar ? 1 : 0];
  if (!raiz || !existsSync(join(raiz, 'package.json'))) throw new Error('usage: sin-comentarios.mjs [--check] <package folder>');
  const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');
  const lista = ficheros(raiz);
  if (!lista.length) throw new Error('no files in bin/ or src/');
  // everything is worked out first: if one file fails, none is written
  const hechos = lista.map((f) => { try { return [f, limpiar(acorn, readFileSync(f, 'utf8'))]; } catch (e) { throw new Error(`${f}: ${e.message}`); } });
  const total = hechos.reduce((a, [, r]) => a + r.quitados, 0);
  if (soloMirar) { console.log(`${lista.length} files, ${total} comments`); return total ? 1 : 0; }
  for (const [f, r] of hechos) writeFileSync(f, r.limpio);
  console.log(`${lista.length} files, ${total} comments removed, same syntax tree`);
  return 0;
}

// Called or only imported? Both paths are compared resolved: through a symbolic link (/tmp on a Mac) it must work, never end in silence with 0.
const real = (f) => { try { return realpathSync.native(f); } catch { return null; } };
const llamado = process.argv[1] ?? '';
const soyYo = real(llamado) === real(YO);
if (!soyYo && basename(llamado) === basename(YO)) { console.error('sin-comentarios: cannot tell how it was called, nothing done'); process.exit(1); }
if (soyYo) {
  if (!process.execArgv.includes('--expose-internals')) {
    const r = spawnSync(process.execPath, ['--expose-internals', YO, ...process.argv.slice(2)], { stdio: 'inherit', cwd: process.cwd() });
    process.exit(r.status ?? 1);
  }
  try { process.exit(principal(process.argv.slice(2))); } catch (e) { console.error(`sin-comentarios: ${e.message}`); process.exit(1); }
}
