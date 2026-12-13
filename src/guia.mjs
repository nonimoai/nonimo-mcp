// 0.2.5 (ORQ-53, Antigravity 2) The guided message when the project has NO provider key: the panel, where to create a key (5 links),
// where to paste it in THIS Gateway's panel (step 1, choosing it first, or update/«Use another provider» before 0.1.13) and «I carry on».
// ONE place for both ways in: `conectar` (terminal) and `install_keys` (the MCP tools). What the person reads comes from the catalogue.
import fs from 'node:fs';
import path from 'node:path';
import { texto as T, lenguaDe, paraLaPersona } from './textos.mjs';
import { carpetaDeConfig, escribirSeguro } from './config.mjs';

/** (0.2.5, B-01/B-04) Where each AI provider makes its API keys: given as clickable links when the key is missing (checked 10-dic-2026;
 *  console.anthropic.com now redirects to platform.claude.com). The connector never asks for the key itself: the person pastes it in
 *  step 1 of their panel. */
export const PAGINAS_DE_CLAVES = Object.freeze({
  openai: ['OpenAI', 'https://platform.openai.com/api-keys'],
  anthropic: ['Claude (Anthropic)', 'https://platform.claude.com/settings/keys'],
  gemini: ['Google Gemini', 'https://aistudio.google.com/apikey'],
  mistral: ['Mistral', 'https://console.mistral.ai/api-keys'],
  'azure-openai': ['Azure OpenAI', 'https://ai.azure.com/'],
});
/** (0.2.5, ensayo con 0.1.13) The options of the «AI provider» selector of step 1, EXACTLY as panel 0.1.13 names them (gateway
 *  `PROVEEDORES_P1`, ceremonia-0.1.13 7569ec82). The selector comes with the MAIN provider chosen: any other one must be chosen first. */
export const OPCION_DEL_PANEL = Object.freeze({ openai: 'OpenAI', anthropic: 'Claude (Anthropic)', gemini: 'Gemini', mistral: 'Mistral', 'azure-openai': 'Azure OpenAI' });
export const nombreDe = (p) => PAGINAS_DE_CLAVES[p]?.[0] ?? p;
/** One line of the list of provider pages (a name and a link: nothing to translate). */
export const lineaDeProveedor = (p) => `  • ${PAGINAS_DE_CLAVES[p][0]}: ${PAGINAS_DE_CLAVES[p][1]}`;
/** (0.2.5, contract ORQ-53) In all, how long `conectar` waits for the provider key to be saved in the panel (over several runs). */
export const MINUTOS_ESPERANDO_LA_CLAVE = 30;
/** '0.1.13' ≥ '0.1.13' */
export const versionAlMenos = (v, min) => { const a = String(v ?? '').split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; } return true; };

/**
 * The lines for the person, in their language. `panel` = what open_panel answered ({opened, tell_the_person}); `version`, `principal`
 * and `salidas` = the Gateway's version, main provider and number of OpenAI-style outputs (status: gateway_version, main_provider,
 * openai_style_outputs). → { lineas, pasoUnoNoSirve, orden }.
 */
export function guiaSinClave(ctx, { prov = null, panel = {}, version = null, principal = null, salidas = 0 } = {}) {
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const orden = prov ? [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)] : Object.keys(PAGINAS_DE_CLAVES);
  // A Gateway older than 0.1.13 (or of unknown version) only saves its MAIN provider's key in step 1, and with several outputs it shows
  // no box at all: for any other provider, step 1 would put the key in the wrong slot. Update, or «Use another provider».
  const pasoUnoNoSirve = Boolean(prov) && !versionAlMenos(version, '0.1.13') && (principal !== prov || Number(salidas) > 1);
  // 0.1.13 comes with the MAIN provider chosen in «AI provider»: any other one is chosen first, by its exact name in the panel.
  const pegar = pasoUnoNoSirve ? paraLaPersona(ctx, 'sk_pegar_viejo', { prov: nombreDe(prov) })
    : (prov && principal !== prov ? P('sk_pegar_elige', { opcion: OPCION_DEL_PANEL[prov] ?? nombreDe(prov) }) : P('sk_pegar'));
  const lineas = [P(panel.opened ? 'sk_abierto' : 'sk_no_abierto'), ...(!panel.opened && panel.tell_the_person ? [panel.tell_the_person] : []), '',
    P('sk_crear'), ...orden.map(lineaDeProveedor), '', pegar, ...(versionAlMenos(version, '0.1.13') ? [P('sk_varios')] : []), P('sk_sigo')];
  return { lineas, pasoUnoNoSirve, orden };
}

