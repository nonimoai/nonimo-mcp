// Where things live, and the guards on every path and URL the assistant can influence.
//
//   · Access key  → the project's `.env` (NONIMO_GATEWAY_URL, NONIMO_GATEWAY_KEY): the app needs it.
//   · Panel key   → ~/.config/nonimo/gateways/<id>.json (0600), NEVER in the project: it is the admin key.
//   · Provider key (OpenAI, Anthropic, Gemini, Azure OpenAI, Mistral) → read once by variable NAME from the project's
//     .env or the environment, sent ONLY to the customer's own Gateway, never stored by this program.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

/** The customer's Gateway: https://<id>.gw.nonimo.ai. Anything else needs NONIMO_ALLOW_HOST (self-hosted / tests). */
export function gatewayDe(url, env = process.env) {
  let u;
  try { u = new URL(String(url ?? '').trim()); } catch { return null; }
  if (u.username || u.password || u.search || u.hash) return null;
  const alojado = u.protocol === 'https:' && /^[a-z0-9]{6,32}\.gw\.nonimo\.ai$/.test(u.hostname) && !u.port;
  const permitido = env.NONIMO_ALLOW_HOST && u.host === env.NONIMO_ALLOW_HOST && (u.protocol === 'https:' || ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname));
  if (!alojado && !permitido) return null;
  const base = `${u.protocol}//${u.host}`;
  return { base, id: alojado ? u.hostname.split('.')[0] : u.host.replace(/[^a-z0-9]/gi, '-'), openai: `${base}/v1`, anthropic: base, panel: `${base}/` };
}

/**
 * Nonimo's own API. (0.2.4, ARR-3) Two regions: Europe (api.nonimo.eu; api.nonimo.ai is the same EU Worker for Americas/rest of world)
 * and Australia (api.nonimo.com.au). The EU↔AU bridge still forwards `gwagente` for backwards compatibility with 0.2.2/0.2.3, but 0.2.4
 * picks the right regional API without defaulting to .ai:
 *   1. NONIMO_API set by the human / tests
 *   2. the API saved for this Gateway (unless it was stuck on .ai from 0.2.3 and NONIMO_REGION is explicitly set)
 *   3. NONIMO_REGION (eu | au | us)
 *   4. inferred from the time zone, then the system language (Australia → .com.au, everywhere else → api.nonimo.ai).
 * Production. Nothing else.
 * (0.2.8) nonimo.eu is now part of nonimo.ai: Europe's API is api.nonimo.ai (the same EU Worker). api.nonimo.eu stays ALLOWED forever
 * (accounts saved by 0.2.4–0.2.7 and old Worker answers), it is just never picked. The US region (api-us.nonimo.ai, its own Worker and
 * Gateways in the US) is chosen only by the Worker's answer (the country the account signed up from) or by `--region us`: never by the
 * time zone or the language.
 */
function deLasPruebas() {   // one more address for our own tests: only in the source repo, the published package has no test/
  try { const a = fs.readFileSync(new URL('../test/api-de-pruebas.txt', import.meta.url), 'utf8').trim(); return /^https:\/\/[a-z-]+\.nonimo\.ai$/.test(a) ? [a] : []; } catch { return []; }
}
export const APIS = Object.freeze(['https://api.nonimo.ai', 'https://api-us.nonimo.ai', 'https://api.nonimo.eu', 'https://api.nonimo.com.au',
  ...deLasPruebas()]);
export const API_DE_LA_REGION = Object.freeze({ eu: 'https://api.nonimo.ai', au: 'https://api.nonimo.com.au', us: 'https://api-us.nonimo.ai' });
export const HOSTS_DE_LA_API = Object.freeze(APIS.map((a) => new URL(a).hostname));

