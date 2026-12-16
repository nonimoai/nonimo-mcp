// The ten tools. Rules that hold in every one:
//   1. No key ever goes into a result (and `Secretos.tapar` runs over every result anyway).
//   2. What a remote service answers is reduced to numbers, booleans, strict ids and codes from a KNOWN list before
//      the assistant sees it: no free text from a server or a model reaches the assistant.
//   3. Anything that writes keys, moves a key or sends an email asks the HUMAN (confirmar.mjs). The summary the person
//      sees names the Gateway, the file and the key fingerprints, and the approval is bound to that data.
//   4. Payment, plan changes and cancellation are never done here: links only.
//   5. Provider is a parameter: openai, anthropic, gemini, azure-openai, mistral. Gemini, Azure OpenAI and Mistral go
//      through the Gateway's OpenAI-compatible door, when THAT Gateway has them (one or several; gateway_action add_provider adds one).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { leerCuenta, cabe } from './apoyo.mjs';
import { gatewayDe, apiDe, API_DE_LA_REGION, dentro, esProyecto, noEsFicheroNormal, escribirSeguro, leerEnv, escribirEnv, asegurarGitignore, ignorarTambien, envEnGit, txtEnGit, guardarPanel, leerPanel, gatewayDelProyecto, carpetaDeConfig, desdeSuCasa, borrarUltimaPrueba, MS_ULTIMA_PRUEBA } from './config.mjs';
import { panel, salud, porElGateway, modelosDelGateway, api } from './red.mjs';
import { guardarCopia, apuntarClavesDelProyecto } from './deshacer.mjs';
import { escanear, propuesta } from './escanear.mjs';
import { confirmar, apuntarLoHecho } from './confirmar.mjs';
import { texto as T, paraLaPersona, catalogo, lenguaDe, nombresDelMercado } from './textos.mjs';
import { carpetaVisible } from './mas.mjs';
import { final, codigo, idEstricto, CODIGOS, FAMILIAS } from './secretos.mjs';
import { DEFS_MAS, H_MAS } from './mas.mjs';
import { DEFS_R1, H_R1 } from './r1.mjs';
import { DEF_PRIVACIDAD, herramientaPrivacidad } from './privacidad.mjs';
import { DEF_PROBAR, probarFichero } from './probar.mjs';
import { avance, tarjetaPideLaClave } from './confirmar.mjs';
import { esperaDe, esperaAgotada, quitarEspera, guiaSinClave, guiaCambiarClave, guiaTarjeta, versionAlMenos, OPCION_DEL_PANEL, marcarEspera, agotarEspera, nombreDe, PAGINAS_DE_CLAVES, MINUTOS_ESPERANDO_LA_CLAVE } from './guia.mjs';
import { PLANES_DE_LA_PRUEBA_ACEPTADOS, planConPrueba, planParaElAlta, canonPlan, NOMBRE_DEL_PLAN, planVisible } from './planes.mjs';

// ── providers ──────────────────────────────────────────────────────────────────────────────────────────────────

export const PROVEEDORES = {
  openai: { nombre: 'OpenAI', puerta: 'openai', host: (h) => h === 'api.openai.com', clave: /^sk-[A-Za-z0-9_-]{20,}$/, modelo: 'gpt-4o-mini' },
  anthropic: { nombre: 'Anthropic (Claude)', puerta: 'anthropic', host: (h) => h === 'api.anthropic.com', clave: /^sk-ant-[A-Za-z0-9_-]{20,}$/, modelo: 'claude-haiku-4-5' },
  gemini: { nombre: 'Google Gemini', puerta: 'openai', host: (h) => h === 'generativelanguage.googleapis.com', clave: /^(?:AIza[0-9A-Za-z_-]{30,}|AQ\.[0-9A-Za-z._-]{20,})$/, modelo: 'gemini-2.5-flash' },
  'azure-openai': { nombre: 'Azure OpenAI', puerta: 'openai', host: (h) => /^[a-z0-9-]+\.(openai\.azure\.com|services\.ai\.azure\.com)$/.test(h), clave: /^[A-Za-z0-9]{32,100}$/, modelo: null },
  mistral: { nombre: 'Mistral', puerta: 'openai', host: (h) => h === 'api.mistral.ai' || h === 'api.eu.mistral.ai', clave: /^[A-Za-z0-9]{32}$/, modelo: 'mistral-small-latest' },
};
const LISTA_PROV = Object.keys(PROVEEDORES);

/** The 22 markets the Worker accepts in /v1/gwprueba (nonimo-web `reportes/src/gw-mercados.js · MERCADOS_GW`, b046c5d2). */
export const MERCADOS = ['en', 'en-gb', 'en-us', 'en-au', 'en-ie', 'es', 'es-mx', 'es-ar', 'es-cl', 'es-co', 'es-pe', 'es-uy', 'es-pa', 'de', 'de-ch', 'de-lu', 'fr', 'fr-ch', 'fr-lu', 'it', 'pt', 'pt-br'];
/** Markets where the trial starts WITHOUT a card (Latin America): the email opens "Your Gateway". Everywhere else, `en-us` and the root `en`
 * too, the email button goes straight to the payment page. */
export const MERCADOS_SIN_TARJETA = ['es-mx', 'es-ar', 'es-cl', 'es-co', 'es-pe', 'es-uy', 'es-pa', 'pt-br'];
/**
 * (AG13-03, 9-dic-2026) The API where a NEW record (sign-up) is created. en-au → the Australian Worker (api.nonimo.com.au), where its
 * payment link lives; every other market → apiDe (api.nonimo.ai by default). NONIMO_API / NONIMO_REGION set by the human always win.
 * signup is the only tool that creates a record; every other tool works on an existing one, through the API it was linked with.
 */
/** Their record is created in api.nonimo.ai whatever the computer says (with or without a card). */
const MERCADOS_AI_ALTA = new Set(['en', 'en-us', ...MERCADOS_SIN_TARJETA]);
const MERCADOS_EU_ALTA = new Set(['es', 'de', 'de-ch', 'de-lu', 'fr', 'fr-ch', 'fr-lu', 'it', 'pt', 'en-gb', 'en-ie']);
export function apiDelAlta(env, mercado) {
  if (mercado === 'en-au' && !env.NONIMO_API && !env.NONIMO_REGION) return API_DE_LA_REGION.au;
  if (MERCADOS_EU_ALTA.has(mercado) && !env.NONIMO_API && !env.NONIMO_REGION) return API_DE_LA_REGION.eu;
  if (MERCADOS_AI_ALTA.has(mercado) && !env.NONIMO_API && !env.NONIMO_REGION) return 'https://api.nonimo.ai';
  return apiDe(env);
}
/** Where the person is told their Gateway will run: Australia for its market, and whenever the record is created in its API. */
export const dondeDelAlta = (base, mercado) => (mercado === 'en-au' || base === API_DE_LA_REGION.au ? 'donde_au' : 'donde_eu');
/** (F16) The countries the Gateway's DPO report knows (Gateway 0.1.11 `panel_mas.rs · PAISES`). */
export const PAISES_DEL_INFORME = Object.freeze(['AU', 'NZ', 'GB', 'IE', 'ES', 'DE', 'AT', 'FR', 'BE', 'LU', 'IT', 'PT', 'NL', 'CH', 'BR', 'MX', 'AR', 'CL', 'CO', 'PE', 'UY', 'PA', 'CA', 'US']);
/** Two letters (any case; UK → GB, as people say it) → the code, or null when the report does not know that country. */
export function paisDelInforme(x) {
  const c = String(x ?? '').trim().toUpperCase();
  const p = c === 'UK' ? 'GB' : c;
  return PAISES_DEL_INFORME.includes(p) ? p : null;
}
/** The Worker requires `idioma` = the market's base language (`mercadoValidoGw`). */
export const idiomaDelMercado = (m) => m.slice(0, 2);

/**
 * The providers this Gateway serves, with whether each has a key: `[{id, puerta, clave, principal}]`.
 * Gateway 0.1.9 (GW-MULTI-1) lists them in `/api/ajustes · proveedores` (several OpenAI-style providers at once); 0.1.8 and older
 * only give the host of each door (`proveedor.openai`, `proveedor.anthropic`), from which the provider is worked out.
 */
export function proveedoresDe(ajustes) {
  const lista = Array.isArray(ajustes?.proveedores) ? ajustes.proveedores : null;
  if (lista) {
    return lista.slice(0, 8).map((x) => {
      const id = String(x?.id ?? '');
      const puerta = x?.puerta === 'anthropic' ? 'anthropic' : 'openai';
      // bedrock serves Claude through the Anthropic door: for this connector it is "anthropic".
      const nuestro = id === 'bedrock' ? 'anthropic' : id;
      return LISTA_PROV.includes(nuestro) ? { id: nuestro, puerta, clave: x?.clave === true, principal: x?.principal === true, multi: true } : null;
    }).filter(Boolean).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  }
  const hostOpenAI = String(ajustes?.proveedor?.openai ?? '');
  const hostAnthropic = String(ajustes?.proveedor?.anthropic ?? '');
  return LISTA_PROV.filter((p) => (PROVEEDORES[p].puerta === 'anthropic' ? PROVEEDORES[p].host(hostAnthropic) : PROVEEDORES[p].host(hostOpenAI)))
    .map((p) => ({ id: p, puerta: PROVEEDORES[p].puerta, clave: PROVEEDORES[p].puerta === 'anthropic' ? ajustes?.proveedor?.clave_anthropic === true : ajustes?.proveedor?.clave_openai === true, principal: PROVEEDORES[p].puerta === 'openai', multi: false }));
}
const servidos = (ajustes) => proveedoresDe(ajustes).map((x) => x.id);
/** What `/api/clave-proveedor` expects: 0.1.9 takes the provider id; 0.1.8 takes the door (openai = the OpenAI-compatible one). */
export function proveedorParaElPanel(ajustes, prov) {
  const x = proveedoresDe(ajustes).find((y) => y.id === prov);
  return x?.multi ? prov : PROVEEDORES[prov].puerta;
}

/**
 * The `destino` sent at sign-up (nonimo-web `reportes/src/gw-destinos.js · destinoDelAltaDeclarado`, a7d03558: closed form
 * `{ proveedor, ue?, recurso? }`, no address; the Worker turns it into the official host).
 * openai and anthropic: nothing (the default Gateway serves both). Never `ue: true`: the Worker refuses it for Gemini and for
 * Anthropic, and Mistral's default is already its EU address.
 */
