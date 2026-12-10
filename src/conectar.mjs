// 0.2.3 · F08 / AG11-01 (ORQ-52, Joaquín insists) · Connect a project FROM THE TERMINAL, with no MCP server loaded:
//
//   npx -y @nonimo/mcp@0.2 conectar --gateway <https://<id>.gw.nonimo.ai | id> [--proyecto <folder>]
//   npx -y @nonimo/mcp@0.2 conectar --terminar [--proyecto <folder>] [--quitar-clave OPENAI_API_KEY]
//
// The assistant runs it with its own shell tool, so nothing has to be installed, restarted or pasted twice. It runs the SAME tools as
// the MCP server (herramientas.mjs · ejecutar), in the safe order: link_account (a 6-letter code; the account holder confirms ONCE on the
// Nonimo page) → install_keys (the Gateway keys into the project's .env, the provider key into the Gateway) → test through the Gateway.
// It never changes the app's code: it prints what to change, and only after a passing test. `--terminar` = finish_connection once the
// app is changed. Keys are never printed (every result goes through Secretos.tapar, and only chosen fields are printed).
// Exit codes: 0 done · 2 waiting for the account holder to confirm on the Nonimo page (run the SAME command again: same code), or (0.2.5)
// for the person to save their provider key in the panel it opened (run it again right away) · 3 (0.2.5) it waited 30 minutes for that
// key and stopped: run it again ONLY when the person says the key is saved (it then checks once, without opening anything again) · 4 (0.2.5)
// the project's provider is not in this Gateway yet: the person adds it (their page, or the assistant with gateway_action add_provider,
// confirmed once by email), then run it again · 1 error.
// (0.2.5, revisión) ONE deadline per run, from the start (--esperar, 50 s by default): the wait for the confirmation and the wait for the
// key share it, so a run never takes much longer than that (many assistants cut shell commands at about 2 minutes).
import fs from 'node:fs';
import path from 'node:path';
import { ejecutar, herramientas } from './herramientas.mjs';
import { Secretos } from './secretos.mjs';
import { leerEnv, carpetaDeConfig, escribirSeguro, gatewayDe } from './config.mjs';
import { NPX } from './version.mjs';
import { gatewayConocido } from './mas.mjs';
import { avance } from './confirmar.mjs';
import { texto as T, lenguaDe, paraLaPersona } from './textos.mjs';

/** What the Gateway answers when the ACCESS key (not the provider's) is not valid any more. */
export const CLAVE_DE_ACCESO_RECHAZADA = Object.freeze(['nonimo_unauthorized', 'nonimo_no_autorizado', 'wrong_key']);

export const USO = [
  'Usage:',
  `  ${NPX} conectar --gateway <https://<id>.gw.nonimo.ai or id> [--proyecto <folder>]`,
  `  ${NPX} conectar --terminar [--proyecto <folder>] [--quitar-clave <VARIABLE>]`,
  `  ${NPX} tool <tool name> ['{"argument":"value"}']   (any tool of the connector, e.g. import_custom_terms, install_extension, disconnect)`,
  'Options: --proveedor openai|anthropic|gemini|azure-openai|mistral  --variable <NAME>  --region eu|au  --asistente <name>  --idioma <es|en|de|…>  --esperar <seconds>  --json',
].join('\n');

/** The variables a provider key is usually in, by provider (the first one present in the project's .env or the environment wins). */
const VARIABLES = {
  openai: ['OPENAI_API_KEY'], anthropic: ['ANTHROPIC_API_KEY'], gemini: ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GENAI_API_KEY'],
  'azure-openai': ['AZURE_OPENAI_API_KEY', 'AZURE_OPENAI_KEY'], mistral: ['MISTRAL_API_KEY'],
};
const OPCIONES = { gateway: 'gateway', proyecto: 'proyecto', project: 'proyecto', proveedor: 'proveedor', provider: 'proveedor', variable: 'variable', region: 'region',
  asistente: 'asistente', assistant: 'asistente', idioma: 'idioma', language: 'idioma', esperar: 'esperar', wait: 'esperar', 'quitar-clave': 'quitar', 'remove-key': 'quitar' };
const BANDERAS = { terminar: 'terminar', finish: 'terminar', json: 'json', help: 'ayuda', ayuda: 'ayuda' };

