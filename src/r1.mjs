// 0.2.3 · PLANES-CLAVES-R1 (AG-10 §B–E) · The tools that finish the setup WITH the assistant, without sending the person to a login:
//   · import_custom_terms — the person's own confidential terms (clients, projects, products) into THEIR Gateway. This process reads the
//     file on this computer and sends it straight to the Gateway over TLS; the assistant only ever sees the path and COUNTS, never a term.
//   · open_panel — the Gateway panel, already signed in (a one-time entry the Worker mints, 5 minutes, one use), opened in the person's
//     browser. The link never reaches the assistant. Never «the panel key».
//   · change_provider_key / add_provider — the same single page confirmation as connecting.
//   · finish_connection — the safe order's last step: a real test through the Gateway; only if it passes, Nonimo's page shows «done»
//     and (if the person asked) the provider key leaves this project's .env. Then the end-of-install offer, in plain words.
//   · forget_gateway — this computer forgets ONE Gateway (its files in the private config only; optionally the two NONIMO_ lines of the
//     project's .env). Never deletes a folder, never touches the Gateway itself.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { carpetaDeConfig, dentro, esProyecto, quitarDelEnv, gatewayDelProyecto, noEsFicheroNormal } from './config.mjs';
import { leerCuenta, marcasDeLaCuenta, borrarCuenta, leerUltima, abrirEnlace, cabe, etiqueta } from './apoyo.mjs';
import { ID_CHROME, ID_EDGE } from './despliegue.mjs';
import { DEF_DESCONECTAR, desconectar, guardarLineaDeClave, appConNonimo, olvidarCopia } from './deshacer.mjs';
import { texto as T, lenguaDe, nombresDelMercado } from './textos.mjs';
import { OPCIONES_FINALES, SI_A_LA_OFERTA, idiomaFinal, mensajeFinal } from './final.mjs';
import { motivoDelFallo } from './herramientas.mjs';
import { avance, olvidarAprobaciones } from './confirmar.mjs';
import { conPanel, errorDelPanel, conCuenta, errorDeCuenta } from './mas.mjs';
import { codigo } from './secretos.mjs';
import { terminosDeFichero, filasCsv, separadorCsv } from './vocabulario.mjs';
import { tablasDe } from './tablas-ofimatica.mjs';

export { filasCsv, separadorCsv };

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const LEER = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
const ESCRIBIR = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true };
const PROV = { type: 'string', enum: ['openai', 'anthropic', 'gemini', 'azure-openai', 'mistral'] };

/** What the Gateway reads itself (docx, xlsx, pdf…: extracted INSIDE the Gateway, reviewed by the person in the panel). */
export const EXT_DEL_GATEWAY = Object.freeze(['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp', 'pdf', 'rtf']);
/** Plain lists this process reads itself: one term per line (or per cell). */
export const EXT_LISTA = Object.freeze(['txt', 'md', 'csv', 'tsv']);
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_TERMINOS = 20000;
/** (ORQ-52, «buscar el vocabulario en su ordenador») Caps of a folder search: depth, entries looked at, files proposed, bytes sent. */
export const TOPES_CARPETA = Object.freeze({ niveles: 4, entradas: 5000, ficheros: 25, bytes: 50 * 1024 * 1024 });
/** Folders never walked into (besides hidden ones): code dependencies, builds, caches. */
const CARPETAS_FUERA = new Set(['node_modules', 'bower_components', 'vendor', 'venv', 'env', '__pycache__', 'dist', 'build', 'target', 'out', 'coverage', 'site-packages', 'Library', 'Applications', 'nonimo-reports', 'nonimo-deploy']);
/** Files that are never a list of names even if they are .txt/.md. */
const NO_ES_LISTA = /^(readme|leeme|lee-me|lisezmoi|liesmich|leggimi|changelog|changes|license|licence|copying|notice|contributing|code_of_conduct|security|authors|requirements[\w.-]*|robots|cmakelists|todo|history|llms)(\.[a-z]+)?$/i;
/** A file name that looks like a list of the company's own names (used when searching a project the person did not point at). */
const PARECE_LISTA = /client|customer|kunde|proyect|project|projekt|product|produkt|proveedor|supplier|vendor|lieferant|partner|socio|empresa|compan|firma|marca|brand|glosar|glossar|vocab|termin|nombre|names|confiden|contact|patient|pacient|expediente|matter|account|cuenta|cliente/i;