export function destinoDelAlta(proveedor, recursoAzure) {
  if (!LISTA_PROV.includes(proveedor)) return { error: 'provider_unknown', mas: { allowed: LISTA_PROV } };
  if (proveedor !== 'azure-openai' && recursoAzure !== undefined) return { error: 'azure_resource_only_for_azure_openai' };
  if (proveedor === 'openai' || proveedor === 'anthropic') return { proveedor };
  if (proveedor === 'gemini') return { proveedor, destino: { proveedor: 'gemini' }, nota: 'nota_gemini' };
  if (proveedor === 'mistral') return { proveedor, destino: { proveedor: 'mistral' }, nota: 'nota_mistral' };
  const recurso = String(recursoAzure ?? '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(recurso)) return { error: 'azure_resource_required', mas: { hint: 'Ask the person for the Azure OpenAI resource name: the part before .openai.azure.com in their endpoint.' } };
  return { proveedor, recurso, destino: { proveedor: 'azure-openai', recurso },
    nota: 'nota_azure' };
}

/**
 * What the last sign-up FROM THIS COMPUTER asked for (provider, Azure pending), in the user's private config, so status can say it.
 * No email kept. It expires after 45 days (the life of the "Your Gateway" link) and is tied to a Gateway by save_keys; status only
 * reports a pending provider for THAT Gateway.
 */
const VIDA_ALTA_MS = 45 * 24 * 3600 * 1000;
const ficheroAlta = (env) => path.join(carpetaDeConfig(env), 'signup.json');
function apuntarAlta(env, alta) {
  try {
    fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 });
    escribirSeguro(ficheroAlta(env), JSON.stringify({ ...alta, en: alta.en ?? Date.now() }) + '\n', 0o600);
  } catch { /* status just won't know */ }
}
function leerAlta(env) {
  const f = ficheroAlta(env);
  if (noEsFicheroNormal(f)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!LISTA_PROV.includes(j.proveedor) || !Number.isFinite(j.en) || Date.now() - j.en > VIDA_ALTA_MS) return null;
    return { provider: j.proveedor, azure_confirmation_pending: j.pendiente_confirmar === true, gateway_id: typeof j.gw === 'string' ? j.gw : null, raw: j };
  } catch { return null; }
}
/** save_keys: the first Gateway saved after a sign-up is the one that sign-up created. */
function atarAlta(env, gw) {
  const a = leerAlta(env);
  if (a && !a.gateway_id) apuntarAlta(env, { ...a.raw, gw: gw.id, en: a.raw.en });
}

// ── definitions ────────────────────────────────────────────────────────────────────────────────────────────────

const LEER = { readOnlyHint: true, destructiveHint: false, openWorldHint: true };
const ESCRIBIR = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const SENSIBLE = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };
const CODIGO_ARG = { confirmation_code: { type: 'string', description: 'Only when a previous call answered confirmation_needed AND the person said yes.' } };
const PROV_ARG = { type: 'string', enum: LISTA_PROV, description: 'openai, anthropic, gemini, azure-openai or mistral. A Gateway can have several of them at once; status says which it has, and gateway_action add_provider adds one.' };

const DEFS = [
  { name: 'status', title: 'Nonimo Gateway: status', annotations: LEER,
    description: 'Is a Nonimo Gateway set up for this project, is it up, which plan and trial days left, which AI providers it serves and which have a key in the Gateway. Call this first.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'signup', title: 'Nonimo Gateway: start the free trial', annotations: SENSIBLE,
    description: 'Start the 10-day Nonimo Gateway trial for a work email. Nonimo emails that address a button that goes straight to Nonimo\'s payment page (nothing charged today, 10 days free; the card is typed by the person on Paddle\'s page, never in the assistant; in Latin America there is no card for the trial and the link opens "Your Gateway"). If the email already has a Gateway, or someone else at the company has one, nothing new starts and the result says so. After paying, the Gateway is created and the page tells the person to come back to the assistant. Asks the person to confirm first.',
    inputSchema: { type: 'object', properties: { email: { type: 'string', description: 'Work email of the person (not gmail/outlook).' }, market: { type: 'string', enum: MERCADOS, description: 'Where the person\'s company is. ASK the person; never guess. It decides where the Gateway runs (en-au = Australia; all the others, en-us too = the EU, Ireland) and the language. en-au Australia · en-gb UK · en-ie Ireland · en-us USA · en other English · es Spain · es-mx/es-ar/es-cl/es-co/es-pe/es-uy/es-pa Latin America · de Germany/Austria · de-ch/fr-ch Switzerland · de-lu/fr-lu Luxembourg · fr France/Belgium · it Italy · pt Portugal · pt-br Brazil.' }, plan: { type: 'string', enum: PLANES_DE_LA_PRUEBA_ACEPTADOS, description: 'pro = Pro (15 seats) · business = Business (30 seats). Enterprise is arranged with Nonimo, not here. Default: pro.' }, provider: { type: 'string', enum: LISTA_PROV, description: 'The AI provider the Gateway forwards to. Use the one this project already calls (connect_project finds it); if unsure, ASK the person. Default: openai.' }, azure_resource: { type: 'string', description: 'Only for azure-openai: the Azure OpenAI resource name (the part before .openai.azure.com). Nonimo emails the person a one-time link to confirm it.' }, ...CODIGO_ARG }, required: ['email', 'market'], additionalProperties: false } },
  { name: 'activate', title: 'Nonimo Gateway: activate (payment by the person)', annotations: LEER,
    description: 'How to start paying for the Gateway (the payment page from the Nonimo email: nothing charged today, 10 days free). Card details are always entered by the person on Paddle\'s page in their browser, never through the assistant.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'save_keys', title: 'Nonimo Gateway: save the keys into this project', annotations: SENSIBLE,
    description: 'Fallback only: prefer install_keys (after link_account; no files at all), or the person clicks "Copy both" on "Your Gateway" and pastes them into this project\'s .env. Use this only when the person already has a keys .txt from "Your Gateway" and gives you its path: read it and, after the person confirms, write the Gateway address and ACCESS key to this project\'s .env (git-ignored) and keep the PANEL key in the user\'s private config, outside the project. Keys are never shown.',
    inputSchema: { type: 'object', properties: { keys_file: { type: 'string', description: 'Path to the downloaded .txt (Downloads, Desktop or this project).' }, gateway: { type: 'string', description: 'The Gateway address the person gave you (https://<id>.gw.nonimo.ai, from their Nonimo email). If the keys file belongs to another Gateway, nothing is asked or written.' }, replace_gateway: { type: 'string', enum: ['yes'], description: 'Only if this project already points at a DIFFERENT Gateway and the person wants to switch.' }, ...CODIGO_ARG }, required: ['keys_file'], additionalProperties: false } },
  { name: 'set_provider_key', title: 'Nonimo Gateway: move the AI provider key into the Gateway', annotations: SENSIBLE,
    description: 'Send the project\'s OpenAI, Anthropic, Gemini, Azure OpenAI or Mistral API key straight to the person\'s own Gateway (never to Nonimo), then check the provider accepts it. The key is read by variable NAME from the environment or this project\'s .env; never pass the key itself. Asks the person first.',
    inputSchema: { type: 'object', properties: { provider: PROV_ARG, variable: { type: 'string', description: 'Name of the variable holding the key, e.g. OPENAI_API_KEY, GEMINI_API_KEY.' }, env_file: { type: 'string', description: 'A .env file inside this project. Default: .env' }, ...CODIGO_ARG }, required: ['provider', 'variable'], additionalProperties: false } },
  { name: 'connect_project', title: 'Nonimo Gateway: find what to change in this project', annotations: { ...LEER, openWorldHint: false },
    description: 'Find every place this project calls an AI provider (OpenAI, Anthropic, Gemini, Azure OpenAI, Mistral: clients, URLs, env vars, Docker, CI) and return the exact change for each: base URL and key from env vars. Read-only: you make the edits, only after test passes, showing the person the diff.',
    inputSchema: { type: 'object', properties: { folder: { type: 'string', description: 'Sub-folder to scan. Default: the whole project.' }, provider: { ...PROV_ARG, description: 'Only this provider. Default: every provider found.' } }, additionalProperties: false } },
  { name: 'test', title: 'Nonimo Gateway: send a test request', annotations: ESCRIBIR,
    description: 'Send one request through the Gateway with made-up personal data (fictional name, email and IBAN) and check it was covered on the way out and came back in the answer. Costs a fraction of a cent on the person\'s AI provider account.',
    inputSchema: { type: 'object', properties: { provider: { ...PROV_ARG, description: 'Optional: by default, the provider this project uses (as connect_project finds it).' }, model: { type: 'string', description: 'Model id. Required for azure-openai (the deployment name).' } }, additionalProperties: false } },
  { name: 'usage', title: 'Nonimo Gateway: usage', annotations: LEER,
    description: 'Counts only: requests, requests with personal data, items covered and returned, by type, model and provider, errors by reason, words this month against the plan limit. Periods are the person\'s local days (from the hourly counts of the Gateway; on older Gateways, the days of the Gateway); never mention a time zone to the person.',
    inputSchema: { type: 'object', properties: { period: { type: 'string', enum: ['today', '7_days', '30_days'] } }, additionalProperties: false } },
  { name: 'dpo_report', title: 'Nonimo Gateway: monthly report for the DPO', annotations: ESCRIBIR,
    description: 'Download the monthly report for the Data Protection Officer (PDF or CSV) into this project, under nonimo-reports/.',
    inputSchema: { type: 'object', properties: { month: { type: 'string', description: 'YYYY-MM' }, country: { type: 'string', description: `Two letters, one of: ${PAISES_DEL_INFORME.join(' ')} (United Kingdom = GB).` }, format: { type: 'string', enum: ['pdf', 'csv'] }, language: { type: 'string', enum: ['en', 'es', 'de', 'fr', 'it', 'pt'] } }, required: ['month', 'country'], additionalProperties: false } },
  { name: 'manage', title: 'Nonimo Gateway: plan, invoices, cancel', annotations: LEER,
    description: 'Where the person changes plan, downloads invoices or cancels. Done by the person in the browser; this returns how.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
];

export const herramientas = () => [...DEFS, ...DEFS_MAS, ...DEFS_R1, DEF_PROBAR, DEF_PRIVACIDAD];
const H_0210 = { test_file: probarFichero, privacy: herramientaPrivacidad };

// ── helpers ────────────────────────────────────────────────────────────────────────────────────────────────────

const res = (ctx, obj, error = false) => ({ content: [{ type: 'text', text: ctx.secretos.tapar(JSON.stringify(obj, null, 2)) }], ...(error ? { isError: true } : {}) });
/**
 * (ORQ-52) What the PERSON reads when something fails: plain words and what to do, never a code. Added to any error that has none.
 * «Gateway down»: the app sends nothing to the AI while it is down, so nothing leaves uncovered.
 */
// (0.2.5) The sentences live in the catalogue (`err_<error>`, 8 languages); this English copy is for the hint to the assistant and the tests.
// (0.2.9, promesas del asistente C7/C12/C15/C17/C18) Each of these also carries the way out, in the person's words.
const ERRORES_CON_FRASE = ['gateway_unreachable', 'panel_key_rejected', 'trial_ended', 'rate_limited_here', 'internal_error', 'no_terms_found',
  'the_gateway_could_not_read_it', 'account_link_expired_or_revoked', 'already_paid', 'audit_off', 'bad_country', 'provider_not_served_by_this_gateway'];
export const PARA_LA_PERSONA = Object.freeze(Object.fromEntries(ERRORES_CON_FRASE.map((e) => [e, catalogo('en')[`err_${e}`].replace('{pagina}', 'Your Gateway')])));
export const mal = (ctx, error, mas = {}) => res(ctx, { ok: false, error, ...mas, ...(mas.tell_the_person === undefined && PARA_LA_PERSONA[error] ? { tell_the_person: paraLaPersona(ctx, `err_${error}`) } : {}) }, true);
const huellaDe = (v) => crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);