/** argv after the subcommand → options, or `{error}`. `--x value` and `--x=value`. */
export function leerOpciones(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i += 1) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(String(argv[i]));
    if (!m) { if (!o.gateway && i === 0) { o.gateway = String(argv[i]); continue; } return { error: `unexpected_argument: ${String(argv[i]).slice(0, 40)}` }; }
    if (BANDERAS[m[1]]) { o[BANDERAS[m[1]]] = true; continue; }
    const k = OPCIONES[m[1]];
    if (!k) return { error: `unknown_option: --${m[1].slice(0, 30)}` };
    const v = m[2] ?? argv[++i];
    if (v === undefined || String(v).startsWith('--')) return { error: `missing_value: --${m[1]}` };
    o[k] = String(v).slice(0, 400);
  }
  if (o.esperar !== undefined && !/^\d{1,4}$/.test(o.esperar)) return { error: 'esperar_must_be_seconds' };
  return o;
}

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
/** (0.2.5, contract ORQ-53) In all, how long `conectar` waits for the provider key to be saved in the panel (over several runs). */
export const MINUTOS_ESPERANDO_LA_CLAVE = 30;
/** After the 30 minutes, how long the «stopped waiting» mark is kept (no panel opened again, no notice sent again) before a new wait. */
const HORAS_DE_LA_MARCA_DEL_TOPE = 24;
/** How long ONE run waits before handing back (under the time many assistants give a shell command), unless --esperar says otherwise. */
const SEGUNDOS_POR_VUELTA = 50;
/** Seconds between two looks at the Gateway while waiting for the key. */
const SEGUNDOS_ENTRE_MIRADAS = 4;

const nombreDe = (p) => PAGINAS_DE_CLAVES[p]?.[0] ?? p;
/** One line of the list of provider pages (a name and a link: nothing to translate). */
const lineaDeProveedor = (p) => `  • ${PAGINAS_DE_CLAVES[p][0]}: ${PAGINAS_DE_CLAVES[p][1]}`;
/** A folder with no app code at all (only dotfiles, .env, the Nonimo deploy folder…): nothing to change in it (B-10). */
function carpetaSinCodigo(dir) {
  try { return fs.readdirSync(dir).filter((x) => !x.startsWith('.') && !['node_modules', 'nonimo-deploy'].includes(x)).length === 0; } catch { return false; }
}
/** '0.1.13' ≥ '0.1.13' */
const versionAlMenos = (v, min) => { const a = String(v ?? '').split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; } return true; };

