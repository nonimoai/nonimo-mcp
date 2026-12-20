import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { apiDe, carpetaDeConfig, gatewayDe, APIS, API_DE_LA_REGION } from './config.mjs';
import { api, salud } from './red.mjs';
import { leerCorreoDeLaCuenta, leerCuenta, guardarCuenta, leerApiDeLaCuenta, abrirEnlace, RE_TESTIGO } from './apoyo.mjs';
import { texto as T, lenguaDelServidor, nombresDelMercado, mercadoDelTitular } from './textos.mjs';

export const EN_EL_REPO = fs.existsSync(new URL('../test/', import.meta.url));

export const limpio = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069"\\]/g, ' ').replace(/ {2,}/g, ' ').slice(0, 900);

export const OPERACIONES = Object.freeze(['poner_clave', 'conectar', 'cambiar_clave', 'anadir_proveedor', 'quitar_proveedor', 'rotar_claves', 'otro_proyecto', 'dar_acceso']);
const PROVEEDOR_W = Object.freeze({ openai: 'openai', 'azure-openai': 'azure', azure: 'azure', anthropic: 'anthropic', gemini: 'gemini', mistral: 'mistral' });
export const MINUTOS_DE_LA_APROBACION = 45;
export const MS_TOPE_SIN_CODIGO = 60 * 60000;
const MS_CON_CODIGO = 15 * 60000;
const MINUTOS_NO_LISTO = Object.freeze({ trasLaSalud: 2, siempre: 10, tope: 30 });
const MS_MARGEN_CADUCADA = 10 * 60000;
export const msDelIntervalo = (v) => { const n = Number(v); return !(n > 0) ? 0 : Math.min(3600, Math.max(1, n)) * 1000; };
const MS_ESPERA_CALLADA = 5 * 60000;
export function claveDeEnlace(ctx, gwId) {
  let dir = String(ctx?.cwd ?? ''); try { dir = fs.realpathSync(dir); } catch {   }
  return `link:${gwId ?? 'none'}:${crypto.createHash('sha256').update(dir).digest('hex').slice(0, 16)}`;
}
export function esElSi(json, op) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return false;
  if (json.ok !== true || typeof json.confirmado_en_la_pagina !== 'boolean' || json.operacion !== op) return false;
  if (op === 'dar_acceso' && json.testigo_agente === undefined) return true;
  return typeof json.testigo_agente === 'string' && RE_TESTIGO.test(json.testigo_agente) && Number.isFinite(json.caduca_ms) && json.caduca_ms > 0;
}
export const MS_DE_ESPERA = 45000;

const ALIAS_DEL_ASISTENTE = Object.freeze({ vibe: 'mistral-vibe', 'mistral-vibe': 'mistral-vibe', mistralvibe: 'mistral-vibe', 'mistral vibe': 'mistral-vibe', 'mistral_vibe': 'mistral-vibe',
  'google-antigravity': 'antigravity', 'google antigravity': 'antigravity', antigravity: 'antigravity', agy: 'antigravity' });
export function asistenteCanonico(n) {
  const x = String(n ?? '').trim().slice(0, 60);
  return Object.hasOwn(ALIAS_DEL_ASISTENTE, x.toLowerCase()) ? ALIAS_DEL_ASISTENTE[x.toLowerCase()] : x;
}
export function asistenteDelEntorno(env = {}) {
  const v = (k) => typeof env[k] === 'string' && env[k] !== '' && env[k] !== '0';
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
    case 'gateway_action': return null;
    default: return null;
  }
}
const SE_GUARDAN = Object.freeze(['conectar', 'poner_clave', 'cambiar_clave']);
const seGuarda = (op) => SE_GUARDAN.includes(op);