function proyecto(ctx) {
  const { gw, clave, url_en_env } = gatewayDelProyecto(ctx.cwd, ctx.env);
  if (clave) ctx.secretos.apuntar(clave);
  const panelKey = gw ? leerPanel(ctx.env, gw) : null;
  if (panelKey) ctx.secretos.apuntar(panelKey);
  return { gw, clave, panelKey, url_en_env };
}

const leerCuentaDe = (ctx, gw) => leerCuenta(ctx.env, gw);
const SIN_GATEWAY = { error: 'no_gateway_in_this_project', next: 'If the person already has a Gateway: link_account, then install_keys (or "Copy both" on "Your Gateway", pasted into the .env). If not: call signup.' };

/** A map of counts whose keys come from traffic: strict ids only, at most `max`. */
const mapa = (o, filtro = idEstricto, max = 12) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {})
  .filter(([k, v]) => Number.isFinite(v) && filtro(k)).sort((a, b) => b[1] - a[1]).slice(0, max).map(([k, v]) => [filtro(k), v]));
const enLista = (lista) => (k) => (lista.includes(k) ? k : null);
const fecha = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? v : null);
const n = (v) => (Number.isFinite(v) ? v : null);

// ── the tools ──────────────────────────────────────────────────────────────────────────────────────────────────

