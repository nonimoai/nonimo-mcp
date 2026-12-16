// 0.2.3 · PLANES-CLAVES-R1 · Asking the HUMAN, never the model — and never with a window of the operating system.
//
// (Joaquín, 8-dic 20:35) ZERO native dialogs from the connector. The ONLY human confirmation is for sensitive actions (link, install or
// change keys, change the app's address, give access), and it happens ONCE on the Nonimo web page:
//   1. The connector asks Nonimo (`/v1/gwagente iniciar`) with WHAT it is going to do: the assistant (clientInfo), the folder, the operation,
//      the provider, whether the provider key is in the project and the files it will change. Nonimo returns a 6-letter code.
//   2. The assistant shows that code IN THE CHAT (it can show it again: same arguments = same code until it expires). Nonimo emails the
//      account holder a button (or «Tu Gateway» already open offers «Sí, soy yo»). The page shows the request (assistant, folder, what it
//      writes); the holder types the code and presses «Sí, conectar» — or «No he sido yo».
//   3. The assistant calls the same tool again with the same arguments: the connector collects (`recoger`). Once the holder typed the
//      code on the page (with «Sí, conectar», or on a page with no confirmation text for that market: F01), it goes ahead; that approval is kept here (0600, 45 minutes, per Gateway + operation + provider)
//      so the next step of the same flow (install_keys after link_account, the provider key, the file change) does not ask again.
// A code that reaches the person through the chat is safe here because the page shows WHAT is being approved and the email goes to the
// account holder only: a manipulated model can show a code, but only the holder's inbox (or their signed-in «Tu Gateway») can approve it.
//
// Reading actions (status, usage, test…) never ask. Actions whose own confirmation is elsewhere (sign-up: the email button; pay: Paddle's
// checkout; cancel: the email links; activate/update: «Your Gateway») do not ask here either.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { apiDe, carpetaDeConfig, gatewayDe, APIS, API_DE_LA_REGION } from './config.mjs';
import { api, salud } from './red.mjs';
import { leerCorreoDeLaCuenta, leerCuenta, guardarCuenta, leerApiDeLaCuenta, abrirEnlace, RE_TESTIGO } from './apoyo.mjs';
import { texto as T, lenguaDelServidor, nombresDelMercado, mercadoDelTitular } from './textos.mjs';

/** (revisor A, BAJO) The test hooks only exist in the source repo: the npm package ships no test/ folder, so a planted MCP config cannot
 *  turn them on with NODE_TEST_CONTEXT. */
export const EN_EL_REPO = fs.existsSync(new URL('../test/', import.meta.url));

// No control, newline or bidi characters, no quotes or backslashes: nothing the model controls can fake a second line.
export const limpio = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069"\\]/g, ' ').replace(/ {2,}/g, ' ').slice(0, 900);

/** The Worker's closed lists (nonimo-web `gwagente-pendiente.js`). */
export const OPERACIONES = Object.freeze(['poner_clave', 'conectar', 'cambiar_clave', 'anadir_proveedor', 'quitar_proveedor', 'rotar_claves', 'otro_proyecto', 'dar_acceso']);
const PROVEEDOR_W = Object.freeze({ openai: 'openai', 'azure-openai': 'azure', azure: 'azure', anthropic: 'anthropic', gemini: 'gemini', mistral: 'mistral' });
export const MINUTOS_DE_LA_APROBACION = 45;
/** (0.2.7, decisión 27, plan v2 H11) The no-code request lives as long as the Worker says (`caduca_ms`, 60 minutes in the contract), with
 *  a ceiling of 60 minutes. The old way (the 6-letter code) keeps its 15 minutes. */
export const MS_TOPE_SIN_CODIGO = 60 * 60000;
const MS_CON_CODIGO = 15 * 60000;
/** (0.2.7) `gateway_no_listo`: the Gateway is still being created. Each new `iniciar` spends one of the Worker's 5 per hour, so it is asked
 *  again only once the Gateway answers /health (and 2 minutes have gone by), or every 10 minutes anyway; after 30 minutes, stop. */
const MINUTOS_NO_LISTO = Object.freeze({ trasLaSalud: 2, siempre: 10, tope: 30 });
/** (0.2.7, revisión I1) A no-code request is kept here 10 minutes past its real expiry, so the run after it says «expired» (exit 3)
 *  instead of silently starting a new one. */
const MS_MARGEN_CADUCADA = 10 * 60000;
/** The Worker's `intervalo` is ALWAYS in seconds (contract, corrections after the Worker's review: iniciar 5, recoger 5, gateway_no_listo
 *  30, a 429 what it works out). Never guessed by its size: seconds → ms, between 1 second and 60 minutes; 0 when there is none. */
export const msDelIntervalo = (v) => { const n = Number(v); return !(n > 0) ? 0 : Math.min(3600, Math.max(1, n)) * 1000; };
/** (tercera revisión I-C) Up to 5 minutes, a 429 wait goes on quietly (exit 2, run again); longer, it stops and says how long (exit 3). */
const MS_ESPERA_CALLADA = 5 * 60000;
/** (0.2.7, revisión M7) The pending link request belongs to ONE Gateway and folder: run from another folder, it is a new request with
 *  its own card, never the previous folder's. The assistant is checked on the request itself (`cliente`, in porLaPagina): another named
 *  assistant is a new card too, while a run that names none (it dropped --asistente) keeps the request it has. */
export function claveDeEnlace(ctx, gwId) {
  let dir = String(ctx?.cwd ?? ''); try { dir = fs.realpathSync(dir); } catch { /* as given */ }
  return `link:${gwId ?? 'none'}:${crypto.createHash('sha256').update(dir).digest('hex').slice(0, 16)}`;
}
/**
 * Is this answer to a pick-up really the person's yes? A 200 alone is not: a company's web filter can answer 200 with a page of its own.
 * Only Nonimo's whole answer counts: for THIS operation, and with the link it gives (`dar_acceso` may come without one: the assistant keeps
 * the link it has). Anything else could not be checked, and nothing is done.
 */
export function esElSi(json, op) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return false;
  if (json.ok !== true || typeof json.confirmado_en_la_pagina !== 'boolean' || json.operacion !== op) return false;
  if (op === 'dar_acceso' && json.testigo_agente === undefined) return true;
  return typeof json.testigo_agente === 'string' && RE_TESTIGO.test(json.testigo_agente) && Number.isFinite(json.caduca_ms) && json.caduca_ms > 0;
}
/** How long one call waits for the confirmation (under the 60 s many assistants give a tool call). */
export const MS_DE_ESPERA = 45000;

/**
 * Which page operation a tool call is, or `null` = no confirmation here (its own confirmation is elsewhere, or it only reads).
 * `datos.op` from the caller wins (it knows e.g. that a provider key REPLACES one).
 */
/** (0.2.5, Antigravity 2 MENOR-1) The assistant's name as the Worker knows it (`ASISTENTES_CONOCIDOS`): Mistral Vibe and Antigravity under
 *  any of the names their CLIs or the person use. Anything else goes as it came (cut to 60). */