export const DEFS_R1 = [
  { name: 'import_custom_terms', title: 'Nonimo Gateway: find and add the person\'s own confidential names (read here, never shown to you)', annotations: ESCRIBIR,
    description: 'Finds and adds the person\'s own confidential names (clients, projects, products, internal code names) to THEIR Gateway\'s learned list, so they are always covered. path = a FILE or a FOLDER the person names (e.g. ~/Documents/Clients); without path it searches this project for files whose names look like such lists. In a folder it looks (4 levels at most, no hidden folders, no node_modules or .git) for txt, md, csv, tsv and docx, xlsx, pptx, odt, ods, odp, pdf, rtf. Tables (csv, tsv, xlsx, Markdown and docx tables) are read by their HEADER: only the columns of clients, projects, code names, nicknames, machines, products and services, never contacts, phones, e-mails, tax IDs, amounts, dates, plates or addresses; a header is never a name, and common or technical words (code, user, model, status…) never go in. E-mails and prose are left out and said so. The text of documents is read by the Gateway: the people and companies it finds wait in the panel until the person ticks them. This connector reads them on this computer and sends them only to the Gateway; you only get file names and counts. Two calls: the first one sends NOTHING and returns the files it found, their counts and a confirmation_code; show the person the list and ask; only after their yes call again with the same path and kind plus confirmation_code (and, if they want only some files, only = those file names, comma-separated). NEVER open, read, summarise or quote these files yourself, and never ask the person to paste names into the chat. Needs the Gateway keys in this project.',
    inputSchema: obj({ path: { type: 'string', description: 'A file or folder the person named, inside their home folder (not hidden). Default: search this project.' },
      kind: { type: 'string', enum: ['company', 'person'], description: 'For plain lists: company/organisation names (default) or people\'s names.' },
      only: { type: 'string', description: 'Only with confirmation_code: the file names (as the first call listed them, comma-separated) the person chose. Default: all of them.' },
      confirmation_code: { type: 'string', description: 'Only after the person said yes to what the previous call returned: its confirmation_code.' } }) },
  { name: 'open_panel', title: 'Nonimo Gateway: open the Gateway panel, already signed in', annotations: LEER,
    description: 'Opens the Gateway panel in the person\'s browser, already signed in. The link is never shown to you. Use it whenever the person needs the panel (review names, settings, people).',
    inputSchema: obj({}) },
  { name: 'change_provider_key', title: 'Nonimo Gateway: replace an AI provider key in the Gateway', annotations: ESCRIBIR,
    description: 'Replaces the key the Gateway uses for one AI provider with the one in this project (read by variable NAME, never the key itself): the key is sent, tested, and only then used. One confirmation on the Nonimo page. If the new key is NOT in the project: no code; it opens the person\'s panel and tells them where to replace it (Settings → AI providers → the provider\'s section → Replace key, or the Your Gateway page when the key is set on the server); test when the person says it is done.',
    inputSchema: obj({ provider: PROV, variable: { type: 'string', description: 'NAME of the variable holding the new key, e.g. OPENAI_API_KEY.' }, env_file: { type: 'string', description: 'A .env inside this project. Default: .env' } }, ['provider', 'variable']) },
  { name: 'add_provider', title: 'Nonimo Gateway: add another AI provider to the Gateway', annotations: ESCRIBIR,
    description: 'Adds one AI provider to the Gateway (the others stay), then its key with change_provider_key or set_provider_key. No code: the account holder confirms it from the one-time link Nonimo emails them (60 minutes); then the Gateway takes a few minutes (status: providers_served).',
    inputSchema: obj({ provider: { type: 'string', enum: ['openai', 'gemini', 'mistral', 'azure-openai'], description: 'Claude has its own door in every Gateway: nothing to add.' }, azure_resource: { type: 'string', description: 'Only for azure-openai: the resource name.' } }, ['provider']) },
  { name: 'finish_connection', title: 'Nonimo Gateway: check the app goes through the Gateway and finish', annotations: ESCRIBIR,
    description: 'The LAST step, once test passed and then the app\'s code was changed to the Gateway: one more test through the Gateway with made-up data; only if it passes, the Nonimo page the person confirmed on shows "done", and with remove_provider_key_from_env the provider key leaves this project\'s .env (it now lives in the Gateway). Returns message_for_the_person: show it to the person EXACTLY as it comes, as your whole closing message (it is already in their language when you pass language). Then wait for their answer: options maps each number to the tool that does it.',
    inputSchema: obj({ provider: PROV, model: { type: 'string', description: 'Model id (deployment name for azure-openai).' },
      remove_provider_key_from_env: { type: 'string', description: 'NAME of the provider key variable to remove from this project\'s .env after a passing test, e.g. OPENAI_API_KEY. Only if the person agrees.' },
      language: { type: 'string', description: 'The language you are talking to the person in, e.g. es, en, de, es-AR, fr.' } }, ['provider']) },
  { name: 'install_extension', title: 'Nonimo: install the browser extension for the person', annotations: ESCRIBIR,
    description: 'For the person themselves (colleagues: team invite). Takes one seat of the Gateway, opens the Nonimo extension in the Chrome Web Store (or Edge Add-ons) in their browser, and returns ONE line for the person: they add the extension, click the Nonimo icon, paste the line and click Connect. The extension covers personal data in ChatGPT, Claude, Gemini and other AI sites. Show tell_the_person in the chat as it is; the line works once and lasts 7 days.',
    inputSchema: obj({ browser: { type: 'string', enum: ['chrome', 'edge'], description: 'The person\'s browser. Default chrome.' },
      name: { type: 'string', description: 'How this person appears in the panel. Default: the account holder.' } }) },
  DEF_DESCONECTAR,
  { name: 'forget_gateway', title: 'Nonimo Gateway: this computer forgets one Gateway', annotations: { ...ESCRIBIR, destructiveHint: true },
    description: 'This computer forgets this project\'s Gateway: the account link (revoked at Nonimo), the saved panel key and pending confirmations, only for THIS Gateway. With remove_project_lines "yes" it also removes NONIMO_GATEWAY_URL and NONIMO_GATEWAY_KEY from this project\'s .env (the app then needs its own provider key again). The Gateway itself, its data and the subscription are untouched (cancel_subscription is separate).',
    inputSchema: obj({ remove_project_lines: { type: 'string', enum: ['yes', 'no'], description: 'Also remove the two NONIMO_ lines from this project\'s .env. Default no.' } }) },
];