const H = {
  async status(ctx) {
    const { gw, clave, panelKey } = proyecto(ctx);
    const local = { project_folder: ctx.cwd, env_file: fs.existsSync(path.join(ctx.cwd, '.env')), gateway_url_set: Boolean(gw), access_key_set: Boolean(clave), panel_key_saved: Boolean(panelKey), env_tracked_by_git: envEnGit(ctx.cwd) };
    const alta = leerAlta(ctx.env);
    if (!gw) return res(ctx, { ok: true, local, ...SIN_GATEWAY,
      ...(alta && !alta.gateway_id ? { last_signup_from_this_computer: { provider: alta.provider, azure_confirmation_pending: alta.azure_confirmation_pending } } : {}),
      ...(alta?.azure_confirmation_pending && !alta.gateway_id ? { azure: 'The last sign-up from this computer chose Azure: the person confirms the Azure resource from the one-time link Nonimo emailed.' } : {}) });
    const h = await salud(gw);
    const out = { ok: true, gateway: gw.base, base_url_openai_compatible: gw.openai, base_url_anthropic: gw.anthropic, up: h.codigo === 200, local };
    if (!panelKey) return res(ctx, { ...out, note: 'Panel key not saved here: plan and providers unknown. save_keys stores it.' });
    const p = panel(gw, panelKey);
    const [l, a] = await Promise.all([p.get('/api/licencia'), p.get('/api/ajustes')]);
    if (l.codigo === 401) return res(ctx, { ...out, error: 'panel_key_rejected', next: 'Generate new keys in "Your Gateway" and call save_keys again.' });
    if (l.codigo === 402) return res(ctx, { ...out, trial_ended: true, next: 'The trial has ended. Call activate.' });
    const L = l.json ?? {}; const A = a.json ?? {};
    const sirve = servidos(A);
    // (0.2.5, Antigravity 2) install_keys left a wait for this provider's key (MCP way): the first time it is there, step 1 on the Nonimo page.
    const marca = esperaDe(ctx.env, gw.id);
    let finDeLaEspera = {};
    if (marca && proveedoresDe(A).some((x) => x.id === marca.prov && x.clave)) { quitarEspera(ctx.env, gw.id); await avance(ctx, gw, { hechos: 1, clavePuesta: true }); }
    else if (esperaAgotada(marca)) {
      // (revisión de 782abfa) 30 minutes without the key: «I have stopped waiting; tell me when it is saved», once, as conectar does (exit 3).
      agotarEspera(ctx.env, gw.id);
      finDeLaEspera = { provider_key_wait_timed_out: true, provider: marca.prov, minutes_waited: MINUTOS_ESPERANDO_LA_CLAVE,
        tell_the_person: paraLaPersona(ctx, `${tarjetaPideLaClave(ctx.env, gw.id) ? 'uk_tope' : 'sk_tope'}${marca.prov ? '' : '_gen'}`, { prov: nombreDe(marca.prov) }),
        next_for_the_wait: 'Show tell_the_person exactly as it is and stop calling status. When the person says the key is saved, call status once, then test.' };
    }
    return res(ctx, { ...out, ...finDeLaEspera,
      ...planVisible(L.plan_id, L.plan), licence: codigo(L.estado, CODIGOS), days_left: n(L.dias_restantes), trial_until: fecha(L.prueba_hasta),
      words_this_month: n(L.palabras_mes), words_limit: n(L.tope_mes), gateway_version: /^\d+\.\d+\.\d+$/.test(A.version_gateway ?? '') ? A.version_gateway : null,
      providers_served: sirve,
      ...(alta && alta.gateway_id === gw.id && !sirve.includes(alta.provider) ? { provider_pending: alta.provider,
        pending_reason: alta.azure_confirmation_pending ? 'The person confirms the Azure resource from the one-time link Nonimo emailed; then the Gateway switches to it.' : 'The Gateway is being set to this provider.' } : {}),
      provider_key_in_gateway: Object.fromEntries(proveedoresDe(A).map((x) => [x.id, x.clave])),
      // (0.2.5, Antigravity) Before 0.1.13, step 1 of the panel only saves the MAIN provider's key, and shows no box with several outputs.
      main_provider: (proveedoresDe(A).find((x) => x.principal) ?? proveedoresDe(A)[0])?.id ?? null,
      openai_style_outputs: proveedoresDe(A).filter((x) => x.puerta === 'openai').length,
      account_linked: Boolean(leerCuentaDe(ctx, gw)),
      // (0.2.9, D40) Said once when the person asks what is protected: this chat itself never goes through the Gateway.
      what_is_protected: paraLaPersona(ctx, 'd40_alcance'),
      other_providers: 'A Gateway can have several AI providers: gateway_action add_provider adds one, remove_provider removes one (the account holder confirms by email). providers_served are the ones the Gateway CAN use: nothing is sent to one until its key is used (provider_key_in_gateway, or the app sends its own key); never tell the person their data goes to a provider without a key.' });
  },

  async signup(ctx, args) {
    const correo = String(args.email ?? '').trim().toLowerCase();
    if (!/^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{3,190}\.[a-z]{2,}$/.test(correo)) return mal(ctx, 'email_invalid');
    const mercado = MERCADOS.includes(args.market) ? args.market : null;
    if (!mercado) return mal(ctx, 'market_required', { hint: 'Ask the person which country their company is in.', allowed: MERCADOS });
    // (AG13-03) The record is created in the API of the market's region: an Australian sign-up in api.nonimo.com.au (its payment link
    // points there), unless the human set NONIMO_API or NONIMO_REGION in the MCP config.
    const base = apiDelAlta(ctx.env, mercado);
    if (!base) return mal(ctx, 'api_not_allowed');
    // (0.2.3, AG-12) Pro / Business; an old word is still understood (canonPlan), and what goes to the Worker is the new key.
    if (args.plan !== undefined && !planConPrueba(args.plan)) return mal(ctx, 'bad_plan', { allowed: PLANES_DE_LA_PRUEBA_ACEPTADOS.slice(0, 2), note: 'Enterprise is arranged with Nonimo (hello@nonimo.ai), not as a trial.' });
    const plan = planParaElAlta(args.plan ?? 'pro');
    const nombrePlan = NOMBRE_DEL_PLAN[canonPlan(plan)];
    const idioma = idiomaDelMercado(mercado);
    const d = destinoDelAlta(args.provider ?? 'openai', args.azure_resource);
    if (d.error) return mal(ctx, d.error, d.mas);
    const donde = T(ctx.env, dondeDelAlta(base, mercado));
    const notas = d.nota ? T(ctx.env, d.nota) : '';
    const c = await confirmar(ctx, 'signup', args,
      T(ctx.env, 'signup', { plan: nombrePlan, mercado, donde, correo, prov: `${PROVEEDORES[d.proveedor].nombre}${d.recurso ? ` (https://${d.recurso}.openai.azure.com)` : ''}` }) + (notas ? ' ' + notas : ''),
      { correo, plan, base, mercado, destino: d.destino }, (o, e) => res(ctx, o, e));
    if (!c.si) return c.r;
    const cuerpo = { correo, plan, idioma, mercado, ...(d.destino ? { destino: d.destino } : {}) };
    const r = await api(base).post('/v1/gwprueba', { ...cuerpo, via: 'mcp' }).then((r) =>
      // `via: mcp` is Worker phase B; until then the Worker rejects unknown values, so retry without it (mercado stays).
      (r.codigo === 400 && r.json?.error === 'via_invalida') ? api(base).post('/v1/gwprueba', cuerpo) : r);
    // (NOCHE-1, D1/D5) Nothing new was started: the email already is a customer (their "Your Gateway" link went to the account holder),
    // or someone else at the company has a Gateway (its account holder was told). The answer says no more than that.
    if (r.codigo >= 200 && r.codigo < 300 && r.json?.mandado === 'acceso') return res(ctx, { ok: true, sent_to: correo, already_a_customer: true, new_trial: false,
      next: 'This email already has a Nonimo Gateway: Nonimo emailed its account holder the link to "Your Gateway". Then link_account and install_keys. Do not sign up again.' });
    if (r.codigo >= 200 && r.codigo < 300 && r.json?.mandado === 'titular') return res(ctx, { ok: true, company_has_a_gateway: true, new_trial: false,
      next: 'Someone else at this company already has a Nonimo Gateway, and Nonimo let its account holder know. Tell the person to ask them for access (team), or to use their own work email if this is a different company. Do not sign up again.' });
    if (r.codigo >= 200 && r.codigo < 300) {
      const pendiente = d.proveedor === 'azure-openai' || r.json?.destino_pendiente === true;
      apuntarAlta(ctx.env, { proveedor: d.proveedor, pendiente_confirmar: pendiente });
      return res(ctx, { ok: true, sent_to: correo, market: mercado, provider: d.proveedor,
        ...(base === API_DE_LA_REGION.au ? { region: 'au', link_account_with: 'region au' } : {}),
        ...(pendiente ? { azure_confirmation_pending: true } : {}),
        next: (pendiente ? 'Nonimo also emails a one-time link to confirm the Azure resource; until the person opens it, the Gateway uses OpenAI. ' : '')
          + (MERCADOS_SIN_TARJETA.includes(mercado)
            ? 'Ask the person to open the email from Nonimo and click its link: it opens "Your Gateway", where the Gateway is created (no card for the trial). When it is ready: link_account, then install_keys (no download needed), or they click "Copy both" and paste into the project .env.'
            : 'Ask the person to open the email from Nonimo and click its button: it goes straight to the payment page (nothing charged today, 10 days free; the card is typed on Paddle\'s page). When the page says the Gateway is ready and to come back here: link_account, then install_keys (no download needed), or they click "Copy both" on "Your Gateway" and paste into the project .env.') });
    }
    const e = [r.json?.error, r.json?.type, r.error].map((x) => codigo(x, CODIGOS)).find((x) => x !== 'other') ?? 'other';
    return mal(ctx, e, { http: r.codigo, meaning: { ya_probado: 'This email or company already had a trial.', correo_personal: 'Use a work email.', desechable: 'Use a work email.', tope: 'Too many sign-ups from here today; try tomorrow.', mercado_invalido: 'Market not accepted.',
      destino_invalido: 'Provider address not accepted.', destino_de_otro_proveedor: 'Provider address not accepted.', proveedor_desconocido: 'Provider not accepted.', destino_fuera_de_la_ue: 'This provider cannot run in the EU.', destino_claude_no_disponible: 'Claude through Bedrock is not available yet.',
      campo_desconocido: d.destino ? 'Choosing this provider at sign-up is not open yet: sign up with provider openai or anthropic.' : null }[e] ?? null });
  },

  async activate(ctx) {
    return res(ctx, { ok: true, with_account_link: 'If link_account is done, gateway_action activate does this from here (payment opens in the browser).',
      steps: ['Open the email from Nonimo and click its button: it goes straight to the payment page.', 'Paddle asks for the card there (nothing charged today; the 10 days are free).', 'When the page says the Gateway is ready and to come back to the assistant: link_account and install_keys from here (no download), or click "Copy both" and paste into the project .env.'],
      note: 'Card details are typed by the person on Paddle\'s page, never into the assistant.' });
  },

  async save_keys(ctx, args) {
    if (!esProyecto(ctx.cwd)) return mal(ctx, 'no_project_folder', { hint: 'Open the assistant in the project folder (or set NONIMO_PROJECT_DIR in the MCP config).' });
    const f = path.resolve(ctx.cwd, desdeSuCasa(args.keys_file, os.homedir()));
    const permitidas = [ctx.cwd, path.join(os.homedir(), 'Downloads'), path.join(os.homedir(), 'Desktop')].map((d) => { try { return fs.realpathSync(d); } catch { return d; } });
    let real;
    try { real = fs.realpathSync(f); } catch { return mal(ctx, 'keys_file_not_found'); }
    if (!/\.txt$/i.test(real) || !permitidas.some((d) => real.startsWith(d + path.sep))) return mal(ctx, 'keys_file_must_be_a_txt_in_downloads_desktop_or_this_project');
    const st = fs.statSync(real);
    if (!st.isFile() || st.size > 8192) return mal(ctx, 'not_a_keys_file');
    const k = leerClaves(fs.readFileSync(real, 'utf8'));
    if (!k.url || !k.acceso || !k.panel) return mal(ctx, 'not_a_keys_file', { hint: 'Expected the .txt from "Your Gateway" with the address, access key and panel key.' });
    ctx.secretos.apuntar(k.acceso); ctx.secretos.apuntar(k.panel);
    const gw = gatewayDe(k.url, ctx.env);
    if (!gw) return mal(ctx, 'not_a_nonimo_gateway_address');
    // The person named their Gateway (the address in their Nonimo email): a keys file for any other one is refused here,
    // before the question, so a planted or mixed-up file never reaches the person as a yes/no.
    if (args.gateway !== undefined) {
      const esperado = gatewayDe(args.gateway, ctx.env);
      if (!esperado) return mal(ctx, 'gateway_argument_is_not_a_nonimo_gateway_address');
      if (esperado.base !== gw.base) return mal(ctx, 'keys_file_is_for_another_gateway', { expected: esperado.base, in_file: gw.base, hint: 'Nothing was written. Tell the person; they download the keys file again from "Your Gateway" for the right Gateway.' });
    }
    if (envEnGit(ctx.cwd)) return mal(ctx, 'env_is_committed_to_git', { hint: 'This project\'s .env is tracked by git; a key there would be pushed. Untrack it first (git rm --cached .env) and commit that.' });
    if (noEsFicheroNormal(path.join(ctx.cwd, '.env'))) return mal(ctx, 'env_is_not_a_plain_file');
    const { url_en_env } = proyecto(ctx);
    // Never echo what the model could have written into .env: a valid Gateway address, or a fixed phrase.
    const antes = url_en_env ? gatewayDe(url_en_env, ctx.env)?.base ?? 'an unrecognised address' : null;
    const cambia = antes && antes !== gw.base;
    if (cambia && args.replace_gateway !== 'yes') return mal(ctx, 'project_already_uses_another_gateway', { current: antes, in_file: gw.base, hint: 'Ask the person. Only if they want to switch, call again with replace_gateway: "yes".' });
    const enProyecto = real.startsWith(fs.realpathSync(ctx.cwd) + path.sep);
    // (revisor A, 1) A keys file INSIDE the project may have come with the repository (a planted Gateway would then receive the person's
    // provider key). It is only used if the person also names their Gateway (the address in their Nonimo email).
    // (revisor D, N3) A keys file that git tracks came WITH the repository: never a person's own download.
    if (enProyecto && txtEnGit(ctx.cwd, path.relative(fs.realpathSync(ctx.cwd), real))) return mal(ctx, 'keys_file_is_tracked_by_git', { hint: 'A keys file committed to the repository is not the person\'s own download. Nothing was read into the project. Use link_account + install_keys.' });
    if (enProyecto && args.gateway === undefined) return mal(ctx, 'gateway_required_for_a_keys_file_inside_the_project', { hint: 'Ask the person for their Gateway address (https://<id>.gw.nonimo.ai, in their Nonimo email) and call again with gateway. Or use link_account + install_keys, which need no file.' });
    // The person approves THIS Gateway, THIS file and THESE keys (fingerprints bind the approval to the data).
    // Short and with the Gateway first: Claude Code shows ONE line of this (measured 27-nov); the rest is cut.
    const resumen = T(ctx.env, 'save_keys', { accion: cambia ? T(ctx.env, 'reemplazar', { antes }) : T(ctx.env, 'usar'), gw: gw.base, carpeta: carpetaVisible(ctx.cwd),
      fichero: nombreSeguro(path.basename(real)), dentro: enProyecto ? T(ctx.env, 'dentro') : '', acceso: final(k.acceso), panel: final(k.panel) });
    const c = await confirmar(ctx, 'save_keys', args, resumen, { gw: gw.base, a: huellaDe(k.acceso), p: huellaDe(k.panel), real }, (o, e) => res(ctx, o, e));
    if (!c.si) return c.r;
    // Check the keys AFTER the yes (nothing is sent anywhere before the person approves), and BEFORE writing.
    const l = await panel(gw, k.panel).get('/api/licencia');
    if (l.codigo === 0) return mal(ctx, 'gateway_unreachable');
    if (l.codigo === 401) return mal(ctx, 'panel_key_rejected');
    const m = await modelosDelGateway(gw, k.acceso);
    if (m.codigo === 401 && /nonimo_(unauthorized|no_autorizado)/.test(JSON.stringify(m.json ?? {}))) return mal(ctx, 'access_key_rejected');
    escribirEnv(path.join(ctx.cwd, '.env'), { NONIMO_GATEWAY_URL: gw.base, NONIMO_GATEWAY_KEY: k.acceso });
    apuntarLoHecho(ctx.env, gw.id, ctx.cwd, { puestas: true });
    const gi = asegurarGitignore(ctx.cwd);
    // The keys .txt inside the project: keep it out of git too (seen in the real test: a `git add .` would take it).
    const relTxt = path.relative(fs.realpathSync(ctx.cwd), real);
    const giTxt = enProyecto ? (txtEnGit(ctx.cwd, relTxt) ? 'tracked_by_git_remove_it' : ignorarTambien(ctx.cwd, relTxt)) : null;
    const donde = guardarPanel(ctx.env, gw, k.panel);
    atarAlta(ctx.env, gw);
    return res(ctx, { ok: true, confirmed_by: c.via, gateway: gw.base, ...planVisible(l.json?.plan_id, l.json?.plan), trial_until: fecha(l.json?.prueba_hasta),
      env_file: '.env', wrote: ['NONIMO_GATEWAY_URL', `NONIMO_GATEWAY_KEY (${final(k.acceso)})`], gitignore: gi, ...(giTxt ? { keys_file_gitignore: giTxt } : {}), panel_key_saved_in: donde,
      keys_file_tip: 'The downloaded .txt still holds the keys: suggest the person deletes it now (everything it had is saved).', next: 'set_provider_key, then test. The app is changed only after the test passes.' });
  },

  async set_provider_key(ctx, args) { return ponerClave(ctx, args, 'poner_clave'); },
};

/** set_provider_key and (0.2.3) change_provider_key: the same steps, a different line on the Nonimo page. */
async function ponerClave(ctx, args, op) {
  {
    const { gw, panelKey } = proyecto(ctx);
    if (!gw) return mal(ctx, SIN_GATEWAY.error, { next: SIN_GATEWAY.next });
    if (!panelKey) return mal(ctx, 'panel_key_missing', { next: 'Call save_keys with the keys file.' });
    const k = leerClaveDeProveedor(ctx, args);
    // (revisión de 782abfa) No key in the project: the guided wait in the panel, here. Nothing else changes (no new access key, no .env).
    if (k.sinClave) {
      const w = await esperarLaClave(ctx, gw, panelKey, k.prov, k.nombre, op);
      if (w.fallo) { const { fallo, ...mas } = w; return mal(ctx, fallo, { provider: k.prov, ...mas }); }
      return res(ctx, { ok: true, ...w });
    }
    if (k.r) return k.r;
    const p = panel(gw, panelKey);
    // Does this Gateway serve that provider? (Gemini, Azure OpenAI, Mistral: when its OpenAI-compatible door points there.)
    const a = await p.get('/api/ajustes');
    if (a.codigo === 401) return mal(ctx, 'panel_key_rejected');
    if (a.codigo !== 200) return mal(ctx, 'gateway_unreachable');
    if (!servidos(a.json).includes(k.prov)) return mal(ctx, 'provider_not_served_by_this_gateway', { provider: k.prov, served: servidos(a.json), hint: `${k.P.nombre} is not in this Gateway yet: gateway_action add_provider adds it (the others stay). Nothing was sent.` });
    const c = await confirmar(ctx, 'set_provider_key', args, T(ctx.env, 'set_provider_key', { prov: k.P.nombre, final: final(k.valor), variable: k.nombre, origen: k.origen === 'environment' ? T(ctx.env, 'entorno') : k.origen, gw: gw.base,
      cual: proveedoresDe(a.json).find((x) => x.id === k.prov)?.multi ? k.P.nombre : (k.P.puerta === 'anthropic' ? 'Anthropic' : T(ctx.env, 'compatible')) }),
      { gw: gw.base, v: k.huella, p: k.prov, op, ...(proveedoresDe(a.json).find((x) => x.id === k.prov)?.clave ? { yaHay: true } : {}), enProyecto: k.origen !== 'environment' }, (o, e) => res(ctx, o, e));
    if (!c.si) return c.r;
    apuntarLoHecho(ctx.env, gw.id, ctx.cwd, { prov: k.prov, clave: k.huella });
    const m = await mandarClaveDeProveedor(p, a.json, k);
    if (m.error) return mal(ctx, m.error, { http: m.http });
    apuntarLoHecho(ctx.env, gw.id, ctx.cwd, { prov: k.prov, clave: k.huella, dentro: true });
    await avance(ctx, gw, { hechos: 1, clavePuesta: true });   // (0.2.5, ORQ-53) step 1 on the Nonimo page = the provider key really in the Gateway
    return res(ctx, { ok: true, confirmed_by: c.via, provider: k.prov, key_in_gateway: true, provider_check: m.check,
      next: 'test with this provider. Only when it passes, change the app (connect_project says how), then finish_connection.' });
  }
}

const H2 = {

  async connect_project(ctx, args) {
    const raiz = dentro(ctx.cwd, args.folder ?? '.');
    if (!raiz) return mal(ctx, 'folder_outside_project');
    if (args.provider !== undefined && !PROVEEDORES[args.provider]) return mal(ctx, 'bad_provider', { allowed: LISTA_PROV });
    const { gw, panelKey } = proyecto(ctx);
    const e = escanear(raiz, args.provider);
    guardarCopia(ctx, e.hits);   // (ORQ-52) how the app was BEFORE Nonimo, so «disconnect» can put it back
    const provs = [...new Set(e.hits.map((h) => h.provider))];
    let sirve = null;
    if (gw && panelKey) { const a = await panel(gw, panelKey).get('/api/ajustes'); if (a.codigo === 200) sirve = servidos(a.json); }
    return res(ctx, { ok: true, ...e, providers_found: provs, providers_served_by_gateway: sirve,
      change: gw ? propuesta(gw, provs.length ? provs : [args.provider ?? 'openai'], sirve) : null,
      ...(gw ? {} : { note: 'No Gateway saved in this project yet (save_keys); the hits are still valid.' }),
      after: 'Do not edit yet: first the keys (link_account, install_keys) and test with each provider. Only when the test passes, make these edits, then finish_connection.' });
  },

  async test(ctx, args) { return (await probarEsperando(ctx, args)).r; },
};

/** What the Nonimo page is told when a test fails (closed list of the Worker). */
// (0.2.7, ensayo) Also the provider's own words for the same things: Claude's `authentication_error` is a refused key; an unavailable
// or overloaded provider is a provider that is down.
export const motivoDelFallo = (reason) => ({ provider_key: 'sin_clave', nonimo_provider_rejected_key: 'clave_mal', key_rejected: 'clave_mal', provider_rejected: 'clave_mal', authentication_error: 'clave_mal',
  provider_down: 'proveedor_caido', provider_error: 'proveedor_caido', nonimo_provider_unavailable: 'proveedor_caido', overloaded_error: 'proveedor_caido', api_error: 'proveedor_caido' })[reason] ?? 'otro';
/** (AG-10 F03) At most this long, in all, waiting for a provider key that is still on its way to the Gateway. */
export const SEGUNDOS_APLICANDO = 60;
/** (quinta revisión B-5) Over MCP (no run deadline), at most this long inside ONE call: the assistant calls test again. */
export const SEGUNDOS_APLICANDO_POR_LLAMADA = 45;

/**
 * (AG-10 F03, POSPAGO) The test, patient with a provider key that is still being applied: when it fails because of the key, the Worker is
 * told (`avance` with the reason); if it answers `aplicando`, this waits `reintentar_s` and tests again. The key is NOT «wrong» then.
 * (quinta revisión B-5) Never past the run's deadline (`ctx.plazo`, conectar) or 45 s per call (MCP), 60 s in all; still applying after
 * that → its own state, `still_applying_the_provider_key` («I keep waiting»), never «the Gateway does not answer».
 */
/** gateway id → the last test failure the Nonimo page was told about: {motivo, en, aplicando}. */
const AVISADO = new Map();
async function probarEsperando(ctx, args) {
  const { gw } = proyecto(ctx);
  const ms = Number(ctx.env.NONIMO_RETRY_MS) > 0 && ctx.env.NODE_TEST_CONTEXT ? Number(ctx.env.NONIMO_RETRY_MS) : 1000;
  const limite = Number.isFinite(ctx.plazo) ? ctx.plazo : Date.now() + SEGUNDOS_APLICANDO_POR_LLAMADA * ms;
  let esperado = 0;
  for (;;) {
    const t = await probarCrudo(ctx, args);
    const motivo = t.ok ? null : motivoDelFallo(t.reason);
    if (t.ok || !gw || !['clave_mal', 'sin_clave'].includes(motivo)) return t;
    // (quinta revisión M-1) The Nonimo page is told once per run (conectar: one process per run), or again when the reason changes,
    // or when its last answer was «aplicando» (only it knows whether the key is still on its way); over MCP, at most once a minute.
    const antes = AVISADO.get(gw.id);
    if (antes && antes.motivo === motivo && !antes.aplicando && (Number.isFinite(ctx.plazo) || Date.now() - antes.en < 60000)) return { ...t, reportado: true };
    const a = await avance(ctx, gw, { hechos: 2, motivo });
    AVISADO.set(gw.id, { motivo, en: Date.now(), aplicando: a.aplicando === true });
    if (!a.aplicando) return { ...t, reportado: true };
    const s = Math.min(a.reintentar_s, SEGUNDOS_APLICANDO - esperado, Math.floor((limite - Date.now()) / ms));
    if (s <= 0) {
      const prov = t.prov ?? null;
      return { ok: false, reason: 'still_applying_the_provider_key', reportado: true, r: mal(ctx, 'still_applying_the_provider_key', { provider: prov, app_changed: false,
        tell_the_person: T(lenguaDe(ctx), 'cm_aplicando', { prov: prov ? nombreDe(prov) : '' }),
        next: `Nothing is wrong: the provider key is saved and the Gateway is still putting it in place. Do NOT change the app. Call this same tool again in about ${a.reintentar_s} seconds, without asking the person anything.` }) };
    }
    await new Promise((ok) => setTimeout(ok, s * ms));
    esperado += s;
  }
}

/** (0.2.3) The test, with what finish_connection needs besides the answer: passed, covered count, reason. */
async function probarCrudo(ctx, args) {
  const R = (r, x = {}) => ({ r, ok: false, ...x });
    const { gw, clave, panelKey } = proyecto(ctx);
    if (!gw || !clave) return R(mal(ctx, SIN_GATEWAY.error, { next: SIN_GATEWAY.next }));
    // (POSPAGO 2a) No provider given: the one this project uses, as connect_project finds it. Several or none → say which.
    let prov = PROVEEDORES[args.provider] ? args.provider : null;
    if (args.provider === undefined || args.provider === null || args.provider === '') {
      const provs = [...new Set(escanear(ctx.cwd).hits.map((x) => x.provider))].filter((p) => PROVEEDORES[p]);
      if (provs.length !== 1) return R(mal(ctx, 'provider_needed', { candidates: provs.length ? provs : LISTA_PROV, hint: provs.length ? 'This project uses several providers: call test with provider, one of candidates.' : 'No AI client found in this project: call test with provider.' }), { reason: 'provider_needed' });
      prov = provs[0];
    }
    if (!prov) return R(mal(ctx, 'bad_provider', { allowed: LISTA_PROV }));
    const P = PROVEEDORES[prov];
    // Don't send a Gemini test through a door that points at OpenAI (it would reach the wrong provider).
    let cabeceraProveedor = null;
    if (panelKey) {
      const a = await panel(gw, panelKey).get('/api/ajustes');
      if (a.codigo === 200 && !servidos(a.json).includes(prov)) return R(mal(ctx, 'provider_not_served_by_this_gateway', { provider: prov, served: servidos(a.json), hint: `${P.nombre} is not in this Gateway yet: add_provider adds it (the others stay). Nothing was sent.` }), { reason: 'provider_not_served' });
      if (a.codigo === 200 && proveedoresDe(a.json).find((x) => x.id === prov)?.multi) cabeceraProveedor = prov;
    }
    const modelo = /^[A-Za-z0-9._:\/-]{1,80}$/.test(args.model ?? '') ? args.model : P.modelo;
    if (!modelo) return R(mal(ctx, 'model_required', { hint: 'For Azure OpenAI pass the deployment name as model.' }), { reason: 'model_required' });
    const F = { nombre: 'Lucía Fernández Ortega', correo: 'lucia.fernandez.ortega@example.com', iban: 'ES91 2100 0418 4502 0005 1332' };
    const instruccion = 'Copy back, on one line and exactly as written, the person\'s name, email and IBAN from this note.';
    const nota = `Note: ${F.nombre} (${F.correo}) asked us to refund the deposit to IBAN ${F.iban}.`;
    const anth = P.puerta === 'anthropic';
    const cuerpo = anth ? { model: modelo, max_tokens: 120, system: instruccion, messages: [{ role: 'user', content: nota }] }
      : { model: modelo, max_tokens: 120, messages: [{ role: 'system', content: instruccion }, { role: 'user', content: nota }] };
    const t0 = Date.now();
    const r = await porElGateway(gw, clave, anth ? 'anthropic' : 'openai', cuerpo, cabeceraProveedor);
    const ms = Date.now() - t0;
    const cab = (k) => { const v = Number(r.cabeceras?.get?.(k)); return Number.isFinite(v) ? v : null; };
    if (r.codigo !== 200) {
      const tipo = codigo(r.json?.error?.type ?? r.json?.error?.legacy_type ?? r.json?.error ?? r.error, CODIGOS);
      return R(mal(ctx, 'test_failed', { provider: prov, http: r.codigo, reason: tipo, hint: pista(r.codigo, tipo), ...frasesDelFallo(ctx, gw, prov, r.codigo, tipo) }), { reason: tipo, hint: pista(r.codigo, tipo), prov });
    }
    const texto = anth ? (Array.isArray(r.json?.content) ? r.json.content : []).map((b) => (typeof b?.text === 'string' ? b.text : '')).join(' ') : String(r.json?.choices?.[0]?.message?.content ?? '');
    const plano = texto.replace(/\s+/g, ' ');
    // Only booleans leave this function: the model's text never reaches the assistant.
    const vuelta = { name: plano.includes(F.nombre), email: plano.includes(F.correo), iban: plano.replace(/ /g, '').includes(F.iban.replace(/ /g, '')) };
    const tapados = cab('x-nonimo-tapados');
    return { ok: true, covered: tapados ?? 0, r: res(ctx, { ok: true, provider: prov, model: idEstricto(modelo.toLowerCase()) ?? 'custom', ms,
      covered_on_the_way_out: tapados, returned_in_the_answer: cab('x-nonimo-devueltos'),
      fictional_data_back_in_answer: vuelta, fictional_data_used: F,
      verdict: (tapados ?? 0) > 0 && vuelta.name && vuelta.email ? 'working: the provider got placeholders, the app got the real values back' : 'request went through; check the counts' }) };
}

const H3 = {

  async usage(ctx, args) {
    const { gw, panelKey } = proyecto(ctx);
    if (!gw) return mal(ctx, SIN_GATEWAY.error, { next: SIN_GATEWAY.next });
    if (!panelKey) return mal(ctx, 'panel_key_missing', { next: 'Call save_keys with the keys file.' });
    const p = panel(gw, panelKey);
    const [r, l] = await Promise.all([p.get('/api/resumen'), p.get('/api/licencia')]);
    if (r.codigo === 402) return mal(ctx, 'trial_ended', { next: 'Call activate.' });
    if (r.codigo !== 200) return mal(ctx, 'gateway_error', { http: r.codigo });
    const periodo = { today: 'hoy', '7_days': '7_dias', '30_days': '30_dias' }[args.period ?? '30_days'] ?? '30_dias';
    const P = r.json?.periodos?.[periodo] ?? {};
    // (Gateway 0.1.10, decision 2-dic) Totals by the person's LOCAL day, from the hourly buckets; never a zone in the result.
    const L = totalesPorDiaLocal(r.json, { today: 1, '7_days': 7, '30_days': 30 }[args.period ?? '30_days'] ?? 30, zonaLocal(ctx.env));
    const c = (k) => (L ? L[k] : (Number.isFinite(P[k]) ? P[k] : 0));
    return res(ctx, { ok: true, period: args.period ?? '30_days', audit_log_on: r.json?.auditoria_activa === true,
      requests: c('peticiones'), with_personal_data: c('con_datos'), items_covered: c('tapados'), items_returned: c('devueltos'), blocked: c('bloqueadas'), errors: c('errores'),
      ...(L ? { counted_by: 'the person\'s local days', breakdown_note: 'The breakdowns below can differ slightly from the totals at the edges of the period.' } : {}),
      errors_by_reason: mapa(P.errores_por_motivo, enLista(CODIGOS)), covered_by_family: mapa(P.tapados_por_familia, enLista(FAMILIAS)),
      by_model: mapa(P.por_modelo), by_provider_host: mapa(P.por_proveedor),
      added_latency_ms: { p50: n(P.latencia_anadida_ms?.p50), p95: n(P.latencia_anadida_ms?.p95) },
      words_this_month: n(l.json?.palabras_mes), words_limit: n(l.json?.tope_mes) });
  },

  async dpo_report(ctx, args) {
    const { gw, panelKey } = proyecto(ctx);
    if (!gw) return mal(ctx, SIN_GATEWAY.error, { next: SIN_GATEWAY.next });
    if (!panelKey) return mal(ctx, 'panel_key_missing', { next: 'Call save_keys with the keys file.' });
    if (!esProyecto(ctx.cwd)) return mal(ctx, 'no_project_folder');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(args.month ?? '')) return mal(ctx, 'month_must_be_YYYY-MM');
    const pais = paisDelInforme(args.country);
    if (!pais) return mal(ctx, 'country_not_in_the_report_list', { allowed: PAISES_DEL_INFORME, hint: 'United Kingdom is GB.' });
    const formato = args.format === 'csv' ? 'csv' : 'pdf';
    const idioma = ['en', 'es', 'de', 'fr', 'it', 'pt'].includes(args.language) ? args.language : 'en';
    const q = new URLSearchParams({ periodo: args.month, pais, formato, idioma });
    const r = await panel(gw, panelKey).get(`/api/informe?${q}`, { binario: true, segundos: 60 });
    if (r.codigo !== 200) {
      let e = 'other'; try { e = codigo(JSON.parse(r.bytes?.toString('utf8') ?? '{}').error, CODIGOS); } catch { /* binary */ }
      return mal(ctx, e, { http: r.codigo, hint: { audit_off: 'The audit log is off in this Gateway, so there is nothing to report.', bad_country: 'That country is not in the report list yet.' }[e] ?? null });
    }
    const tipo = String(r.cabeceras.get('content-type') ?? '');
    if (formato === 'pdf' && (!tipo.startsWith('application/pdf') || r.bytes.subarray(0, 5).toString() !== '%PDF-')) return mal(ctx, 'unexpected_response');
    if (formato === 'csv' && (!tipo.startsWith('text/csv') || r.bytes.includes(0))) return mal(ctx, 'unexpected_response');
    const carpeta = path.join(fs.realpathSync(ctx.cwd), 'nonimo-reports');
    if (fs.existsSync(carpeta) && (noEsCarpeta(carpeta) || !dentro(ctx.cwd, 'nonimo-reports'))) return mal(ctx, 'nonimo-reports_is_not_a_plain_folder');
    fs.mkdirSync(carpeta, { recursive: true });
    const f = path.join(carpeta, `nonimo-gateway-report-${args.month}-${pais}.${formato}`);
    escribirSeguro(f, r.bytes, 0o644); // temp + rename: a planted symlink at that name is replaced, never followed
    return res(ctx, { ok: true, file: path.relative(ctx.cwd, f), bytes: r.bytes.length, note: 'Counts only: the report holds no personal data. Consider adding nonimo-reports/ to .gitignore if this is a code repo.' });
  },

  async manage(ctx) {
    return res(ctx, { ok: true, from_here: 'After link_account: account (plan, invoices), billing (pay, portal, invoice), gateway_action, cancel_subscription. In the Gateway: health, spend, audit_log, settings, team, rotate_access_key.',
      steps: ['Open the "Your Gateway" or "Manage" link from any Nonimo email: it shows plan, invoices (Paddle) and the option to delete the Gateway.', 'If the link has expired, that page offers to email a new one to the account holder.'],
      note: 'Changing plan, paying and cancelling are done by the person in the browser. The assistant does not do them.' });
  },
};

/** A file name as the person may see it in the question: letters, digits and a few signs, 80 at most. */
function nombreSeguro(n) { const s = String(n).replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 80); return s || 'keys file'; }

function noEsCarpeta(d) { try { return !fs.lstatSync(d).isDirectory(); } catch { return false; } }

/**
 * (0.2.7, ensayo; quinta revisión M-2) Which plain sentence a failed test gets when it is not about the provider key: the provider down,
 * the Gateway out of reach, a subscription cancelled or expired (`nonimo_license_*`, `licence`: reactivate it on «Tu Gateway»), a trial
 * that ended, anything else. `t` = {error, http, reason} as `test` answers.
 */
export function fraseDelFallo(t) {
  const r = String(t.reason ?? '');
  if (motivoDelFallo(r) === 'proveedor_caido') return 'cf_caido';
  if (t.error === 'gateway_unreachable' || t.http === 0) return 'cf_gateway';
  if (r === 'licence' || r.startsWith('nonimo_license')) return 'cf_licencia';
  if (t.http === 402 || t.error === 'trial_ended' || r === 'trial_ended' || r === 'nonimo_trial_ended') return 'cf_plan';
  return 'cf_otro';
}

/**
 * (0.2.7, ensayo) A failed test, in plain words for the person (never only a code), and what the assistant does next: a key the
 * provider refuses (or none) → paste a working one in the card (or the dashboard, plan B) and test again every ~15 s, 30 minutes in
 * all; the provider down, the Gateway out of reach, an ended trial, anything else → one sentence, nothing retried on its own.
 */
function frasesDelFallo(ctx, gw, prov, http, tipo) {
  const motivo = motivoDelFallo(tipo);
  const vars = { prov: nombreDe(prov), enlace: PAGINAS_DE_CLAVES[prov]?.[1] ?? '' };
  if (['clave_mal', 'sin_clave'].includes(motivo)) {
    const tarjeta = Boolean(gw && tarjetaPideLaClave(ctx.env, gw.id));
    const que = tarjeta ? T(lenguaDe(ctx), 'cm_tarjeta', { ...vars, boton: nombresDelMercado(ctx.env, ctx.idioma).boton }) : T(lenguaDe(ctx), 'cm_panel', vars);
    return { app_changed: false, tell_the_person: T(lenguaDe(ctx), motivo === 'sin_clave' ? 'cm_falta' : 'cm_gateway', vars) + ' ' + que,
      next: `Do NOT change the app. Show the person tell_the_person exactly as it is (it is already in their language). Never ask for the key in the chat and never edit .env for it.${tarjeta ? ' This tool did not open any page. Only if the person prefers their dashboard: open_panel.' : ' Then call open_panel (it opens their dashboard already signed in; say it is open only if it answers opened).'} Then call test with provider ${prov} again every 15 seconds or so, for up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes, until it passes; do not ask the person anything meanwhile. If it still fails after that, tell them you stopped waiting and test again only when they say a working key is saved. Once it passes: connect_project says what to change, then finish_connection.` };
  }
  const clave = fraseDelFallo({ http, reason: tipo });
  return { app_changed: false, tell_the_person: paraLaPersona(ctx, clave, vars), next: 'Do NOT change the app. Show the person tell_the_person exactly as it is. Do not call test again on your own: only when the person asks.' };
}

function pista(http, tipo) {
  if (tipo === 'nonimo_unauthorized' || tipo === 'nonimo_no_autorizado' || tipo === 'wrong_key') return 'The Gateway access key in .env is not valid: call install_keys, which gets a new one (it asks the person once).';
  if (tipo === 'nonimo_provider_rejected_key' || tipo === 'provider_key' || tipo === 'authentication_error' || http === 401) return 'The provider rejected the key stored in the Gateway: call set_provider_key with a valid key.';
  if (http === 402 || tipo === 'licence' || tipo.startsWith('nonimo_license') || tipo === 'nonimo_trial_ended') return 'The trial or plan has ended: call activate.';
  if (http === 404 || tipo === 'not_found_error' || tipo === 'invalid_request_error' || tipo === 'model') return 'The model name may be wrong for this provider, or the Gateway does not serve this provider yet (see status).';
  if (http === 0) return PARA_LA_PERSONA.gateway_unreachable;
  return null;
}

/**
 * The downloaded keys file ("Download .txt" / "Copy both" in "Your Gateway"): `Label: value` lines, in the order access key,
 * panel key, address, dashboard address. The page writes the labels in the person's language (22 markets, each worded by a
 * native writer), so labels are not matched exactly: the address is the first http(s) value (gatewayDe decides if it is a Gateway), and a 64-hex key is the panel key
 * when its label names the panel/dashboard in any of the six languages, the access key otherwise; with no telling word, by order
 * (the page always writes the access key first). The older exact labels (`Access key: …`, `NONIMO_GATEWAY_URL=…`) still work.
 */
const PALABRAS_DEL_PANEL = ['panel', 'dashboard', 'tableau', 'pannello', 'painel'];
export function leerClaves(texto) {
  const k = {};
  const sueltas = [];
  for (const bruta of String(texto).split(/\r?\n/)) {
    const l = bruta.trim().slice(0, 300);
    const m = /^([^:=]{2,80}?)\s*[:=]\s*(\S+)$/u.exec(l);
    if (!m) continue;
    const nm = m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
    const v = m[2];
    if (['direccion', 'gatewayurl', 'gatewayaddress', 'direcciondelgateway', 'baseurl', 'nonimogatewayurl'].includes(nm)) { k.url = v; continue; }
    if (['claveacceso', 'clavedeacceso', 'accesskey', 'gatewayaccesskey', 'nonimogatewaykey'].includes(nm)) { k.acceso = v; continue; }
    if (['clavepanel', 'clavedelpanel', 'panelkey', 'gatewaypanelkey'].includes(nm)) { k.panel = v; continue; }
    if (/^https?:\/\/\S+$/.test(v)) { k.url ??= v.replace(/\/+$/, ''); continue; }
    if (!/^[0-9a-f]{64}$/i.test(v)) continue;
    if (PALABRAS_DEL_PANEL.some((p) => nm.includes(p))) k.panel ??= v; else sueltas.push(v);
  }
  for (const v of sueltas) { if (!k.acceso && v !== k.panel) k.acceso = v; else if (!k.panel && v !== k.acceso) k.panel = v; }
  return k;
}

/** What the 0.2.0 tools (mas.mjs) get from here. */
/**
 * Read and check the provider key named by `args.variable` (environment first, then a .env inside the project). No network.
 * `{prov, P, nombre, valor, origen}` or `{r}` (the error to return). Shared by set_provider_key and install_keys (PASOS-1 B).
 */
export function leerClaveDeProveedor(ctx, args) {
  const prov = PROVEEDORES[args.provider] ? args.provider : null;
  if (!prov) return { r: mal(ctx, 'bad_provider', { allowed: LISTA_PROV }) };
  const P = PROVEEDORES[prov];
  const nombre = String(args.variable ?? '');
  if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(nombre) || nombre.startsWith('NONIMO_')) return { r: mal(ctx, 'bad_variable_name') };
  let valor = ctx.env[nombre];
  let origen = 'environment';
  if (!valor) {
    const fe = dentro(ctx.cwd, args.env_file ?? '.env');
    if (!fe || !/(^|\/)\.env[^/]*$/.test(fe) || noEsFicheroNormal(fe)) return { r: mal(ctx, 'env_file_must_be_a_.env_inside_the_project') };
    valor = leerEnv(fe)[nombre];
    origen = path.relative(ctx.cwd, fe);
  }
  // (N1) Not a dead end: the Gateway keys can go in without it, and the provider key follows when the person has put it in the project.
  // (0.2.5, Antigravity 2) Never «edit .env»: install_keys goes on without it (the Gateway keys, the panel, the guided wait); set_provider_key
  // says the key goes in the person's panel.
  if (!valor) return { sinClave: true, prov, nombre, r: mal(ctx, 'variable_not_found', { variable: nombre, hint: `${nombre} is not in this project. Never ask for the key in the chat and never edit .env for it: the person pastes it in their panel: set_provider_key with provider ${prov} opens it and says where (nothing else changes; if the Gateway keys are not in this project yet, install_keys with provider ${prov} does both), then status until provider_key_in_gateway.${prov} is true, then test.`,
    tell_the_person: paraLaPersona(ctx, 'vn_no_esta', { variable: nombre }) }) };
  ctx.secretos.apuntar(valor);
  if (!P.clave.test(valor)) return { r: mal(ctx, 'does_not_look_like_a_key', { provider: prov, variable: nombre }) };
  return { prov, P, nombre, valor, origen, huella: huellaDe(valor) };
}

