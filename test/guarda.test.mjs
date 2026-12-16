// The publish guard: only GitHub Actions with provenance. No local publish, not even with the old opt-in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const GUARDA = join(RAIZ, 'publicar', 'guarda-publicar.mjs');
const LIMPIO = Object.fromEntries(Object.entries(process.env).filter(([k]) =>
  !/^(GITHUB_ACTIONS|NONIMO_PUBLICAR_SIN_PROVENANCE|npm_config_provenance|NPM_CONFIG_PROVENANCE)$/i.test(k)));
const guarda = (extra) => spawnSync(process.execPath, [GUARDA], { env: { ...LIMPIO, ...extra }, encoding: 'utf8' });

test('publish guard: only GitHub Actions with provenance gets through', () => {
  const pkg = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
  assert.equal(pkg.publishConfig.provenance, undefined, 'provenance is asked for by the workflow, never forced in publishConfig');
  assert.equal(pkg.repository.url, 'git+https://github.com/nonimoai/nonimo-mcp.git', 'provenance checks the repository URL');
  assert.match(pkg.scripts.prepublishOnly, /^node publicar\/guarda-publicar\.mjs && node publicar\/sin-comentarios\.mjs --check \. && npm test$/);
  assert.ok(!pkg.files.some((f) => f.startsWith('publicar')), 'the guard is not shipped');

  for (const env of [{}, { NONIMO_PUBLICAR_SIN_PROVENANCE: '1' }, { NONIMO_PUBLICAR_SIN_PROVENANCE: 'true' },
    { NPM_CONFIG_PROVENANCE: 'true' }, { npm_config_provenance: 'true' },
    { GITHUB_ACTIONS: 'true' }, { GITHUB_ACTIONS: 'true', NPM_CONFIG_PROVENANCE: 'false' }, { GITHUB_ACTIONS: '1', NPM_CONFIG_PROVENANCE: 'true' }]) {
    const r = guarda(env);
    assert.notEqual(r.status, 0, `must stop with ${JSON.stringify(env)}`);
    assert.match(r.stderr, /PUBLICAR\.md/);
  }
  assert.equal(guarda({ GITHUB_ACTIONS: 'true', NPM_CONFIG_PROVENANCE: 'true' }).status, 0);
  assert.equal(guarda({ GITHUB_ACTIONS: 'true', npm_config_provenance: 'true' }).status, 0);
});

test('publish guard: the versions in package.json and the code agree', () => {
  const v = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).version;
  assert.match(readFileSync(join(RAIZ, 'src', 'version.mjs'), 'utf8'), new RegExp(`export const VERSION = '${v.replaceAll('.', '\\.')}';`));
  assert.match(readFileSync(join(RAIZ, 'src', 'red.mjs'), 'utf8'), new RegExp(`nonimo-mcp/${v.replaceAll('.', '\\.')}'`));
});

test('publish guard: a real `npm publish --dry-run` from a laptop stops before anything', { skip: spawnSync('npm', ['-v']).status !== 0 && 'npm not found' }, () => {
  for (const extra of [{}, { NONIMO_PUBLICAR_SIN_PROVENANCE: '1' }]) {
    const r = spawnSync('npm', ['publish', '--dry-run'], { cwd: RAIZ, env: { ...LIMPIO, ...extra }, encoding: 'utf8' });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr + r.stdout, /PUBLICAR\.md/);
  }
});
