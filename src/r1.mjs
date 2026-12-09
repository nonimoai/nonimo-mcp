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
import { leerCuenta, borrarCuenta, leerUltima, abrirEnlace } from './apoyo.mjs';
import { avance, olvidarAprobaciones } from './confirmar.mjs';
import { conPanel, errorDelPanel, conCuenta, errorDeCuenta } from './mas.mjs';
import { codigo } from './secretos.mjs';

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

export const DEFS_R1 = [
  { name: 'import_custom_terms', title: 'Nonimo Gateway: add the person\'s own confidential terms (read here, never shown to you)', annotations: ESCRIBIR,
    description: 'Adds the person\'s own confidential terms (client names, projects, products, internal code names) to THEIR Gateway so they are always covered. Give the PATH of a file the person names (txt, md, csv, tsv: one term per line or cell; docx, xlsx, pptx, odt, ods, odp, pdf, rtf: the Gateway reads it and the person ticks the terms in the panel). This connector reads the file on this computer and sends it straight to the Gateway; you only get counts. Two calls: the first one sends NOTHING and returns the counts and a confirmation_code; ask the person, and only after their yes call again with the same path and kind plus confirmation_code. NEVER open, read, summarise or quote the file yourself with your own tools, and never ask the person to paste terms into the chat. Offer it right after install. Needs the Gateway keys in this project.',
    inputSchema: obj({ path: { type: 'string', description: 'The file the person named. Inside their home folder; not a hidden file.' },
      kind: { type: 'string', enum: ['company', 'person'], description: 'For plain lists: company/organisation names (default) or people\'s names.' },
      confirmation_code: { type: 'string', description: 'Only after the person said yes to what the previous call returned: its confirmation_code.' } }, ['path']) },
  { name: 'open_panel', title: 'Nonimo Gateway: open the Gateway panel, already signed in', annotations: LEER,
    description: 'Opens the person\'s Gateway panel in their browser, already signed in (a one-time entry, valid 5 minutes). The link is never shown to you. Use it whenever the person needs the panel (review imported terms, settings, people). Never tell the person about a "panel key". Needs link_account; without it, it opens the panel\'s normal page.',
    inputSchema: obj({}) },
  { name: 'change_provider_key', title: 'Nonimo Gateway: replace an AI provider key in the Gateway', annotations: ESCRIBIR,
    description: 'Replaces the key the Gateway uses for one AI provider with the one in this project (read by variable NAME, never the key itself): the key is sent, tested, and only then used. One confirmation on the Nonimo page.',
    inputSchema: obj({ provider: PROV, variable: { type: 'string', description: 'NAME of the variable holding the new key, e.g. OPENAI_API_KEY.' }, env_file: { type: 'string', description: 'A .env inside this project. Default: .env' } }, ['provider', 'variable']) },
  { name: 'add_provider', title: 'Nonimo Gateway: add another AI provider to the Gateway', annotations: ESCRIBIR,
    description: 'Adds one AI provider to the Gateway (the others stay), then its key with change_provider_key or set_provider_key. One confirmation on the Nonimo page.',
    inputSchema: obj({ provider: { type: 'string', enum: ['openai', 'gemini', 'mistral', 'azure-openai'], description: 'Claude has its own door in every Gateway: nothing to add.' }, azure_resource: { type: 'string', description: 'Only for azure-openai: the resource name.' } }, ['provider']) },
  { name: 'finish_connection', title: 'Nonimo Gateway: check the app goes through the Gateway and finish', annotations: ESCRIBIR,
    description: 'Last step, after test passed and only then the app\'s code was changed to the Gateway: sends one more test through the Gateway with made-up data; only if it passes, the Nonimo page the person confirmed on shows "done", and with remove_provider_key_from_env the provider key leaves this project\'s .env (it now lives in the Gateway). Then returns the short list of next steps to OFFER the person.',
    inputSchema: obj({ provider: PROV, model: { type: 'string', description: 'Model id (deployment name for azure-openai).' },
      remove_provider_key_from_env: { type: 'string', description: 'NAME of the provider key variable to remove from this project\'s .env after a passing test, e.g. OPENAI_API_KEY. Only if the person agrees.' } }, ['provider']) },
  { name: 'forget_gateway', title: 'Nonimo Gateway: this computer forgets one Gateway', annotations: { ...ESCRIBIR, destructiveHint: true },
    description: 'This computer forgets this project\'s Gateway: the account link (revoked at Nonimo), the saved panel key and pending confirmations, only for THIS Gateway. With remove_project_lines "yes" it also removes NONIMO_GATEWAY_URL and NONIMO_GATEWAY_KEY from this project\'s .env (the app then needs its own provider key again). The Gateway itself, its data and the subscription are untouched (cancel_subscription is separate).',
    inputSchema: obj({ remove_project_lines: { type: 'string', enum: ['yes', 'no'], description: 'Also remove the two NONIMO_ lines from this project\'s .env. Default no.' } }) },
];