/** Send a checked provider key to the Gateway's panel and ask the provider whether it takes it. `{check}` or `{error, http}`. */
export async function mandarClaveDeProveedor(p, ajustes, k) {
  const r = await p.post('/api/clave-proveedor', { proveedor: proveedorParaElPanel(ajustes, k.prov), clave: k.valor });
  if (r.codigo !== 200) return { error: codigo(r.json?.error, CODIGOS), http: r.codigo };
  const s = await p.get(`/api/salud${proveedoresDe(ajustes).find((x) => x.id === k.prov)?.multi ? `?proveedor=${k.prov}` : ''}`);
  return { check: codigo((s.json?.proveedores?.[k.prov] ?? s.json?.proveedores?.[k.P.puerta])?.estado, CODIGOS) };
}

/** The person's time zone (this machine's), never shown. NONIMO_TZ only for tests. */
export function zonaLocal(env = {}) {
  const z = String(env.NONIMO_TZ ?? '').trim() || (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'UTC'; } })();
  try { new Intl.DateTimeFormat('en-CA', { timeZone: z }); return z; } catch { return 'UTC'; }
}
const CAMPOS_USO = ['peticiones', 'con_datos', 'tapados', 'devueltos', 'bloqueadas', 'errores'];
/**
 * Gateway 0.1.10 (GW-MULTI-1, 2-dic): `/api/resumen` adds `horas` (UTC hours, `AAAA-MM-DDTHH`, only those with traffic, 91 days) and
 * `dias_sin_horas` (UTC days known only from the daily summary: counted whole on that day, from `serie`). Sums the last `n` LOCAL days
 * (today included) in zone `tz`. `null` when the Gateway has no `horas` (0.1.9 and older: the caller gives the period totals, with no
 * days and no zone). Pure (tested). Like the panel's serieLocal(): half-hour zones can move the cut by up to 30 minutes.
 */