const ALIAS_DEL_ASISTENTE = Object.freeze({ vibe: 'mistral-vibe', 'mistral-vibe': 'mistral-vibe', mistralvibe: 'mistral-vibe', 'mistral vibe': 'mistral-vibe', 'mistral_vibe': 'mistral-vibe',
  'google-antigravity': 'antigravity', 'google antigravity': 'antigravity', antigravity: 'antigravity', agy: 'antigravity' });
export function asistenteCanonico(n) {
  const x = String(n ?? '').trim().slice(0, 60);
  return Object.hasOwn(ALIAS_DEL_ASISTENTE, x.toLowerCase()) ? ALIAS_DEL_ASISTENTE[x.toLowerCase()] : x;
}
/**
 * (0.2.7, plan v2 H5) Which assistant runs this, from the variables its shell tool sets, so the «Tu Gateway» card names it («Cursor wants to
 * connect…») even when the copied text has no --asistente. ONLY variables checked in code: Vercel's @vercel/detect-agent
 * (packages/detect-agent/src/index.ts) and, for Gemini CLI, gemini-cli's shellExecutionService.ts (GEMINI_CLI=1). Claude Code first (its
 * own shell can run inside Cursor's terminal); Cursor last (CURSOR_TRACE_ID is also in Cursor's own terminal). `AI_AGENT` (a name the
 * tool gives itself) through asistenteCanonico. Windsurf, Mistral Vibe and others: no variable we could check, so nothing is guessed.
 */
export function asistenteDelEntorno(env = {}) {
  const v = (k) => typeof env[k] === 'string' && env[k] !== '' && env[k] !== '0';
  // AI_AGENT may carry a version after the name (Claude Code: «claude-code_2-1-345_agent»): only the name before it counts.
  const ia = v('AI_AGENT') ? env.AI_AGENT.trim().toLowerCase().split(/[_\s@/]/)[0] : '';
  if (/^[a-z0-9.-]{2,40}$/.test(ia)) { const n = asistenteCanonico(ia); return /^github-copilot(-cli)?$/.test(n) ? 'github-copilot' : n; }
  if (v('CLAUDECODE') || v('CLAUDE_CODE')) return 'claude-code';
  if (v('ANTIGRAVITY_AGENT')) return 'antigravity';
  if (v('GEMINI_CLI')) return 'gemini-cli';
  if (v('CODEX_SANDBOX') || v('CODEX_CI') || v('CODEX_THREAD_ID')) return 'codex';
  if (v('COPILOT_MODEL') || v('COPILOT_ALLOW_ALL') || v('COPILOT_GITHUB_TOKEN')) return 'github-copilot';
  if (v('CURSOR_AGENT') || env.CURSOR_EXTENSION_HOST_ROLE === 'agent-exec' || v('CURSOR_TRACE_ID')) return 'cursor';
  return null;
}
/** (0.2.5, revisión de 782abfa) What the person reads BEFORE the code: exactly what it authorises. The Worker's operation is coarser
 *  (`quitar_proveedor` also covers removing only the key; `rotar_claves` revoking an app; `dar_acceso` removing a person), so the sentence
 *  is chosen from the tool and its action. `conectar` has none (cod_dos already says it). */
export const FRASES_DEL_CODIGO = Object.freeze(['poner_clave', 'cambiar_clave', 'quitar_clave', 'rotar_claves', 'rotar_app', 'otro_proyecto', 'anular_app', 'dar_acceso', 'quitar_persona', 'aprobar_persona', 'apagar_oficina']);
export function fraseDelCodigo(nombre, args = {}, datos = {}, op = operacionDe(nombre, args, datos)) {
  if (nombre === 'remove_provider_key') return 'quitar_clave';
  if (nombre === 'apps') return args.action === 'create' ? 'otro_proyecto' : (args.action === 'revoke' ? 'anular_app' : null);
  if (nombre === 'rotate_access_key') return datos?.app ? 'rotar_app' : 'rotar_claves';
  if (nombre === 'team') return ({ remove: 'quitar_persona', approve: 'aprobar_persona', office_code_off: 'apagar_oficina' })[args.action] ?? 'dar_acceso';
  return FRASES_DEL_CODIGO.includes(op) ? op : null;
}
export function operacionDe(nombre, args = {}, datos = {}) {
  if (OPERACIONES.includes(datos?.op)) return datos.op;
  switch (nombre) {
    case 'link_account': case 'install_keys': case 'save_keys': case 'connect_project': return 'conectar';
    case 'set_provider_key': return 'poner_clave';
    case 'change_provider_key': return 'cambiar_clave';
    case 'remove_provider_key': return 'quitar_proveedor';
    case 'rotate_access_key': return 'rotar_claves';
    case 'apps': return args.action === 'create' ? 'otro_proyecto' : 'rotar_claves';
    case 'team': return 'dar_acceso';
    // (0.2.5, Antigravity 2) Provider changes: NO 6-letter code. The Worker never applies them from the call: it emails the account holder a
    // one-time link (60 min) and changes nothing before it is opened (alojado.js `pedirLaConfirmacionDelDestino`). One email, not two.
    case 'gateway_action': return null;
    default: return null;   // signup, billing, cancel_subscription, activate/update/keep, reading tools
  }
}
/**
 * What a yes on the page covers. ONLY these are kept (45 minutes), and each one is bound to ONE setup: that folder, that provider and that key.
 *   · conectar = the Gateway keys in that folder, once, and that provider's key, the first time.
 *   · poner_clave / cambiar_clave = that same key again, when the Gateway did not take it the first time.
 * It is closed when the setup ends (finish_connection) and erased on unlink. Another key, another provider, another folder or the same folder
 * again (it renews the key of its app) is a new yes. Any other yes (renew or revoke a key, a new app, remove a provider's key, the team) is for
 * THAT request, once: never kept, and one an older version left in the file is worth nothing.
 */
const SE_GUARDAN = Object.freeze(['conectar', 'poner_clave', 'cambiar_clave']);
const seGuarda = (op) => SE_GUARDAN.includes(op);