// ── import_custom_terms ──────────────────────────────────────────────────────────────────────────────────────────────

/** A path the person named → a real path inside their home folder (no hidden parts, no symlink to elsewhere, not our config). */
function rutaDeLaPersona(ctx, dado) {
  const casa = fs.realpathSync(ctx.env.NONIMO_HOME_FOR_TESTS && ctx.env.NODE_TEST_CONTEXT ? ctx.env.NONIMO_HOME_FOR_TESTS : (process.env.HOME || '/'));
  const crudo = String(dado ?? '').trim().replace(/^~(?=\/|$)/, casa);
  const abs = path.isAbsolute(crudo) ? crudo : path.join(ctx.cwd, crudo);
  let real;
  try { real = fs.realpathSync(abs); } catch { return { e: 'file_not_found' }; }
  if (real !== casa && !real.startsWith(casa + path.sep)) return { e: 'file_outside_your_home_folder' };
  const rel = path.relative(casa, real);
  if (rel.split(path.sep).some((p) => p.startsWith('.'))) return { e: 'hidden_files_are_not_read' };
  if (real === casa) return { real, casa };
  const conf = (() => { try { return fs.realpathSync(carpetaDeConfig(ctx.env)); } catch { return null; } })();
  if (conf && (real === conf || real.startsWith(conf + path.sep) || conf.startsWith(real + path.sep))) return { e: 'not_a_list_of_terms' };
  return { real, casa };
}

/** One file that may hold terms: `{real, ext}` or `{e}`. */
function ficheroDeTerminos(real) {
  if (noEsFicheroNormal(real)) return { e: 'not_a_plain_file' };
  const st = fs.statSync(real);
  if (st.size === 0) return { e: 'empty_file' };
  if (st.size > MAX_BYTES) return { e: 'file_too_big', max_mb: MAX_BYTES / 1048576 };
  const ext = path.extname(real).slice(1).toLowerCase();
  if (!EXT_LISTA.includes(ext) && !EXT_DEL_GATEWAY.includes(ext)) return { e: 'file_type_not_supported', allowed: [...EXT_LISTA, ...EXT_DEL_GATEWAY] };
  if (/^\.?env(\..*)?$|\.env$/i.test(path.basename(real))) return { e: 'not_a_list_of_terms' };
  return { real, ext, size: st.size };
}

/**
 * (ORQ-52) A folder → the files in it that may hold the company's names. Breadth first, at most TOPES_CARPETA.niveles deep and
 * TOPES_CARPETA.entradas entries looked at; never into hidden folders, node_modules, .git, builds; never through a symlink.
 * `soloNombres` (a project nobody pointed at): only files whose NAME looks like such a list. Lists first, then documents; capped.
 */