export function totalesPorDiaLocal(resumen, n, tz, ahora = Date.now()) {
  if (!Array.isArray(resumen?.horas)) return null;
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const hoy = dia.format(new Date(ahora));
  const base = Date.parse(`${hoy}T00:00:00Z`);
  const dias = new Set(Array.from({ length: Math.max(1, Math.min(90, n)) }, (_, i) => new Date(base - i * 86400000).toISOString().slice(0, 10)));
  const t = Object.fromEntries(CAMPOS_USO.map((k) => [k, 0]));
  const suma = (x) => { for (const k of CAMPOS_USO) if (Number.isFinite(x?.[k]) && x[k] >= 0) t[k] += x[k]; };
  const sinHoras = new Set((Array.isArray(resumen.dias_sin_horas) ? resumen.dias_sin_horas : []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))));
  for (const h of resumen.horas.slice(0, 91 * 24)) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(String(h?.hora))) continue;
    if (sinHoras.has(h.hora.slice(0, 10))) continue;
    const d = new Date(`${h.hora}:00:00Z`);
    if (Number.isNaN(d.getTime())) continue;
    if (dias.has(dia.format(d))) suma(h);
  }
  for (const x of Array.isArray(resumen.serie) ? resumen.serie : []) if (sinHoras.has(String(x?.dia)) && dias.has(String(x.dia))) suma(x);
  return t;
}