/**
 * (0.2.7, decisión 27) After ONE click on the «Tu Gateway» card (no code), that SAME card asks for the provider key: the connector opens
 * nothing. The lines for the person: paste it in the card (never in the chat), where to create one (the 5 links), «I carry on». Shown in
 * every run of the wait (some assistants clear what they showed before). `boton` = the card's button as the person saw it. → { lineas, orden }.
 */
export function guiaTarjeta(ctx, { prov = null, boton } = {}) {
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const orden = prov ? [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)] : Object.keys(PAGINAS_DE_CLAVES);
  const lineas = [P(prov ? 'uk_pegar' : 'uk_pegar_gen', { prov: prov ? nombreDe(prov) : '', boton }), ...orden.map(lineaDeProveedor), '', P('uk_sigo')];
  return { lineas, orden };
}

/**
 * (0.2.6, Antigravity 6) change_provider_key when the OLD key is in the panel and the new one is not in the project: where to replace
 * it (Settings → AI providers → Replace key, the same in panels 0.1.12 and 0.1.13). Nothing to wait for: the panel cannot tell an old
 * key from a new one, so the person says when it is done. → { lineas, orden }.
 */
export function guiaCambiarClave(ctx, { prov, panel = {}, salidas = 0, apartado = null, servidor = false } = {}) {
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const orden = [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)];
  const abierto = [P(panel.opened ? 'sk_abierto' : 'sk_no_abierto'), ...(!panel.opened && panel.tell_the_person ? [panel.tell_the_person] : []), ''];
  // (revisión de 094a5cc) A key set on the Gateway's server has no «Replace key» in the panel (clave.del_entorno): it is changed on «Your
  // Gateway». Otherwise the section is named as the panel titles it: the provider's host (one output, and Claude), «name · host» (several).
  if (servidor) return { lineas: [...abierto, P('sk_crear_nueva'), ...orden.map(lineaDeProveedor), '', paraLaPersona(ctx, 'sk_cambiar_servidor', { prov: nombreDe(prov) })], orden };
  const lineas = [...abierto, P('sk_cambiar_ya', { prov: nombreDe(prov) }), P('sk_crear_nueva'), ...orden.map(lineaDeProveedor), '',
    P('sk_cambiar', { ajustes: P('pn_ajustes'), seccion: P(Number(salidas) > 1 ? 'pn_varios' : 'pn_proveedores'), apartado: apartado ?? nombreDe(prov), boton: P('pn_cambiar') })];
  return { lineas, orden };
}

// (MCP way) install_keys started a wait for this Gateway's provider key: `status` tells the Nonimo page «step 1 done» (clave_puesta) the
// first time it sees the key, as `conectar` does. Kept 0600 in the user's private config; a day later it is forgotten.
const fMarcas = (env) => path.join(carpetaDeConfig(env), 'provider-key-wait-mcp.json');
function leerMarcas(env) { try { const j = JSON.parse(fs.readFileSync(fMarcas(env), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function guardarMarcas(env, o) { try { fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 }); escribirSeguro(fMarcas(env), JSON.stringify(o) + '\n', 0o600); } catch { /* the test step still reports */ } }
export function marcarEspera(env, gwId, prov) { const m = leerMarcas(env); m[gwId] = { prov, desde: Date.now() }; guardarMarcas(env, m); }
export function esperaDe(env, gwId) { const w = leerMarcas(env)[gwId]; return w && Date.now() - Number(w.desde) < 86400000 && typeof w.prov === 'string' ? w : null; }
/** (revisión de 782abfa) After MINUTOS_ESPERANDO_LA_CLAVE: the wait is over (said once); the mark stays so step 1 still comes with the key. */
export function agotarEspera(env, gwId) { const m = leerMarcas(env); if (m[gwId]) { m[gwId] = { ...m[gwId], agotada: true }; guardarMarcas(env, m); } }
export const esperaAgotada = (w, ahora = Date.now()) => Boolean(w) && !w.agotada && ahora - Number(w.desde) >= MINUTOS_ESPERANDO_LA_CLAVE * 60000;
export function quitarEspera(env, gwId) { const m = leerMarcas(env); if (gwId in m) { delete m[gwId]; guardarMarcas(env, m); } }