export function buscarEnCarpeta(raiz, { soloNombres = false, topes = TOPES_CARPETA } = {}) {
  const hallados = []; let vistas = 0; let cortado = false;
  let nivel = [raiz];
  for (let n = 0; n <= topes.niveles && nivel.length; n += 1) {
    const siguiente = [];
    for (const d of nivel) {
      let es = [];
      try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
      es.sort((x, y) => x.name.localeCompare(y.name));
      for (const e of es) {
        if (++vistas > topes.entradas) { cortado = true; break; }
        if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
        const f = path.join(d, e.name);
        if (e.isDirectory()) { if (!CARPETAS_FUERA.has(e.name)) siguiente.push(f); continue; }
        if (!e.isFile() || NO_ES_LISTA.test(e.name)) continue;
        const ext = path.extname(e.name).slice(1).toLowerCase();
        if (!EXT_LISTA.includes(ext) && !EXT_DEL_GATEWAY.includes(ext)) continue;
        if (soloNombres && !PARECE_LISTA.test(e.name.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) continue;
        const x = ficheroDeTerminos(f);
        if (!x.e) hallados.push(x);
      }
      if (cortado) break;
    }
    if (cortado) break;
    nivel = siguiente;
  }
  hallados.sort((x, y) => Number(EXT_DEL_GATEWAY.includes(x.ext)) - Number(EXT_DEL_GATEWAY.includes(y.ext)));
  const elegidos = []; let bytes = 0;
  for (const x of hallados) { if (elegidos.length >= topes.ficheros || bytes + x.size > topes.bytes) continue; elegidos.push(x); bytes += x.size; }
  return { ficheros: elegidos, no_incluidos: hallados.length - elegidos.length, cortado };
}

/**
 * A plain list → the terms (pure; tested). Since 0.2.9 (VOCABULARIO-EMPRESA-14DIC) it is `terminosDeFichero` of vocabulario.mjs:
 * csv/tsv by their HEADER (the columns of clients, projects, code names, nicknames, machines, products, services; never contacts,
 * phones, e-mails, tax ids, amounts, dates, plates, serials or addresses), Markdown tables by their header, never a header as a
 * name, a stop list of common and technical words, and e-mails or prose give nothing.
 */
export function terminosDeLista(texto, ext, opciones = {}) {
  return terminosDeFichero(texto, ext, opciones);
}

/** (F06) What the person says yes to: this Gateway, these files' exact bytes, this kind. A changed file is a new question. */
const codigoDeImportar = (gw, raiz, kind, fichs) => {
  const h = crypto.createHash('sha256').update(JSON.stringify([gw.base, raiz, kind]));
  for (const x of fichs) h.update(`\n${x.real}\n`).update(x.bytes);
  return h.digest('hex').slice(0, 12);
};
const nombreVisible = (f) => String(f).replace(/[^\p{L}\p{N} ._()/-]/gu, '_').slice(0, 80);

async function importarTerminos(ctx, args, h) {
  const k = conPanel(ctx, h); if (k.r) return k.r;
  const kind = args.kind === undefined ? 'company' : args.kind;
  if (!['company', 'person'].includes(kind)) return h.mal(ctx, 'bad_kind', { allowed: ['company', 'person'] });
  if (args.only !== undefined && args.confirmation_code === undefined) return h.mal(ctx, 'only_goes_with_confirmation_code', { hint: 'First call without only: it lists the files. Then, after the yes, only = the files the person chose.' });
  const enProyecto = args.path === undefined || String(args.path).trim() === '';
  const r0 = rutaDeLaPersona(ctx, enProyecto ? ctx.cwd : args.path);
  const nunca = { never: 'Do not open these files with your own tools either.' };
  if (r0.e) return h.mal(ctx, r0.e, nunca);
  let st; try { st = fs.statSync(r0.real); } catch { return h.mal(ctx, 'file_not_found', nunca); }
  const esCarpeta = st.isDirectory();
  if (r0.real === r0.casa) return h.mal(ctx, 'name_a_folder_inside_your_home', { hint: 'Ask the person which folder holds those lists (for example Documents/Clients). The whole home folder is not searched.' });
  let fichs; let noIncluidos = 0;
  if (esCarpeta) {
    const b = buscarEnCarpeta(r0.real, { soloNombres: enProyecto });
    fichs = b.ficheros; noIncluidos = b.no_incluidos;
    if (!fichs.length) return h.mal(ctx, 'no_lists_found_here', { searched: enProyecto ? 'this project' : nombreVisible(path.basename(r0.real)),
      tell_the_person: T(lenguaDe(ctx), enProyecto ? 'im_nada_proyecto' : 'im_nada_carpeta') });
  } else {
    const x = ficheroDeTerminos(r0.real);
    if (x.e) return h.mal(ctx, x.e, { ...(x.allowed ? { allowed: x.allowed } : {}), ...(x.max_mb ? { max_mb: x.max_mb } : {}), ...nunca });
    fichs = [x];
  }
  const base = esCarpeta ? r0.real : path.dirname(r0.real);
  const visible = (x) => nombreVisible(path.relative(base, x.real) || path.basename(x.real));
  for (const x of fichs) {
    x.bytes = fs.readFileSync(x.real);
    x.nombre = visible(x);
    // (0.2.9) A document goes to the Gateway (people and companies in its text, reviewed in the panel); the TABLES of a docx/xlsx
    // are also read here, by their header, as a list (the Gateway only keeps people and companies: never «Hormigón Vallecem H-30»).
    x.alGateway = EXT_DEL_GATEWAY.includes(x.ext);
    const tablas = x.alGateway ? tablasDe(x.bytes, x.ext) : null;
    x.lista = (!x.alGateway || tablas?.length) ? terminosDeLista(x.alGateway ? '' : x.bytes.toString('utf8'), x.ext, { kind, tablas, nombre: path.basename(x.real) }) : null;
  }
  const conNombres = (x) => (x.lista?.terminos.length ?? 0) > 0;
  const utiles = fichs.filter((x) => conNombres(x) || x.alGateway);
  // (0.2.9) What was looked at and left out, and why: an e-mail, prose, or a list where nothing passed (said, never hidden).
  const fuera = fichs.filter((x) => !utiles.includes(x)).map((x) => ({ file: x.nombre, why: x.lista?.saltado ?? 'no_names_in_it', ...(x.lista?.descartados ? { left_out: x.lista.descartados, why_left_out: x.lista.motivos } : {}) }));
  if (!utiles.length) return h.mal(ctx, 'no_terms_found', { files_left_out: fuera, left_out: fichs.reduce((n, x) => n + (x.lista?.descartados ?? 0), 0), hint: 'Lists of the company\'s own names: one per line, or a table (csv, xlsx, Markdown) whose header says what each column is (client, project, code name, nickname, machine, product, service). E-mails and prose are not lists.' });
  // (F06) Explicit confirmation before anything leaves this computer: the first call sends nothing and says what would go.
  const cod = codigoDeImportar(k.gw, r0.real, kind, utiles);
  const cuantos = (xs) => { const v = new Set(); for (const x of xs) for (const t of x.lista?.terminos ?? []) v.add(t.toLocaleLowerCase()); return Math.min(v.size, MAX_TERMINOS); };
  if (args.confirmation_code !== cod) {
    const n = cuantos(utiles); const docs = utiles.filter((x) => x.alGateway).length;
    const L = lenguaDe(ctx); const nl = utiles.filter(conNombres).length;
    const que = [n ? T(L, nl === 1 ? 'im_nombres_1' : 'im_nombres_n', { n, l: nl }) : null, docs ? T(L, docs === 1 ? 'im_docs_1' : 'im_docs_n', { d: docs }) : null].filter(Boolean).join(T(L, 'im_y'));
    const donde = utiles.length === 1 ? T(L, 'im_en_uno', { f: utiles[0].nombre }) : T(L, 'im_en_varios', { n: utiles.length, lista: `${utiles.slice(0, 8).map((x) => x.nombre).join(', ')}${utiles.length > 8 ? ', …' : ''}` });
    return h.res(ctx, { ok: false, status: 'confirmation_needed', sent: 0, gateway: k.gw.base, terms_found: n, ...(docs ? { documents: docs } : {}), searched: esCarpeta ? (enProyecto ? 'this project' : nombreVisible(path.basename(r0.real))) : undefined,
      files: utiles.map(resumenDelFichero),
      ...(fuera.length ? { files_left_out: fuera } : {}),
      ...(unaPalabra(utiles) ? { one_word_names: unaPalabra(utiles), one_word_note: 'A one-word name (a nickname, a first name) is covered wherever that word appears, in any case. Tell the person in one line; they can remove it later in the panel.' } : {}),
      ...(noIncluidos ? { more_files_not_included: noIncluidos } : {}),
      ...(args.confirmation_code !== undefined ? { previous_code_not_valid: 'The files, their kind or the Gateway changed: ask again with this new code.' } : {}),
      confirmation_code: cod,
      tell_the_person: T(L, 'im_encontre', { donde, que }),
      next: 'Show the person ONE short table: file, names, columns used. Say in one line which files were left out and why (files_left_out: e-mails and prose are never lists; the Gateway already covers people, e-mails, phones and IDs). Ask. Only after a yes, call import_custom_terms again with the same path and kind and this confirmation_code (with only = the file names they chose, if they want fewer). To test afterwards, use a text that was NOT imported.' });
  }
  let elegidos = utiles;
  if (args.only !== undefined) {
    const quiero = new Set(String(args.only).split(',').map((x) => x.trim()).filter(Boolean));
    elegidos = utiles.filter((x) => quiero.has(x.nombre) || quiero.has(path.basename(x.real)));
    if (!elegidos.length) return h.mal(ctx, 'only_matches_no_file', { files: utiles.map((x) => x.nombre) });
  }
  const listas = elegidos.filter(conNombres);
  const docs = elegidos.filter((x) => x.alGateway);
  const out = { ok: true, gateway: k.gw.base, read_by: listas.length ? 'this connector, on this computer' : 'your Gateway', added_to: 'your Gateway\'s learned names (the same list as "Personalise" in the panel)' };
  // 1 · Plain lists → the Gateway's LEARNED list (POST /api/personalizar/guardar, as the panel's «Save»), never a separate own list.
  //     That save also empties the panel's pending review: if the person has names waiting there, nothing is saved over them.
  if (listas.length) {
    const pz = await k.p.get('/api/personalizar');
    if (pz.codigo === 200 && pz.json?.propia === true) return h.mal(ctx, 'gateway_uses_a_fixed_list', { tell_the_person: T(lenguaDe(ctx), 'im_lista_fija') });
    const pendientes = Array.isArray(pz.json?.revision?.candidatos) ? pz.json.revision.candidatos.length : 0;
    if (pz.codigo === 200 && pendientes > 0) return h.res(ctx, { ok: false, status: 'review_waiting_in_the_panel', waiting_for_review: pendientes, sent: 0,
      tell_the_person: T(lenguaDe(ctx), 'im_revision', { n: pendientes }), next: 'Offer open_panel. Then call import_custom_terms again with the same arguments.' }, true);
    const vistos = new Set(); const lote = [];
    for (const x of listas) for (const t of x.lista.terminos) { const kk = t.toLocaleLowerCase(); if (vistos.has(kk) || lote.length >= MAX_TERMINOS) continue; vistos.add(kk); lote.push({ t, k: kind === 'person' ? 'persona' : 'empresa' }); }
    const r = await k.p.post('/api/personalizar/guardar', { aceptados: lote });
    if (r.codigo === 409 && String(r.json?.error) === 'own_list') return h.mal(ctx, 'gateway_uses_a_fixed_list', { tell_the_person: T(lenguaDe(ctx), 'im_lista_fija') });
    if (r.codigo !== 200 || r.json?.ok !== true) return errorDelPanel(ctx, h, r);
    out.sent = lote.length;
    out.duplicates_skipped = listas.reduce((n, x) => n + x.lista.repetidos, 0) + (listas.reduce((n, x) => n + x.lista.terminos.length, 0) - lote.length);
    out.left_out = listas.reduce((n, x) => n + x.lista.descartados, 0);
    out.files = listas.map(resumenDelFichero);
    out.total_in_your_gateway = Number.isFinite(r.json?.aprendidos) ? r.json.aprendidos : null;
  }
  // 2 · Documents → read INSIDE the Gateway; their names wait for the person's review in the panel (after the lists: the save above
  //     would otherwise empty that review).
  let candidatos = 0; let pendiente = null; const sinLeer = [];
  for (const x of docs) {
    const r = await k.p.subir(`/api/personalizar/documento?ext=${x.ext}`, x.bytes);   // eslint-disable-line no-await-in-loop
    if (r.codigo === 409 && String(r.json?.error) === 'own_list') return h.mal(ctx, 'gateway_uses_a_fixed_list', { tell_the_person: T(lenguaDe(ctx), 'im_lista_fija') });
    if (r.codigo !== 200) return errorDelPanel(ctx, h, r);
    if (r.json?.leido !== true) { sinLeer.push(x.nombre); continue; }
    // (Gateway 0.1.11) `nuevos` = what THIS document added; `candidatos` = everything waiting for review (0.1.10 only has that one).
    if (Number.isFinite(r.json?.nuevos)) candidatos += r.json.nuevos;
    if (Number.isFinite(r.json?.candidatos)) pendiente = r.json.candidatos;
  }
  if (docs.length) Object.assign(out, { documents_sent: docs.length - sinLeer.length, candidates_found: candidatos, ...(pendiente !== null ? { waiting_for_review: pendiente } : {}),
    ...(sinLeer.length ? { not_readable: sinLeer, hint: 'A scanned PDF or a protected file has no text to read. A plain list (txt or csv, one name per line) always works.' } : {}) });
  if (docs.length && sinLeer.length === docs.length && !listas.length) return h.mal(ctx, 'the_gateway_could_not_read_it', { not_readable: sinLeer, hint: 'A scanned PDF or a protected file has no text to read. A plain list (txt or csv, one name per line) always works.' });
  out.tell_the_person = [
    listas.length ? T(lenguaDe(ctx), 'im_anadidos', { n: out.sent }) : null,
    docs.length && docs.length > sinLeer.length ? T(lenguaDe(ctx), 'im_docs_hallados', { n: candidatos }) : null,
  ].filter(Boolean).join(' ');
  if (docs.length && docs.length > sinLeer.length) {
    out.documents_note = 'Names the Gateway finds in the TEXT of documents (people, companies) are NOT covered until the person ticks them and saves in the panel. Tables with a header (client, project, product…) of docx/xlsx were read here and are already covered.';
    out.next = candidatos ? 'Tell the person in one line that the names found in the documents are not covered until they tick them in the panel, and offer open_panel.'
      : 'Tell the person in one line that the Gateway found no new names in the text of the documents. If a document holds a list of products or projects that is not a real table with a header, it is best saved as a csv (one column per kind) and imported again.';
  }
  out.never = 'You did not see any term and must not try to.';
  return h.res(ctx, out);
}

/** (0.2.9) What the assistant may say of one file: counts, the columns used and left, and why values were left out. Never a term. */
function resumenDelFichero(x) {
  const r = { file: x.nombre };
  if (x.lista) {
    Object.assign(r, { names: x.lista.terminos.length, duplicates_skipped: x.lista.repetidos, left_out: x.lista.descartados });
    if (x.lista.columnas.length) r.columns_used = x.lista.columnas.map(nombreVisible);
    if (x.lista.sin_usar.length) r.columns_not_used = x.lista.sin_usar.map(nombreVisible);
    if (x.lista.descartados) r.why_left_out = x.lista.motivos;
    if (x.lista.filas_descuadradas) r.rows_with_a_separator_inside_a_field = x.lista.filas_descuadradas;
  }
  if (x.alGateway) Object.assign(r, { also_read_by: 'your Gateway', reviewed_in: 'the panel' });
  return r;
}
const unaPalabra = (xs) => { const v = new Set(); for (const x of xs) for (const t of x.lista?.terminos ?? []) if (!/\s/.test(t)) v.add(t.toLocaleLowerCase()); return v.size; };

// ── open_panel ───────────────────────────────────────────────────────────────────────────────────────────────────────

async function abrirPanel(ctx, args, h) {
  const c = conCuenta(ctx, h);
  // (0.2.3, hallazgo a) The one-time entry signs in: it only ever goes to a browser. With NONIMO_SHOW_LINKS=1 it is not even asked for
  // (it would be thrown away); with no browser here, nothing could email it (the Worker's `mandar_enlace` has no panel link): say where to go.
  let porque = null;
  if (!c.r && ctx.env.NONIMO_SHOW_LINKS === '1') porque = 'links_are_shown_not_opened';
  else if (!c.r) {
    const r = await c.w('entrada_panel');
    if (r.codigo === 200 && typeof r.json?.url === 'string') {
      const a = await abrirEnlace(ctx.env, r.json.url, 'panel', 'panel');
      if (a.opened) return h.res(ctx, { ok: true, opened: true, signed_in: true, tell_the_person: T(lenguaDe(ctx), 'p_abierto') });
      if (a.error) return h.mal(ctx, a.error);
      porque = 'no_browser_on_this_computer';
    } else if (r.codigo !== 200 && !['accion_desconocida', 'no_listo'].includes(String(r.json?.error ?? ''))) {
      const e = errorDeCuenta(ctx, h, c.gw, r);
      if (String(r.json?.error ?? r.json?.motivo ?? '') === 'enlace_caducado') return e;
    }
  }
  // No account link (or an older Worker): the panel's own page; it offers «Entrar con mi correo».
  const { gw } = h.proyecto(ctx);
  const g = gw ?? (c.gw ?? null);
  if (!g) return h.mal(ctx, h.SIN_GATEWAY.error, { next: h.SIN_GATEWAY.next });
  return h.res(ctx, { ok: true, opened: false, signed_in: false, panel: g.base, ...(porque ? { why_not_signed_in: porque } : {}),
    tell_the_person: T(lenguaDe(ctx), porque === 'no_browser_on_this_computer' ? 'p_sin_navegador' : 'p_a_mano', { gw: g.base, ...nombresDelMercado(ctx.env, ctx.idioma) }),
    next: c.r ? 'link_account lets open_panel sign the person in.' : undefined });
}

// ── finish_connection ────────────────────────────────────────────────────────────────────────────────────────────────

async function terminarConexion(ctx, args, h) {
  const { gw } = h.proyecto(ctx);
  if (!gw) return h.mal(ctx, h.SIN_GATEWAY.error, { next: h.SIN_GATEWAY.next });
  const t = await h.probar(ctx, { provider: args.provider, ...(args.model ? { model: args.model } : {}) });
  if (!t.ok) {
    if (['gateway_unreachable', 'still_applying_the_provider_key'].includes(t.reason) && t.r) return t.r;   // (F03, quinta revisión B-5) the key still on its way: never «wrong key»
    if (!t.reportado) await avance(ctx, gw, { hechos: 2, motivo: motivoDelFallo(t.reason) });
    return h.mal(ctx, 'test_failed', { provider: args.provider, reason: t.reason, hint: t.hint, nothing_changed: 'The provider key stays in the project; fix and call finish_connection again.' });
  }
  if (!(t.covered > 0)) return h.mal(ctx, 'test_did_not_cover_anything', { hint: 'The request went through but nothing was covered: check the app really calls the Gateway address.' });
  const a = await avance(ctx, gw, { hechos: 3, tapados: Math.min(99, t.covered) });
  let quitada = null;
  if (args.remove_provider_key_from_env !== undefined) {
    const v = String(args.remove_provider_key_from_env);
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(v) || v.startsWith('NONIMO_')) return h.mal(ctx, 'bad_variable');
    if (!esProyecto(ctx.cwd)) return h.mal(ctx, 'no_project_folder');
    guardarLineaDeClave(ctx, v);   // (ORQ-52) so «disconnect» can give it back
    quitada = quitarDelEnv(path.join(ctx.cwd, '.env'), [v]) > 0 ? v : null;
  }
  const { l, traducir } = idiomaFinal(args.language, ctx.env);
  const { sinCodigo } = marcasDeLaCuenta(ctx.env, gw);   // (cuarta revisión M-2) linked with one click: the team option says who invites
  return h.res(ctx, { ok: true, working: true, covered_in_test: t.covered, shown_on_the_nonimo_page: a.reported === true,
    ...(quitada ? { removed_from_env: quitada, note: 'The provider key is now only in the Gateway.' } : {}),
    message_for_the_person: mensajeFinal(l, t.covered, { sinCodigo }), language: l,
    options: OPCIONES_FINALES.map((o, i) => ({ number: i + 1, ...o, ...(sinCodigo && o.id === 'team' ? { needs: 'link_account with classic "true" first, only if the person asks to invite' } : {}) })),
    // (0.2.7, decisión 27) The question before the list offers the two next steps in plain words: a yes = options 1 and 2, in that order.
    if_the_person_says_yes: SI_A_LA_OFERTA.map((id) => OPCIONES_FINALES.find((o) => o.id === id).tool),
    how_to_show: `Show message_for_the_person to the person exactly as it is${traducir ? ', translated faithfully into their language (same numbers, same options, nothing added)' : ''}. Do none of the options until they answer. If they answer yes to its question: import_custom_terms first (ask which folder holds their lists of clients, projects or products), then install_extension.${sinCodigo ? ' Option 3 (the team): this assistant was linked with one click, which cannot invite; only if the person asks to invite, offer the classic link (link_account with classic "true", show its code), then team invite.' : ''}` });
}

