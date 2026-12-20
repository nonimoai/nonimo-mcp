import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { api } from './red.mjs';
import { carpetaDeConfig } from './config.mjs';
import { marcasDeLaCuenta } from './apoyo.mjs';
import { asistenteCanonico, esElSi, msDelIntervalo, MS_DE_ESPERA } from './confirmar.mjs';
import { lenguaDe, texto as T, nombresDelMercado, idiomaDe } from './textos.mjs';

const MS_UNA_HORA = 60 * 60000;
const enPruebas = (env, k) => (env.NODE_TEST_CONTEXT && Number(env[k]) > 0 ? Number(env[k]) : null);

export const deNonimo = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 4000);

export function lenguaDelEquipo(ctx, gw, lengua = null) {
  if (ctx.idioma) return lenguaDe(ctx);
  const m = lengua ?? marcasDeLaCuenta(ctx.env, gw).mercado;
  return m ? { NONIMO_LANG: m } : lenguaDe(ctx);
}
export function fraseDelEquipo(ctx, gw, clave, vars = {}, lengua = null) {
  const l = lenguaDelEquipo(ctx, gw, lengua);
  return T(l, clave, { ...nombresDelMercado(l), ...vars });
}

export const LENGUAS_DE_LA_INVITACION = Object.freeze(['es', 'en', 'es-ar', 'es-uy', 'de', 'de-ch', 'fr', 'it', 'pt', 'pt-br']);
export function lenguaDeLaInvitacion(pedida, deLaCuenta, env) {
  for (const x of [pedida, deLaCuenta, idiomaDe(env)]) {
    const l = String(x ?? '').toLowerCase().replace('_', '-').replace('es-vos', 'es-ar');
    for (const c of [l, l.slice(0, 2)]) if (LENGUAS_DE_LA_INVITACION.includes(c)) return c;
  }
  return 'en';
}

