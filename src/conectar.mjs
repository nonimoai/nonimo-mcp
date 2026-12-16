// 0.2.3 · F08 / AG11-01 (ORQ-52, Joaquín insists) · Connect a project FROM THE TERMINAL, with no MCP server loaded:
//
//   npx -y @nonimo/mcp@0.2.12 conectar --gateway <https://<id>.gw.nonimo.ai | id> [--proyecto <folder>]
//   npx -y @nonimo/mcp@0.2.12 conectar --terminar [--proyecto <folder>] [--quitar-clave OPENAI_API_KEY]
//
// The assistant runs it with its own shell tool, so nothing has to be installed, restarted or pasted twice. It runs the SAME tools as
// the MCP server (herramientas.mjs · ejecutar), in the safe order: link_account (0.2.7: ONE click by the account holder on the «Tu Gateway»
// card, no code; an older Worker: a 6-letter code confirmed ONCE on the Nonimo page) → install_keys (the Gateway keys into the project's .env, the provider key into the Gateway) → test through the Gateway.
// It never changes the app's code: it prints what to change, and only after a passing test. `--terminar` = finish_connection once the
// app is changed. Keys are never printed (every result goes through Secretos.tapar, and only chosen fields are printed).
// Exit codes: 0 done · 2 waiting for the account holder to confirm on the Nonimo page (run the SAME command again; 0.2.7: the same sentence
// for the person in every run), or the Gateway still being created (0.2.7), or (0.2.5)
// for the person to save their provider key in the panel it opened (run it again right away) · 3 (0.2.5) it waited 30 minutes for that
// key and stopped: run it again ONLY when the person says the key is saved (it then checks once, without opening anything again); 0.2.7:
// also a no-code request that expired, or a Gateway not ready after 30 minutes · 4 (0.2.5)
// the project's provider is not in this Gateway yet: the person adds it (their page, or the assistant with gateway_action add_provider,
// confirmed only from the holder's one-time email link, then status until it is served), then run it again · 1 error.
// (0.2.5, revisión) ONE deadline per run, from the start (--esperar, 90 s by default since 0.2.7): the wait for the confirmation and the wait for the
// key share it, so a run never takes much longer than that (many assistants cut shell commands at about 2 minutes).
import fs from 'node:fs';
import path from 'node:path';
import { ejecutar, herramientas, leerClaveDeProveedor, motivoDelFallo, fraseDelFallo } from './herramientas.mjs';
import { Secretos } from './secretos.mjs';
import { leerEnv, carpetaDeConfig, escribirSeguro, gatewayDe } from './config.mjs';
import { NPX } from './version.mjs';
import { gatewayConocido } from './mas.mjs';
import { avance, tarjetaPideLaClave, asistenteDelEntorno, asistenteCanonico, lineaDeEspera } from './confirmar.mjs';
import { marcasDeLaCuenta } from './apoyo.mjs';
import { texto as T, lenguaDe, paraLaPersona, nombresDelMercado } from './textos.mjs';
import { PAGINAS_DE_CLAVES, OPCION_DEL_PANEL, MINUTOS_ESPERANDO_LA_CLAVE, nombreDe, lineaDeProveedor, versionAlMenos, guiaSinClave, guiaTarjeta } from './guia.mjs';

export { PAGINAS_DE_CLAVES, OPCION_DEL_PANEL, MINUTOS_ESPERANDO_LA_CLAVE };

/** (0.2.7) The 13-dic test: an assistant said «I opened a page for you» when nothing had been opened. Said in every run that opens nothing. */
const NO_ABRIO = 'No browser tab was opened. Do NOT say you opened any page.';

/** What the Gateway answers when the ACCESS key (not the provider's) is not valid any more. */
export const CLAVE_DE_ACCESO_RECHAZADA = Object.freeze(['nonimo_unauthorized', 'nonimo_no_autorizado', 'wrong_key']);

