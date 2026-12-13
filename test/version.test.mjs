// F19 part 2 (ORQ-52): every install line pins the version from ONE constant (src/version.mjs), and nothing says @latest.
// (0.2.7, plan v2 H14) The pin is the EXACT version (VERSION), no longer the 0.2 line: the «Tu Gateway» page copies @nonimo/mcp@0.2.8.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION, LINEA, PAQUETE, NPX } from '../src/version.mjs';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const ESTE = fileURLToPath(import.meta.url);

/** Every text file of the repo (no .git, no node_modules), this test excluded (it names the bad forms on purpose). */
function ficheros(d = RAIZ, fuera = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', 'node_modules'].includes(e.name)) continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) ficheros(f, fuera);
    else if (/\.(mjs|js|json|md|txt|ya?ml|toml)$/.test(e.name) && f !== ESTE) fuera.push(f);
  }
  return fuera;
}

/** The lines of a text that break the rule: @latest, another pin than the exact version, or an npx/args line with no pin at all. */
export function usosMalos(texto) {
  const malos = [];
  texto.split('\n').forEach((l, i) => {
    if (/@latest\b/.test(l)) malos.push([i + 1, l]);
    for (const m of l.matchAll(/@nonimo\/mcp@([A-Za-z0-9.^~*-]+)/g)) if (m[1] !== VERSION) malos.push([i + 1, l]);
    if (/npx[^\n]*@nonimo\/mcp(?!@)/.test(l) || /["'`]-y["'`],\s*["'`]@nonimo\/mcp["'`]/.test(l)) malos.push([i + 1, l]);
  });
  return malos;
}

test('one constant: VERSION, the package and the npx line all come from src/version.mjs (the exact version)', () => {
  assert.equal(VERSION, JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version);
  assert.equal(LINEA, '0.2'); assert.equal(PAQUETE, `@nonimo/mcp@${VERSION}`); assert.equal(NPX, `npx -y @nonimo/mcp@${VERSION}`);
});

test('every surface in the repo pins the exact @nonimo/mcp version and none says @latest (and the scan catches the bad forms)', () => {
  const vistos = [];
  for (const f of ficheros()) {
    const t = fs.readFileSync(f, 'utf8');
    assert.deepEqual(usosMalos(t), [], path.relative(RAIZ, f));
    if (t.includes(PAQUETE)) vistos.push(path.relative(RAIZ, f));
  }
  for (const f of ['llms.txt', 'README.md', 'smithery.yaml', 'plugin/.mcp.json']) assert.ok(vistos.includes(f), `${f} carries the pinned line`);
  // Planted reds: what 0.2.3 used to say must be caught.
  for (const malo of ['claude mcp add nonimo -- npx -y @nonimo/mcp@latest', '"args": ["-y", "@nonimo/mcp@0.2.3"]', '`npx -y @nonimo/mcp` (one line per assistant)',
    "args: ['-y', '@nonimo/mcp']", 'npx -y @nonimo/mcp@^0.2 conectar', 'npx -y @nonimo/mcp@0.2 conectar']) assert.ok(usosMalos(malo).length > 0, malo);
  assert.deepEqual(usosMalos(`npx -y @nonimo/mcp@${VERSION} conectar --gateway x · https://github.com/nonimoai/nonimo-mcp/releases/latest`), []);
});

test('the code builds its lines from the constant (no literal pin in src/ or instalar/ outside version.mjs)', () => {
  for (const d of ['src', 'instalar']) for (const f of fs.readdirSync(path.join(RAIZ, d)).filter((x) => x.endsWith('.mjs') && x !== 'version.mjs')) {
    const t = fs.readFileSync(path.join(RAIZ, d, f), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    assert.ok(!/@nonimo\/mcp@/.test(t), `${d}/${f} writes the pin itself instead of using src/version.mjs`);
  }
});

// (0.2.8) The README that npm shows and llms.txt link the release of THIS version (a tag page answers 200; releases/latest is a 302 and
// would also point at a newer version than the README describes). The websites keep the stable releases/latest link (instalar/paginas.mjs).
test('README and llms.txt link the GitHub release of this exact version', () => {
  for (const f of ['README.md', 'llms.txt']) {
    const t = fs.readFileSync(path.join(RAIZ, f), 'utf8');
    const enlaces = t.match(/https:\/\/github\.com\/nonimoai\/nonimo-mcp\/releases\/[^\s)]+/g) ?? [];
    assert.ok(enlaces.length > 0, `${f} has no release link`);
    for (const e of enlaces) assert.match(e, new RegExp(`/releases/(tag|download)/v${VERSION.replace(/\./g, '\\.')}(/|$)`), `${f}: ${e} is not the v${VERSION} release`);
  }
});