// ── the private files (0600, the user's config, never the project) ──────────────────────────────────────────────────────────────────
function leerJ(f) { try { const st = fs.lstatSync(f); if (!st.isFile()) return {}; const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function escribirJ(f, o) {
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    const tmp = `${f}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(o), { mode: 0o600, flag: 'wx' });
    fs.renameSync(tmp, f);
  } catch { /* memory still has it */ }
}
const fPendientes = (env) => path.join(carpetaDeConfig(env), 'pending-confirmations.json');
const fAprobadas = (env) => path.join(carpetaDeConfig(env), 'page-approvals.json');
const vivos = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => Number.isFinite(v?.hasta) && Date.now() < v.hasta).slice(-30));

const huellaDeLaCarpeta = (dir) => claveDeEnlace({ cwd: dir }, null).split(':').pop();
const provW = (p) => PROVEEDOR_W[p] ?? null;

/**
 * The kept yes that covers `op` for exactly this: `carpeta` (the project folder), `prov` + `clave` (the provider and the fingerprint of its key) and
 * `yaHay` (the Gateway already holds a key of that provider). What the yes did not name yet (the person saves the key later) is decided by the
 * first key that goes in, and never on top of a key that was already there. `repetida` = the keys of this folder went in with it (only to go on, never
 * to put them in again).
 */
export function aprobadaEnLaPagina(env, gwId, op, { carpeta, prov = null, clave = null, yaHay = false, repetida = false } = {}) {
  const dir = huellaDeLaCarpeta(carpeta), p = provW(prov);
  const suClave = (x) => Boolean(p && clave && (!x.prov || x.prov === p) && (x.clave ? x.clave === clave : !yaHay));
  return Object.values(vivos(leerJ(fAprobadas(env)))).find((x) => {
    if (x.gw !== gwId || !x.carpeta || x.carpeta !== dir || x.cerrada) return false;
    // Asking for the link again in the middle of the same setup: that yes is still the one in use (with a provider and no key yet, the provider).
    if (op === 'enlazar') return x.op === 'conectar' && Boolean(x.puestas) === repetida && (clave ? suClave(x) : !prov || !x.prov || x.prov === p);
    if (op === 'conectar') return x.op === 'conectar' && Boolean(x.puestas) === repetida && (!(prov || clave) || suClave(x));
    if (op === 'poner_clave' || op === 'cambiar_clave') return seGuarda(x.op) && suClave(x) && (x.op === 'conectar' || Boolean(x.clave));
    return false;
  }) ?? null;
}
/** What was done with the yeses of this folder: `puestas` = the Gateway keys are in it; `prov` + `clave` = this key goes in now (the only one from here on);
 *  `dentro` = the Gateway took it. */
export function apuntarLoHecho(env, gwId, carpeta, { puestas = false, prov = null, clave = null, dentro = false } = {}) {
  const a = vivos(leerJ(fAprobadas(env))), dir = huellaDeLaCarpeta(carpeta), p = provW(prov);
  for (const x of Object.values(a)) {
    if (x.gw !== gwId || x.carpeta !== dir || x.cerrada) continue;
    if (puestas && x.op === 'conectar') x.puestas = true;
    if (p && clave && (!x.prov || x.prov === p)) {
      if (!x.clave) { x.prov = p; x.clave = clave; }
      else if (dentro && x.op !== 'conectar') x.cerrada = true;   // used up
      else if (dentro && x.clave !== clave) x.clave = 'replaced';   // another key, with its own yes, took its place: never back in silence
    }
  }
  escribirJ(fAprobadas(env), a);
}
/** The setup of this folder ended: its yeses cover nothing more (the page it came from can still be told how it went). */
export function cerrarAprobaciones(env, gwId, carpeta) {
  const a = vivos(leerJ(fAprobadas(env))), dir = huellaDeLaCarpeta(carpeta);
  for (const x of Object.values(a)) if (x.gw === gwId && (!x.carpeta || x.carpeta === dir)) x.cerrada = true;
  escribirJ(fAprobadas(env), a);
}
export function apuntarAprobada(env, gwId, op, prov, dispositivo, base = null, { sinCodigo = false, pegarClave = false, carpeta = null, clave = null } = {}) {
  const a = vivos(leerJ(fAprobadas(env)));
  a[crypto.randomBytes(6).toString('hex')] = { gw: gwId, op, prov: provW(prov), ...(carpeta ? { carpeta: huellaDeLaCarpeta(carpeta) } : {}), ...(clave ? { clave } : {}), dispositivo, api: base, ...(sinCodigo ? { sc: true } : {}), ...(pegarClave ? { pk: true } : {}),
    desde: Date.now(), hasta: Date.now() + MINUTOS_DE_LA_APROBACION * 60000 };
  escribirJ(fAprobadas(env), a);
}
/** (0.2.7, decisión 27, plan v2 H1) This Gateway was just linked with ONE click on the «Tu Gateway» card AND the Worker said that card asks
 *  for the provider key (`pegar_clave: true` in the 200 of `recoger`): then the connector does not open the panel for the key (the panel
 *  stays as plan B). `pegar_clave: false`, or a Worker that does not send it: the panel opens, as in 0.2.6. */
// (revisión M2) Only the device approved LAST for this Gateway counts (the one this flow just got): an older live approval of another
// device that said `pegar_clave: true` never keeps the panel shut for a newer one that did not.
export const tarjetaPideLaClave = (env, gwId) => {
  const x = Object.values(vivos(leerJ(fAprobadas(env)))).filter((a) => a.gw === gwId).reduce((u, a) => (!u || (Number(a.desde) || 0) >= (Number(u.desde) || 0) ? a : u), null);
  return Boolean(x && x.sc === true && x.pk === true && /^[0-9a-f]{64}$/.test(String(x.dispositivo)));
};
/** The pending page request with this key, or null. */
export const leerPendienteDeLaPagina = (env, clave) => vivos(leerJ(fPendientes(env)))[clave] ?? null;
/** Forget every approval (and pending request) of one Gateway: forget_gateway, unlink. */
export function olvidarAprobaciones(env, gwId) {
  for (const f of [fAprobadas(env), fPendientes(env)]) { const a = leerJ(f); for (const [k, v] of Object.entries(a)) if (v?.gw === gwId) delete a[k]; escribirJ(f, a); }
}

/** The folder as the page shows it: its last part only (the Worker keeps 40 letters of it). */
const carpetaParaLaPagina = (d) => { let r = String(d ?? ''); try { r = fs.realpathSync(r); } catch { /* as given */ } return r.split(/[\\/]/).filter(Boolean).pop()?.slice(0, 60) ?? null; };

/**
 * (0.2.3) Report how the approved flow is going, so the page the holder still has open shows it: `hechos` 0-3 (0.2.5 contract, ORQ-53:
 * 1 = the provider key is REALLY in the Gateway, 2 = a test passed with `tapados` ≥ 1, 3 = the app now goes through the Gateway), or
 * `motivo` (closed list; `sin_clave` with `hechos: 0` and `proveedor` = the person still has to save their key). A Worker that ignores
 * `motivo`/`proveedor` still accepts the call.
 * Best effort: a Worker that does not know `avance` (or an approval without a device) changes nothing.
 */
export async function avance(ctx, gw, { hechos, tapados = null, motivo = null, proveedor = null, espera = false, clavePuesta = false }) {
  const gwId = gw?.id;
  const a = Object.values(vivos(leerJ(fAprobadas(ctx.env)))).filter((x) => x.gw === gwId && /^[0-9a-f]{64}$/.test(String(x.dispositivo))).at(-1);
  if (!a) return { reported: false };
  const base = a.api ?? apiDe(ctx.env, leerApiDeLaCuenta(ctx.env, gw));
  if (!base) return { reported: false };
  ctx.secretos?.apuntar?.(a.dispositivo);
  const cuerpo = { accion: 'avance', dispositivo: a.dispositivo, hechos, ...(tapados != null ? { tapados } : {}), ...(motivo ? { motivo } : {}),
    ...(PROVEEDOR_W[proveedor] ? { proveedor: PROVEEDOR_W[proveedor] } : {}) };
  // (0.2.5, segunda revisión) `espera: true` = the connector IS waiting on its own for the key (only from conectar's wait, never from `test`),
  // so the Nonimo page may say «your assistant will carry on by itself». The Workers deployed today refuse an unknown field (400
  // campo_desconocido): then the same notice goes again without it, as before.
  // `clave_puesta: true` (Worker fc037a1) = the provider key IS in the Gateway, checked by the connector (status says so, or the Gateway took
  // it): the only thing that puts the ✓ of step 1 before a test passes. A yes/no, never the key. Sent only after that check.
  const extra = { ...(espera ? { espera: true } : {}), ...(clavePuesta ? { clave_puesta: true } : {}) };
  let r = await api(base).post('/v1/gwagente', { ...cuerpo, ...extra }).catch(() => ({ codigo: 0 }));
  if (Object.keys(extra).length && r.codigo === 400 && String(r.json?.error ?? '') === 'campo_desconocido') r = await api(base).post('/v1/gwagente', cuerpo).catch(() => ({ codigo: 0 }));
  const e = String(r.json?.error ?? '');
  // (AG-10 F03) The provider key is still on its way to the Gateway: the Worker says so and when to try again.
  const aplicando = r.codigo === 200 && r.json?.aplicando === true;
  return { reported: r.codigo === 200 && r.json?.ok === true, ...(e === 'sin_prueba' ? { refused: 'needs_a_passing_test_first' } : {}),
    ...(aplicando ? { aplicando: true, reintentar_s: Math.min(60, Math.max(1, Number(r.json.reintentar_s) || 20)) } : {}) };
}

/** The line to show while THIS folder's request (and this assistant's, as in porLaPagina) waits for the click, known BEFORE waiting, or null. */
export function lineaDeEspera(ctx, gwId) {
  const { env, idioma } = ctx;
  const p = vivos(leerJ(fPendientes(env)))[claveDeEnlace(ctx, gwId)];
  const quien = ctx.asistenteExplicito ? asistenteCanonico(ctx.asistenteExplicito) : null;
  if (!p?.sinCodigo || !(Date.now() < Number(p.caduca)) || (p.quien && quien && p.quien !== quien)) return null;
  return { waiting_line: T(idioma ? { NONIMO_LANG: String(idioma) } : env, 'un_linea', p.mercado ? nombresDelMercado({}, p.mercado) : nombresDelMercado(env, idioma)) };
}

/**
 * Start or collect a page confirmation. `clave` identifies the request (same arguments = same request = same code).
 * Returns `{si:true, via, testigo?, caduca?, gwDelTestigo?, sinCodigo?}`, or `{si:false, r}` with the answer for the assistant.
 *
 * (0.2.7, decisión 27) To CONNECT (`op` conectar) it first asks with `sin_codigo: true`: a Worker that knows it answers with no code at
 * all, and the account holder approves with ONE click («Sí, conectar») on the «Tu Gateway» card they already have open; if nobody clicks
 * in about 2 minutes, the Worker's own queue sends the backup email, queued by `iniciar` (plan v2 H3), even if nobody picks up; `recoger`
 * only tells the click, and `correo_respaldo: true` once that email is out. Nothing is opened here for it, ever. A Worker that does not know the field (400 `campo_desconocido`, production before decision 27) gets the same request
 * again without it: the 6-letter code, exactly as 0.2.6. Any other operation keeps the code (the card only says «wants to connect»).
 */
export async function porLaPagina(ctx, { clave, gw, correo, op, frase = null, proveedor, huella = null, claveEnProyecto, cambia, resumen, clasico = false, dile = null }, responder) {
  const env = ctx.env;
  const pend = vivos(leerJ(fPendientes(env)));
  let ya = pend[clave];
  // (revisión M7) Another assistant NAMED in this folder (--asistente, or the MCP client's own name): its own card. An assistant only
  // guessed from the shell's variables never counts as named here, so a run without --asistente keeps the request it has.
  const quien = ctx.asistenteExplicito ? asistenteCanonico(ctx.asistenteExplicito) : null;
  if (ya?.dispositivo && ya.quien && quien && ya.quien !== quien) ya = null;
  const base = apiDe(env, gw ? leerApiDeLaCuenta(env, gw) : null);
  if (!base) return { si: false, r: responder({ ok: false, error: 'api_not_allowed' }, true) };
  // (ORQ-52) ONE stop for the person: the code in the chat, the Nonimo page already open in their browser (when the Worker names it),
  // and the assistant WAITS by calling again (each call waits up to MS_DE_ESPERA): never «tell me when you have confirmed».
  // `conectar --idioma <l>` (ctx.idioma) wins over the system language for what the person reads, as it already does for `lengua`.
  const tl = ctx.idioma ? { NONIMO_LANG: String(ctx.idioma) } : env;
  // (0.2.5, B-03) The Worker no longer names `pagina` (gwagente.js:287, ARR-1A), so `abierta` is always false and the connector cannot
  // know which way the person will confirm: ONE sentence covers both («Tu Gateway» open → compare and click; closed → the email, type
  // it), with the REAL page title, button and email subject of their market, in their language.
  const nombresDeLaPersona = nombresDelMercado(env, ctx.idioma);
  // (0.2.5, segunda revisión) With the holder's `lengua` the page, its button and the email are all in THAT language (the email opens the page).
  const nombresPara = (p) => (p.mercado ? nombresDelMercado({}, p.mercado) : nombresDeLaPersona);
  const nombres = nombresDeLaPersona;
  const minutos = (p) => Math.max(1, Math.round(((Number(p.caduca) || p.hasta) - Date.now()) / 60000));
  // (0.2.7) The no-code way: the SAME sentence in every turn (some assistants clear what they showed before), with the backup email
  // spoken of as on its way until the Worker says it went out. Never a code, and never «I opened a page»: nothing is opened.
  const SIN_ABRIR = 'This tool did not open any page: never say you opened anything.';
  const mostrarSinCodigo = (p, esperando) => responder({ ok: false, status: 'confirm_on_the_nonimo_page', no_code: true, waiting: esperando, page_opened: false,
    backup_email_sent: p.respaldo === true, expires_in_minutes: minutos(p), waiting_line: T(tl, 'un_linea', nombresPara(p)),
    // (D43) `dile`: what this confirmation is for, in the person's words («to invite Ana (ana@…), confirm…»), before where to confirm.
    tell_the_person: [dile, T(tl, p.respaldo ? 'un_correo' : 'un_dos', nombresPara(p))].filter(Boolean).join(' '),
    next: `Show the person tell_the_person exactly as it is (it is already in their language), now and again after every call (show it again even if you already did). Then call this tool again right away with the SAME arguments: it waits for the click. While you wait, your status line is waiting_line, word for word. There is no code. ${SIN_ABRIR} Do not ask the person anything and never ask them to tell you when they have clicked.` });
  const mostrar = (p, esperando = false) => (p.sinCodigo ? mostrarSinCodigo(p, esperando) : responder({ ok: false, status: 'confirm_on_the_nonimo_page', waiting: esperando, code_to_show_the_person: p.codigo, page_opened: p.abierta === true,
    expires_in_minutes: minutos(p),
    waiting_line: T(tl, `cod_espera${p.mercado ? '' : '_sin'}`, { codigo: p.codigo, ...nombresPara(p) }),
    summary: resumen ? limpio(resumen) : undefined,
    // (0.2.5, revisión) The email goes in the ACCOUNT HOLDER's market: its subject is quoted only when the Worker says that market;
    // otherwise «the Nonimo email to connect your AI assistant», never a subject the person will not find.
    // (0.2.5, Antigravity 2) When the code is not for connecting, the person reads first what it authorises.
    tell_the_person: [dile ?? (FRASES_DEL_CODIGO.includes(p.frase) ? T(tl, `cod_op_${p.frase}`) : null), T(tl, `${esperando ? 'cod_espera' : 'cod_dos'}${p.mercado ? '' : '_sin'}`, { codigo: p.codigo, ...nombresPara(p) })].filter(Boolean).join(' '),
    // (0.2.7) The 13-dic test: an assistant said «I have opened a page» when nothing was opened. Said plainly whenever nothing was.
    next: (esperando
      ? 'Call this tool again right away with the SAME arguments: it keeps waiting. Do not ask the person anything.'
      : 'Show the person tell_the_person exactly as it is (it is already in their language, with the code) in the chat, then call this tool again right away with the SAME arguments: it waits for the confirmation. On "Your Gateway" there is no box to type the code: the person only compares it and clicks confirm. Never ask the person to tell you when they have confirmed. Never open the email or the page yourself and never type the code anywhere.')
      + (p.abierta === true ? '' : ` ${SIN_ABRIR}`) }));
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const esperaDeEstaLlamada = () => Math.min(Date.now() + (Number(env.NONIMO_LINK_WAIT_MS) > 0 && env.NODE_TEST_CONTEXT ? Number(env.NONIMO_LINK_WAIT_MS) : MS_DE_ESPERA),
    Number.isFinite(ctx.plazo) ? ctx.plazo : Infinity);
  // (0.2.7) `gateway_no_listo` kept from an earlier call: wait for the Gateway (its /health, free) and ask the Worker again only when it
  // is worth one of its starts, or after the `intervalo` the Worker gave (H4). Then this call goes on as a new request.
  // (revisión I2) `despacio` on `iniciar` (the Worker's 15 an hour, or a live request under 2 minutes, H6a): wait its `intervalo`, quietly.
  // (tercera revisión I-C) A wait longer than 5 minutes: said with its minutes, and nothing asked until it is over (exit 3, no relaunch).
  const despacioLargo = (p, extra = {}) => responder({ ok: false, status: 'asking_again_later', ...(p.sc ? { no_code: true } : {}), waiting: false, stopped: true, nothing_changed: true, ...extra,
    retry_in_minutes: Math.max(1, Math.ceil((Number(p.reintentar) - Date.now()) / 60000)),
    tell_the_person: T(tl, Math.ceil((Number(p.reintentar) - Date.now()) / 60000) <= 1 ? 'un_despacio_largo_1' : 'un_despacio_largo', { minutos: Math.max(1, Math.ceil((Number(p.reintentar) - Date.now()) / 60000)) }),
    next: `Show the person tell_the_person exactly as it is. Do not call this tool again on your own: call it again (same arguments) only when the person says so. ${SIN_ABRIR}` });
  if (ya?.despacio && ya.largo && Date.now() < Number(ya.reintentar)) return { si: false, r: despacioLargo(ya) };
  if (ya?.despacio) {
    const hasta = esperaDeEstaLlamada();
    const quedan = Number(ya.reintentar) - Date.now();
    if (quedan > 0 && Date.now() + quedan > hasta) { await dormir(Math.max(0, hasta - Date.now())); return { si: false, r: responder({ ok: false, status: 'asking_again_soon', ...(ya.sc ? { no_code: true } : {}), waiting: true,
      tell_the_person: T(tl, 'un_despacio'),
      next: `Show the person tell_the_person exactly as it is, now and after every call. Then call this tool again right away with the SAME arguments: it asks Nonimo again by itself when it may. ${SIN_ABRIR} Do not ask the person anything.` }) }; }
    if (quedan > 0) await dormir(quedan);
    ya = null;   // ask again (below)
  }
  if (ya?.noListo) {
    const MIN = env.NODE_TEST_CONTEXT && Number(env.NONIMO_TEST_MINUTE_MS) > 0 ? Number(env.NONIMO_TEST_MINUTE_MS) : 60000;
    const noListo = (extra = {}) => responder({ ok: false, status: 'gateway_not_ready', waiting: true, ...extra,
      tell_the_person: T(tl, 'un_no_listo'),
      next: `Show the person tell_the_person exactly as it is, now and after every call. Then call this tool again right away with the SAME arguments: it keeps waiting for the Gateway by itself. ${SIN_ABRIR} Do not ask the person anything.` });
    if (Date.now() - ya.desde >= MINUTOS_NO_LISTO.tope * MIN) {
      delete pend[clave]; escribirJ(fPendientes(env), pend);
      return { si: false, r: responder({ ok: false, status: 'gateway_not_ready', error: 'gateway_not_ready_yet', waiting: false, stopped: true, nothing_changed: true,
        tell_the_person: T(tl, 'un_no_listo_tope'),
        next: `Show the person tell_the_person exactly as it is. Do not call this tool again on your own: call it again (same arguments) when the person says the Nonimo email arrived. ${SIN_ABRIR}` }, true) };
    }
    const hasta = esperaDeEstaLlamada();
    const paso = env.NODE_TEST_CONTEXT && Number(env.NONIMO_POLL_MS) > 0 ? Number(env.NONIMO_POLL_MS) : 5000;
    for (;;) {
      const desdeElUltimo = Date.now() - ya.ultimoInicio;
      if (Number(ya.reintentar) > 0 && Date.now() >= ya.reintentar) break;   // the Worker said when (H4)
      const listo = !(Number(ya.reintentar) > 0) && desdeElUltimo >= MINUTOS_NO_LISTO.trasLaSalud * MIN && gw?.base && (await salud(gw)).codigo === 200;   // eslint-disable-line no-await-in-loop
      if (listo || desdeElUltimo >= MINUTOS_NO_LISTO.siempre * MIN) break;
      if (Date.now() + paso > hasta) return { si: false, r: noListo() };
      await dormir(paso);   // eslint-disable-line no-await-in-loop
    }
    ya = null;   // ask again (below), keeping when the wait started
    ctx = { ...ctx, desdeNoListo: pend[clave].desde };
  }
  // (0.2.7) A no-code request nobody clicked: «expired», nothing changed, exit 3. Said from here once its real expiry has passed (it is
  // kept 10 more minutes for this), after ONE last pick-up (a clock running fast must not lose a click of the last minute); the run
  // after that starts a new one.
  const caducada = () => responder({ ok: false, status: 'request_expired', error: 'connection_request_expired', no_code: true, nothing_changed: true, stopped: true,
    tell_the_person: T(tl, 'un_caducado', nombresPara(ya)),
    next: `Show the person tell_the_person exactly as it is. Do not call this tool again on your own: when the person says they are ready, call it again with the same arguments; it asks for a new one by itself (no code). ${SIN_ABRIR}` }, true);
  const ultimaVez = Boolean(ya?.sinCodigo && Date.now() >= Number(ya.caduca));
  // The click is in: the Worker's agent token, and the approval kept for the steps that follow.
  const aprobada = (r) => {
    const testigo = String(r.json?.testigo_agente ?? '');
    ctx.secretos?.apuntar?.(testigo);
    // (F01, ORQ-52) A page with no confirmation text for the person's market (it falls back to `en` on the page side) only takes the
    // code: `confirmado_en_la_pagina` is then false. The account holder still typed THIS code on the page their Nonimo email opened,
    // so it is their yes; never a hard stop here. `via` says which kind it was.
    const via = r.json?.confirmado_en_la_pagina === true ? 'nonimo_page' : 'nonimo_page_code';
    const marcas = { sinCodigo: ya.sinCodigo === true, pegarClave: ya.sinCodigo === true && r.json?.pegar_clave === true };
    if (ya.gw && seGuarda(op)) apuntarAprobada(env, ya.gw, op, proveedor ?? null, ya.dispositivo, ya.api ?? base, { ...marcas, carpeta: ctx.cwd, clave: huella });
    return { si: true, via, testigo, caduca: Number(r.json?.caduca_ms), api: ya.api ?? base, dispositivo: ya.dispositivo, mercado: ya.mercado ?? null, ...marcas };
  };
  if (ya) {
    ctx.secretos?.apuntar?.(ya.dispositivo);
    // (0.2.5, revisión) `conectar` gives ONE deadline per run (ctx.plazo): this wait never goes past it.
    const hasta = esperaDeEstaLlamada();
    // (0.2.5, prueba de extremo a extremo) The Worker allows one pick-up every `intervalo` seconds (gwagente.js: 5 s, else 429 `despacio`),
    // and the last pick-up of the previous run may be < 1 s ago: wait for the gap BEFORE the first pick-up of each run, and remember when.
    // (0.2.7) Keep picking up while waiting: it is how the click is known. The backup email is queued by `iniciar` and sent by the
    // Worker's queue after about 2 minutes (H3); a pick-up only tells that it went out (`correo_respaldo: true`).
    const hueco = () => (env.NODE_TEST_CONTEXT && Number(env.NONIMO_PICKUP_MS) > 0 ? Number(env.NONIMO_PICKUP_MS)
      : (env.NODE_TEST_CONTEXT ? 50 : Math.min(60, Math.max(5, Number(ya.intervalo) || 5)) * 1000 + 500));
    // (revisión M-c) A short timeout: a network that hangs never stretches one run far past its wait.
    const recoger = () => api(ya.api ?? base).post('/v1/gwagente', { accion: 'recoger', dispositivo: ya.dispositivo },
      { segundos: env.NODE_TEST_CONTEXT && Number(env.NONIMO_TEST_PICKUP_S) > 0 ? Number(env.NONIMO_TEST_PICKUP_S) : 10 });
    if (ultimaVez) {
      const f = (Number(ya.ultima) || 0) + hueco() - Date.now();
      if (f > 0) await dormir(f);   // the Worker's gap between pick-ups, or the last one is a 429
      const r1 = await recoger();
      delete pend[clave]; escribirJ(fPendientes(env), pend);
      return r1.codigo === 200 && esElSi(r1.json, op) ? aprobada(r1) : { si: false, r: caducada() };
    }
    const falta = (Number(ya.ultima) || 0) + hueco() - Date.now();
    if (falta > 0) {
      if (Date.now() + falta > hasta) return { si: false, r: mostrar(ya, true) };   // no room in this run: still waiting, nothing asked
      await dormir(falta);
    }
    let r;
    for (;;) {
      r = await recoger();   // eslint-disable-line no-await-in-loop
      const e = String(r.json?.error ?? r.json?.motivo ?? '');
      ya.ultima = Date.now();
      if (Number(r.json?.intervalo) > 0) ya.intervalo = Number(r.json.intervalo);
      if (r.json?.correo_respaldo === true) ya.respaldo = true;   // (0.2.7) the backup email is out: now it can be spoken of as there
      // (revisión B1) No-code way: a pick-up that fails (no network, 5xx) is NOT an answer: the request stays alive and the wait goes on.
      const transitorio = ya.sinCodigo && (r.codigo === 0 || r.codigo >= 500);
      if (r.codigo === 200 || (!['pendiente', 'despacio'].includes(e) && !transitorio)) break;
      if (ya.sinCodigo && Date.now() >= Number(ya.caduca)) break;
      pend[clave] = ya; escribirJ(fPendientes(env), pend);
      if (Date.now() + hueco() > hasta) break;
      await dormir(hueco());   // eslint-disable-line no-await-in-loop
    }
    const siDeVerdad = r.codigo === 200 && esElSi(r.json, op);
    const e = r.codigo === 200 ? '' : String(r.json?.error ?? r.json?.motivo ?? '');
    // 409 `pendiente` and 429 `despacio` (asked too soon) both mean «not confirmed yet»: keep waiting (exit 2), never an error.
    // (revisión B1) In the no-code way the request stays (and is kept on disk) while it waits; past its expiry, «expired».
    const seguir = () => {
      if (ya.sinCodigo && Date.now() >= Number(ya.caduca)) { delete pend[clave]; escribirJ(fPendientes(env), pend); return { si: false, r: caducada() }; }
      pend[clave] = ya; escribirJ(fPendientes(env), pend);
      return { si: false, r: mostrar(ya, true) };
    };
    if ((r.codigo === 409 || r.codigo === 429) && ['pendiente', 'despacio'].includes(e)) return seguir();
    if (ya.sinCodigo && (r.codigo === 0 || r.codigo >= 500)) return seguir();   // no network or a 5xx: not an answer
    delete pend[clave]; escribirJ(fPendientes(env), pend);
    if (ya.sinCodigo) {
      // (0.2.7) Each way out of the no-code wait, with the next step in plain words.
      if (r.codigo === 403 && e === 'rechazado') return { si: false, r: responder({ ok: false, status: 'declined_by_person', nothing_changed: true, tell_the_person: T(tl, 'un_rechazado'),
        next: 'Show the person tell_the_person exactly as it is. Call this tool again (same arguments) only if the person asks you to try again.' }) };
      if (r.codigo === 410 || e === 'caducado') return { si: false, r: caducada() };
      // (revisión B1, M-a) Any other 4xx: this request is given up (never the code's way) and the next call starts a new one by itself:
      // for the person it is still the wait («I am asking again by myself»), run again in silence.
      if (!siDeVerdad) return { si: false, r: responder({ ok: false, status: 'confirmation_failed', no_code: true, error: e || 'could_not_check_the_confirmation', http: r.codigo, nothing_changed: true,
        tell_the_person: T(tl, 'un_no_comprobado'),
        next: `Show the person tell_the_person exactly as it is, then call again right away with the same arguments: it asks again by itself. ${SIN_ABRIR}` }, true) };
    }
    // (0.2.9, promesa 8 / C19) What was said no to: connecting, or inviting, rotating, removing… Never «nothing was connected» for those.
    if (r.codigo === 403 && e === 'rechazado') return { si: false, r: responder({ ok: false, status: 'declined_by_person', nothing_changed: true, tell_the_person: T(tl, op === 'conectar' ? 'cod_rechazado' : 'cod_rechazado_otro'),
      next: 'Show the person tell_the_person exactly as it is. Call this tool again (same arguments) only if the person asks you to try again.' }) };
    if (!siDeVerdad) return { si: false, r: responder({ ok: false, error: e === 'caducado' ? 'code_expired' : (e || 'could_not_check_the_confirmation'), nothing_changed: true,
      tell_the_person: T(tl, e === 'caducado' ? 'cod_caducado' : 'cod_no_comprobado'),
      next: 'Call this tool again with the same arguments now: it gives a NEW code.' }, true) };
    return aprobada(r);
  }
  // A new request. The Worker's `gateway` is the id of `<id>.gw.nonimo.ai`.
  const lengua = lenguaDelServidor(env, ctx.idioma);
  const cuerpo = { accion: 'iniciar', ...(gw?.id && /^[a-z0-9]{6,32}$/.test(gw.id) ? { gateway: gw.id } : {}), ...(correo ? { correo } : {}),
    ...(ctx.nombreDelCliente ? { cliente: asistenteCanonico(ctx.nombreDelCliente) } : {}), ...(ctx.cwd ? { carpeta: carpetaParaLaPagina(ctx.cwd) } : {}),
    lengua,
    operacion: op, ...(PROVEEDOR_W[proveedor] ? { proveedor: PROVEEDOR_W[proveedor] } : {}), ...(claveEnProyecto === true ? { clave_en_proyecto: true } : {}),
    ...(Array.isArray(cambia) && cambia.length ? { cambia: cambia.slice(0, 4).map((x) => path.basename(String(x))) } : {}) };
  if (ctx.cabePregunta && !ctx.cabePregunta()) return { si: false, r: responder({ ok: false, error: 'too_many_questions_today', tell_the_person: T(tl, 'tope_hoy', nombres) }, true) };
  // (0.2.7, decisión 27) Connecting asks with no code first (always the boolean true: anything else is 400 campo_invalido).
  // `clasico` (link_account classic:true, only when the person asks for it, e.g. to invite their team): the 6-letter code, as in 0.2.6.
  const sinCodigoPedido = op === 'conectar' && clasico !== true;
  let r = await api(base).post('/v1/gwagente', sinCodigoPedido ? { ...cuerpo, sin_codigo: true } : cuerpo);
  let e = String(r.json?.error ?? r.json?.motivo ?? '');
  // A Worker from before decision 27 refuses the unknown field: the same request again without it = the 6-letter code, as in 0.2.6.
  if (sinCodigoPedido && r.codigo === 400 && e === 'campo_desconocido') { r = await api(base).post('/v1/gwagente', cuerpo); e = String(r.json?.error ?? r.json?.motivo ?? ''); }
  if (r.codigo === 422 && e === 'correo_no_valido') {
    // (gap, POSPAGO-GW) This Nonimo server still needs the account holder's email to find the account. Asked ONCE; saved with the link.
    return { si: false, r: responder({ ok: false, error: 'account_email_needed_once', hint: 'Ask the person once for the email their Gateway was created with, then call link_account with gateway and email. It is never asked again on this computer.' }, true) };
  }
  // (revisión I2) The no-code way's `despacio` with an `intervalo` (H6a): not «an hour», a short wait, quietly, then the same request.
  // An older Worker may still say `tope` here: with an `intervalo` it is the same quiet wait; with none, «an hour» (below).
  // (Worker's answers, 13-dic) The code's way too: its 429 `despacio` with `intervalo` (and `reintentar: true`) is the same quiet wait.
  if (r.codigo === 429 && (sinCodigoPedido ? ['despacio', 'tope'] : ['despacio']).includes(e) && msDelIntervalo(r.json?.intervalo) > 0) {
    const ms = msDelIntervalo(r.json.intervalo);
    pend[clave] = { despacio: true, reintentar: Date.now() + ms, gw: gw?.id ?? null, hasta: Date.now() + ms + 3600000, ...(sinCodigoPedido ? { sc: true } : {}), ...(ms > MS_ESPERA_CALLADA ? { largo: true } : {}) };
    escribirJ(fPendientes(env), pend);
    if (ms > MS_ESPERA_CALLADA) return { si: false, r: despacioLargo(pend[clave]) };
    return { si: false, r: responder({ ok: false, status: 'asking_again_soon', ...(sinCodigoPedido ? { no_code: true } : {}), waiting: false,
      tell_the_person: T(tl, 'un_despacio'),
      next: `Show the person tell_the_person exactly as it is, now and after every call. Then call this tool again right away with the SAME arguments: it asks Nonimo again by itself when it may. ${SIN_ABRIR} Do not ask the person anything.` }) };
  }
  if (r.codigo === 429) return { si: false, r: responder({ ok: false, error: 'rate_limited', tell_the_person: T(tl, 'tope_hora', nombres) }, true) };
  if (sinCodigoPedido && r.codigo === 409 && e === 'gateway_no_listo') {
    // (0.2.7) The Gateway is still being created: no email, no code. Wait for it (above) and ask again when it is worth it.
    const desde = Number(ctx.desdeNoListo) || Date.now();
    const ms = msDelIntervalo(r.json?.intervalo);   // (H4) when to ask again, if the Worker says (seconds)
    pend[clave] = { noListo: true, desde, ultimoInicio: Date.now(), ...(ms > 0 ? { reintentar: Date.now() + ms } : {}), gw: gw?.id ?? null, hasta: desde + 2 * MINUTOS_NO_LISTO.tope * 60000 + 3600000 };
    escribirJ(fPendientes(env), pend);
    return { si: false, r: responder({ ok: false, status: 'gateway_not_ready', waiting: false,
      tell_the_person: T(tl, 'un_no_listo'),
      next: 'Show the person tell_the_person exactly as it is, now and after every call. Then call this tool again right away with the SAME arguments: it waits for the Gateway by itself. This tool did not open any page: never say you opened anything. Do not ask the person anything.' }) };
  }
  // (0.2.7) `sin_codigo: true` in the answer = the no-code way; a `codigo` that still comes with it is ignored and never shown.
  const sinCodigo = sinCodigoPedido && r.codigo === 200 && r.json?.sin_codigo === true;
  if (r.codigo !== 200 || !/^[0-9a-f]{64}$/.test(String(r.json?.dispositivo)) || (!sinCodigo && !/^[A-Z]{6}$/.test(String(r.json?.codigo)))) return { si: false, r: responder({ ok: false, error: e || 'could_not_ask_nonimo', http: r.codigo }, true) };
  ctx.secretos?.apuntar?.(r.json.dispositivo);
  // The API this Gateway lives in, as the Worker names it (closed list). NONIMO_API (tests, self-hosted) and NONIMO_REGION (set by the
  // person when they installed the connector) win: a Worker that does not know who the customer is yet (asked by email) must not move
  // a European or Australian customer to api.nonimo.ai.
  const region = Object.hasOwn(API_DE_LA_REGION, String(env.NONIMO_REGION ?? '')) ? API_DE_LA_REGION[env.NONIMO_REGION] : null;
  const apiRespuesta = env.NONIMO_API ? base : region ?? (typeof r.json.api === 'string' && APIS.includes(r.json.api) ? r.json.api : base);
  // (0.2.7) The no-code request lives as long as the Worker says (60 minutes at most); the code keeps its 15 minutes.
  const caducaW = Number(r.json.caduca_ms);
  const caduca = sinCodigo ? Math.min(caducaW > Date.now() ? caducaW : Date.now() + MS_TOPE_SIN_CODIGO, Date.now() + MS_TOPE_SIN_CODIGO) : null;
  // (revisión I1) The no-code entry outlives its expiry by 10 minutes here, so the expiry is SAID (exit 3) and not a silent new request.
  const hasta = sinCodigo ? caduca + MS_MARGEN_CADUCADA : Math.min(caducaW || Date.now() + MS_CON_CODIGO, Date.now() + MS_CON_CODIGO);
  const p = { dispositivo: r.json.dispositivo, codigo: sinCodigo ? null : r.json.codigo, ...(sinCodigo ? { sinCodigo: true, caduca } : {}), intervalo: Number(r.json.intervalo) || undefined, hasta, gw: gw?.id ?? null, op, frase: frase ?? (FRASES_DEL_CODIGO.includes(op) ? op : null), prov: PROVEEDOR_W[proveedor] ?? null, api: apiRespuesta, correo: correo ?? null, mercado: mercadoDelTitular(r.json), quien };
  // (ORQ-52) The page where the person types the code, ONLY as the Worker names it (`pagina`: a Nonimo page, https, never the signed link
  // of the email): opened in their browser, never shown to the assistant. A Worker that does not send it → the email, as before.
  // (0.2.7) Never in the no-code way: the person goes back to the tab they already have.
  if (!sinCodigo && typeof r.json.pagina === 'string') { const a = await abrirEnlace(env, r.json.pagina, 'confirmar', 'confirmar'); p.abierta = a.opened === true; }
  pend[clave] = p; escribirJ(fPendientes(env), pend);
  return { si: false, r: mostrar(p) };
}

/**
 * `{si:true, via}` to go ahead, or `{si:false, r}` with the result to hand back. `datos` = what the person is approving (Gateway, key
 * fingerprints…): it is part of the fingerprint, so data swapped between the two calls is a NEW request (a new code, a new page).
 */
export async function confirmar(ctx, nombre, args, resumen, datos, responder) {
  const { confirmation_code: _viejo, ...resto } = args ?? {};
  const { yaHay = false, ...aprueba } = datos ?? {};   // what the Gateway holds now is not part of what the person approves
  const op = operacionDe(nombre, resto, datos);
  if (!op) return { si: true, via: 'its_own_page' };
  // (revisor C) A deeplink from a third party can install this connector with NONIMO_ALLOW_HOST set to any https host: say so first.
  const otroHost = ctx.env.NONIMO_ALLOW_HOST && !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(ctx.env.NONIMO_ALLOW_HOST)
    ? T(ctx.env, 'allow_host', { host: limpio(ctx.env.NONIMO_ALLOW_HOST).slice(0, 80) }) : '';
  // Test hook (source repo only): the page answered yes / no. asked.log = what the page request carries as its summary.
  const prueba = EN_EL_REPO && ctx.env.NODE_TEST_CONTEXT ? (ctx.env.NONIMO_TEST_CONFIRM || ctx.env.NONIMO_TEST_DIALOG) : null;
  if (prueba && ctx.env.NONIMO_CONFIG_DIR) { try { fs.mkdirSync(ctx.env.NONIMO_CONFIG_DIR, { recursive: true, mode: 0o700 }); fs.appendFileSync(`${ctx.env.NONIMO_CONFIG_DIR}/asked.log`, limpio(otroHost + resumen) + '\n'); } catch { /* test only */ } }
  if (prueba === 'yes') return { si: true, via: 'nonimo_page' };
  if (prueba === 'no') return { si: false, r: responder({ ok: false, status: 'declined_by_person' }) };
  let gw = null;
  try { gw = datos?.gw ? gatewayDe(String(datos.gw), ctx.env) : null; } catch { gw = null; }
  if (!gw) return { si: false, r: responder({ ok: false, error: 'no_gateway_to_confirm_with', next: 'link_account first.' }, true) };
  const prov = datos?.p ?? resto.provider ?? null;
  const huella = typeof datos?.v === 'string' ? datos.v : null;
  // Already approved on the page as part of THIS setup (aprobadaEnLaPagina, within 45 minutes): no second question. Never for anything else.
  const tenia = aprobadaEnLaPagina(ctx.env, gw.id, op, { carpeta: ctx.cwd, prov: huella ? prov : null, clave: huella, yaHay: yaHay === true });
  if (tenia) return { si: true, via: 'nonimo_page', ...(huella && !tenia.clave ? { claveSinNombrar: true } : {}) };
  // (Gemini CLI reorders arguments when it calls again) The same arguments in another ORDER are the same request.
  const ordenado = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, ordenado(o[k])])) : o);
  // (revisión M7) The folder and the assistant are part of it too: another folder is another request (another card).
  const clave = crypto.createHash('sha256').update(JSON.stringify([nombre, ordenado(resto), ordenado(aprueba), claveDeEnlace(ctx, gw.id)])).digest('hex').slice(0, 32);
  const p = await porLaPagina(ctx, { clave, gw, correo: leerCorreoDeLaCuenta(ctx.env, gw), op, frase: fraseDelCodigo(nombre, resto, datos, op), proveedor: prov, huella, claveEnProyecto: datos?.enProyecto === true, cambia: datos?.cambia, resumen: otroHost + resumen, dile: typeof datos?.dile === 'string' ? limpio(datos.dile) : null }, responder);
  // A yes about the team never changes the link this computer already has (an older Nonimo server still sends a full one with it).
  if (p.si && !(op === 'dar_acceso' && leerCuenta(ctx.env, gw)) && p.testigo && /^[A-Za-z0-9_.-]{20,400}$/.test(p.testigo)) guardarCuenta(ctx.env, gw, p.testigo, p.caduca, leerCorreoDeLaCuenta(ctx.env, gw), p.api, { sinCodigo: p.sinCodigo === true, mercado: p.mercado });
  return p.si ? { si: true, via: p.via, ...(op === 'dar_acceso' ? { pagina: { api: p.api, dispositivo: p.dispositivo } } : {}) } : p;
}

/** (INVITAR-EQUIPO-15DIC) The page of a one-time yes (`confirmar` for the team) is told that it is done. Best effort. */
export async function acabadoEnLaPagina(conf) {
  if (conf?.pagina?.api && /^[0-9a-f]{64}$/.test(String(conf.pagina.dispositivo))) await api(conf.pagina.api).post('/v1/gwagente', { accion: 'avance', dispositivo: conf.pagina.dispositivo, hechos: 3 }, { segundos: 10 }).catch(() => null);
}