// The wait for the provider key, kept between runs (0600, the user's private config): when it started and whether the panel was opened.
const fEspera = (env) => path.join(carpetaDeConfig(env), 'provider-key-wait.json');
function leerEsperas(env) { try { const j = JSON.parse(fs.readFileSync(fEspera(env), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function guardarEsperas(env, o) { try { fs.mkdirSync(carpetaDeConfig(env), { recursive: true, mode: 0o700 }); escribirSeguro(fEspera(env), JSON.stringify(o) + '\n', 0o600); } catch { /* the next run starts the wait again */ } }

/**
 * Run the subcommand. `escribir(line)` prints one line. Returns the exit code. Pure apart from the tools it calls (tested with a fake
 * Worker and a fake Gateway). (0.2.5, B-09) What the PERSON reads goes through the catalogue (`decir(P(…))`, in `--idioma` or the
 * system's language); what only the assistant reads stays in English (`alAsistente(…)`). test/textos-025.test.mjs keeps it that way.
 */
export async function conectar(argv, { env, cwd, escribir = (l) => process.stdout.write(l + '\n') }) {
  const o = leerOpciones(argv);
  const decir = (l) => { if (!o.json) escribir(l); };
  const alAsistente = decir;
  const fin = (codigo, resultado) => { if (o.json) escribir(JSON.stringify(resultado)); return codigo; };
  if (o.error) { escribir(o.error); escribir(USO); return 1; }
  if (o.ayuda) { escribir(USO); return 0; }
  const dir = path.resolve(cwd, o.proyecto ?? env.NONIMO_PROJECT_DIR ?? '.');
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { alAsistente(`Project folder not found: ${path.basename(dir)}`); return fin(1, { ok: false, error: 'project_folder_not_found' }); }
  const asistente = o.asistente ?? (env.CLAUDECODE === '1' ? 'claude-code' : null);
  // (0.2.5, revisión) ONE deadline for this whole run, from now: the confirmation wait (link_account) and the key wait share it.
  const plazo = Date.now() + 1000 * (o.esperar !== undefined ? Number(o.esperar) : SEGUNDOS_POR_VUELTA);
  const ctx = { env, cwd: dir, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null, elicitacion: false, nombreDelCliente: asistente, idioma: o.idioma ?? null, plazo };
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const llamar = async (nombre, args) => {
    const r = await ejecutar(nombre, Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined && v !== null)), ctx);
    try { return JSON.parse(r.content[0].text); } catch { return { ok: false, error: 'internal_error' }; }
  };
  const fallo = (paso, r) => { alAsistente(`✗ ${paso}: ${r.error ?? r.status ?? 'error'}${r.hint ? ` — ${r.hint}` : ''}`); return fin(1, { ok: false, step: paso, result: r }); };
  const idiomaParaTerminar = o.idioma ? `--idioma ${o.idioma}` : '--idioma <the person\'s language>';

  // Which provider, and the NAME of the variable that holds its key (never the key).
  const enProyecto = leerEnv(path.join(dir, '.env'));
  const tiene = (v) => Boolean(env[v] || enProyecto[v]);
  const escaneo = await llamar('connect_project', {});
  const hallados = Array.isArray(escaneo.providers_found) ? escaneo.providers_found : [];
  let prov = o.proveedor ?? null;
  let variable = o.variable ?? null;
  if (prov && !VARIABLES[prov]) { alAsistente(`Unknown provider: ${prov}`); return fin(1, { ok: false, error: 'bad_provider' }); }
  if (!prov) for (const p of [...hallados, ...Object.keys(VARIABLES)]) { const v = (VARIABLES[p] ?? []).find(tiene); if (v) { prov = p; variable ??= v; break; } }
  if (prov && !variable) variable = (VARIABLES[prov] ?? []).find(tiene) ?? null;
  const provElegido = Boolean(o.proveedor) || hallados.length > 0 || Boolean(variable);
  // (0.2.5, revisión) An empty folder names no provider: never `openai` blindly. The Gateway says which one it already has (below);
  // with none, the guided wait is for whichever key the person saves.
  prov ??= hallados[0] ?? null;
  const delGateway = (s) => { const en = s?.provider_key_in_gateway ?? {}; return Object.keys(en).find((x) => en[x] === true && PAGINAS_DE_CLAVES[x]) ?? null; };
  const ficheros = [...new Set((escaneo.hits ?? []).map((x) => x.file).filter((f) => typeof f === 'string' && !/(^|\/)\.env[^/]*$/.test(f)))];
  const claveEnElProyecto = () => Boolean(variable && tiene(variable));

  if (o.terminar) {
    if (!prov) prov = delGateway(await llamar('status', {}));
    const r = await llamar('finish_connection', { provider: prov ?? undefined, remove_provider_key_from_env: o.quitar, language: o.idioma });
    if (!r.ok) return fallo('finish_connection', r);
    // (ORQ-52) THE closing message, exactly as finish_connection gives it: the assistant shows it to the person as it is.
    alAsistente('Show the person this message exactly as it is, then wait for their answer:');
    decir('');
    decir(r.message_for_the_person);
    return fin(0, { ok: true, step: 'finished', result: r });
  }

  // 1 · Link + keys, unless this project already has them. (POSPAGO 2a) Also when the Gateway REJECTS the access key this project has (keys
  // rotated): the same single confirmation on the Nonimo page, then the Gateway keys again (the NONIMO_ lines, never the provider key).
  // (0.2.5, B-01) The provider is ALWAYS named when linking, so the Nonimo page knows which key the person will need.
  let enEsteFlujo = false;   // this run linked or waited: it may tell the Nonimo page how it goes (never step back a finished page)
  const enlazarYClaves = async (conProv) => {
    enEsteFlujo = true;
    const enlazar = { gateway: o.gateway, provider: prov ?? undefined, ...(conProv.variable ? { variable: conProv.variable } : {}), files: ficheros.slice(0, 4).map((f) => path.basename(f)).join(',') || undefined, region: o.region };
    let l;
    for (;;) {
      l = await llamar('link_account', enlazar);   // eslint-disable-line no-await-in-loop
      if (l.status !== 'confirm_on_the_nonimo_page') break;
      // (ORQ-52) A NEW code goes to the person at once (the assistant can only show it once this command ends); the next run waits.
      if (!l.waiting) {
        alAsistente(`Code: ${l.code_to_show_the_person}`);
        alAsistente(`Tell the person (already in their language): ${l.tell_the_person}`);
        alAsistente('Then run this same command again right away: it waits for the confirmation. Do not ask the person to tell you when they have confirmed.');
        return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: l.code_to_show_the_person, tell_the_person: l.tell_the_person, page_opened: l.page_opened === true, expires_in_minutes: l.expires_in_minutes });
      }
      if (Date.now() >= plazo) {
        alAsistente(`Still waiting for the person to confirm code ${l.code_to_show_the_person} on the Nonimo page. Run this same command again right away.`);
        return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: l.code_to_show_the_person, tell_the_person: l.tell_the_person, expires_in_minutes: l.expires_in_minutes });
      }
    }
    if (!l.linked) return fallo('link_account', l);
    decir(P('c_enlazado', { gw: l.gateway }));
    let k = await llamar('install_keys', conProv);
    // (0.2.5, segunda revisión) The project's provider is not in this Gateway: the Gateway keys still go in, then a clear way on.
    const sinEseProveedor = !k.ok && k.error === 'provider_not_served_by_this_gateway';
    if (sinEseProveedor) k = await llamar('install_keys', {});
    if (!k.ok) return fallo('install_keys', k);
    decir(P('c_claves'));
    if (k.app_key?.name) decir(P('c_app', { nombre: k.app_key.name }));
    if (k.app_key?.rotated && k.tell_the_person) decir(k.tell_the_person);   // when this project's previous key stops working
    if (k.provider_key?.sent) decir(P('c_prov_movida', { prov: nombreDe(prov), variable }));
    else if (conProv.provider && !sinEseProveedor) decir(P('c_prov_no_movida', { prov: nombreDe(prov), error: k.provider_key?.error ?? '-' }));
    if (sinEseProveedor) return noServido();
    return null;
  };
  const s0 = await llamar('status', {});
  const yaEsta = s0.ok && s0.gateway && s0.local?.access_key_set && s0.local?.panel_key_saved;
  if (!yaEsta) {
    if (!o.gateway && !s0.gateway && !gatewayConocido(env, dir)) { alAsistente('Which Gateway? Ask the person for its address (https://<id>.gw.nonimo.ai, in their Nonimo email) and pass it with --gateway.'); return fin(1, { ok: false, error: 'gateway_needed' }); }
    const fin1 = await enlazarYClaves(claveEnElProyecto() ? { provider: prov, variable } : {});
    if (fin1 !== null) return fin1;
  } else {
    if (!prov) prov = delGateway(s0);
    decir(P('c_ya_usa', { gw: s0.gateway }));
    // Keys rotated since? A test now tells: the Gateway rejecting THIS access key → fetch the current ones (one confirmation).
    // (0.2.5) Not while the person still has to save the provider key (the test would only tell the page «key missing» again).
    const esperandoLaClave = !prov || (s0.provider_key_in_gateway?.[prov] === false && !claveEnElProyecto());
    if (!esperandoLaClave) {
      const t0 = await llamar('test', { provider: prov });
      if (!t0.ok && CLAVE_DE_ACCESO_RECHAZADA.includes(t0.reason)) {
        decir(P('c_rotadas'));
        const fin1 = await enlazarYClaves({});
        if (fin1 !== null) return fin1;
      }
    }
  }

  // 2 · The provider key in the Gateway (when it was not part of the step above).
  const s1 = await llamar('status', {});
  if (!prov) prov = delGateway(s1);
  const gw1 = s1.gateway ? gatewayDe(String(s1.gateway), env) : null;
  if (prov && s1.provider_key_in_gateway && !Object.hasOwn(s1.provider_key_in_gateway, prov)) return noServido();
  const claveEspera = `${gw1?.id ?? 'gw'}|${dir}`;
  // The person saved the key between two runs of the wait: the same as finding it while waiting (the Nonimo page goes on with us).
  if (prov && s1.provider_key_in_gateway?.[prov] === true && leerEsperas(env)[claveEspera]) {
    const e = leerEsperas(env); delete e[claveEspera]; guardarEsperas(env, e);
    enEsteFlujo = true;
    decir(P('c_prov_lista', { prov: nombreDe(prov) }));
    if (gw1) await avance(ctx, gw1, { hechos: 1, clavePuesta: true });   // status said the key IS in the Gateway
  }
  if (s1.provider_key_in_gateway && (prov ? s1.provider_key_in_gateway[prov] === false : true)) {
    if (prov && claveEnElProyecto()) {
      const p = await llamar('set_provider_key', { provider: prov, variable });
      if (p.status === 'confirm_on_the_nonimo_page') { alAsistente(`Code: ${p.code_to_show_the_person}`); alAsistente(`Tell the person (already in their language): ${p.tell_the_person}`); alAsistente('Then run this same command again right away: it waits for the confirmation.'); return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: p.code_to_show_the_person, tell_the_person: p.tell_the_person }); }
      if (!p.ok) return fallo('set_provider_key', p);
      decir(P('c_prov_movida', { prov: nombreDe(prov), variable }));
    } else {
      // (0.2.5, B-01, Joaquín 10-dic) No key in the project: never «edit .env». The panel opens already signed in, the Nonimo page says
      // «your turn», the person gets the 5 links, and this waits on its own (several runs, 30 minutes in all) until the key is in the Gateway.
      enEsteFlujo = true;
      const e = await esperarLaClave();
      if (e !== null) return e;
    }
  }

  // 3 · Test through the Gateway BEFORE anything in the app changes.
  const t = await llamar('test', { provider: prov });
  if (!t.ok) { alAsistente('Do NOT change the app: the Gateway test did not pass.'); return fallo('test', t); }
  decir(P('c_prueba_ok', { tapados: t.covered_on_the_way_out ?? 0, devueltos: t.returned_in_the_answer ?? 0 }));
  // (0.2.5) The Nonimo page shows step 2 done (a real test that covered data) only in the flow it is following.
  if (enEsteFlujo && gw1 && (t.covered_on_the_way_out ?? 0) >= 1) await avance(ctx, gw1, { hechos: 2, tapados: Math.min(99, t.covered_on_the_way_out) });

  // 4 · Only now: what to change in the app (the assistant edits it, showing the diff), then --terminar. (0.2.5, B-10) A folder with no
  //     app code: nothing to change; straight to --terminar.
  const terminar = `${NPX} conectar --terminar ${idiomaParaTerminar}${o.proyecto ? ` --proyecto ${o.proyecto}` : ''}`;
  if (!ficheros.length && carpetaSinCodigo(dir)) {
    decir(P('c_sin_codigo'));
    alAsistente(`No app code in this folder: do not create or change any file. Run now: ${terminar}`);
    alAsistente('Never delete Nonimo\'s configuration.');
    return fin(0, { ok: true, step: 'tested', provider: prov, variable, files_to_change: [], no_app_code: true, next: terminar });
  }
  const c = await llamar('connect_project', { provider: prov });
  const cambio = c.change?.by_provider?.[prov] ?? null;
  alAsistente(`Now change the app (only the base URL and the key, read from NONIMO_GATEWAY_URL and NONIMO_GATEWAY_KEY in .env): ${ficheros.slice(0, 8).join(', ') || 'where it creates its AI client'}. The person already confirmed this on the Nonimo page: do not ask again; show them what you changed.`);
  if (cambio?.base_url) alAsistente(`Base URL: ${prov === 'anthropic' ? '${NONIMO_GATEWAY_URL}' : '${NONIMO_GATEWAY_URL}/v1'}${cambio.note ? ` — ${cambio.note}` : ''}`);
  alAsistente(`Then: ${terminar}${variable ? ` (add --quitar-clave ${variable} only if the person wants the key out of .env)` : ''}`);
  alAsistente('Never delete Nonimo\'s configuration.');
  return fin(0, { ok: true, step: 'tested', provider: prov, variable, files_to_change: ficheros, change: cambio });

  /** (0.2.5, segunda revisión) The project's provider is not in this Gateway yet: say which, and the two ways to add it. Exit 4. */
  function noServido() {
    alAsistente('Show the person the message below exactly as it is.');
    decir(paraLaPersona(ctx, 'c_prov_no_servido', { prov: nombreDe(prov) }));
    if (prov !== 'anthropic') alAsistente(`If the person asks you to add it: ${NPX} tool gateway_action '{"action":"add_provider","provider":"${prov}"}' (the person sees the final list and confirms it once from the email Nonimo sends the account holder; the other providers stay). Once it is added, run this same command again.`);
    else alAsistente('Claude is added on the person\'s Gateway page (AI providers). Once it is added, run this same command again.');
    return fin(4, { ok: false, status: 'provider_not_in_this_gateway', provider: prov, add_with: prov !== 'anthropic' ? { tool: 'gateway_action', action: 'add_provider', provider: prov } : null, next: 'run this same command again once the provider is added' });
  }

  /**
   * → null when the provider key is in the Gateway (go on), or the exit code. (0.2.5, revisión) The FIRST time: the panel, the notice to the
   * Nonimo page and the guided message with the 5 links, then back at once (exit 2, like the code). Then each run looks for the key until
   * this run's deadline and hands back (exit 2) with a short reminder and the links again. After 30 minutes: exit 3 and a mark, so nothing
   * is opened or sent again; the next run (when the person says the key is saved) only looks once.
   */
  async function esperarLaClave() {
    const clave = claveEspera;
    const esperas = leerEsperas(env);
    const ahora = Date.now();
    const tope = (desde) => desde + MINUTOS_ESPERANDO_LA_CLAVE * 60000;
    let w = esperas[clave];
    if (w && !Number.isFinite(w.desde)) w = null;
    else if (w?.agotada && !(ahora - (Number(w.hasta) || 0) < HORAS_DE_LA_MARCA_DEL_TOPE * 3600000)) w = null;   // a day later: a new wait
    else if (w && !w.agotada && ahora - w.desde >= 2 * MINUTOS_ESPERANDO_LA_CLAVE * 60000) w = null;   // an old one left behind
    // With no provider named or found, the sentences speak of «your AI provider key» (the `_gen` texts) and any key saved counts.
    const Pk = (k) => P(prov ? k : `${k}_gen`, { prov: prov ? nombreDe(prov) : '' });
    const orden = prov ? [prov, ...Object.keys(PAGINAS_DE_CLAVES).filter((x) => x !== prov)] : Object.keys(PAGINAS_DE_CLAVES);
    const enlaces = () => { for (const p of orden) decir(lineaDeProveedor(p)); };
    const paginas = Object.fromEntries(orden.map((p) => [p, PAGINAS_DE_CLAVES[p][1]]));
    const mirar = async () => {
      const s = await llamar('status', {});
      const en = s.provider_key_in_gateway ?? {};
      if (prov && en[prov] === true) return prov;
      return provElegido ? null : delGateway(s);   // an empty folder: whichever provider the person chose in the panel is the one
    };
    const encontrada = async (p) => {
      prov = p;
      delete esperas[clave]; guardarEsperas(env, esperas);
      decir(P('c_prov_lista', { prov: nombreDe(p) }));
      if (gw1) await avance(ctx, gw1, { hechos: 1, clavePuesta: true });   // step 1 is now true: status says the key IS in the Gateway
      return null;
    };
    const agotada = () => {
      esperas[clave] = { ...w, agotada: true, hasta: Date.now() }; guardarEsperas(env, esperas);
      alAsistente('Show the person the message below exactly as it is. Do NOT run this command again on your own: run it again only when the person says the key is saved (it then checks once).');
      decir(Pk(w.agotada ? 'sk_tope_sigue' : 'sk_tope'));
      enlaces();
      return fin(3, { ok: false, status: 'provider_key_wait_timed_out', provider: prov, minutes_waited: MINUTOS_ESPERANDO_LA_CLAVE, key_pages: paginas,
        next: 'run this same command again only when the person says the key is saved' });
    };
    if (!w) {
      // First run without the key: the panel, the Nonimo page and the message for the person, ONCE; then back at once.
      const op = await llamar('open_panel', {});
      if (gw1) await avance(ctx, gw1, { hechos: 0, motivo: 'sin_clave', proveedor: prov, espera: true });   // the ONLY notice that says «I am waiting»
      alAsistente('Show the person the message below exactly as it is (it is already in their language). Never ask for the key in the chat and never edit .env for it.');
      decir(P(op.opened ? 'sk_abierto' : 'sk_no_abierto'));
      if (!op.opened && op.tell_the_person) decir(op.tell_the_person);
      decir('');
      decir(P('sk_crear'));
      enlaces();
      decir('');
      // (0.2.5, Antigravity) A Gateway older than 0.1.13 (or of unknown version) only saves its MAIN provider's key in step 1, and with
      // several outputs it shows no box at all: for any other provider, step 1 would put the key in the wrong slot. Update or «Use another provider».
      const pasoUnoNoSirve = Boolean(prov) && !versionAlMenos(s1.gateway_version, '0.1.13') && (s1.main_provider !== prov || Number(s1.openai_style_outputs) > 1);
      if (pasoUnoNoSirve) decir(paraLaPersona(ctx, 'sk_pegar_viejo', { prov: nombreDe(prov) }));
      else if (prov && s1.main_provider !== prov) decir(P('sk_pegar_elige', { opcion: OPCION_DEL_PANEL[prov] ?? nombreDe(prov) }));
      else decir(P('sk_pegar'));
      if (versionAlMenos(s1.gateway_version, '0.1.13')) decir(P('sk_varios'));
      decir(P('sk_sigo'));
      if (pasoUnoNoSirve) alAsistente(`This Gateway (${s1.gateway_version ?? 'version unknown'}) cannot take a ${prov} key in step 1. If the person asks you to update it: ${NPX} tool gateway_action '{"action":"update"}' (they confirm it once; the keys stay). Never tell them to paste the key in step 1.`);
      esperas[clave] = { desde: ahora, abierto: op.opened === true, prov }; guardarEsperas(env, esperas);
      alAsistente(`Then run this same command again right away: it waits for the key (up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes in all). Do not ask the person anything.`);
      return fin(2, { ok: false, status: 'waiting_for_the_provider_key', first_time: true, provider: prov, panel_opened: op.opened === true, key_pages: paginas, minutes_left: MINUTOS_ESPERANDO_LA_CLAVE });
    }
    if (w.agotada || ahora >= tope(w.desde)) {
      const p = await mirar();
      if (p) return encontrada(p);
      return agotada();
    }
    // A later run: look at the Gateway every few seconds until this run's deadline (shared with the confirmation wait).
    const paso = env.NODE_TEST_CONTEXT && Number(env.NONIMO_POLL_MS) > 0 ? Number(env.NONIMO_POLL_MS) : SEGUNDOS_ENTRE_MIRADAS * 1000;
    const hasta = Math.min(plazo, tope(w.desde));
    for (;;) {
      const p = await mirar();   // eslint-disable-line no-await-in-loop
      if (p) return encontrada(p);
      if (Date.now() + paso > hasta) break;
      await new Promise((ok) => setTimeout(ok, paso));   // eslint-disable-line no-await-in-loop
    }
    if (Date.now() >= tope(w.desde)) return agotada();
    decir(Pk('sk_espera'));
    enlaces();
    alAsistente(`Still waiting for the person to save the key in their panel. Run this same command again right away: it keeps waiting (up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes in all). If the person needs the links again, show the lines above. Do not ask the person anything and never ask for the key in the chat.`);
    return fin(2, { ok: false, status: 'waiting_for_the_provider_key', first_time: false, provider: prov, panel_opened: w.abierto === true, key_pages: paginas, minutes_left: Math.max(1, Math.ceil((tope(w.desde) - Date.now()) / 60000)) });
  }
}