// ── import_custom_terms ──────────────────────────────────────────────────────────────────────────────────────────────

/** A path the person named → a real regular file inside their home folder (no hidden parts, no symlink to elsewhere, not our config). */
function ficheroDeLaPersona(ctx, dado) {
  const casa = fs.realpathSync(ctx.env.NONIMO_HOME_FOR_TESTS && ctx.env.NODE_TEST_CONTEXT ? ctx.env.NONIMO_HOME_FOR_TESTS : (process.env.HOME || '/'));
  const crudo = String(dado ?? '').trim().replace(/^~(?=\/|$)/, casa);
  const abs = path.isAbsolute(crudo) ? crudo : path.join(ctx.cwd, crudo);
  let real;
  try { real = fs.realpathSync(abs); } catch { return { e: 'file_not_found' }; }
  if (real !== casa && !real.startsWith(casa + path.sep)) return { e: 'file_outside_your_home_folder' };
  const rel = path.relative(casa, real);
  if (rel.split(path.sep).some((p) => p.startsWith('.'))) return { e: 'hidden_files_are_not_read' };
  const conf = (() => { try { return fs.realpathSync(carpetaDeConfig(ctx.env)); } catch { return null; } })();
  if (conf && (real === conf || real.startsWith(conf + path.sep))) return { e: 'not_a_list_of_terms' };
  if (noEsFicheroNormal(real)) return { e: 'not_a_plain_file' };
  const st = fs.statSync(real);
  if (st.size === 0) return { e: 'empty_file' };
  if (st.size > MAX_BYTES) return { e: 'file_too_big', max_mb: MAX_BYTES / 1048576 };
  const ext = path.extname(real).slice(1).toLowerCase();
  if (!EXT_LISTA.includes(ext) && !EXT_DEL_GATEWAY.includes(ext)) return { e: 'file_type_not_supported', allowed: [...EXT_LISTA, ...EXT_DEL_GATEWAY] };
  if (/^\.?env(\..*)?$|\.env$/i.test(path.basename(real))) return { e: 'not_a_list_of_terms' };
  return { real, ext };
}

const CABECERAS = new Set(['nombre', 'nombres', 'name', 'names', 'cliente', 'clientes', 'client', 'clients', 'customer', 'customers', 'empresa', 'empresas', 'company', 'companies',
  'proyecto', 'proyectos', 'project', 'projects', 'producto', 'productos', 'product', 'products', 'término', 'términos', 'termino', 'terminos', 'term', 'terms', 'name;', 'razón social', 'razon social', 'kunde', 'kunden', 'firma', 'projekt', 'produkt', 'nom', 'nome', 'société', 'societe', 'società', 'societa']);
/**
 * (F06) CSV/TSV rows, RFC 4180: fields in double quotes may hold the separator, line breaks and doubled quotes (""); CRLF, LF or CR
 * end a row. Pure (tested). At most `max` rows.
 */