export const USO = [
  'Usage:',
  `  ${NPX} conectar --gateway <https://<id>.gw.nonimo.ai or id> [--proyecto <folder>]`,
  `  ${NPX} conectar --terminar [--proyecto <folder>] [--quitar-clave <VARIABLE>]`,
  `  ${NPX} probar --fichero <path>   (one text file through the Gateway: what leaves masked and what comes back)`,
  `  ${NPX} tool <tool name> ['{"argument":"value"}']   (any tool of the connector, e.g. import_custom_terms, install_extension, disconnect)`,
  'Options: --proveedor openai|anthropic|gemini|azure-openai|mistral  --variable <NAME>  --region eu|au|us  --asistente <name>  --idioma <es|en|de|…>  --esperar <seconds>  --json',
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

/** After the 30 minutes, how long the «stopped waiting» mark is kept (no panel opened again, no notice sent again) before a new wait. */
const HORAS_DE_LA_MARCA_DEL_TOPE = 24;
/** How long ONE run waits before handing back (under the time many assistants give a shell command), unless --esperar says otherwise. */
const SEGUNDOS_POR_VUELTA = 90;
/** Seconds between two looks at the Gateway while waiting for the key. */
const SEGUNDOS_ENTRE_MIRADAS = 4;
/** (0.2.7, ensayo) While a provider key the provider refused is being replaced: one Gateway test every this many seconds. */
const SEGUNDOS_ENTRE_PRUEBAS = 15;

/** A folder with no app code at all (only dotfiles, .env, the Nonimo deploy folder…): nothing to change in it (B-10). */
function carpetaSinCodigo(dir) {
  try { return fs.readdirSync(dir).filter((x) => !x.startsWith('.') && !['node_modules', 'nonimo-deploy'].includes(x)).length === 0; } catch { return false; }
}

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
  // (0.2.7, plan v2 H5) --asistente wins (the copied text may carry it); otherwise the variables the assistant's shell sets.
  const asistente = o.asistente ?? asistenteDelEntorno(env);
  // (0.2.5, revisión) ONE deadline for this whole run, from now: the confirmation wait (link_account) and the key wait share it.
  const inicio = Date.now();
  const plazo = inicio + 1000 * (o.esperar !== undefined ? Number(o.esperar) : SEGUNDOS_POR_VUELTA);
  const ctx = { env, cwd: dir, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null, elicitacion: false, nombreDelCliente: asistente, asistenteExplicito: o.asistente ?? null, idioma: o.idioma ?? null, plazo };
  const P = (clave, vars) => T(lenguaDe(ctx), clave, vars);
  const llamar = async (nombre, args) => {
    const r = await ejecutar(nombre, Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined && v !== null)), ctx);
    try { return JSON.parse(r.content[0].text); } catch { return { ok: false, error: 'internal_error' }; }
  };
  const fallo = (paso, r) => {
    alAsistente(`✗ ${paso}: ${r.error ?? r.status ?? 'error'}${r.hint ? ` — ${r.hint}` : ''}`);
    // (0.2.7) Never a bare code: when the tool has a sentence for the person (declined, limits…), it goes out with what to do next.
    if (r.tell_the_person) { alAsistente('Show the person this message exactly as it is (it is already in their language):'); decir(r.tell_the_person); }
    if (r.next) alAsistente(`Next: ${r.next}`);
    return fin(1, { ok: false, step: paso, result: r });
  };
  /** The LAST line of a run that waits: what the person has to do and where, in their language. Assistants show it as their status. */
  const ultimaLinea = (e) => {
    if (!e?.waiting_line) return;
    alAsistente('While you wait, your message, your status line and the description of the command you run (if your shell tool has one) are the next line, word for word (never only "waiting for confirmation"):');
    decir(e.waiting_line);
  };
  /** The card's button as the account holder sees it: their page's language when known (one click), else the person's. */
  const botonDeLaTarjeta = () => { const { mercado } = marcasDeLaCuenta(env, gw1); return (mercado ? nombresDelMercado({}, mercado) : nombresDelMercado(env, o.idioma)).boton; };
  const lineaDeLaTarjeta = () => ({ waiting_line: paraLaPersona(ctx, 'uk_linea', { boton: botonDeLaTarjeta() }) });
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
    alAsistente(`If the person asks about privacy (who sees their names, a breach, deletion, GDPR): ${NPX} tool privacy, and answer with what it says. To see what is masked in one of their files: ${NPX} probar --fichero <path>.`);
    alAsistente(`Show the person this message exactly as it is, then wait for their answer. If they answer yes to its question: ${NPX} tool import_custom_terms (ask them which folder holds their lists of clients, projects or products; pass it as path), then ${NPX} tool install_extension. A number = that option.`);
    decir('');
    decir(r.message_for_the_person);
    return fin(0, { ok: true, step: 'finished', result: r });
  }

  // 1 · Link + keys, unless this project already has them. (POSPAGO 2a) Also when the Gateway REJECTS the access key this project has (keys
  // rotated): the same single confirmation on the Nonimo page, then the Gateway keys again (the NONIMO_ lines, never the provider key).
  // (0.2.5, B-01) The provider is ALWAYS named when linking, so the Nonimo page knows which key the person will need.
  /** The guided message of src/guia.mjs, as it is (the only lines of it the person reads). */
  const decirLaGuia = (guia) => { decir(guia.lineas.join('\n')); };
  const pausa = () => new Promise((ok) => setTimeout(ok, env.NODE_TEST_CONTEXT ? 20 : 250));
  let enEsteFlujo = false;   // this run linked or waited: it may tell the Nonimo page how it goes (never step back a finished page)
  const enlazarYClaves = async (conProv) => {
    enEsteFlujo = true;
    const enlazar = { gateway: o.gateway, provider: prov ?? undefined, ...(conProv.variable ? { variable: conProv.variable } : {}), files: ficheros.slice(0, 4).map((f) => path.basename(f)).join(',') || undefined, region: o.region };
    let l;
    // The line that says where to click goes out BEFORE this run waits too: some assistants show only the last line printed so far.
    const pedido = (() => { try { return gatewayDe(/^[a-z0-9]{6,32}$/.test(String(o.gateway)) ? `https://${o.gateway}.gw.nonimo.ai` : String(o.gateway ?? s0.gateway ?? gatewayConocido(env, dir)?.base), env)?.id ?? null; } catch { return null; } })();
    const antes = pedido ? lineaDeEspera(ctx, pedido) : null;
    if (antes) decir(antes.waiting_line);
    for (;;) {
      l = await llamar('link_account', enlazar);   // eslint-disable-line no-await-in-loop
      // (0.2.7, decisión 27) No code: ONE click on the «Tu Gateway» card. The sentence for the person goes out in EVERY run (some
      // assistants clear what they showed before), and the assistant is told plainly that nothing was opened.
      if (l.status === 'confirm_on_the_nonimo_page' && l.no_code) {
        if (l.waiting && Date.now() < plazo && !l.error) { await pausa(); continue; }   // eslint-disable-line no-await-in-loop
        return esperaSinCodigo(l);
      }
      if (l.status === 'gateway_not_ready') {
        if (l.waiting && !l.stopped && Date.now() < plazo) { await pausa(); continue; }   // eslint-disable-line no-await-in-loop
        return gatewayNoListo(l);
      }
      if (l.status === 'request_expired') return caducadaSinCodigo(l);
      if (l.status === 'asking_again_soon') return dentroDeUnRato(l);   // (revisión I2) the Worker said «a bit later»: exit 2, quietly
      if (l.status === 'asking_again_later') return masTarde(l);   // (tercera revisión I-C) more than 5 minutes: exit 3, said with its minutes
      if (l.status === 'confirmation_failed' && l.no_code) return dentroDeUnRato(l);   // (revisión M-a) a new request next run: exit 2, quietly
      if (l.status !== 'confirm_on_the_nonimo_page') break;
      // (revisión B1) The code's way only with a real 6-letter code: anything else is an error, never «Code: undefined».
      if (l.no_code || !/^[A-Z]{6}$/.test(String(l.code_to_show_the_person ?? ''))) return fallo('link_account', l);
      // (ORQ-52) A NEW code goes to the person at once (the assistant can only show it once this command ends); the next run waits.
      if (!l.waiting) {
        alAsistente(`Code: ${l.code_to_show_the_person}`);
        alAsistente(`Tell the person (already in their language): ${l.tell_the_person}`);
        if (!l.page_opened) alAsistente(NO_ABRIO);
        alAsistente('Then run this same command again right away: it waits for the confirmation. Do not ask the person to tell you when they have confirmed.');
        ultimaLinea(l);
        return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: l.code_to_show_the_person, tell_the_person: l.tell_the_person, page_opened: l.page_opened === true, expires_in_minutes: l.expires_in_minutes });
      }
      if (Date.now() >= plazo) {
        alAsistente(`Still waiting for the person to confirm code ${l.code_to_show_the_person} on the Nonimo page. Run this same command again right away.`);
        alAsistente(NO_ABRIO);
        ultimaLinea(l);
        return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: l.code_to_show_the_person, tell_the_person: l.tell_the_person, expires_in_minutes: l.expires_in_minutes });
      }
    }
    if (!l.linked) return fallo('link_account', l);
    decir(P('c_enlazado', { gw: l.gateway }));
    let k = await llamar('install_keys', conProv);
    // (tercera revisión M-b) install_keys may ask the Nonimo page too: its 429 waits are the same as everywhere else.
    if (k.status === 'asking_again_soon') return dentroDeUnRato(k);
    if (k.status === 'asking_again_later') return masTarde(k);
    // (0.2.5, segunda revisión) The project's provider is not in this Gateway: the Gateway keys still go in, then a clear way on.
    const sinEseProveedor = !k.ok && k.error === 'provider_not_served_by_this_gateway';
    if (sinEseProveedor) k = await llamar('install_keys', {});
    if (!k.ok && k.error === 'keys_already_shown_once') return clavesYaEntregadas(k);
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
      if (p.status === 'asking_again_soon') return dentroDeUnRato(p);   // the code's way: 429 `despacio` with `intervalo`, a quiet wait
      if (p.status === 'asking_again_later') return masTarde(p);
      if (esConCodigo(p)) return esperaConCodigo(p);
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
  //     (0.2.7, ensayo) A failed test is never a bare code: the person reads why and what to do, the app is not touched, and a key the
  //     provider refuses is waited for (the card or the dashboard) like a missing one.
  const claveMala = `${claveEspera}|mala`;
  let t = await llamar('test', { provider: prov });
  if (!t.ok) {
    const x = await laPruebaNoPaso(t);
    if (x.salir !== undefined) return x.salir;
    t = x.t;
  } else if (leerEsperas(env)[claveMala]) {
    const e = leerEsperas(env); delete e[claveMala]; guardarEsperas(env, e);
    decir(P('cm_ok', { prov: nombreDe(prov) }));
  }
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

  /** (0.2.7, ensayo) install_keys answered `keys_already_shown_once` (another computer, or a new setup on this Gateway): the real way on. */
  function clavesYaEntregadas(k) {
    alAsistente('Show the person the message below exactly as it is (it is already in their language). Never delete anything, here or where it was already connected.');
    decir(k.tell_the_person);
    alAsistente(`If the person has the keys file (.txt) from back then: ${NPX} tool save_keys '{"keys_file":"<its path>"}', then run this same command again.`);
    alAsistente('Otherwise do NOT run this command again on your own: run it again only when the person says new keys were generated on their Gateway page.');
    return fin(3, { ok: false, status: 'keys_already_shown_once', tell_the_person: k.tell_the_person,
      next: 'save_keys with the keys file, or run this same command again once new keys were generated' });
  }

  /**
   * (0.2.7, ensayo) The test through the Gateway did not pass. → {salir: exit code} or {t: the test that passed in the end}.
   * A key the provider refuses (or none): the card asks for another one (the test tool already told the Nonimo page, `avance` with the
   * reason), or the dashboard as plan B; this run hands back (exit 2) and the next ones test every 15 seconds, 30 minutes in all.
   * Anything else: one plain sentence, nothing retried on its own.
   */
  async function laPruebaNoPaso(t1) {
    if (t1.error === 'provider_not_served_by_this_gateway') return { salir: noServido() };
    // (quinta revisión B-5) The key is saved and still on its way into the Gateway (the test waited up to this run's deadline): not an
    // error, «I keep waiting». Exit 2 and run it again in silence.
    if (t1.error === 'still_applying_the_provider_key') {
      alAsistente('Do NOT change the app yet. Show the person the message below exactly as it is (it is already in their language).');
      decir(P('cm_aplicando', { prov: nombreDe(prov) }));
      alAsistente(`${NO_ABRIO} Then run this same command again right away: it tests again by itself. Do not ask the person anything.`);
      return { salir: fin(2, { ok: false, step: 'test', status: 'still_applying_the_provider_key', provider: prov, app_changed: false }) };
    }
    const motivo = motivoDelFallo(t1.reason);
    if (['clave_mal', 'sin_clave'].includes(motivo)) return esperarUnaClaveBuena(t1, motivo);
    alAsistente('Do NOT change the app: the Gateway test did not pass.');
    alAsistente(`(${t1.error ?? 'error'}${t1.reason ? `, ${t1.reason}` : ''}${t1.hint ? ` — ${t1.hint}` : ''})`);
    const clave = fraseDelFallo(t1);
    alAsistente('Show the person the message below exactly as it is (it is already in their language). Do NOT run this command again on your own: run it again only when the person asks.');
    decir(paraLaPersona(ctx, clave, { prov: nombreDe(prov) }));
    return { salir: fin(clave === 'cf_otro' ? 1 : 3, { ok: false, step: 'test', status: 'test_did_not_pass', reason: motivo, result: t1, next: 'run this same command again only when the person asks' }) };
  }

  /** A step that the person confirms with the 6-letter code: the code goes out, exit 2, and the next run waits for it. */
  function esConCodigo(p) { return p.status === 'confirm_on_the_nonimo_page' && /^[A-Z]{6}$/.test(String(p.code_to_show_the_person ?? '')); }
  function esperaConCodigo(p) {
    alAsistente(`Code: ${p.code_to_show_the_person}`);
    alAsistente(`Tell the person (already in their language): ${p.tell_the_person}`);
    alAsistente('Then run this same command again right away: it waits for the confirmation.');
    ultimaLinea(p);
    return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: p.code_to_show_the_person, tell_the_person: p.tell_the_person });
  }

  /** The fingerprint of the provider key that is in the project now (null: none, or it does not look like one). */
  function claveDelProyecto() { return claveEnElProyecto() ? leerClaveDeProveedor(ctx, { provider: prov, variable }).huella ?? null : null; }

  async function esperarUnaClaveBuena(t1, motivo) {
    const esperas = leerEsperas(env);
    // The person put the key right in the project instead of in the card: that one goes in (it replaces the one refused, so it asks for its own yes).
    const laDeAhora = claveDelProyecto(), laQueFallo = esperas[claveMala]?.huella;
    if (laDeAhora && laQueFallo && laDeAhora !== laQueFallo) {
      const p = await llamar('change_provider_key', { provider: prov, variable });
      if (p.status === 'asking_again_soon') return { salir: dentroDeUnRato(p) };
      if (p.status === 'asking_again_later') return { salir: masTarde(p) };
      if (esConCodigo(p)) return { salir: esperaConCodigo(p) };
      if (p.ok || p.status === 'declined_by_person') {   // in, or a no: not asked again for this key
        if (p.ok) delete esperas[claveMala]; else esperas[claveMala].huella = laDeAhora;
        guardarEsperas(env, esperas);
      }
      if (!p.ok) return { salir: fallo('change_provider_key', p) };
      decir(P('c_prov_movida', { prov: nombreDe(prov), variable }));
      const t2 = await llamar('test', { provider: prov });
      return t2.ok ? { t: t2 } : laPruebaNoPaso(t2);
    }
    const ahora = Date.now();
    const tope = (desde) => desde + MINUTOS_ESPERANDO_LA_CLAVE * 60000;
    let w = esperas[claveMala];
    if (w && !Number.isFinite(w.desde)) w = null;
    else if (w?.agotada && !(ahora - (Number(w.hasta) || 0) < HORAS_DE_LA_MARCA_DEL_TOPE * 3600000)) w = null;
    else if (w && !w.agotada && ahora - w.desde >= 2 * MINUTOS_ESPERANDO_LA_CLAVE * 60000) w = null;
    const enlace = PAGINAS_DE_CLAVES[prov]?.[1] ?? '';
    const por = w?.por ?? (motivo === 'sin_clave' ? 'cm_falta' : (claveEnElProyecto() ? 'cm_proyecto' : 'cm_gateway'));
    const tarjeta = w ? w.tarjeta === true : Boolean(gw1 && tarjetaPideLaClave(env, gw1.id));
    const quedan = (desde) => Math.max(1, Math.ceil((tope(desde) - Date.now()) / 60000));
    const decirQue = (panel) => {
      alAsistente('Do NOT change the app: the provider did not accept the key. Show the person the message below exactly as it is (it is already in their language), now even if you already showed it. Never ask for the key in the chat and never edit .env for it.');
      if (panel?.opened) decir(P('sk_abierto'));
      else if (panel?.tell_the_person) decir(panel.tell_the_person);
      const que = tarjeta ? P('cm_tarjeta', { boton: botonDeLaTarjeta(), enlace }) : P('cm_panel', { prov: nombreDe(prov), enlace });
      decir(P(por, { prov: nombreDe(prov) }) + ' ' + que);
      alAsistente(panel?.opened ? 'Only the dashboard was opened (already signed in): do not say you opened anything else.' : NO_ABRIO);
      if (tarjeta) alAsistente(`Only if the person prefers their dashboard: ${NPX} tool open_panel (it opens it already signed in; say it is open only if it answers opened).`);
      alAsistente(`Then run this same command again right away: it tests the key by itself (up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes in all) and goes on alone. Do not ask the person anything and do not ask them to tell you when it is saved.`);
    };
    const salirEsperando = (primera, desde, panel) => {
      decirQue(panel);
      ultimaLinea(tarjeta ? lineaDeLaTarjeta() : { waiting_line: paraLaPersona(ctx, 'sk_espera', { prov: nombreDe(prov) }) });
      return { salir: fin(2, { ok: false, status: 'waiting_for_a_working_provider_key', first_time: primera, provider: prov, reason: motivo, app_changed: false,
        in_the_nonimo_card: tarjeta, panel_opened: panel?.opened === true, key_page: enlace, minutes_left: primera ? MINUTOS_ESPERANDO_LA_CLAVE : quedan(desde) }) };
    };
    const agotada = (x) => {
      esperas[claveMala] = { ...x, agotada: true, hasta: Date.now() }; guardarEsperas(env, esperas);
      alAsistente('Do NOT change the app. Show the person the message below exactly as it is. Do NOT run this command again on your own: run it again only when the person says a working key is saved (it then tests once).');
      decir(P('cm_tope', { prov: nombreDe(prov) }));
      return { salir: fin(3, { ok: false, status: 'working_provider_key_wait_timed_out', provider: prov, reason: motivo, app_changed: false, minutes_waited: MINUTOS_ESPERANDO_LA_CLAVE,
        key_page: enlace, next: 'run this same command again only when the person says a working key is saved' }) };
    };
    if (!w) {
      // First time: the dashboard only as plan B (never after a click on the card); the Nonimo page already knows (the test told it).
      const op = tarjeta ? null : await llamar('open_panel', {});
      esperas[claveMala] = { desde: ahora, tarjeta, por, prov, ...(laDeAhora ? { huella: laDeAhora } : {}) }; guardarEsperas(env, esperas);
      return salirEsperando(true, ahora, op);
    }
    if (w.agotada || ahora >= tope(w.desde)) return agotada(w);   // this run's test (above) did not pass either
    // A later run: test again every ~15 seconds, never past this run's deadline or the 30 minutes.
    const paso = env.NODE_TEST_CONTEXT && Number(env.NONIMO_POLL_MS) > 0 ? Number(env.NONIMO_POLL_MS) : SEGUNDOS_ENTRE_PRUEBAS * 1000;
    const hasta = Math.min(plazo, tope(w.desde));
    while (Date.now() + paso <= hasta) {
      await new Promise((ok) => setTimeout(ok, paso));   // eslint-disable-line no-await-in-loop
      const t2 = await llamar('test', { provider: prov });   // eslint-disable-line no-await-in-loop
      if (t2.ok) {
        delete esperas[claveMala]; guardarEsperas(env, esperas);
        decir(P('cm_ok', { prov: nombreDe(prov) }));
        return { t: t2 };
      }
      if (!['clave_mal', 'sin_clave'].includes(motivoDelFallo(t2.reason))) return laPruebaNoPaso(t2);   // something else now: said once
    }
    if (Date.now() >= tope(w.desde)) return agotada(w);
    return salirEsperando(false, w.desde, null);
  }

  /** (0.2.7) Waiting for the ONE click on the «Tu Gateway» card (no code). Exit 2: the assistant shows the sentence and runs it again. */
  function esperaSinCodigo(l) {
    alAsistente('Tell the person, exactly as it is (already in their language), now even if you already told them before:');
    decir(l.tell_the_person);
    alAsistente(NO_ABRIO);
    const s = Math.round((plazo - inicio) / 1000);
    alAsistente(`Run exactly the same command again right away${s > 0 ? ` (each run waits up to ${s} ${s === 1 ? 'second' : 'seconds'} by itself)` : ''}, until the person clicks. Do not ask the person anything and do not ask them to tell you when they have clicked.`);
    // (revisión M1) Only Claude Code is known to let one shell command run for 10 minutes; any other assistant runs it as it is.
    if (!l.waiting && !(Number(o.esperar) >= 540) && asistenteCanonico(asistente ?? '') === 'claude-code') alAsistente('If your shell tool lets one command run for up to 10 minutes, run it with --esperar 540 to wait in fewer runs; otherwise run it exactly as it is.');
    ultimaLinea(l);
    return fin(2, { ok: false, status: 'waiting_for_the_click_on_the_nonimo_page', no_code: true, tell_the_person: l.tell_the_person, waiting_line: l.waiting_line, page_opened: false,
      backup_email_sent: l.backup_email_sent === true, expires_in_minutes: l.expires_in_minutes, next: 'run this same command again right away' });
  }
  /** (0.2.7) The Gateway is still being created: exit 2 while it is worth waiting, exit 3 after 30 minutes («tell me when the email comes»). */
  function gatewayNoListo(l) {
    alAsistente('Tell the person, exactly as it is (already in their language):');
    decir(l.tell_the_person);
    alAsistente(NO_ABRIO);
    if (l.stopped) {
      alAsistente('Do NOT run this command again on your own: run it again only when the person says the Nonimo email saying the Gateway is ready arrived.');
      return fin(3, { ok: false, status: 'gateway_not_ready', stopped: true, tell_the_person: l.tell_the_person, next: 'run this same command again when the person says the email arrived' });
    }
    alAsistente('Run exactly the same command again right away: it waits for the Gateway by itself. Do not ask the person anything.');
    return fin(2, { ok: false, status: 'gateway_not_ready', tell_the_person: l.tell_the_person, next: 'run this same command again right away' });
  }
  /** (revisión I2, M-a) The Worker asked to wait a little before a new request (`despacio` with `intervalo`), or this request could not be
   *  checked and the next run asks a new one: exit 2, run it again in silence. */
  function dentroDeUnRato(l) {
    alAsistente('Tell the person, exactly as it is (already in their language):');
    decir(l.tell_the_person);
    alAsistente(NO_ABRIO);
    alAsistente('Run exactly the same command again right away: it asks Nonimo again by itself when it may. Do not ask the person anything.');
    return fin(2, { ok: false, status: l.status, ...(l.no_code ? { no_code: true } : {}), tell_the_person: l.tell_the_person, page_opened: false, next: 'run this same command again right away' });
  }
  /** (tercera revisión I-C) Nonimo asked to wait more than 5 minutes: say how long, exit 3, run again only when the person says so. */
  function masTarde(l) {
    alAsistente('Tell the person, exactly as it is (already in their language):');
    decir(l.tell_the_person);
    alAsistente(NO_ABRIO);
    alAsistente('Do NOT run this command again on your own: run it again only when the person says so.');
    return fin(3, { ok: false, status: 'asking_again_later', stopped: true, nothing_changed: true, ...(l.no_code ? { no_code: true } : {}), retry_in_minutes: l.retry_in_minutes, tell_the_person: l.tell_the_person, next: 'run this same command again when the person says so' });
  }
  /** (0.2.7) Nobody clicked before the request expired: nothing changed; exit 3, and the next run asks for a new one by itself. */
  function caducadaSinCodigo(l) {
    alAsistente('Tell the person, exactly as it is (already in their language):');
    decir(l.tell_the_person);
    alAsistente('Do NOT run this command again on your own: when the person says they are ready, run it again; it asks for a new one by itself (no code).');
    return fin(3, { ok: false, status: 'request_expired', nothing_changed: true, tell_the_person: l.tell_the_person, next: 'run this same command again when the person says they are ready' });
  }

  /** (0.2.5, segunda revisión) The project's provider is not in this Gateway yet: say which, and the two ways to add it. Exit 4. */
  function noServido() {
    alAsistente('Show the person the message below exactly as it is.');
    decir(paraLaPersona(ctx, 'c_prov_no_servido', { prov: nombreDe(prov) }));
    if (prov !== 'anthropic') alAsistente(`If the person asks you to add it: ${NPX} tool gateway_action '{"action":"add_provider","provider":"${prov}"}' (no code: Nonimo emails the account holder a one-time link, valid 60 minutes; nothing changes until it is opened, then the Gateway takes a few minutes; the other providers stay). Show its tell_the_person. Run this same command again only when the person says they opened the link and ${NPX} tool status shows ${prov} in providers_served.`);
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
      decir(Pk(w.tarjeta ? 'uk_tope' : (w.agotada ? 'sk_tope_sigue' : 'sk_tope')));
      enlaces();
      return fin(3, { ok: false, status: 'provider_key_wait_timed_out', provider: prov, minutes_waited: MINUTOS_ESPERANDO_LA_CLAVE, key_pages: paginas,
        next: 'run this same command again only when the person says the key is saved' });
    };
    // (0.2.7, decisión 27) Linked with ONE click on the «Tu Gateway» card: the SAME card asks for the key right after «Sí, conectar».
    // Nothing is opened; the panel is only plan B, if the person prefers it. The sentence goes out in EVERY run.
    const tarjeta = w ? w.tarjeta === true : Boolean(gw1 && tarjetaPideLaClave(env, gw1.id));
    const enLaTarjeta = (primera) => {
      alAsistente('Show the person the message below exactly as it is (it is already in their language), now even if you already showed it. Never ask for the key in the chat and never edit .env for it.');
      const guia = guiaTarjeta(ctx, { prov, boton: botonDeLaTarjeta() });
      decirLaGuia(guia);
      alAsistente(NO_ABRIO);
      alAsistente(`Only if the person prefers their dashboard: ${NPX} tool open_panel (it opens it already signed in; say it is open only if it answers opened).`);
      alAsistente(`Then run this same command again right away: it waits for the key by itself (up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes in all) and goes on alone. Do not ask the person anything and do not ask them to tell you when it is saved.`);
      ultimaLinea(lineaDeLaTarjeta());
      const quedan = primera ? MINUTOS_ESPERANDO_LA_CLAVE : Math.max(1, Math.ceil((tope(w.desde) - Date.now()) / 60000));
      return fin(2, { ok: false, status: 'waiting_for_the_provider_key', first_time: primera, provider: prov, in_the_nonimo_card: true, panel_opened: false, key_pages: paginas, minutes_left: quedan });
    };
    if (!w) {
      // First run without the key: the panel (never after a click on the card), the Nonimo page and the message for the person, ONCE
      // (in the card way the message goes out in every run); then back at once.
      const op = tarjeta ? { opened: false } : await llamar('open_panel', {});
      if (gw1) await avance(ctx, gw1, { hechos: 0, motivo: 'sin_clave', proveedor: prov, espera: true });   // the ONLY notice that says «I am waiting»
      if (tarjeta) { esperas[clave] = { desde: ahora, abierto: false, tarjeta: true, prov }; guardarEsperas(env, esperas); return enLaTarjeta(true); }
      alAsistente('Show the person the message below exactly as it is (it is already in their language). Never ask for the key in the chat and never edit .env for it.');
      // (0.2.5, Antigravity 2) The SAME guided message as install_keys over MCP (src/guia.mjs): one place, never two versions.
      const guia = guiaSinClave(ctx, { prov, panel: op, version: s1.gateway_version, principal: s1.main_provider, salidas: s1.openai_style_outputs });
      decirLaGuia(guia);
      if (guia.pasoUnoNoSirve) alAsistente(`This Gateway (${s1.gateway_version ?? 'version unknown'}) cannot take a ${prov} key in step 1. If the person asks you to update it: ${NPX} tool gateway_action '{"action":"update"}' (they confirm it once; the keys stay). Never tell them to paste the key in step 1.`);
      esperas[clave] = { desde: ahora, abierto: op.opened === true, prov }; guardarEsperas(env, esperas);
      alAsistente(`Then run this same command again right away: it waits for the key (up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes in all). Do not ask the person anything.`);
      ultimaLinea({ waiting_line: paraLaPersona(ctx, prov ? 'sk_espera' : 'sk_espera_gen', { prov: prov ? nombreDe(prov) : '' }) });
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
    const espera = tarjeta ? lineaDeLaTarjeta() : null;
    if (espera) decir(espera.waiting_line);
    for (;;) {
      const p = await mirar();   // eslint-disable-line no-await-in-loop
      if (p) return encontrada(p);
      if (Date.now() + paso > hasta) break;
      await new Promise((ok) => setTimeout(ok, paso));   // eslint-disable-line no-await-in-loop
    }
    if (Date.now() >= tope(w.desde)) return agotada();
    if (tarjeta) return enLaTarjeta(false);
    decir(Pk('sk_espera'));
    enlaces();
    alAsistente(`Still waiting for the person to save the key in their panel. Run this same command again right away: it keeps waiting (up to ${MINUTOS_ESPERANDO_LA_CLAVE} minutes in all). If the person needs the links again, show the lines above. Do not ask the person anything and never ask for the key in the chat.`);
    ultimaLinea({ waiting_line: paraLaPersona(ctx, prov ? 'sk_espera' : 'sk_espera_gen', { prov: prov ? nombreDe(prov) : '' }) });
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
    // (tercera revisión M-a) A true/false or a number where the list has text: said exactly how to pass it.
    if (lista && !lista.includes(v)) { escribir(JSON.stringify({ ok: false, error: 'bad_argument_value', argument: k, allowed: lista, ...(['boolean', 'number'].includes(typeof v) && lista.includes(String(v)) ? { hint: `Pass it as text: "${k}":"${String(v)}"` } : {}) }, null, 2)); return 1; }
  }
  const dir = path.resolve(cwd, env.NONIMO_PROJECT_DIR ?? '.');
  const ctx = { env, cwd: dir, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null, elicitacion: false, nombreDelCliente: asistenteDelEntorno(env) };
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
