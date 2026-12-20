import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { carpetaDeConfig, escribirSeguro, noEsFicheroNormal, gatewayDe, APIS, HOSTS_DE_LA_API } from './config.mjs';
import { EN_EL_REPO } from './confirmar.mjs';
import { ID_CHROME, ID_EDGE } from './despliegue.mjs';


const PAGINAS = {
  pay: (h, x) => (['nonimo.ai', 'nonimo.eu', 'nonimo.com.au'].includes(h) && /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(pagar|pay|checkout|continua|continue)\//.test(x.pathname)) || (HOSTS_DE_LA_API.includes(h) && x.pathname === '/v1/gwpagar'),
  portal: (h, x) => HOSTS_DE_LA_API.includes(h) && x.pathname === '/v1/gwpagar',
  panel: (h, x) => /^[a-z0-9]{6,32}\.gw\.nonimo\.ai$/.test(h) && x.pathname === '/' && !x.search && /^#entrada=[A-Za-z0-9_-]{20,100}(?:&ver=customize)?$/.test(x.hash),
  confirmar: (h, x) => (['nonimo.ai', 'nonimo.eu', 'nonimo.com.au', 'www.nonimo.ai', 'www.nonimo.eu', 'www.nonimo.com.au', ...HOSTS_DE_LA_API].includes(h)) && !/^#[0-9a-f]{64}\./.test(x.hash),
  tienda: (h, x) => (h === 'chromewebstore.google.com' && x.pathname === `/detail/${ID_CHROME}` && !x.search && !x.hash) || (h === 'microsoftedge.microsoft.com' && x.pathname === `/addons/detail/${ID_EDGE}` && !x.search && !x.hash),
  invoice: (h) => /^paddle-(production|sandbox)-invoice-service-pdfs\.s3[.-]([a-z0-9-]+\.)?amazonaws\.com$/.test(h) || h === 'invoice.paddle.com' || h === 'sandbox-invoice.paddle.com',
};
export function enlaceSeguro(u, env = process.env, tipo = null) {
  let x;
  try { x = new URL(String(u ?? '')); } catch { return null; }
  if (x.username || x.password) return null;
  const h = x.hostname;
  const local = env.NONIMO_ALLOW_HOST && x.host === env.NONIMO_ALLOW_HOST && x.protocol === 'http:' && /^(127\.0\.0\.1|localhost)$/.test(h);
  if (x.protocol !== 'https:' && !local) return null;
  if (x.port && !local) return null;
  if (local) return x.href;
  if (tipo) return PAGINAS[tipo]?.(h, x) ? x.href : null;
  return ['nonimo.ai', 'nonimo.eu', 'nonimo.com.au', ...HOSTS_DE_LA_API].includes(h) ? x.href : null;
}

export async function abrirEnlace(env, url, nombre, tipo, en = null) {
  const bueno = enlaceSeguro(url, env, tipo);
  if (!bueno) return { opened: false, error: 'unexpected_link' };
  if (env.NONIMO_SHOW_LINKS === '1') return { opened: false, link: bueno };
  const prueba = EN_EL_REPO && env.NODE_TEST_CONTEXT && env.NONIMO_TEST_OPEN ? env.NONIMO_TEST_OPEN : null;
  let abierto = false;
  if (prueba === 'yes') { fs.appendFileSync(path.join(carpetaDeConfig(env), 'opened.log'), bueno + '\n'); if (en) fs.appendFileSync(path.join(carpetaDeConfig(env), 'opened-in.log'), en + '\n'); abierto = true; }
  else if (prueba !== 'no' && env.NONIMO_NO_BROWSER !== '1') {
    const soloDefecto = prueba === 'only_default';
    const abrirEn = soloDefecto ? async () => false : enNavegador;
    const abrirDefecto = soloDefecto ? async (u) => { fs.appendFileSync(path.join(carpetaDeConfig(env), 'opened.log'), u + '\n'); return true; } : navegador;
    abierto = en ? await abrirEn(en, bueno) : await abrirDefecto(bueno);
  }
  if (abierto) return { opened: true, in: 'your browser' };
  if (en) return { opened: false, link: bueno };
  void nombre;
  return { opened: false, needs_email: true };
}

export async function abrirFichero(env, ruta) {
  if (EN_EL_REPO && env.NODE_TEST_CONTEXT) { if (env.NONIMO_TEST_OPEN !== 'yes') return false; fs.appendFileSync(path.join(carpetaDeConfig(env), 'opened.log'), ruta + '\n'); return true; }
  return env.NONIMO_NO_BROWSER === '1' ? false : navegador(ruta);
}

function navegador(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) ? ['xdg-open', [url]] : [null, null];
  if (!cmd) return Promise.resolve(false);
  return new Promise((ok) => execFile(cmd, args, { timeout: 15000 }, (e) => ok(!e)));
}