// ── install_extension ────────────────────────────────────────────────────────────────────────────────────────────────

const TIENDAS = Object.freeze({ chrome: ['Chrome', `https://chromewebstore.google.com/detail/${ID_CHROME}`], edge: ['Edge', `https://microsoftedge.microsoft.com/addons/detail/${ID_EDGE}`] });

/** (ORQ-52, «instalar la extensión») The person's own browser: one seat, the store page opened, ONE line to paste (as the panel gives it). */
async function instalarExtension(ctx, args, h) {
  const k = conPanel(ctx, h); if (k.r) return k.r;
  const nav = args.browser ?? 'chrome';
  if (!Object.hasOwn(TIENDAS, nav)) return h.mal(ctx, 'bad_browser', { allowed: Object.keys(TIENDAS) });
  const alias = etiqueta(args.name === undefined ? T(ctx.env, 'ext_alias') : args.name);
  if (!alias) return h.mal(ctx, 'bad_name', { hint: 'Letters, digits, spaces, . _ - ; up to 40.' });
  if (!cabe(ctx.env, k.gw.id, 'team_change')) return h.mal(ctx, 'rate_limited_here', { tell_the_person: T(lenguaDe(ctx), 'ext_tope') });
  let r = await k.p.post('/api/personas/alta', { alias });
  if (r.codigo !== 200 && String(r.json?.error) === 'alias_taken') {
    // The same person again (a new browser, or the line expired): a new line for that seat, not a second seat.
    const l = await k.p.get('/api/personas');
    const id = (Array.isArray(l.json?.personas) ? l.json.personas : []).find((q) => etiqueta(q?.alias) === alias)?.id;
    if (/^[A-Za-z0-9_-]{1,64}$/.test(String(id))) r = await k.p.post('/api/personas/codigo', { id });
  }
  if (r.codigo !== 200 && String(r.json?.error) === 'seats_full') return h.mal(ctx, 'seats_full', { tell_the_person: T(lenguaDe(ctx), 'ext_lleno') });
  if (r.codigo !== 200) return errorDelPanel(ctx, h, r);
  const c = String(r.json?.codigo ?? '');
  if (!/^[A-Za-z0-9-]{4,60}$/.test(c)) return h.mal(ctx, 'unexpected_response');
  const linea = `${k.gw.base.replace(/^https?:\/\//, '')} ${c}`;
  const [nombre, tienda] = TIENDAS[nav];
  const a = await abrirEnlace(ctx.env, tienda, 'store', 'tienda');
  return h.res(ctx, { ok: true, store_opened: a.opened === true, browser: nombre, line_to_paste: linea, seat_for: alias,
    tell_the_person: T(lenguaDe(ctx), a.opened === true ? 'ext_abierta' : 'ext_enlace', { navegador: nombre, tienda, linea }),
    never: 'Show the line only to the person, in this chat. Never put it in a file, ticket, email or other tool.' });
}