/**
 * (ORQ-52, no restart) `nonimo-mcp tool <name> ['{json}']`: any tool of the connector from the terminal, with the same rules (keys never
 * printed, the same confirmations). For assistants that run it with their shell instead of loading the MCP server.
 */
export async function herramienta(argv, { env, cwd, escribir = (l) => process.stdout.write(l + '\n') }) {
  const [nombre, ...resto] = argv;
  if (!/^[a-z_]{2,40}$/.test(String(nombre ?? ''))) { escribir(USO); return 1; }
  const leido = argumentosDeLaTerminal(resto);
  if (leido.basura) { escribir('{"ok":false,"error":"arguments_must_be_json"}'); escribir(USO); return 1; }
  if (leido.ambiguo) { escribir(JSON.stringify({ ok: false, error: 'ambiguous_arguments', nothing_done: true, use_one_of: formasCorrectas(nombre, resto) }, null, 2)); return 1; }
  const args = leido.args;
  // The schema's closed lists, checked here too (the terminal read gives strings): a value outside them is an error, nothing done.
  const def = herramientas().find((d) => d.name === nombre);
  for (const [k, v] of Object.entries(args)) {
    const lista = def?.inputSchema.properties[k]?.enum;
    if (lista && !lista.includes(v)) { escribir(JSON.stringify({ ok: false, error: 'bad_argument_value', argument: k, allowed: lista }, null, 2)); return 1; }
  }
  const dir = path.resolve(cwd, env.NONIMO_PROJECT_DIR ?? '.');
  const ctx = { env, cwd: dir, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null, elicitacion: false, nombreDelCliente: env.CLAUDECODE === '1' ? 'claude-code' : null };
  const r = await ejecutar(nombre, args, ctx);
  escribir(r.content[0].text);
  return r.isError ? 1 : 0;
}

