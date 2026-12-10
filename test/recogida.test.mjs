// 0.2.5 (prueba de extremo a extremo contra un Gateway real de pruebas) The person takes a while to confirm the code: the Worker allows one
// pick-up every `intervalo` seconds (gwagente.js: 5 s; sooner → 429 `despacio`). Seen on the wire: 409 pendiente → 429 → 409 → 429 → exit 1
// («✗ link_account: despacio»). It must stay «still waiting» (exit 2): wait for the gap before the first pick-up of each run, and take a
// 429 `despacio` as «not confirmed yet». A fake Worker with the same rule (the gap scaled down); fetch is replaced: nothing leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const HUECO = 100;   // the Worker's gap between two pick-ups, in ms (5 s in production)

function conWorker({ siempreDespacio = false } = {}) {
  const vistos = [];
  let ultimo = 0;
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    const c = JSON.parse(o.body ?? '{}');
    const j = (estado, json) => { vistos.push(`${c.accion} ${estado}`); return new Response(JSON.stringify(json), { status: estado, headers: { 'content-type': 'application/json' } }); };
    if (c.accion === 'iniciar') return j(200, { ok: true, dispositivo: 'b'.repeat(64), codigo: 'QWERTY', caduca_ms: Date.now() + 15 * 60000, intervalo: 5 });
    if (siempreDespacio || Date.now() - ultimo < HUECO) return j(429, { ok: false, motivo: 'despacio', error: 'despacio', intervalo: 5 });
    ultimo = Date.now();
    return j(409, { ok: false, motivo: 'pendiente', error: 'pendiente', intervalo: 5 });
  };
  return { vistos, fin: () => { globalThis.fetch = fetchReal; } };
}

/** The checks a planted red must break, against confirmar.mjs at `modulo`. → the list of what went wrong. */
export async function comprobarRecogida(modulo) {
  const { porLaPagina } = await import(pathToFileURL(modulo).href + `?v=${Math.random()}`);
  const mal = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-recogida-'));
  const datos = { clave: 'link:gw123456', gw: { id: 'gw123456', base: 'https://gw123456.gw.nonimo.ai' }, correo: 'titular@example.test', op: 'conectar' };
  const vuelta = (espera, extra = {}) => porLaPagina({ env: { NONIMO_CONFIG_DIR: dir, NODE_TEST_CONTEXT: '1', NONIMO_TEST_OPEN: 'no', NONIMO_API: 'https://api.nonimo.eu', NONIMO_LINK_WAIT_MS: String(espera), NONIMO_PICKUP_MS: String(HUECO + 10), LANG: 'en_US.UTF-8', ...extra }, cwd: dir, secretos: { apuntar() {} } }, datos, (o) => o);
  const esperando = (r, que) => { if (r.si !== false || r.r?.status !== 'confirm_on_the_nonimo_page' || r.r?.waiting !== true || r.r?.error) mal.push(`${que}: not «still waiting»: ${JSON.stringify(r.r ?? r)}`); };
  let w = conWorker();
  try {
    await vuelta(150);                      // iniciar: the code
    esperando(await vuelta(150), 'run 1');  // pick-ups until the deadline (the last one just now)
    esperando(await vuelta(30), 'run 2');   // the next run right away, with little time left: the case that went to exit 1
    esperando(await vuelta(400), 'run 3');
    const n429 = w.vistos.filter((x) => x === 'recoger 429').length;
    if (n429) mal.push(`asked too soon: ${n429} × 429 (${w.vistos.join(', ')})`);
    if (!w.vistos.includes('recoger 409')) mal.push(`never picked up: ${w.vistos.join(', ')}`);
  } finally { w.fin(); }
  // A Worker that only says «despacio» (another device, a clock jump…): still waiting, never an error.
  w = conWorker({ siempreDespacio: true });
  try { esperando(await vuelta(400), 'always 429'); } finally { w.fin(); fs.rmSync(dir, { recursive: true, force: true }); }
  return mal;
}

test('0.2.5 a slow confirmation stays «still waiting»: the gap before each first pick-up, and 429 `despacio` is not an error', { timeout: 30000 }, async () => {
  assert.deepEqual(await comprobarRecogida(path.join(RAIZ, 'src', 'confirmar.mjs')), []);
});

test('0.2.5 pick-up planted reds: the code before the fix (409 → 429 → exit 1), no gap first, 429 as an error', { timeout: 60000 }, async () => {
  const antes = (() => { try { return execFileSync('git', ['show', '3ab8642:src/confirmar.mjs'], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })();
  const muta = [
    ['sin hueco antes de la primera recogida', '    if (falta > 0) {', '    if (false) {'],
    ['429 despacio como error', 'if ((r.codigo === 409 || r.codigo === 429) && [', 'if ((r.codigo === 409) && ['],
    ...(antes ? [['el código de antes del arreglo (3ab8642)', null, antes]] : []),
  ];
  for (const [que, de, a] of muta) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-recogida-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      const f = path.join(t, 'src', 'confirmar.mjs');
      const s = fs.readFileSync(f, 'utf8');
      if (de === null) fs.writeFileSync(f, a);
      else { assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`); fs.writeFileSync(f, s.replace(de, a)); }
      const mal = await comprobarRecogida(f);
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
});