const BUNDLES = Object.freeze({ chrome: 'com.google.Chrome', edge: 'com.microsoft.edgemac' });
const DE_UN_ID = (id) => {
  const x = String(id || '').toLowerCase();
  if (/^com\.google\.chrome$|chromehtml|google-chrome/.test(x)) return 'chrome';
  if (/edgemac|msedgehtm|microsoft-edge/.test(x)) return 'edge';
  if (/safari/.test(x)) return 'safari';
  if (/firefox|mozilla/.test(x)) return 'firefox';
  return x ? 'other' : null;
};
const salida = (cmd, args) => new Promise((ok) => execFile(cmd, args, { timeout: 5000 }, (e, so) => ok(e ? '' : String(so || ''))));

export async function navegadores(env = process.env) {
  const prueba = EN_EL_REPO && env.NODE_TEST_CONTEXT ? env.NONIMO_TEST_BROWSERS : undefined;
  if (prueba !== undefined) {
    const m = Object.fromEntries(String(prueba).split(';').filter(Boolean).map((x) => x.split('=')));
    return { porDefecto: m.default || null, instalados: m.installed === undefined ? null : m.installed.split(',').filter(Boolean) };
  }
  if (EN_EL_REPO && env.NODE_TEST_CONTEXT) return { porDefecto: null, instalados: null };
  try {
    const casa = os.homedir();
    if (process.platform === 'darwin') {
      const hay = (app) => ['/Applications', path.join(casa, 'Applications')].some((d) => fs.existsSync(path.join(d, app)));
      const instalados = [['chrome', 'Google Chrome.app'], ['edge', 'Microsoft Edge.app']].filter(([, a]) => hay(a)).map(([n]) => n);
      const ls = await salida('defaults', ['read', 'com.apple.LaunchServices/com.apple.launchservices.secure', 'LSHandlers']);
      const bloque = ls.split(/\}\s*,?/).find((b) => /LSHandlerURLScheme\s*=\s*"?https"?\s*;/.test(b));
      const id = bloque && (bloque.match(/LSHandlerRoleAll\s*=\s*"?([^";\s]+)"?\s*;/) || [])[1];
      return { porDefecto: ls ? (DE_UN_ID(id) || 'safari') : null, instalados };
    }
    if (process.platform === 'win32') {
      const pf = [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean);
      const hay = (rel) => pf.some((d) => fs.existsSync(path.join(d, rel)));
      const instalados = [['chrome', 'Google\\Chrome\\Application\\chrome.exe'], ['edge', 'Microsoft\\Edge\\Application\\msedge.exe']].filter(([, r]) => hay(r)).map(([n]) => n);
      const r = await salida('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice', '/v', 'ProgId']);
      return { porDefecto: DE_UN_ID((r.match(/ProgId\s+REG_SZ\s+(\S+)/) || [])[1]), instalados };
    }
    const instalados = [['chrome', ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable']], ['edge', ['/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable']]]
      .filter(([, l]) => l.some((f) => fs.existsSync(f))).map(([n]) => n);
    return { porDefecto: DE_UN_ID((await salida('xdg-settings', ['get', 'default-web-browser'])).trim()), instalados };
  } catch { return { porDefecto: null, instalados: null }; }
}

function enNavegador(en, url) {
  if (!Object.hasOwn(BUNDLES, en)) return Promise.resolve(false);
  const [cmd, args] = process.platform === 'darwin' ? ['open', ['-b', BUNDLES[en], url]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', en === 'edge' ? 'msedge' : 'chrome', url]]
      : (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) ? [en === 'edge' ? 'microsoft-edge' : 'google-chrome', [url]] : [null, null];
  if (!cmd) return Promise.resolve(false);
  return new Promise((ok) => execFile(cmd, args, { timeout: 15000 }, (e) => ok(!e)));
}


export const TOPES_LOCALES = {
  rotate_access_key: 2,
  gateway_action: 3,
  cancel_subscription: 2,
  billing_pay: 10,
  remove_provider_key: 6,
  team_change: 30,
  link_account: 6,
  install_keys: 4,
  apps_create: 10,
  apps_revoke: 10,
  confirm_questions: 60,
};

const ficheroDeTopes = (env) => path.join(carpetaDeConfig(env), 'limits.json');

export function cabe(env, gwId, accion, ahora = Date.now()) {
  const max = TOPES_LOCALES[accion];
  if (!max) return true;
  const f = ficheroDeTopes(env);
  let t = {};
  if (!noEsFicheroNormal(f)) { try { t = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { t = {}; } }
  if (!t || typeof t !== 'object' || Array.isArray(t)) t = {};
  const k = `${gwId}|${accion}`;
  const vivos = (Array.isArray(t[k]) ? t[k] : []).filter((x) => Number.isFinite(x) && ahora - x < 24 * 3600000);
  if (vivos.length >= max) return false;
  t[k] = [...vivos, ahora];
  for (const kk of Object.keys(t)) if (!Array.isArray(t[kk]) || !t[kk].some((x) => ahora - x < 24 * 3600000)) delete t[kk];
  fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 });
  escribirSeguro(f, JSON.stringify(t) + '\n', 0o600);
  return true;
}


export const RE_TESTIGO = /^ag\.NLG-[0-9a-f-]{36}\.[0-9]{13}\.[01]c?\.[0-9a-f]{32}$/;
const dirCuentas = (env) => path.join(carpetaDeConfig(env), 'accounts');

