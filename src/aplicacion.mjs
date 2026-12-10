// 0.2.5 (revisión independiente) The app key each project folder got in its Gateway («Mis aplicaciones»), kept on this computer (0600, the
// user's private config, never in the project): so a reconnection ROTATES that app instead of creating another one (the Gateway allows 50),
// `rotate_access_key` rotates THAT app (not the main access key), and `disconnect` revokes it. Only the app's id and name: never its key.
import fs from 'node:fs';
import path from 'node:path';
import { carpetaDeConfig, escribirSeguro } from './config.mjs';

const fApps = (env) => path.join(carpetaDeConfig(env), 'app-keys.json');
const real = (d) => { try { return fs.realpathSync(d); } catch { return path.resolve(d); } };
const claveDe = (gw, dir) => `${gw?.id ?? 'gw'}|${real(dir)}`;
function leerTodo(env) { try { const j = JSON.parse(fs.readFileSync(fApps(env), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function guardarTodo(env, o) { try { fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 }); escribirSeguro(fApps(env), JSON.stringify(o) + '\n', 0o600); } catch { /* best effort */ } }

export const ID_DE_APP = /^app_[0-9a-f]{8}$/;
/** `{id, nombre}` of the app this folder got in this Gateway, or null. */
export function leerAppDe(env, gw, dir) {
  const a = leerTodo(env)[claveDe(gw, dir)];
  return a && ID_DE_APP.test(String(a.id)) ? { id: String(a.id), nombre: String(a.nombre ?? '').slice(0, 60) } : null;
}
export function guardarAppDe(env, gw, dir, { id, nombre }) {
  if (!ID_DE_APP.test(String(id))) return;
  const t = leerTodo(env); t[claveDe(gw, dir)] = { id: String(id), nombre: String(nombre ?? '').slice(0, 60) }; guardarTodo(env, t);
}
export function olvidarAppDe(env, gw, dir) { const t = leerTodo(env); delete t[claveDe(gw, dir)]; guardarTodo(env, t); }

/** The app's name from the folder: letters, digits and a few signs, at most 40 CHARACTERS (never half a character), and a suffix « (2)»…
 *  when another live app of the Gateway already has that name. */
export function nombreDeApp(dir, enUso = []) {
  const base = Array.from(String(path.basename(real(dir))).replace(/[^\p{L}\p{N} ._()&+-]/gu, ' ').replace(/ {2,}/g, ' ').trim()).slice(0, 40).join('').trim() || 'app';
  const usados = new Set(enUso.map((x) => String(x).toLowerCase()));
  if (!usados.has(base.toLowerCase())) return base;
  for (let n = 2; n < 100; n += 1) {
    const suf = ` (${n})`;
    const c = Array.from(base).slice(0, 40 - suf.length).join('').trim() + suf;
    if (!usados.has(c.toLowerCase())) return c;
  }
  return base;
}