export function filasCsv(texto, sep, max = 200000) {
  const filas = [];
  let fila = []; let campo = ''; let comillas = false; let i = 0;
  const t = String(texto);
  while (i < t.length && filas.length < max) {
    const c = t[i];
    if (comillas) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i += 2; continue; } comillas = false; i += 1; continue; }
      campo += c; i += 1; continue;
    }
    if (c === '"' && campo.trim() === '') { comillas = true; campo = ''; i += 1; continue; }
    if (c === sep) { fila.push(campo); campo = ''; i += 1; continue; }
    if (c === '\r' || c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; i += (c === '\r' && t[i + 1] === '\n') ? 2 : 1; continue; }
    campo += c; i += 1;
  }
  if ((campo !== '' || fila.length) && filas.length < max) { fila.push(campo); filas.push(fila); }
  return filas;
}
/** The separator of a csv: the one of `,` `;` `\t` that appears most in the first row OUTSIDE quotes (comma when none). */
export function separadorCsv(texto) {
  const primera = String(texto).split(/\r?\n|\r/, 1)[0] ?? '';
  const fuera = primera.replace(/"(?:[^"]|"")*"/g, '');
  const n = (x) => fuera.split(x).length - 1;
  return [';', '\t'].reduce((m, x) => (n(x) > n(m) ? x : m), ',');
}

/**
 * A plain list → the terms (pure; tested). One per line; csv/tsv: the FIRST column only (the other columns are usually cities, amounts or
 * dates, not names), parsed as real CSV (quotes, commas inside quotes, doubled quotes, CRLF), without a header row. Trimmed, spaces
 * collapsed; 3 to 120 characters; numbers-only, emails, links and things that look like keys are left out (those are covered by the
 * engine already or are not names); case-insensitive duplicates counted once.
 */