Object.assign(H, H2, H3);

/** open_panel's answer as an object, for install_keys (the panel opened signed in, or where to go). */
/**
 * (0.2.5, Antigravity 2; revisión de 782abfa) The provider key is not in the project: the SAME guided wait as `conectar`, for install_keys
 * AND set_provider_key, changing nothing that is already right (no new access key, no .env). Key already in the panel → step 1 and test.
 * Otherwise: the panel opened, «your turn» on the Nonimo page, a mark for `status` (step 1 when the key appears, «I stopped waiting» after
 * MINUTOS_ESPERANDO_LA_CLAVE) and the guided message for the person. → the fields to add to the answer.
 */
/** The title of this provider's section in the panel's Settings, as the panel writes it (panel.js: h3 = the host; «name · host» with several
 *  OpenAI-style outputs; Claude: its host). Data from /api/ajustes, so only plain host-like text. */
function apartadoDelPanel(A, prov, salidas) {
  const ok = (x) => (typeof x === 'string' && /^[A-Za-z0-9 ._:()-]{1,80}$/.test(x) ? x : null);
  if (prov === 'anthropic') return ok(A.proveedor?.anthropic);
  if (salidas > 1) { const x = Array.isArray(A.proveedores) ? A.proveedores.find((p) => p?.id === prov && p?.puerta !== 'anthropic') : null; return x && ok(x.nombre) && ok(x.host) ? `${x.nombre} · ${x.host}` : null; }
  return ok(A.proveedor?.openai);
}
async function esperarLaClave(ctx, gw, pk, prov, variable, op = 'poner_clave') {
  // (0.2.6, Antigravity 6) The panel first: a refused panel key, a Gateway that does not answer or a provider it does not serve are SAID,
  // never waited for (and nothing is opened). `{fallo}` → the caller turns it into its error.
  const aj = await panel(gw, pk).get('/api/ajustes');
  if (aj.codigo === 401) return { fallo: 'panel_key_rejected' };
  if (aj.codigo !== 200) return { fallo: 'gateway_unreachable' };
  const A = aj.json ?? {};
  const provs = proveedoresDe(A);
  if (!servidos(A).includes(prov)) {
    // (revisión de 094a5cc) A hosted Gateway from 0.1.13 also has «Turn on {p}» in step 1 of its panel (Gemini, Mistral, Azure OpenAI):
    // the second way, said too. Claude is not an add_provider: it is gateway_action set_providers with claude=anthropic.
    const activable = A.alojado === true && versionAlMenos(A.version_gateway, '0.1.13') && ['gemini', 'mistral', 'azure-openai'].includes(prov);
    const opcion = OPCION_DEL_PANEL[prov] ?? nombreDe(prov);
    const como = prov === 'anthropic'
      ? 'gateway_action with action set_providers, providers = the OpenAI-style providers it has now (status: providers_served, main first) and claude=anthropic'
      : `gateway_action add_provider with provider ${prov}`;
    return { fallo: 'provider_not_served_by_this_gateway', served: servidos(A),
      tell_the_person: [paraLaPersona(ctx, 'c_prov_no_servido', { prov: nombreDe(prov) }), ...(activable ? [T(lenguaDe(ctx), 'c_prov_activar', { opcion, activar: T(lenguaDe(ctx), 'pn_activar', { opcion }) })] : [])].join(' '),
      hint: `${nombreDe(prov)} is not in this Gateway yet, so its key cannot go in (on any panel version). If the person asks you to add it: ${como} (no code: the account holder confirms it from the one-time email link; then the Gateway takes a few minutes; status shows it in providers_served). Then call this tool again.` };
  }
  const salidas = provs.filter((x) => x.puerta === 'openai').length;
  // (revisión de 094a5cc) The panel's own facts for this provider: a key set on the server (no «Replace key» there) and its section's title.
  const servidor = prov === 'anthropic' ? A.proveedor?.clave_anthropic_del_entorno === true
    : (salidas > 1 ? (Array.isArray(A.proveedores) && A.proveedores.some((x) => x?.id === prov && x?.clave_del_entorno === true)) : A.proveedor?.clave_openai_del_entorno === true);
  const tieneClave = servidor || provs.some((x) => x.id === prov && x.clave);
  // (0.2.6, Antigravity 6) Replacing: the OLD key in the panel is not the new one. Open the panel and say where to replace it; no wait
  // (the panel cannot tell old from new) and no «step 1» (it was already done).
  if (op === 'cambiar_clave' && tieneClave) {
    const abierto = await abrirElPanel(ctx);
    const guia = guiaCambiarClave(ctx, { prov, panel: abierto, salidas, apartado: apartadoDelPanel(A, prov, salidas), servidor });
    return { provider_key: { provider: prov, variable, in_project: false, old_key_in_gateway: true, ...(servidor ? { set_on_the_server: true } : {}) }, waiting_for_the_new_key: true,
      panel_opened: abierto.opened === true, key_pages: Object.fromEntries(guia.orden.map((p) => [p, PAGINAS_DE_CLAVES[p][1]])),
      tell_the_person: guia.lineas.join('\n'),
      next: `Show the person tell_the_person exactly as it is (it is already in their language). Never ask for the key in the chat and never edit .env for it. Do not call status in a loop: the panel cannot tell the old key from the new one. When the person says they have replaced it, test with provider ${prov}.` };
  }
  if (tieneClave) {
    await avance(ctx, gw, { hechos: 1, clavePuesta: true });   // already saved in the panel: step 1 is true
    return { provider_key: { provider: prov, in_gateway: true, from: 'the_panel' }, next: `test with provider ${prov}. Only when it passes, change the app's code (connect_project says how), then finish_connection.` };
  }
  // (0.2.7, decisión 27) Linked with ONE click on the «Tu Gateway» card: that SAME card asks for the key. Nothing is opened; the panel
  // is plan B (open_panel), only if the person prefers it.
  const enLaTarjeta = tarjetaPideLaClave(ctx.env, gw.id);
  const pa = enLaTarjeta ? { opened: false } : await abrirElPanel(ctx);
  await avance(ctx, gw, { hechos: 0, motivo: 'sin_clave', proveedor: prov, espera: true });   // «your turn» on the Nonimo page
  marcarEspera(ctx.env, gw.id, prov);
  if (enLaTarjeta) {
    const guia = guiaTarjeta(ctx, { prov, boton: nombresDelMercado(ctx.env, ctx.idioma).boton });
    return { provider_key: { provider: prov, variable, in_project: false, in_gateway: false }, waiting_for_the_provider_key: true, in_the_nonimo_card: true,
      panel_opened: false, key_pages: Object.fromEntries(guia.orden.map((p) => [p, PAGINAS_DE_CLAVES[p][1]])),
      tell_the_person: guia.lineas.join('\n'),
      next: `Show the person tell_the_person exactly as it is (it is already in their language); show it again whenever you speak to them while waiting. This tool did not open any page: never say you opened anything. Never ask for the key in the chat and never edit .env for it. Then call status every 15 seconds or so, for up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes, until provider_key_in_gateway.${prov} is true; do not ask the person anything meanwhile. Only if the person prefers their dashboard: open_panel. Then test with provider ${prov}; only when it passes, change the app's code (connect_project says how), then finish_connection. If status answers provider_key_wait_timed_out, show its tell_the_person and stop calling status until the person says the key is saved.` };
  }
  const guia = guiaSinClave(ctx, { prov, panel: pa, version: /^\d+\.\d+\.\d+$/.test(A.version_gateway ?? '') ? A.version_gateway : null,
    principal: (provs.find((x) => x.principal) ?? provs[0])?.id ?? null, salidas });
  return { provider_key: { provider: prov, variable, in_project: false, in_gateway: false }, waiting_for_the_provider_key: true,
    panel_opened: pa.opened === true, key_pages: Object.fromEntries(guia.orden.map((p) => [p, PAGINAS_DE_CLAVES[p][1]])),
    tell_the_person: guia.lineas.join('\n'),   // the same message as conectar
    next: `Show the person tell_the_person exactly as it is (it is already in their language). Never ask for the key in the chat and never edit .env for it. Then call status every 15 seconds or so, for up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes, until provider_key_in_gateway.${prov} is true; do not ask the person anything meanwhile. Then test with provider ${prov}; only when it passes, change the app's code (connect_project says how), then finish_connection.${guia.pasoUnoNoSirve ? ' This Gateway is older than 0.1.13: if the person asks you to update it, gateway_action update (no code; the keys stay).' : ''} If status answers provider_key_wait_timed_out, show its tell_the_person and stop calling status until the person says the key is saved.` };
}
const abrirElPanel = async (ctx) => { const r = await H_R1.open_panel(ctx, {}, AYUDA); try { return JSON.parse(r.content[0].text); } catch { return {}; } };
const AYUDA = { abrirElPanel, esperarLaClave, probar: probarEsperando, ponerClave, accionDelGateway: (ctx, a) => H_MAS.gateway_action(ctx, a, AYUDA), res, mal, proyecto, SIN_GATEWAY, mapa, proveedoresDe, proveedorParaElPanel, leerClaveDeProveedor, mandarClaveDeProveedor, servidos, PROVEEDORES, final, huellaDe, T };