const fichero = (env) => path.join(carpetaDeConfig(env), 'team-requests.json');
function leer(env) {
  try {
    const f = fichero(env); if (!fs.lstatSync(f).isFile()) return {};
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    return Object.fromEntries(Object.entries(j && typeof j === 'object' && !Array.isArray(j) ? j : {}).filter(([, v]) => Number(v?.caduca) + 10 * 60000 > Date.now()).slice(-30));
  } catch { return {}; }
}
function escribir(env, o) {
  try {
    const f = fichero(env); fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    const tmp = `${f}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(o), { mode: 0o600, flag: 'wx' }); fs.renameSync(tmp, f);
  } catch {   }
}
const guardar = (env, k, v) => { const o = leer(env); if (v) o[k] = v; else delete o[k]; escribir(env, o); };
export function olvidarPeticionesDeEquipo(env, gwId) { const o = leer(env); for (const [k, v] of Object.entries(o)) if (v?.gw === gwId) delete o[k]; escribir(env, o); }

export async function permisoDelEquipo(ctx, { gw, w, base, modo, gente, ids }, responder, caducado) {
  const env = ctx.env, k = crypto.createHash('sha256').update(JSON.stringify([gw.id, modo, [...ids].sort()])).digest('hex').slice(0, 32);
  const aNonimo = (cuerpo, o) => api(base).post('/v1/gwagente', cuerpo, o);
  const falla = (o, e = true) => ({ si: false, r: responder({ ok: false, nothing_changed: true, ...o }, e) });
  let ya = leer(env)[k];
  const espera = (p, esperando) => {
    return { si: false, r: responder({ ok: false, status: 'confirm_on_the_nonimo_page', no_code: true, waiting: esperando, page_opened: false,
      expires_in_minutes: Math.max(1, Math.round((p.caduca - Date.now()) / 60000)), tell_the_person: deNonimo(p.texto), waiting_line: deNonimo(p.texto),
      next: 'Show the person tell_the_person WHOLE and exactly as it is, now and again after EVERY call (it names the email and the button). Then call this tool again right away with the SAME arguments: it waits for the click. There is no code. Never open the email or the page yourself, never say you opened anything, and never ask them to tell you when they have clicked.' }) };
  };
  if (!ya) {
    const r = await aNonimo({ accion: 'iniciar', operacion: 'dar_acceso', [modo === 'invitar' ? 'invitados' : 'quitar']: gente, testigo_agente: w.testigo, gateway: gw.id,
      ...(ctx.nombreDelCliente ? { cliente: asistenteCanonico(ctx.nombreDelCliente) } : {}) });
    const e = String(r.json?.error ?? r.json?.motivo ?? '');
    if (r.codigo === 400 && ['campo_desconocido', 'campo_invalido'].includes(e)) return { viejo: true };
    if (r.codigo === 422 && e === 'invitados_no_validos' && r.json?.texto) {
      return falla({ error: 'cannot_be_invited', reasons: [...new Set((Array.isArray(r.json.rechazados) ? r.json.rechazados : []).map((x) => MOTIVOS[x?.motivo] ?? 'other'))], tell_the_person: deNonimo(r.json.texto),
        next: 'Show tell_the_person as it is and stop. There is no other way to invite them: do not try add, codes, links, the panel or another tool.' }, false);
    }
    if (r.codigo === 429) return falla({ error: 'rate_limited', tell_the_person: fraseDelEquipo(ctx, gw, 'inv_tope') });
    if (e === 'enlace_caducado') return { si: false, r: caducado(r) };
    if (r.codigo !== 200 || !/^[0-9a-f]{64}$/.test(String(r.json?.dispositivo)) || !r.json?.texto) return falla({ error: 'could_not_ask_nonimo', http: r.codigo, tell_the_person: fraseDelEquipo(ctx, gw, 'inv_sin_red') });
    ctx.secretos?.apuntar?.(r.json.dispositivo);
    const c = Number(r.json.caduca_ms), J = r.json;
    ya = { gw: gw.id, dispositivo: J.dispositivo, caduca: Math.min(c > Date.now() ? c : Infinity, Date.now() + MS_UNA_HORA), texto: J.texto, caducado: J.caducado, rechazado: J.rechazado, lengua: J.lengua, intervalo: Number(J.intervalo) || 5, ultima: Date.now() };
    guardar(env, k, ya);
    return espera(ya, false);
  }
  ctx.secretos?.apuntar?.(ya.dispositivo);
  const listo = (p) => ({ si: true, personas: p.personas, textos: p.textos, lengua: p.lengua,
    acabar: async (c) => { guardar(env, k, null); await aNonimo({ accion: 'avance', dispositivo: p.dispositivo, ...c }, { segundos: 10 }).catch(() => null); } });
  if (Array.isArray(ya.personas)) return listo(ya);
  const hueco = enPruebas(env, 'NONIMO_PICKUP_MS') ?? (env.NODE_TEST_CONTEXT ? 50 : Math.max(5000, msDelIntervalo(ya.intervalo)) + 500);
  const hasta = Math.min(Date.now() + (enPruebas(env, 'NONIMO_LINK_WAIT_MS') ?? Math.max(20000, MS_DE_ESPERA - 2500 * gente.length)), Number.isFinite(ctx.plazo) ? ctx.plazo : Infinity);
  for (;;) {
    const falta = (Number(ya.ultima) || 0) + hueco - Date.now();
    if (falta > 0) { if (Date.now() + falta > hasta && Date.now() < ya.caduca) return espera(ya, true); await new Promise((ok) => setTimeout(ok, falta)); }
    const r = await aNonimo({ accion: 'recoger', dispositivo: ya.dispositivo }, { segundos: 10 });
    const e = String(r.json?.error ?? r.json?.motivo ?? '');
    ya.ultima = Date.now();
    if (r.codigo === 200) {
      const personas = r.json?.[modo === 'invitar' ? 'invitados' : 'quitar'];
      if (!esElSi(r.json, 'dar_acceso') || r.json.aprobada !== true || !Array.isArray(personas) || !personas.length) {
        guardar(env, k, ya);
        return falla({ error: 'could_not_check_the_confirmation', tell_the_person: fraseDelEquipo(ctx, gw, 'inv_sin_red', {}, ya.lengua) });
      }
      Object.assign(ya, { personas, textos: r.json.textos ?? {}, lengua: r.json.lengua ?? ya.lengua });
      guardar(env, k, ya);
      return listo(ya);
    }
    const sigue = ['pendiente', 'despacio'].includes(e) || r.codigo === 0 || r.codigo >= 500;
    if (sigue && Date.now() < ya.caduca) { guardar(env, k, ya); continue; }
    guardar(env, k, null);
    if (e === 'rechazado') return falla({ status: 'declined_by_person', tell_the_person: deNonimo(ya.rechazado), next: 'Show tell_the_person as it is. Ask again only if the person asks you to.' }, false);
    if (e === 'desconectado' || e === 'enlace_caducado') return { si: false, r: caducado(r) };
    return falla({ status: 'request_expired', error: 'team_request_expired', tell_the_person: deNonimo(ya.caducado), next: 'Show tell_the_person as it is. Call this tool again (same arguments) only if the person asks you to: it sends a new email.' });
  }
}
const MOTIVOS = Object.freeze({ correo_no_valido: 'not_a_valid_work_email', es_el_titular: 'is_the_account_holder', otro_dominio: 'not_your_company_domain', titular_correo_personal: 'account_holder_uses_a_personal_email' });