const MERCADOS_AI = new Set(['en-us', 'es-mx', 'es-ar', 'es-co', 'es-cl', 'es-pe', 'es-uy', 'es-pa', 'pt-br']);
const TZ_AU = /^(Australia\/|Antarctica\/Macquarie$|Indian\/(Christmas|Cocos)$|Pacific\/Norfolk$)/;
const TZ_EU = /^(Europe\/|Atlantic\/(Canary|Madeira|Azores)$|Africa\/Ceuta$)/;

function apiPorDefecto(env = process.env) {
  let loc = String(env.NONIMO_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG || '').trim();
  let tz = String(env.TZ || '').trim();
  if (!loc || loc === 'C' || loc === 'POSIX') {
    // Only fall back to host Intl when neither LANG nor TZ was explicitly given in env
    if (!env.LANG && !env.LC_ALL && !env.LC_MESSAGES && !env.NONIMO_LANG) {
      try { loc = Intl.DateTimeFormat().resolvedOptions().locale; } catch { loc = ''; }
    } else { loc = ''; }
  }
  if (!tz && !('TZ' in env)) {
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { tz = ''; }
  }
  loc = loc.toLowerCase().replace('_', '-').split('.')[0];
  // The time zone first, then the language: an English (en-US) system in Madrid or Sydney is still in Europe or Australia
  // (an assistant opened from the Dock often has no LANG, and Node then says en-US).
  if (TZ_AU.test(tz)) return API_DE_LA_REGION.au;
  if (TZ_EU.test(tz)) return API_DE_LA_REGION.eu;
  if (tz.startsWith('America/')) return 'https://api.nonimo.ai';   // (0.2.8) never api-us by the time zone: the sign-up country decides
  if (loc === 'en-au') return API_DE_LA_REGION.au;
  if (MERCADOS_AI.has(loc)) return 'https://api.nonimo.ai';
  return API_DE_LA_REGION.eu;
}

export function apiDe(env = process.env, guardada = null) {
  const region = Object.hasOwn(API_DE_LA_REGION, String(env.NONIMO_REGION ?? '')) ? API_DE_LA_REGION[env.NONIMO_REGION] : null;
  const g = guardada === 'https://api.nonimo.ai' && region ? region : guardada;
  const a = env.NONIMO_API || g || region || apiPorDefecto(env);
  if (env.NONIMO_ALLOW_HOST && a === `http://${env.NONIMO_ALLOW_HOST}` && /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(env.NONIMO_ALLOW_HOST)) return a; // tests
  return APIS.includes(a) ? a : null;
}

/** A path the assistant names must stay inside the project. Resolves symlinks of existing parents. */
export function dentro(raiz, relativa) {
  const r = fs.realpathSync(raiz);
  const p = path.resolve(r, String(relativa ?? '.'));
  let real = p;
  try { real = fs.realpathSync(p); } catch { try { real = path.join(fs.realpathSync(path.dirname(p)), path.basename(p)); } catch { return null; } }
  return real === r || real.startsWith(r + path.sep) ? real : null;
}

/** A project folder we are willing to write into: not `/`, not the home folder itself. */
export function esProyecto(raiz) {
  try {
    const r = fs.realpathSync(raiz);
    return r !== path.parse(r).root && r !== fs.realpathSync(os.homedir());
  } catch { return false; }
}

/** Is it a symlink (or something other than a plain file)? Then we neither read secrets from it nor write into it. */
export function noEsFicheroNormal(f) {
  try { const s = fs.lstatSync(f); return !s.isFile(); } catch { return false; } // missing = fine (will be created)
}