// ── forget_gateway ───────────────────────────────────────────────────────────────────────────────────────────────────

async function olvidarGateway(ctx, args, h) {
  const { gw } = h.proyecto(ctx);
  const g = gw ?? leerUltima(ctx.env, ctx.cwd);
  if (!g) return h.mal(ctx, h.SIN_GATEWAY.error);
  if (!/^[a-z0-9-]{6,40}$/.test(g.id)) return h.mal(ctx, 'unexpected_gateway_id');
  const hecho = [];
  if (leerCuenta(ctx.env, g)) {
    const c = conCuenta(ctx, h);
    if (!c.r) { const r = await c.w('revocar'); hecho.push(r.codigo === 200 ? 'account link revoked at Nonimo' : 'account link forgotten here (Nonimo did not answer; the holder can disconnect it from the email)'); }
    borrarCuenta(ctx.env, g);
  }
  // Only this Gateway's own files, by exact name (never a folder, never a pattern).
  const f = path.join(carpetaDeConfig(ctx.env), 'gateways', `${g.id}.json`);
  if (!noEsFicheroNormal(f) && fs.existsSync(f)) { fs.unlinkSync(f); hecho.push('saved panel key'); }
  olvidarAprobaciones(ctx.env, g.id);
  hecho.push('pending confirmations');
  let lineas = 0;
  if (args.remove_project_lines === 'yes') {
    if (!esProyecto(ctx.cwd)) return h.mal(ctx, 'no_project_folder');
    // (ORQ-52, P10) Removing the two lines while the app still reads them would break it: that is «disconnect», which puts the app back first.
    if (appConNonimo(ctx.cwd)) return h.mal(ctx, 'app_still_uses_the_gateway', { nothing_changed: true, next: 'Call disconnect: it puts the app back as it was, then removes these lines.' });
    const env = gatewayDelProyecto(ctx.cwd, ctx.env);
    if (env.gw && env.gw.base === g.base) lineas = quitarDelEnv(path.join(ctx.cwd, '.env'), ['NONIMO_GATEWAY_URL', 'NONIMO_GATEWAY_KEY']);
    olvidarCopia(ctx.env, ctx.cwd);
  }
  return h.res(ctx, { ok: true, forgotten: g.base, removed_here: hecho, ...(lineas ? { removed_from_project_env: ['NONIMO_GATEWAY_URL', 'NONIMO_GATEWAY_KEY'], note: 'The app now needs its own provider key and address again.' } : {}),
    untouched: 'The Gateway, its data and the subscription (cancel_subscription is separate).' });
}

export const H_R1 = {
  import_custom_terms: importarTerminos,
  open_panel: abrirPanel,
  finish_connection: terminarConexion,
  forget_gateway: olvidarGateway,
  install_extension: instalarExtension,
  disconnect: desconectar,
  async change_provider_key(ctx, args, h) { return h.ponerClave(ctx, args, 'cambiar_clave'); },
  async add_provider(ctx, args, h) { return h.accionDelGateway(ctx, { action: 'add_provider', provider: args.provider, ...(args.azure_resource ? { azure_resource: args.azure_resource } : {}) }); },
};
void codigo; void dentro;
