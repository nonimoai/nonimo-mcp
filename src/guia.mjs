import fs from 'node:fs';
import path from 'node:path';
import { texto as T, lenguaDe, paraLaPersona } from './textos.mjs';
import { carpetaDeConfig, escribirSeguro } from './config.mjs';

export const PAGINAS_DE_CLAVES = Object.freeze({
  openai: ['OpenAI', 'https://platform.openai.com/api-keys'],
  anthropic: ['Claude (Anthropic)', 'https://platform.claude.com/settings/keys'],
  gemini: ['Google Gemini', 'https://aistudio.google.com/apikey'],
  mistral: ['Mistral', 'https://console.mistral.ai/api-keys'],
  'azure-openai': ['Azure OpenAI', 'https://ai.azure.com/'],
});
export const OPCION_DEL_PANEL = Object.freeze({ openai: 'OpenAI', anthropic: 'Claude (Anthropic)', gemini: 'Gemini', mistral: 'Mistral', 'azure-openai': 'Azure OpenAI' });
export const nombreDe = (p) => PAGINAS_DE_CLAVES[p]?.[0] ?? p;
export const lineaDeProveedor = (p) => `  • ${PAGINAS_DE_CLAVES[p][0]}: ${PAGINAS_DE_CLAVES[p][1]}`;
export const MINUTOS_ESPERANDO_LA_CLAVE = 30;
export const versionAlMenos = (v, min) => { const a = String(v ?? '').split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; } return true; };

export function guiaSinClave(ctx, { prov = null, panel = {}, version = null, principal = null, salidas = 0 } = {}) {
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const orden = prov ? [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)] : Object.keys(PAGINAS_DE_CLAVES);
  const pasoUnoNoSirve = Boolean(prov) && !versionAlMenos(version, '0.1.13') && (principal !== prov || Number(salidas) > 1);
  const pegar = pasoUnoNoSirve ? paraLaPersona(ctx, 'sk_pegar_viejo', { prov: nombreDe(prov) })
    : (prov && principal !== prov ? P('sk_pegar_elige', { opcion: OPCION_DEL_PANEL[prov] ?? nombreDe(prov) }) : P('sk_pegar'));
  const lineas = [P(panel.opened ? 'sk_abierto' : 'sk_no_abierto'), ...(!panel.opened && panel.tell_the_person ? [panel.tell_the_person] : []), '',
    P('sk_crear'), ...orden.map(lineaDeProveedor), '', pegar, ...(versionAlMenos(version, '0.1.13') ? [P('sk_varios')] : []), P('sk_sigo')];
  return { lineas, pasoUnoNoSirve, orden };
}

export function guiaTarjeta(ctx, { prov = null, boton } = {}) {
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const orden = prov ? [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)] : Object.keys(PAGINAS_DE_CLAVES);
  const lineas = [P(prov ? 'uk_pegar' : 'uk_pegar_gen', { prov: prov ? nombreDe(prov) : '', boton }), ...orden.map(lineaDeProveedor), '', P('uk_sigo')];
  return { lineas, orden };
}

export function guiaCambiarClave(ctx, { prov, panel = {}, salidas = 0, apartado = null, servidor = false } = {}) {
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const orden = [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)];
  const abierto = [P(panel.opened ? 'sk_abierto' : 'sk_no_abierto'), ...(!panel.opened && panel.tell_the_person ? [panel.tell_the_person] : []), ''];
  if (servidor) return { lineas: [...abierto, P('sk_crear_nueva'), ...orden.map(lineaDeProveedor), '', paraLaPersona(ctx, 'sk_cambiar_servidor', { prov: nombreDe(prov) })], orden };
  const lineas = [...abierto, P('sk_cambiar_ya', { prov: nombreDe(prov) }), P('sk_crear_nueva'), ...orden.map(lineaDeProveedor), '',
    P('sk_cambiar', { ajustes: P('pn_ajustes'), seccion: P(Number(salidas) > 1 ? 'pn_varios' : 'pn_proveedores'), apartado: apartado ?? nombreDe(prov), boton: P('pn_cambiar') })];
  return { lineas, orden };
}

const fMarcas = (env) => path.join(carpetaDeConfig(env), 'provider-key-wait-mcp.json');
function leerMarcas(env) { try { const j = JSON.parse(fs.readFileSync(fMarcas(env), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function guardarMarcas(env, o) { try { fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 }); escribirSeguro(fMarcas(env), JSON.stringify(o) + '\n', 0o600); } catch {   } }
export function marcarEspera(env, gwId, prov) { const m = leerMarcas(env); m[gwId] = { prov, desde: Date.now() }; guardarMarcas(env, m); }
export function esperaDe(env, gwId) { const w = leerMarcas(env)[gwId]; return w && Date.now() - Number(w.desde) < 86400000 && typeof w.prov === 'string' ? w : null; }
export function agotarEspera(env, gwId) { const m = leerMarcas(env); if (m[gwId]) { m[gwId] = { ...m[gwId], agotada: true }; guardarMarcas(env, m); } }
export const esperaAgotada = (w, ahora = Date.now()) => Boolean(w) && !w.agotada && ahora - Number(w.desde) >= MINUTOS_ESPERANDO_LA_CLAVE * 60000;
export function quitarEspera(env, gwId) { const m = leerMarcas(env); if (gwId in m) { delete m[gwId]; guardarMarcas(env, m); } }