/** Write a file by temp + rename in the same folder: never follows a planted symlink, never leaves half a file. */
export function escribirSeguro(f, contenido, modo = 0o600) {
  const tmp = path.join(path.dirname(f), `.${path.basename(f)}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  const fd = fs.openSync(tmp, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | (fs.constants.O_NOFOLLOW ?? 0), modo);
  try { fs.writeSync(fd, contenido); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, f);
  fs.chmodSync(f, modo);
}

// ── .env ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const RE_LINEA = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)?\s*$/;

export function leerEnv(fichero) {
  const fuera = {};
  if (noEsFicheroNormal(fichero)) return fuera;
  let texto = '';
  try { texto = fs.readFileSync(fichero, 'utf8'); } catch { return fuera; }
  for (const l of texto.split(/\r?\n/)) {
    const m = RE_LINEA.exec(l.slice(0, 4096));
    if (!m) continue;
    let v = (m[2] ?? '').trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    fuera[m[1]] = v;
  }
  return fuera;
}

/** Set (or replace) some variables in a .env, keeping everything else as it was. Always ends 0600. Refuses symlinks. */
export function escribirEnv(fichero, valores) {
  if (noEsFicheroNormal(fichero)) throw Object.assign(new Error('env_is_not_a_plain_file'), { code: 'env_is_not_a_plain_file' });
  let lineas = [];
  try { lineas = fs.readFileSync(fichero, 'utf8').split(/\r?\n/); } catch { /* new file */ }
  const quedan = new Map(Object.entries(valores));
  lineas = lineas.map((l) => {
    const m = RE_LINEA.exec(l);
    if (m && quedan.has(m[1])) { const v = quedan.get(m[1]); quedan.delete(m[1]); return `${m[1]}=${v}`; }
    return l;
  });
  while (lineas.length && lineas[lineas.length - 1] === '') lineas.pop();
  if (quedan.size) lineas.push('', '# Nonimo Gateway (written by the Nonimo connector)', ...[...quedan].map(([k, v]) => `${k}=${v}`));
  escribirSeguro(fichero, lineas.join('\n') + '\n', 0o600);
}

const git = (raiz, args) => execFileSync('git', args, { cwd: raiz, stdio: 'ignore', timeout: 5000 });
export function enGit(raiz) { try { git(raiz, ['rev-parse', '--is-inside-work-tree']); return true; } catch { return false; } }

/** Make sure `.env` is git-ignored. In a git repo git itself answers (handles `!.env`, sub-folders, global excludes). */
export function asegurarGitignore(raiz) {
  if (enGit(raiz)) { try { git(raiz, ['check-ignore', '-q', '.env']); return 'already_ignored'; } catch { /* not ignored */ } }
  const gi = path.join(raiz, '.gitignore');
  if (noEsFicheroNormal(gi)) return 'gitignore_is_not_a_plain_file';
  let t = '';
  try { t = fs.readFileSync(gi, 'utf8'); } catch { /* none */ }
  if (!enGit(raiz) && t.split(/\r?\n/).map((l) => l.trim()).some((l) => ['.env', '.env*', '*.env', '/.env'].includes(l))) return 'already_ignored';
  escribirSeguro(gi, (t && !t.endsWith('\n') ? t + '\n' : t) + '.env\n', 0o644);
  return 'added';
}

/** Add one more path to .gitignore (the keys .txt when it was saved inside the project). Same symlink rules. */
export function ignorarTambien(raiz, rel) {
  const gi = path.join(raiz, '.gitignore');
  if (noEsFicheroNormal(gi) || rel.startsWith('..') || /[\n\r\\*?[\]]/.test(rel) || rel.length > 200) return 'skipped_delete_the_file';
  // Anchored to the project root, with gitignore's own escapes for a leading # or ! and for trailing spaces.
  rel = '/' + rel.replace(/^([#!])/, '\\$1').replace(/ +$/, (m) => m.replace(/ /g, '\\ '));
  let t = '';
  try { t = fs.readFileSync(gi, 'utf8'); } catch { /* none */ }
  if (t.split(/\r?\n/).map((l) => l.trim()).includes(rel)) return 'already_ignored';
  escribirSeguro(gi, (t && !t.endsWith('\n') ? t + '\n' : t) + rel + '\n', 0o644);
  return 'added';
}

export function txtEnGit(raiz, rel) {
  try { git(raiz, ['ls-files', '--error-unmatch', '--', rel]); return true; } catch { return false; }
}

/** Is `.env` already tracked by git (committed)? Then the key would leak on the next push: we refuse to write it. */
export function envEnGit(raiz) {
  try { git(raiz, ['ls-files', '--error-unmatch', '.env']); return true; } catch { return false; }
}

// ── the panel key, outside the project ───────────────────────────────────────────────────────────────────────────

/** (0.2.3, forget_gateway / finish_connection) Remove these variables' lines from a .env; everything else stays. How many went. */
export function quitarDelEnv(fichero, nombres) {
  if (noEsFicheroNormal(fichero)) return 0;
  let lineas = [];
  try { lineas = fs.readFileSync(fichero, 'utf8').split(/\r?\n/); } catch { return 0; }
  const fuera = new Set(nombres);
  const quedan = lineas.filter((l) => { const m = RE_LINEA.exec(l); return !(m && fuera.has(m[1])); });
  const n = lineas.length - quedan.length;
  if (n) escribirSeguro(fichero, quedan.join('\n').replace(/\n*$/, '\n'), 0o600);
  return n;
}

export function carpetaDeConfig(env = process.env) {
  return env.NONIMO_CONFIG_DIR || path.join(env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'nonimo');
}

/** `~`, `~/x` and (Windows) `~\x`, as a person writes them, from their home folder. */
export const desdeSuCasa = (dado, casa) => String(dado ?? '').trim().replace(/^~(?=[/\\]|$)/, () => casa);
/** The path from the home folder to `real` ('' = the folder itself), or null when it is outside. On Windows `c:\Users` and `C:\Users` are the same. */
export function enSuCasa(casa, real, P = path) {
  const rel = P.relative(casa, real);
  return rel === '..' || rel.startsWith(`..${P.sep}`) || P.isAbsolute(rel) ? null : rel;
}

/** The result of the last test with a file (test_file): the person's own text, so it never stays long. `edad` = only if older than that (ms). */
export const MS_ULTIMA_PRUEBA = 30 * 60000;
export const rutaUltimaPrueba = (env) => path.join(carpetaDeConfig(env), 'last-file-test.txt');
export function borrarUltimaPrueba(env, edad = 0) {
  try { const f = rutaUltimaPrueba(env); if (!edad || Date.now() - fs.lstatSync(f).mtimeMs >= edad) fs.rmSync(f, { force: true }); } catch { /* there is none */ }
}

export function guardarPanel(env, gw, clavePanel) {
  const dir = path.join(carpetaDeConfig(env), 'gateways');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const f = path.join(dir, `${gw.id}.json`);
  escribirSeguro(f, JSON.stringify({ url: gw.base, panel_key: clavePanel, saved: new Date().toISOString() }) + '\n', 0o600);
  return f;
}

export function leerPanel(env, gw) {
  // From the environment ONLY when the Gateway address also comes from the environment (both set by the human).
  if (env.NONIMO_PANEL_KEY && env.NONIMO_GATEWAY_URL && gatewayDe(env.NONIMO_GATEWAY_URL, env)?.base === gw.base) return env.NONIMO_PANEL_KEY;
  const f = path.join(carpetaDeConfig(env), 'gateways', `${gw.id}.json`);
  if (noEsFicheroNormal(f)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    return j.url === gw.base && typeof j.panel_key === 'string' ? j.panel_key : null;
  } catch { return null; }
}

/** The Gateway this project uses: environment first, then the project's .env. */
export function gatewayDelProyecto(raiz, env = process.env) {
  const e = leerEnv(path.join(raiz, '.env'));
  const url = env.NONIMO_GATEWAY_URL || e.NONIMO_GATEWAY_URL;
  const clave = env.NONIMO_GATEWAY_KEY || e.NONIMO_GATEWAY_KEY || null;
  const gw = url ? gatewayDe(url, env) : null;
  return { gw, clave, url_puesta: Boolean(url), url_en_env: e.NONIMO_GATEWAY_URL ?? null };
}
