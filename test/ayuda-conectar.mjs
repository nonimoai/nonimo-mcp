// The command as an assistant runs it: `conectar` again while it says «run it again» (exit 2), then `--terminar`.
import assert from 'node:assert/strict';
import { conectar } from '../src/conectar.mjs';

const correr = (N, d, args, salida) => conectar(args, { env: N.env, cwd: d, escribir: (x) => salida.push(x) });
/** One run: its exit code. */
export const unaVuelta = (N, d, salida = []) => correr(N, d, ['--gateway', N.url, '--esperar', '1', '--idioma', 'en'], salida);

export async function correrConectar(N, d) {
  let salida = [], r = 2; for (let i = 0; i < 6 && r === 2; i += 1) { salida = []; r = await unaVuelta(N, d, salida); }   // eslint-disable-line no-await-in-loop
  assert.equal(r, 0, salida.join('\n')); assert.equal(await correr(N, d, ['--terminar', '--idioma', 'en'], salida), 0, salida.join('\n'));
}