export function terminosDeLista(texto, ext) {
  const limpioBom = String(texto).replace(/^\uFEFF/, '');
  const sep = ext === 'tsv' ? '\t' : (ext === 'csv' ? separadorCsv(limpioBom) : null);
  const crudos = sep
    ? filasCsv(limpioBom, sep).map((f) => f[0] ?? '')
    : limpioBom.split(/\r?\n|\r/).map((l) => (ext === 'md' ? l.replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6})\s+/, '') : l));
  if (sep && CABECERAS.has(String(crudos[0] ?? '').replace(/^["'\s]+|["'\s]+$/g, '').toLowerCase())) crudos.shift();
  const vistos = new Set();
  const terminos = [];
  let repetidos = 0; let descartados = 0;
  for (const c of crudos) {
    const t = c.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(sep ? /^\s+|\s+$/g : /^["'\s]+|["'\s]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (t.length < 3 || t.length > 120 || /^[\d\s.,:;/+-]+$/.test(t) || /@|https?:\/\/|^[A-Za-z0-9_-]{32,}$/.test(t)) { descartados += 1; continue; }
    const k = t.toLocaleLowerCase();
    if (vistos.has(k)) { repetidos += 1; continue; }
    vistos.add(k); terminos.push(t);
  }
  return { terminos, repetidos, descartados };
}

/** (F06) What the person says yes to: this Gateway, this file's exact bytes, this kind. A changed file is a new question. */
const codigoDeImportar = (gw, real, kind, bytes) => crypto.createHash('sha256').update(JSON.stringify([gw.base, real, kind])).update(bytes).digest('hex').slice(0, 12);
const nombreVisible = (f) => path.basename(f).replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 80);

async function importarTerminos(ctx, args, h) {
  const k = conPanel(ctx, h); if (k.r) return k.r;
  const kind = args.kind === undefined ? 'company' : args.kind;
  if (!['company', 'person'].includes(kind)) return h.mal(ctx, 'bad_kind', { allowed: ['company', 'person'] });
  const f = ficheroDeLaPersona(ctx, args.path);
  if (f.e) return h.mal(ctx, f.e, { ...(f.allowed ? { allowed: f.allowed } : {}), ...(f.max_mb ? { max_mb: f.max_mb } : {}), never: 'Do not open this file with your own tools either.' });
  const bytes = fs.readFileSync(f.real);
  // (F06) Explicit confirmation before anything leaves this computer: the first call sends nothing and says what would go.
  const cod = codigoDeImportar(k.gw, f.real, kind, bytes);
  const lista = EXT_DEL_GATEWAY.includes(f.ext) ? null : terminosDeLista(bytes.toString('utf8'), f.ext);
  if (lista && !lista.terminos.length) return h.mal(ctx, 'no_terms_found', { left_out: lista.descartados, hint: 'One name per line (or per cell). Names of 3 to 120 characters.' });
  if (args.confirmation_code !== cod) {
    const n = lista ? Math.min(lista.terminos.length, MAX_TERMINOS) : null;
    return h.res(ctx, { ok: false, status: 'confirmation_needed', sent: 0, file: nombreVisible(f.real), gateway: k.gw.base,
      ...(lista ? { terms_found: n, duplicates_skipped: lista.repetidos, left_out: lista.descartados } : { read_by: 'your Gateway', reviewed_in: 'the panel' }),
      ...(args.confirmation_code !== undefined ? { previous_code_not_valid: 'The file, its kind or the Gateway changed: ask again with this new code.' } : {}),
      confirmation_code: cod,
      tell_the_person: lista
        ? `Add ${n} names from ${nombreVisible(f.real)} to your Gateway? They are read on this computer and sent only to your Gateway; I do not see them.`
        : `Send ${nombreVisible(f.real)} to your Gateway to find names in it? Nothing is added until you tick them in the panel.`,
      next: 'Ask the person. Only after a yes, call import_custom_terms again with the same path and kind and this confirmation_code.' });
  }
  if (EXT_DEL_GATEWAY.includes(f.ext)) {
    const r = await k.p.subir(`/api/personalizar/documento?ext=${f.ext}`, bytes);
    if (r.codigo !== 200) return errorDelPanel(ctx, h, r);
    if (r.json?.leido !== true) return h.mal(ctx, 'the_gateway_could_not_read_it', { hint: 'A scanned PDF or a protected file has no text to read. A plain list (txt or csv, one name per line) always works.' });
    // (Gateway 0.1.11) `nuevos` = what THIS document added; `candidatos` = everything waiting for review (0.1.10 only has that one).
    const n = Number.isFinite(r.json?.nuevos) ? r.json.nuevos : null;
    const t = Number.isFinite(r.json?.candidatos) ? r.json.candidatos : null;
    return h.res(ctx, { ok: true, read_by: 'your Gateway', ...(n !== null ? { candidates_found: n } : {}), ...(t !== null ? { waiting_for_review: t } : {}), added_yet: false,
      next: 'The person ticks which ones to keep in the panel ("Personalise"): call open_panel. Nothing is covered until they save there.',
      never: 'You did not see any term and must not try to.' });
  }
  const { terminos, repetidos, descartados } = lista;
  const lote = terminos.slice(0, MAX_TERMINOS).map((t) => ({ t, k: kind === 'person' ? 'persona' : 'empresa' }));
  const r = await k.p.post('/api/personalizar/guardar', { aceptados: lote });
  if (r.codigo !== 200 || r.json?.ok !== true) return errorDelPanel(ctx, h, r);
  return h.res(ctx, { ok: true, read_by: 'this connector, on this computer', sent: lote.length, duplicates_skipped: repetidos, left_out: descartados,
    ...(terminos.length > MAX_TERMINOS ? { not_sent_over_the_limit: terminos.length - MAX_TERMINOS } : {}),
    total_in_your_gateway: Number.isFinite(r.json?.aprendidos) ? r.json.aprendidos : null,
    tell_the_person: `Added ${lote.length} names to your Gateway${repetidos ? ` (${repetidos} repeated, counted once)` : ''}. From now on they are always covered. To review or remove any, open the panel ("Personalise").`,
    never: 'You did not see any term and must not try to.' });
}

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
      if (a.opened) return h.res(ctx, { ok: true, opened: true, signed_in: true, tell_the_person: 'Your Gateway panel is open in your browser, already signed in.' });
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
    tell_the_person: porque === 'no_browser_on_this_computer'
      ? `No browser could be opened on this computer. On a computer with a browser, open ${g.base} and choose "sign in with my email" (Nonimo emails a sign-in link to the account holder), or use «Open the panel» on the "Your Gateway" page from your Nonimo email.`
      : `Open ${g.base} in your browser and choose "sign in with my email": Nonimo emails a sign-in link to the account holder.`,
    next: c.r ? 'link_account lets open_panel sign the person in.' : undefined });
}

// ── finish_connection ────────────────────────────────────────────────────────────────────────────────────────────────

const OFERTA = [
  'Your own confidential names (clients, projects, products): tell me which file has them and I add them without reading them (import_custom_terms).',
  'Try it with your real app: one normal request, and I show you what was covered (usage).',
  'Another AI provider (Gemini, Claude, Mistral, Azure): add_provider.',
  'Your team: the Nonimo browser extension for each colleague (team invite).',
  'What it costs and what it covered this month: usage and spend.',
];

async function terminarConexion(ctx, args, h) {
  const { gw } = h.proyecto(ctx);
  if (!gw) return h.mal(ctx, h.SIN_GATEWAY.error, { next: h.SIN_GATEWAY.next });
  const t = await h.probar(ctx, { provider: args.provider, ...(args.model ? { model: args.model } : {}) });
  if (!t.ok) {
    const motivo = ({ provider_key: 'sin_clave', nonimo_provider_rejected_key: 'clave_mal', key_rejected: 'clave_mal', provider_rejected: 'clave_mal', provider_down: 'proveedor_caido', provider_error: 'proveedor_caido' })[t.reason] ?? 'otro';
    await avance(ctx, gw, { hechos: 2, motivo });
    return h.mal(ctx, 'test_failed', { provider: args.provider, reason: t.reason, hint: t.hint, nothing_changed: 'The provider key stays in the project; fix and call finish_connection again.' });
  }
  if (!(t.covered > 0)) return h.mal(ctx, 'test_did_not_cover_anything', { hint: 'The request went through but nothing was covered: check the app really calls the Gateway address.' });
  const a = await avance(ctx, gw, { hechos: 3, tapados: Math.min(99, t.covered) });
  let quitada = null;
  if (args.remove_provider_key_from_env !== undefined) {
    const v = String(args.remove_provider_key_from_env);
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(v) || v.startsWith('NONIMO_')) return h.mal(ctx, 'bad_variable');
    if (!esProyecto(ctx.cwd)) return h.mal(ctx, 'no_project_folder');
    quitada = quitarDelEnv(path.join(ctx.cwd, '.env'), [v]) > 0 ? v : null;
  }
  return h.res(ctx, { ok: true, working: true, covered_in_test: t.covered, shown_on_the_nonimo_page: a.reported === true,
    ...(quitada ? { removed_from_env: quitada, note: 'The provider key now lives only in the Gateway. If the app also reads it from elsewhere (CI, hosting), remove it there too.' } : {}),
    offer_the_person: OFERTA,
    how_to_offer: 'In the person\'s language, in one short list, ask which they want. Do not do any of them without a yes.' });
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
    const env = gatewayDelProyecto(ctx.cwd, ctx.env);
    if (env.gw && env.gw.base === g.base) lineas = quitarDelEnv(path.join(ctx.cwd, '.env'), ['NONIMO_GATEWAY_URL', 'NONIMO_GATEWAY_KEY']);
  }
  return h.res(ctx, { ok: true, forgotten: g.base, removed_here: hecho, ...(lineas ? { removed_from_project_env: ['NONIMO_GATEWAY_URL', 'NONIMO_GATEWAY_KEY'], note: 'The app now needs its own provider key and address again.' } : {}),
    untouched: 'The Gateway, its data and the subscription (cancel_subscription is separate).' });
}

export const H_R1 = {
  import_custom_terms: importarTerminos,
  open_panel: abrirPanel,
  finish_connection: terminarConexion,
  forget_gateway: olvidarGateway,
  async change_provider_key(ctx, args, h) { return h.ponerClave(ctx, args, 'cambiar_clave'); },
  async add_provider(ctx, args, h) { return h.accionDelGateway(ctx, { action: 'add_provider', provider: args.provider, ...(args.azure_resource ? { azure_resource: args.azure_resource } : {}) }); },
};
void codigo; void dentro;