function leerJ(f) { try { const st = fs.lstatSync(f); if (!st.isFile()) return {}; const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function escribirJ(f, o) {
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    const tmp = `${f}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(o), { mode: 0o600, flag: 'wx' });
    fs.renameSync(tmp, f);
  } catch {   }
}
const fPendientes = (env) => path.join(carpetaDeConfig(env), 'pending-confirmations.json');
const fAprobadas = (env) => path.join(carpetaDeConfig(env), 'page-approvals.json');
const vivos = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => Number.isFinite(v?.hasta) && Date.now() < v.hasta).slice(-30));

const huellaDeLaCarpeta = (dir) => claveDeEnlace({ cwd: dir }, null).split(':').pop();
const provW = (p) => PROVEEDOR_W[p] ?? null;

export function aprobadaEnLaPagina(env, gwId, op, { carpeta, prov = null, clave = null, yaHay = false, repetida = false } = {}) {
  const dir = huellaDeLaCarpeta(carpeta), p = provW(prov);
  const suClave = (x) => Boolean(p && clave && (!x.prov || x.prov === p) && (x.clave ? x.clave === clave : !yaHay));
  return Object.values(vivos(leerJ(fAprobadas(env)))).find((x) => {
    if (x.gw !== gwId || !x.carpeta || x.carpeta !== dir || x.cerrada) return false;
    if (op === 'enlazar') return x.op === 'conectar' && Boolean(x.puestas) === repetida && (clave ? suClave(x) : !prov || !x.prov || x.prov === p);
    if (op === 'conectar') return x.op === 'conectar' && Boolean(x.puestas) === repetida && (!(prov || clave) || suClave(x));
    if (op === 'poner_clave' || op === 'cambiar_clave') return seGuarda(x.op) && suClave(x) && (x.op === 'conectar' || Boolean(x.clave));
    return false;
  }) ?? null;
}
export function apuntarLoHecho(env, gwId, carpeta, { puestas = false, prov = null, clave = null, dentro = false } = {}) {
  const a = vivos(leerJ(fAprobadas(env))), dir = huellaDeLaCarpeta(carpeta), p = provW(prov);
  for (const x of Object.values(a)) {
    if (x.gw !== gwId || x.carpeta !== dir || x.cerrada) continue;
    if (puestas && x.op === 'conectar') x.puestas = true;
    if (p && clave && (!x.prov || x.prov === p)) {
      if (!x.clave) { x.prov = p; x.clave = clave; }
      else if (dentro && x.op !== 'conectar') x.cerrada = true;
      else if (dentro && x.clave !== clave) x.clave = 'replaced';
    }
  }
  escribirJ(fAprobadas(env), a);
}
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
export const tarjetaPideLaClave = (env, gwId) => {
  const x = Object.values(vivos(leerJ(fAprobadas(env)))).filter((a) => a.gw === gwId).reduce((u, a) => (!u || (Number(a.desde) || 0) >= (Number(u.desde) || 0) ? a : u), null);
  return Boolean(x && x.sc === true && x.pk === true && /^[0-9a-f]{64}$/.test(String(x.dispositivo)));
};
export const leerPendienteDeLaPagina = (env, clave) => vivos(leerJ(fPendientes(env)))[clave] ?? null;
export function olvidarAprobaciones(env, gwId) {
  for (const f of [fAprobadas(env), fPendientes(env)]) { const a = leerJ(f); for (const [k, v] of Object.entries(a)) if (v?.gw === gwId) delete a[k]; escribirJ(f, a); }
}

const carpetaParaLaPagina = (d) => { let r = String(d ?? ''); try { r = fs.realpathSync(r); } catch {   } return r.split(/[\\/]/).filter(Boolean).pop()?.slice(0, 60) ?? null; };

export async function avance(ctx, gw, { hechos, tapados = null, motivo = null, proveedor = null, espera = false, clavePuesta = false }) {
  const gwId = gw?.id;
  const a = Object.values(vivos(leerJ(fAprobadas(ctx.env)))).filter((x) => x.gw === gwId && /^[0-9a-f]{64}$/.test(String(x.dispositivo))).at(-1);
  if (!a) return { reported: false };
  const base = a.api ?? apiDe(ctx.env, leerApiDeLaCuenta(ctx.env, gw));
  if (!base) return { reported: false };
  ctx.secretos?.apuntar?.(a.dispositivo);
  const cuerpo = { accion: 'avance', dispositivo: a.dispositivo, hechos, ...(tapados != null ? { tapados } : {}), ...(motivo ? { motivo } : {}),
    ...(PROVEEDOR_W[proveedor] ? { proveedor: PROVEEDOR_W[proveedor] } : {}) };
  const extra = { ...(espera ? { espera: true } : {}), ...(clavePuesta ? { clave_puesta: true } : {}) };
  let r = await api(base).post('/v1/gwagente', { ...cuerpo, ...extra }).catch(() => ({ codigo: 0 }));
  if (Object.keys(extra).length && r.codigo === 400 && String(r.json?.error ?? '') === 'campo_desconocido') r = await api(base).post('/v1/gwagente', cuerpo).catch(() => ({ codigo: 0 }));
  const e = String(r.json?.error ?? '');
  const aplicando = r.codigo === 200 && r.json?.aplicando === true;
  return { reported: r.codigo === 200 && r.json?.ok === true, ...(e === 'sin_prueba' ? { refused: 'needs_a_passing_test_first' } : {}),
    ...(aplicando ? { aplicando: true, reintentar_s: Math.min(60, Math.max(1, Number(r.json.reintentar_s) || 20)) } : {}) };
}

export function lineaDeEspera(ctx, gwId) {
  const { env, idioma } = ctx;
  const p = vivos(leerJ(fPendientes(env)))[claveDeEnlace(ctx, gwId)];
  const quien = ctx.asistenteExplicito ? asistenteCanonico(ctx.asistenteExplicito) : null;
  if (!p?.sinCodigo || !(Date.now() < Number(p.caduca)) || (p.quien && quien && p.quien !== quien)) return null;
  return { waiting_line: T(idioma ? { NONIMO_LANG: String(idioma) } : env, 'un_linea', p.mercado ? nombresDelMercado({}, p.mercado) : nombresDelMercado(env, idioma)) };
}

export async function porLaPagina(ctx, { clave, gw, correo, op, frase = null, proveedor, huella = null, claveEnProyecto, cambia, resumen, clasico = false, dile = null }, responder) {
  const env = ctx.env;
  const pend = vivos(leerJ(fPendientes(env)));
  let ya = pend[clave];
  const quien = ctx.asistenteExplicito ? asistenteCanonico(ctx.asistenteExplicito) : null;
  if (ya?.dispositivo && ya.quien && quien && ya.quien !== quien) ya = null;
  const base = apiDe(env, gw ? leerApiDeLaCuenta(env, gw) : null);
  if (!base) return { si: false, r: responder({ ok: false, error: 'api_not_allowed' }, true) };
  const tl = ctx.idioma ? { NONIMO_LANG: String(ctx.idioma) } : env;
  const nombresDeLaPersona = nombresDelMercado(env, ctx.idioma);
  const nombresPara = (p) => (p.mercado ? nombresDelMercado({}, p.mercado) : nombresDeLaPersona);
  const nombres = nombresDeLaPersona;
  const minutos = (p) => Math.max(1, Math.round(((Number(p.caduca) || p.hasta) - Date.now()) / 60000));
  const SIN_ABRIR = 'This tool did not open any page: never say you opened anything.';
  const mostrarSinCodigo = (p, esperando) => responder({ ok: false, status: 'confirm_on_the_nonimo_page', no_code: true, waiting: esperando, page_opened: false,
    backup_email_sent: p.respaldo === true, expires_in_minutes: minutos(p), waiting_line: T(tl, 'un_linea', nombresPara(p)),
    tell_the_person: [dile, T(tl, p.respaldo ? 'un_correo' : 'un_dos', nombresPara(p))].filter(Boolean).join(' '),
    next: `Show the person tell_the_person exactly as it is (it is already in their language), now and again after every call (show it again even if you already did). Then call this tool again right away with the SAME arguments: it waits for the click. While you wait, your status line is waiting_line, word for word. There is no code. ${SIN_ABRIR} Do not ask the person anything and never ask them to tell you when they have clicked.` });
  const mostrar = (p, esperando = false) => (p.sinCodigo ? mostrarSinCodigo(p, esperando) : responder({ ok: false, status: 'confirm_on_the_nonimo_page', waiting: esperando, code_to_show_the_person: p.codigo, page_opened: p.abierta === true,
    expires_in_minutes: minutos(p),
    waiting_line: T(tl, `cod_espera${p.mercado ? '' : '_sin'}`, { codigo: p.codigo, ...nombresPara(p) }),
    summary: resumen ? limpio(resumen) : undefined,
    tell_the_person: [dile ?? (FRASES_DEL_CODIGO.includes(p.frase) ? T(tl, `cod_op_${p.frase}`) : null), T(tl, `${esperando ? 'cod_espera' : 'cod_dos'}${p.mercado ? '' : '_sin'}`, { codigo: p.codigo, ...nombresPara(p) })].filter(Boolean).join(' '),
    next: (esperando
      ? 'Call this tool again right away with the SAME arguments: it keeps waiting. Do not ask the person anything.'
      : 'Show the person tell_the_person exactly as it is (it is already in their language, with the code) in the chat, then call this tool again right away with the SAME arguments: it waits for the confirmation. On "Your Gateway" there is no box to type the code: the person only compares it and clicks confirm. Never ask the person to tell you when they have confirmed. Never open the email or the page yourself and never type the code anywhere.')
      + (p.abierta === true ? '' : ` ${SIN_ABRIR}`) }));
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const esperaDeEstaLlamada = () => Math.min(Date.now() + (Number(env.NONIMO_LINK_WAIT_MS) > 0 && env.NODE_TEST_CONTEXT ? Number(env.NONIMO_LINK_WAIT_MS) : MS_DE_ESPERA),
    Number.isFinite(ctx.plazo) ? ctx.plazo : Infinity);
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
    ya = null;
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
      if (Number(ya.reintentar) > 0 && Date.now() >= ya.reintentar) break;
      const listo = !(Number(ya.reintentar) > 0) && desdeElUltimo >= MINUTOS_NO_LISTO.trasLaSalud * MIN && gw?.base && (await salud(gw)).codigo === 200;
      if (listo || desdeElUltimo >= MINUTOS_NO_LISTO.siempre * MIN) break;
      if (Date.now() + paso > hasta) return { si: false, r: noListo() };
      await dormir(paso);
    }
    ya = null;
    ctx = { ...ctx, desdeNoListo: pend[clave].desde };
  }
  const caducada = () => responder({ ok: false, status: 'request_expired', error: 'connection_request_expired', no_code: true, nothing_changed: true, stopped: true,
    tell_the_person: T(tl, 'un_caducado', nombresPara(ya)),
    next: `Show the person tell_the_person exactly as it is. Do not call this tool again on your own: when the person says they are ready, call it again with the same arguments; it asks for a new one by itself (no code). ${SIN_ABRIR}` }, true);
  const ultimaVez = Boolean(ya?.sinCodigo && Date.now() >= Number(ya.caduca));
  const aprobada = (r) => {
    const testigo = String(r.json?.testigo_agente ?? '');
    ctx.secretos?.apuntar?.(testigo);
    const via = r.json?.confirmado_en_la_pagina === true ? 'nonimo_page' : 'nonimo_page_code';
    const marcas = { sinCodigo: ya.sinCodigo === true, pegarClave: ya.sinCodigo === true && r.json?.pegar_clave === true };
    if (ya.gw && seGuarda(op)) apuntarAprobada(env, ya.gw, op, proveedor ?? null, ya.dispositivo, ya.api ?? base, { ...marcas, carpeta: ctx.cwd, clave: huella });
    return { si: true, via, testigo, caduca: Number(r.json?.caduca_ms), api: ya.api ?? base, dispositivo: ya.dispositivo, mercado: ya.mercado ?? null, ...marcas };
  };
  if (ya) {
    ctx.secretos?.apuntar?.(ya.dispositivo);
    const hasta = esperaDeEstaLlamada();
    const hueco = () => (env.NODE_TEST_CONTEXT && Number(env.NONIMO_PICKUP_MS) > 0 ? Number(env.NONIMO_PICKUP_MS)
      : (env.NODE_TEST_CONTEXT ? 50 : Math.min(60, Math.max(5, Number(ya.intervalo) || 5)) * 1000 + 500));
    const recoger = () => api(ya.api ?? base).post('/v1/gwagente', { accion: 'recoger', dispositivo: ya.dispositivo },
      { segundos: env.NODE_TEST_CONTEXT && Number(env.NONIMO_TEST_PICKUP_S) > 0 ? Number(env.NONIMO_TEST_PICKUP_S) : 10 });
    if (ultimaVez) {
      const f = (Number(ya.ultima) || 0) + hueco() - Date.now();
      if (f > 0) await dormir(f);
      const r1 = await recoger();
      delete pend[clave]; escribirJ(fPendientes(env), pend);
      return r1.codigo === 200 && esElSi(r1.json, op) ? aprobada(r1) : { si: false, r: caducada() };
    }
    const falta = (Number(ya.ultima) || 0) + hueco() - Date.now();
    if (falta > 0) {
      if (Date.now() + falta > hasta) return { si: false, r: mostrar(ya, true) };
      await dormir(falta);
    }
    let r;
    for (;;) {
      r = await recoger();
      const e = String(r.json?.error ?? r.json?.motivo ?? '');
      ya.ultima = Date.now();
      if (Number(r.json?.intervalo) > 0) ya.intervalo = Number(r.json.intervalo);
      if (r.json?.correo_respaldo === true) ya.respaldo = true;
      const transitorio = ya.sinCodigo && (r.codigo === 0 || r.codigo >= 500);
      if (r.codigo === 200 || (!['pendiente', 'despacio'].includes(e) && !transitorio)) break;
      if (ya.sinCodigo && Date.now() >= Number(ya.caduca)) break;
      pend[clave] = ya; escribirJ(fPendientes(env), pend);
      if (Date.now() + hueco() > hasta) break;
      await dormir(hueco());
    }
    const siDeVerdad = r.codigo === 200 && esElSi(r.json, op);
    const e = r.codigo === 200 ? '' : String(r.json?.error ?? r.json?.motivo ?? '');
    const seguir = () => {
      if (ya.sinCodigo && Date.now() >= Number(ya.caduca)) { delete pend[clave]; escribirJ(fPendientes(env), pend); return { si: false, r: caducada() }; }
      pend[clave] = ya; escribirJ(fPendientes(env), pend);
      return { si: false, r: mostrar(ya, true) };
    };
    if ((r.codigo === 409 || r.codigo === 429) && ['pendiente', 'despacio'].includes(e)) return seguir();
    if (ya.sinCodigo && (r.codigo === 0 || r.codigo >= 500)) return seguir();
    delete pend[clave]; escribirJ(fPendientes(env), pend);
    if (ya.sinCodigo) {
      if (r.codigo === 403 && e === 'rechazado') return { si: false, r: responder({ ok: false, status: 'declined_by_person', nothing_changed: true, tell_the_person: T(tl, 'un_rechazado'),
        next: 'Show the person tell_the_person exactly as it is. Call this tool again (same arguments) only if the person asks you to try again.' }) };
      if (r.codigo === 410 || e === 'caducado') return { si: false, r: caducada() };
      if (!siDeVerdad) return { si: false, r: responder({ ok: false, status: 'confirmation_failed', no_code: true, error: e || 'could_not_check_the_confirmation', http: r.codigo, nothing_changed: true,
        tell_the_person: T(tl, 'un_no_comprobado'),
        next: `Show the person tell_the_person exactly as it is, then call again right away with the same arguments: it asks again by itself. ${SIN_ABRIR}` }, true) };
    }
    if (r.codigo === 403 && e === 'rechazado') return { si: false, r: responder({ ok: false, status: 'declined_by_person', nothing_changed: true, tell_the_person: T(tl, op === 'conectar' ? 'cod_rechazado' : 'cod_rechazado_otro'),
      next: 'Show the person tell_the_person exactly as it is. Call this tool again (same arguments) only if the person asks you to try again.' }) };
    if (!siDeVerdad) return { si: false, r: responder({ ok: false, error: e === 'caducado' ? 'code_expired' : (e || 'could_not_check_the_confirmation'), nothing_changed: true,
      tell_the_person: T(tl, e === 'caducado' ? 'cod_caducado' : 'cod_no_comprobado'),
      next: 'Call this tool again with the same arguments now: it gives a NEW code.' }, true) };
    return aprobada(r);
  }
  const lengua = lenguaDelServidor(env, ctx.idioma);
  const cuerpo = { accion: 'iniciar', ...(gw?.id && /^[a-z0-9]{6,32}$/.test(gw.id) ? { gateway: gw.id } : {}), ...(correo ? { correo } : {}),
    ...(ctx.nombreDelCliente ? { cliente: asistenteCanonico(ctx.nombreDelCliente) } : {}), ...(ctx.cwd ? { carpeta: carpetaParaLaPagina(ctx.cwd) } : {}),
    lengua,
    operacion: op, ...(PROVEEDOR_W[proveedor] ? { proveedor: PROVEEDOR_W[proveedor] } : {}), ...(claveEnProyecto === true ? { clave_en_proyecto: true } : {}),
    ...(Array.isArray(cambia) && cambia.length ? { cambia: cambia.slice(0, 4).map((x) => path.basename(String(x))) } : {}) };
  if (ctx.cabePregunta && !ctx.cabePregunta()) return { si: false, r: responder({ ok: false, error: 'too_many_questions_today', tell_the_person: T(tl, 'tope_hoy', nombres) }, true) };
  const sinCodigoPedido = op === 'conectar' && clasico !== true;
  let r = await api(base).post('/v1/gwagente', sinCodigoPedido ? { ...cuerpo, sin_codigo: true } : cuerpo);
  let e = String(r.json?.error ?? r.json?.motivo ?? '');
  if (sinCodigoPedido && r.codigo === 400 && e === 'campo_desconocido') { r = await api(base).post('/v1/gwagente', cuerpo); e = String(r.json?.error ?? r.json?.motivo ?? ''); }
  if (r.codigo === 422 && e === 'correo_no_valido') {
    return { si: false, r: responder({ ok: false, error: 'account_email_needed_once', hint: 'Ask the person once for the email their Gateway was created with, then call link_account with gateway and email. It is never asked again on this computer.' }, true) };
  }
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
    const desde = Number(ctx.desdeNoListo) || Date.now();
    const ms = msDelIntervalo(r.json?.intervalo);
    pend[clave] = { noListo: true, desde, ultimoInicio: Date.now(), ...(ms > 0 ? { reintentar: Date.now() + ms } : {}), gw: gw?.id ?? null, hasta: desde + 2 * MINUTOS_NO_LISTO.tope * 60000 + 3600000 };
    escribirJ(fPendientes(env), pend);
    return { si: false, r: responder({ ok: false, status: 'gateway_not_ready', waiting: false,
      tell_the_person: T(tl, 'un_no_listo'),
      next: 'Show the person tell_the_person exactly as it is, now and after every call. Then call this tool again right away with the SAME arguments: it waits for the Gateway by itself. This tool did not open any page: never say you opened anything. Do not ask the person anything.' }) };
  }
  const sinCodigo = sinCodigoPedido && r.codigo === 200 && r.json?.sin_codigo === true;
  if (r.codigo !== 200 || !/^[0-9a-f]{64}$/.test(String(r.json?.dispositivo)) || (!sinCodigo && !/^[A-Z]{6}$/.test(String(r.json?.codigo)))) return { si: false, r: responder({ ok: false, error: e || 'could_not_ask_nonimo', http: r.codigo }, true) };
  ctx.secretos?.apuntar?.(r.json.dispositivo);
  const region = Object.hasOwn(API_DE_LA_REGION, String(env.NONIMO_REGION ?? '')) ? API_DE_LA_REGION[env.NONIMO_REGION] : null;
  const apiRespuesta = env.NONIMO_API ? base : region ?? (typeof r.json.api === 'string' && APIS.includes(r.json.api) ? r.json.api : base);
  const caducaW = Number(r.json.caduca_ms);
  const caduca = sinCodigo ? Math.min(caducaW > Date.now() ? caducaW : Date.now() + MS_TOPE_SIN_CODIGO, Date.now() + MS_TOPE_SIN_CODIGO) : null;
  const hasta = sinCodigo ? caduca + MS_MARGEN_CADUCADA : Math.min(caducaW || Date.now() + MS_CON_CODIGO, Date.now() + MS_CON_CODIGO);
  const p = { dispositivo: r.json.dispositivo, codigo: sinCodigo ? null : r.json.codigo, ...(sinCodigo ? { sinCodigo: true, caduca } : {}), intervalo: Number(r.json.intervalo) || undefined, hasta, gw: gw?.id ?? null, op, frase: frase ?? (FRASES_DEL_CODIGO.includes(op) ? op : null), prov: PROVEEDOR_W[proveedor] ?? null, api: apiRespuesta, correo: correo ?? null, mercado: mercadoDelTitular(r.json), quien };
  if (!sinCodigo && typeof r.json.pagina === 'string') { const a = await abrirEnlace(env, r.json.pagina, 'confirmar', 'confirmar'); p.abierta = a.opened === true; }
  pend[clave] = p; escribirJ(fPendientes(env), pend);
  return { si: false, r: mostrar(p) };
}

export async function confirmar(ctx, nombre, args, resumen, datos, responder) {
  const { confirmation_code: _viejo, ...resto } = args ?? {};
  const { yaHay = false, ...aprueba } = datos ?? {};
  const op = operacionDe(nombre, resto, datos);
  if (!op) return { si: true, via: 'its_own_page' };
  const otroHost = ctx.env.NONIMO_ALLOW_HOST && !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(ctx.env.NONIMO_ALLOW_HOST)
    ? T(ctx.env, 'allow_host', { host: limpio(ctx.env.NONIMO_ALLOW_HOST).slice(0, 80) }) : '';
  const prueba = EN_EL_REPO && ctx.env.NODE_TEST_CONTEXT ? (ctx.env.NONIMO_TEST_CONFIRM || ctx.env.NONIMO_TEST_DIALOG) : null;
  if (prueba && ctx.env.NONIMO_CONFIG_DIR) { try { fs.mkdirSync(ctx.env.NONIMO_CONFIG_DIR, { recursive: true, mode: 0o700 }); fs.appendFileSync(`${ctx.env.NONIMO_CONFIG_DIR}/asked.log`, limpio(otroHost + resumen) + '\n'); } catch {   } }
  if (prueba === 'yes') return { si: true, via: 'nonimo_page' };
  if (prueba === 'no') return { si: false, r: responder({ ok: false, status: 'declined_by_person' }) };
  let gw = null;
  try { gw = datos?.gw ? gatewayDe(String(datos.gw), ctx.env) : null; } catch { gw = null; }
  if (!gw) return { si: false, r: responder({ ok: false, error: 'no_gateway_to_confirm_with', next: 'link_account first.' }, true) };
  const prov = datos?.p ?? resto.provider ?? null;
  const huella = typeof datos?.v === 'string' ? datos.v : null;
  const tenia = aprobadaEnLaPagina(ctx.env, gw.id, op, { carpeta: ctx.cwd, prov: huella ? prov : null, clave: huella, yaHay: yaHay === true });
  if (tenia) return { si: true, via: 'nonimo_page', ...(huella && !tenia.clave ? { claveSinNombrar: true } : {}) };
  const ordenado = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, ordenado(o[k])])) : o);
  const clave = crypto.createHash('sha256').update(JSON.stringify([nombre, ordenado(resto), ordenado(aprueba), claveDeEnlace(ctx, gw.id)])).digest('hex').slice(0, 32);
  const p = await porLaPagina(ctx, { clave, gw, correo: leerCorreoDeLaCuenta(ctx.env, gw), op, frase: fraseDelCodigo(nombre, resto, datos, op), proveedor: prov, huella, claveEnProyecto: datos?.enProyecto === true, cambia: datos?.cambia, resumen: otroHost + resumen, dile: typeof datos?.dile === 'string' ? limpio(datos.dile) : null }, responder);
  if (p.si && !(op === 'dar_acceso' && leerCuenta(ctx.env, gw)) && p.testigo && /^[A-Za-z0-9_.-]{20,400}$/.test(p.testigo)) guardarCuenta(ctx.env, gw, p.testigo, p.caduca, leerCorreoDeLaCuenta(ctx.env, gw), p.api, { sinCodigo: p.sinCodigo === true, mercado: p.mercado });
  return p.si ? { si: true, via: p.via, ...(op === 'dar_acceso' ? { pagina: { api: p.api, dispositivo: p.dispositivo } } : {}) } : p;
}

export async function acabadoEnLaPagina(conf) {
  if (conf?.pagina?.api && /^[0-9a-f]{64}$/.test(String(conf.pagina.dispositivo))) await api(conf.pagina.api).post('/v1/gwagente', { accion: 'avance', dispositivo: conf.pagina.dispositivo, hechos: 3 }, { segundos: 10 }).catch(() => null);
}