/**
 * (Windows: PowerShell + npx.cmd strip the inner double quotes; ORQ-52: the relaxed read NEVER guesses) The arguments of `tool <name> …`:
 *  1. strict JSON (an object);
 *  2. `{k:v,k2:v2}` only if EVERY fragment has exactly one `:`, every key matches ^[a-z_]+$ and no value has `:`, `{`, `}` or `"`
 *     (so a value with commas, e.g. several emails, is ambiguous here);
 *  3. `k=v` arguments, each with exactly one `=` (the value may carry commas); a repeated key is ambiguous.
 * → {args} · {ambiguo: true} · {basura: true}. Values of forms 2 and 3 are strings. Never eval.
 */
export function argumentosDeLaTerminal(resto) {
  if (!resto.length) return { args: {} };
  const CLAVE = /^[a-z_]+$/;
  if (resto.length === 1) {
    const t = String(resto[0]);
    try { const j = JSON.parse(t); return j && typeof j === 'object' && !Array.isArray(j) ? { args: j } : { basura: true }; } catch { /* the next forms */ }
    const m = /^\s*\{([\s\S]*)\}\s*$/.exec(t);
    if (m) {
      if (!m[1].trim()) return { args: {} };
      const pares = [];
      for (const trozo of m[1].split(',')) {
        const partes = trozo.split(':');
        if (partes.length !== 2) return { ambiguo: true };
        const k = partes[0].trim(); const v = partes[1].trim().replace(/^'(.*)'$/s, '$1');
        if (!CLAVE.test(k) || /[:{}"]/.test(v) || pares.some(([x]) => x === k)) return { ambiguo: true };
        pares.push([k, v]);
      }
      return { args: Object.fromEntries(pares) };
    }
    if (!t.includes('=')) return { basura: true };
  }
  const pares = [];
  for (const a of resto.map(String)) {
    if (a.split('=').length !== 2) return a.includes('=') ? { ambiguo: true } : { basura: true };
    const [k, v] = a.split('=');
    if (!CLAVE.test(k)) return { basura: true };
    if (pares.some(([x]) => x === k)) return { ambiguo: true };
    pares.push([k, v.replace(/^'(.*)'$/s, '$1')]);
  }
  return { args: Object.fromEntries(pares) };
}

/** The two forms that always work for this tool, with the keys the person gave (or the schema's own), for an ambiguous call. */
function formasCorrectas(nombre, resto) {
  const def = herramientas().find((d) => d.name === nombre);
  const dadas = [...new Set(resto.join(' ').match(/[a-z_]+(?=\s*[:=])/g) ?? [])].filter((k) => def && Object.hasOwn(def.inputSchema.properties, k));
  const claves = dadas.length ? dadas : (def?.inputSchema.required ?? Object.keys(def?.inputSchema.properties ?? {}).slice(0, 2));
  const crudo = resto.join(' ');
  const dado = (k) => new RegExp(`(?:^|[{,\\s])${k}\\s*[:=]\\s*'?([A-Za-z0-9_.@-]+)`).exec(crudo)?.[1];
  const lista = (k) => def?.inputSchema.properties[k]?.enum;
  const ej = (k) => (k === 'emails' ? 'a@x.com,b@y.com' : (lista(k) ? (lista(k).includes(dado(k)) ? dado(k) : lista(k)[0]) : '<value>'));
  return [`${NPX} tool ${nombre} ${claves.map((k) => `${k}=${ej(k)}`).join(' ')}`.trim(), `${NPX} tool ${nombre} '${JSON.stringify(Object.fromEntries(claves.map((k) => [k, ej(k)])))}'`];
}