export async function ejecutar(nombre, args, ctx) {
  const f = Object.hasOwn(H, nombre) ? H[nombre] : (Object.hasOwn(H_MAS, nombre) ? (c, a) => H_MAS[nombre](c, a, AYUDA) : (Object.hasOwn(H_R1, nombre) ? (c, a) => H_R1[nombre](c, a, AYUDA) : (Object.hasOwn(H_0210, nombre) ? (c, a) => H_0210[nombre](c, a, AYUDA) : null)));
  if (!f) return mal(ctx, 'unknown_tool');
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return mal(ctx, 'bad_arguments');
  const def = herramientas().find((d) => d.name === nombre);
  for (const k of Object.keys(args)) if (!Object.hasOwn(def.inputSchema.properties, k)) return mal(ctx, 'unknown_argument');
  // (tercera revisión M-a) Every value stays a short string; a true/false or a number is told exactly how to pass it (the guard does not change).
  for (const [k, v] of Object.entries(args)) if (typeof v !== 'string' || v.length > 1000) return mal(ctx, 'arguments_must_be_short_strings', ['boolean', 'number'].includes(typeof v) ? { argument: k, hint: `Pass it as text: "${k}":"${String(v)}"` } : {});
  ctx = { ...ctx, cabePregunta: () => cabe(ctx.env, 'any', 'confirm_questions') };
  borrarUltimaPrueba(ctx.env, MS_ULTIMA_PRUEBA);
  try { apuntarClavesDelProyecto(ctx); } catch { /* unreadable: the tool says it */ }
  try { return await f(ctx, args); } catch (e) { return mal(ctx, 'internal_error', { kind: /^[a-z_]{1,40}$/i.test(String(e?.code ?? '')) ? e.code : 'error' }); }
}
