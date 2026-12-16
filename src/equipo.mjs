// 0.2.10 · INVITAR-EQUIPO-15DIC · «Invite your team»: ONE way, with the account holder's yes for THESE people, once.
//
//   1. The connector asks Nonimo (`iniciar`, `dar_acceso`, with the people and this assistant's own link). Nonimo checks the emails are of the
//      holder's company, sends the holder ONE email («Confirm the invitation to Joaquín») and shows it on «Your Gateway». No code anywhere.
//   2. The holder presses «Yes, send the invitation». Nonimo answers here with the people approved: no key, valid once, one hour.
//   3. The connector asks the Gateway to invite each of them (the Gateway makes the seat, Nonimo sends the email) and tells the page how it went.
//
// What this must never do: use an approval given for something else (the 45-minute store of confirmar.mjs is never read or written here), invite
// anyone the holder did not read on the screen, or hand a code or a line to the chat. An older Nonimo server: People, in the Gateway panel.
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

/** What Nonimo wrote for the person, as one line of plain text (no control or bidi characters: nothing can fake a second line). */
export const deNonimo = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 4000);

/** The language of the ACCOUNT (Nonimo said it when linking), not of the computer: what `--idioma` says wins. */
export function lenguaDelEquipo(ctx, gw, lengua = null) {
  if (ctx.idioma) return lenguaDe(ctx);
  const m = lengua ?? marcasDeLaCuenta(ctx.env, gw).mercado;
  return m ? { NONIMO_LANG: m } : lenguaDe(ctx);
}
/** A sentence of the catalogue in the account's language, with the real names of its pages and buttons. */
export function fraseDelEquipo(ctx, gw, clave, vars = {}, lengua = null) {
  const l = lenguaDelEquipo(ctx, gw, lengua);
  return T(l, clave, { ...nombresDelMercado(l), ...vars });
}

/** The languages the Gateway takes for the colleague's email; the rest go to the nearest one (es-mx → es, de-lu → de). */
export const LENGUAS_DE_LA_INVITACION = Object.freeze(['es', 'en', 'es-ar', 'es-uy', 'de', 'de-ch', 'fr', 'it', 'pt', 'pt-br']);
export function lenguaDeLaInvitacion(pedida, deLaCuenta, env) {
  for (const x of [pedida, deLaCuenta, idiomaDe(env)]) {
    const l = String(x ?? '').toLowerCase().replace('_', '-').replace('es-vos', 'es-ar');
    for (const c of [l, l.slice(0, 2)]) if (LENGUAS_DE_LA_INVITACION.includes(c)) return c;
  }
  return 'en';
}

// ── the request being waited for (0600, the user's config, its own file) ────────────────────────────────────────────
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
  } catch { /* the next call asks again */ }
}
const guardar = (env, k, v) => { const o = leer(env); if (v) o[k] = v; else delete o[k]; escribir(env, o); };
/** forget_gateway / unlink: its requests go too. */
export function olvidarPeticionesDeEquipo(env, gwId) { const o = leer(env); for (const [k, v] of Object.entries(o)) if (v?.gw === gwId) delete o[k]; escribir(env, o); }

/**
 * Asks for the holder's yes, or collects it. `gente` = [{correo?, nombre?}]; `ids` names the same request again (a call that drops the name or the
 * language is still the same one). Returns
 *   `{ si: true, personas, textos, lengua, acabar }`  the people APPROVED (as Nonimo has them), and `acabar` to tell the page how it ended ·
 *   `{ viejo: true }`                                 a Nonimo server from before this: nothing asked, nothing sent ·
 *   `{ si: false, r }`                                the answer for the assistant (still waiting, no, expired, not of the company…).
 */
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
    /** The page the holder still has open: done, or which did not go out. Only now is the request forgotten: a run cut halfway goes on. */
    acabar: async (c) => { guardar(env, k, null); await aNonimo({ accion: 'avance', dispositivo: p.dispositivo, ...c }, { segundos: 10 }).catch(() => null); } });
  if (Array.isArray(ya.personas)) return listo(ya);   // approved and collected, but that run was cut before it finished
  const hueco = enPruebas(env, 'NONIMO_PICKUP_MS') ?? (env.NODE_TEST_CONTEXT ? 50 : Math.max(5000, msDelIntervalo(ya.intervalo)) + 500);
  // Room left for the invitations themselves inside the ~60 s an assistant gives a call.
  const hasta = Math.min(Date.now() + (enPruebas(env, 'NONIMO_LINK_WAIT_MS') ?? Math.max(20000, MS_DE_ESPERA - 2500 * gente.length)), Number.isFinite(ctx.plazo) ? ctx.plazo : Infinity);
  for (;;) {
    const falta = (Number(ya.ultima) || 0) + hueco - Date.now();
    if (falta > 0) { if (Date.now() + falta > hasta && Date.now() < ya.caduca) return espera(ya, true); await new Promise((ok) => setTimeout(ok, falta)); }   // eslint-disable-line no-await-in-loop
    const r = await aNonimo({ accion: 'recoger', dispositivo: ya.dispositivo }, { segundos: 10 });   // eslint-disable-line no-await-in-loop
    const e = String(r.json?.error ?? r.json?.motivo ?? '');
    ya.ultima = Date.now();
    if (r.codigo === 200) {
      // A 200 is the yes only when it is Nonimo's whole answer (esElSi), with the people approved. Anything else: not checked, nothing sent,
      // and the request stays: the next call picks it up again.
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