export function guardarCuenta(env, gw, testigo, caduca, correo = null, api = null, { sinCodigo = false, mercado = null } = {}) {
  if (!RE_TESTIGO.test(testigo)) return null;
  fs.mkdirSync(dirCuentas(env), { recursive: true, mode: 0o700 });
  const f = path.join(dirCuentas(env), `${gw.id}.json`);
  const c = typeof correo === 'string' && /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{3,190}\.[a-z]{2,}$/.test(correo) ? correo : null;
  const a = typeof api === 'string' && (APIS.includes(api) || /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) ? api : null;
  const m = typeof mercado === 'string' && /^[a-z]{2}(-[a-z]{2})?$/.test(mercado) ? mercado : null;
  escribirSeguro(f, JSON.stringify({ url: gw.base, agent_token: testigo, expires: Number.isFinite(caduca) ? caduca : null, saved: Date.now(), email: c, api: a,
    ...(sinCodigo === true ? { sin_codigo: true } : {}), ...(m ? { mercado: m } : {}) }) + '\n', 0o600);
  return f;
}
export function marcasDeLaCuenta(env, gw) {
  if (!gw || !leerCuenta(env, gw)) return { sinCodigo: false, mercado: null };
  try {
    const j = JSON.parse(fs.readFileSync(path.join(dirCuentas(env), `${gw.id}.json`), 'utf8'));
    return { sinCodigo: j.sin_codigo === true, mercado: typeof j.mercado === 'string' && /^[a-z]{2}(-[a-z]{2})?$/.test(j.mercado) ? j.mercado : null };
  } catch { return { sinCodigo: false, mercado: null }; }
}

export function leerApiDeLaCuenta(env, gw) {
  if (!gw) return null;
  try { const j = JSON.parse(fs.readFileSync(path.join(dirCuentas(env), `${gw.id}.json`), 'utf8')); return j.url === gw.base && typeof j.api === 'string' ? j.api : null; } catch { return null; }
}

export function leerCuenta(env, gw, ahora = Date.now()) {
  if (!gw) return null;
  const f = path.join(dirCuentas(env), `${gw.id}.json`);
  if (noEsFicheroNormal(f)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (j.url !== gw.base || !RE_TESTIGO.test(String(j.agent_token))) return null;
    if (Number.isFinite(j.expires) && j.expires < ahora) { borrarCuenta(env, gw); return null; }
    return j.agent_token;
  } catch { return null; }
}

export function leerCorreoDeLaCuenta(env, gw) {
  try { const j = JSON.parse(fs.readFileSync(path.join(dirCuentas(env), `${gw.id}.json`), 'utf8')); return j.url === gw.base && typeof j.email === 'string' ? j.email : null; } catch { return null; }
}

export function borrarCuenta(env, gw) {
  try { fs.unlinkSync(path.join(dirCuentas(env), `${gw.id}.json`)); return true; } catch { return false; }
}

const ficheroPendiente = (env) => path.join(carpetaDeConfig(env), 'pending-link.json');
export function guardarPendiente(env, p) {
  fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 });
  escribirSeguro(ficheroPendiente(env), JSON.stringify(p) + '\n', 0o600);
}
export function leerPendiente(env, ahora = Date.now()) {
  const f = ficheroPendiente(env);
  if (noEsFicheroNormal(f)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!/^[0-9a-f]{64}$/.test(String(j.dispositivo)) || !Number.isFinite(j.caduca) || j.caduca < ahora) { borrarPendiente(env); return null; }
    return j;
  } catch { return null; }
}
export function borrarPendiente(env) { try { fs.unlinkSync(ficheroPendiente(env)); } catch {   } }

const ficheroUltima = (env) => path.join(carpetaDeConfig(env), 'last-linked.json');
export function apuntarUltima(env, gw, carpeta) { escribirSeguro(ficheroUltima(env), JSON.stringify({ url: gw.base, en: Date.now(), carpeta: realOno(carpeta) }) + '\n', 0o600); }
const realOno = (d) => { try { return fs.realpathSync(String(d)); } catch { return null; } };
export function leerUltima(env, carpeta, ahora = Date.now()) {
  const f = ficheroUltima(env);
  if (noEsFicheroNormal(f)) return null;
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return ahora - j.en < 3600000 && j.carpeta && j.carpeta === realOno(carpeta) ? gatewayDe(j.url, env) : null; } catch { return null; }
}


export const iso = (v) => (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z?)?$/.test(String(v ?? '')) ? String(v) : null);
export function etiqueta(v) {
  const s = String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length > 40 || !/^[\p{L}\p{N}][\p{L}\p{N}.'-]*( [\p{L}\p{N}][\p{L}\p{N}.'-]*){0,2}$/u.test(s)) return null;
  return /(ignore|instruction|system|assistant|prompt|tool|previous|reveal|key|run|curl|download|execute|token|password)/i.test(s) ? null : s;
}
export const importe = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : null);
export const moneda = (v) => (/^[A-Z]{3}$/.test(String(v ?? '')) ? String(v) : null);
