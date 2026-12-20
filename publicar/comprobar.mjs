import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const raiz = new URL('..', import.meta.url).pathname;
const ficheros = ['bin', 'src'].flatMap((d) => readdirSync(join(raiz, d), { recursive: true })
  .filter((f) => f.endsWith('.mjs')).map((f) => join(raiz, d, f)));
let mal = 0;
for (const f of ficheros) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) { mal++; console.error(r.stderr); }
}
const v = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8')).version;
if (!readFileSync(join(raiz, 'src/version.mjs'), 'utf8').includes(`'${v}'`)) { mal++; console.error(`src/version.mjs != ${v}`); }
const ayuda = spawnSync(process.execPath, [join(raiz, 'bin/nonimo-mcp.mjs')], { input: '', encoding: 'utf8', timeout: 5000 });
if (ayuda.error) { mal++; console.error(ayuda.error.message); }
console.log(`${ficheros.length} files checked, ${mal} problems`);
process.exit(mal ? 1 : 0);
