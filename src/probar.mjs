// Send ONE file of the person through their Gateway, as their app would, and show them what leaves and what comes back:
// the tool `test_file`, and `nonimo-mcp probar --fichero <path>` from the terminal.
// The text belongs to the person, and the assistant that runs this is another AI service: so the assistant gets COUNTS and types only, always. The
// result is opened for the person, on their computer; `probar --mostrar` prints it in THEIR terminal (src/terminal-probar.mjs), never in a result.
// Nothing goes to the AI provider unless it is asked for apart (send «yes»): the text leaves masked, but a name may still be in view, and the
// person sees that first.
// The names left in view are looked for here, in the masked text, by their form only. The person decides: nothing is added without their yes,
// and what is added WAITS in their dashboard until they tick it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { porElGateway } from './red.mjs';
import { carpetaDeConfig, desdeSuCasa, enSuCasa, escribirSeguro, noEsFicheroNormal, rutaUltimaPrueba, borrarUltimaPrueba, MS_ULTIMA_PRUEBA } from './config.mjs';
import { conPanel, errorDelPanel } from './mas.mjs';
import { H_R1 } from './r1.mjs';
import { EN_EL_REPO } from './confirmar.mjs';
import { porQueNo } from './vocabulario.mjs';
import { abrirFichero } from './apoyo.mjs';
import { texto as T, lenguaDe } from './textos.mjs';
import { codigo, CODIGOS } from './secretos.mjs';
import { PROVEEDORES, proveedoresDe } from './herramientas.mjs';

/** Read here up to this size. How much the Gateway shows at a time is the Gateway's own limit (4 KB up to 0.1.14): it says so with a 413. */
export const MAX_BYTES_PRUEBA = 32 * 1024;
const EXT_TEXTO = ['txt', 'md', 'csv', 'tsv', 'json', 'eml', 'log', 'html', 'xml', 'yaml', 'yml'];
const MAX_A_LA_VISTA = 20;

const ETIQUETA = /\[[\p{Lu}\d_]+_\d+\]/gu;
// Acronyms anybody uses: never a name of the company.
const SIGLAS_COMUNES = new Set('IVA IRPF NIF CIF DNI NIE IBAN BIC SWIFT RGPD LOPD GDPR DPO EIPD DPIA PDF CSV XML JSON HTML HTTP HTTPS URL API SDK IA AI IT RRHH HR CEO CFO CTO EUR USD GBP AUD CHF UE EU EEUU USA US UK SL SA SLU SAS GMBH AG LTD LLC INC VAT TVA MWST USt ID OK FAQ PM AM CET GMT UTC KG KM CM MM M2 M3 KW ASAP FYI TBD RE FW CC'.split(' ').map((x) => x.toUpperCase()));
// Words that start a sentence with a capital and are not part of the name after them, and days and months.
const ARRANQUE = new Set('el la lo los las un una al del de en con por para si no hola y o su sus mi este esta the a an in on at for to if please dear hello hi and or our your my this that le les une des du au en pour avec bonjour cher chère il lo gli i uno una ciao per con o os um uma ao na no em com para olá caro cara'.split(' '));
const CALENDARIO = new Set('lunes martes miércoles jueves viernes sábado domingo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december lundi mardi mercredi jeudi vendredi samedi dimanche lunedì martedì mercoledì giovedì venerdì sabato domenica segunda terça quarta quinta sexta internet email'.split(' '));
const NEXOS = new Set('de del di da do dos du des la los y e et and of the von der'.split(' '));
/** «Lo del Plan Halcón» → «Plan Halcón»; «El IVA» → «IVA». */
function sinArranque(x) {
  const ws = x.split(' ');
  if (!ARRANQUE.has(ws[0].toLowerCase()) || ws.length < 2) return x;
  ws.shift();
  while (ws.length > 1 && NEXOS.has(ws[0])) ws.shift();
  return ws.join(' ');
}
const NEXO = '(?:de|del|de la|de los|di|da|do|dos|du|des|la|y|e|et|and|of|the|von|der)';
const PALABRA = '\\p{Lu}[\\p{L}\\d’\'-]{1,40}';

/**
 * What still reads like a name in the masked text: quoted names, codes (EX-19), acronyms (UGT), capitalised names of two or more words and, where
 * capitals mean a name (not in German), one capitalised word inside a sentence. Only a suggestion: the person decides. Pure; tested.
 */
export function nombresALaVista(tapado, max = MAX_A_LA_VISTA) {
  const t = String(tapado).replace(ETIQUETA, ' ¤ ');
  const aleman = (t.match(/\b(der|die|das|und|ist|nicht|mit|für|wir|ein|eine)\b/g) ?? []).length >= 3;
  const vistos = new Map();
  const apuntar = (x, revisar = true) => {
    const s = x.replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, '');
    const k = s.toLocaleLowerCase();
    if (s.length < 2 || s.length > 60 || vistos.has(k) || (revisar && porQueNo(s, { codigo: /\d/.test(s) }))) return;
    vistos.set(k, s);
  };
  let r = t;
  const pasar = (re, f) => { r = r.replace(re, (...m) => { f(m); return ' ¤ '; }); };
  pasar(/[«“"„]\s*([^«»“”"„\n¤]{2,40}?)\s*[»”"“]/gu, (m) => { if (/^\p{Lu}/u.test(m[1])) apuntar(m[1]); });
  pasar(/(?<![\p{L}\d-])\p{Lu}{1,5}-\d{1,5}\p{Lu}?(?![\p{L}\d-])/gu, (m) => apuntar(m[0], false));
  // Names of two or more words, on one line. Titles of a list («1. The crane…») start a line like any sentence: the first word alone never counts.
  pasar(new RegExp(`(?<![\\p{L}\\d])${PALABRA}(?:[ ]+(?:${NEXO}[ ]+)?${PALABRA})+(?![\\p{L}\\d])`, 'gu'), (m) => {
    if (/^\p{Lu}+( \p{Lu}+)+$/u.test(m[0])) { if (m[0].length <= 12) apuntar(m[0], false); return; }   // «IG BCE»; a heading in capitals is not a name
    const s = sinArranque(m[0]);
    if (!aleman && !SIGLAS_COMUNES.has(s)) apuntar(s, !/^\p{Lu}{3,6}$/u.test(s));
  });
  pasar(/(?<![\p{L}\d])\p{Lu}{2,6}(?![\p{L}\d])/gu, (m) => { if (!SIGLAS_COMUNES.has(m[0])) apuntar(m[0], false); });
  if (!aleman) for (const m of r.matchAll(new RegExp(`(?<=[\\p{Ll}\\d,;)] )${PALABRA}(?![\\p{L}\\d])`, 'gu'))) if (!CALENDARIO.has(m[0].toLowerCase())) apuntar(m[0]);
  return [...vistos.values()].slice(0, max);
}

/** The path the person named → a plain text file inside their home folder, never a hidden one, a .env or our own config. */
function ficheroDePrueba(ctx, dado) {
  const casa = fs.realpathSync(EN_EL_REPO && ctx.env.NONIMO_HOME_FOR_TESTS && ctx.env.NODE_TEST_CONTEXT ? ctx.env.NONIMO_HOME_FOR_TESTS : os.homedir());
  const crudo = desdeSuCasa(dado, casa);
  if (!crudo) return { e: 'file_needed' };
  let real; try { real = fs.realpathSync(path.resolve(ctx.cwd, crudo)); } catch { return { e: 'file_not_found' }; }
  const rel = enSuCasa(casa, real);
  if (!rel) return { e: 'file_outside_your_home_folder' };
  if (rel.split(path.sep).some((p) => p.startsWith('.')) || /\.env$/i.test(real)) return { e: 'hidden_files_are_not_read' };
  try { if ((real + path.sep).startsWith(fs.realpathSync(carpetaDeConfig(ctx.env)) + path.sep)) return { e: 'hidden_files_are_not_read' }; } catch { /* no config yet */ }
  if (noEsFicheroNormal(real)) return { e: 'not_a_plain_file' };
  if (!EXT_TEXTO.includes(path.extname(real).slice(1).toLowerCase())) return { e: 'file_type_not_supported', mas: { allowed: EXT_TEXTO, hint: 'A text file. For a Word or PDF document, the person saves its text as .txt first.' } };
  const bytes = fs.readFileSync(real);
  if (bytes.length > MAX_BYTES_PRUEBA) return { e: 'file_too_big', mas: { max_kb: MAX_BYTES_PRUEBA / 1024, hint: 'Test with a shorter piece of it.' } };
  const texto = bytes.toString('utf8').replace(/^﻿/, '');
  if (!texto.trim()) return { e: 'empty_file' };
  if (texto.includes('\u0000') || texto.includes('�')) return { e: 'not_a_text_file' };
  // The name as it was given: a link must not tell the name of the file behind it.
  return { texto, nombre: path.basename(crudo).replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 80) };
}

/**
 * What the person's provider would receive, from the Gateway itself (nothing goes to the provider). → {tapado, n, tipos} or {r}.
 * The text goes WHOLE, as the real request does: in pieces the labels would start again in each one, and what is shown would not be what leaves.
 */
async function tapar(ctx, h, p, texto) {
  const r = await p.post('/api/ejemplo', { texto });
  if (r.codigo === 413) return { r: h.mal(ctx, 'text_too_long_for_this_gateway', { nothing_sent: true, hint: 'This Gateway shows about 4 KB of text at a time (some 600 words). The person saves a shorter piece of it as a .txt and tests with that.' }) };
  if (r.codigo === 429) return { r: h.mal(ctx, 'too_many_tests_in_a_minute', { nothing_sent: true, next: 'Wait a minute, then call this again once with the same arguments.' }) };
  if (r.codigo !== 200) return { r: errorDelPanel(ctx, h, r) };
  // A Gateway from before this existed ignores the text and answers with its own example: never shown as if it were the person's.
  if (r.json?.antes !== texto || typeof r.json.despues !== 'string') return { r: h.mal(ctx, 'this_gateway_cannot_show_it', { nothing_sent: true, next: 'This needs a newer Gateway: gateway_action update. Meanwhile, test checks the Gateway with made-up data.' }) };
  if (r.json.bloqueada === true) return { r: h.mal(ctx, 'blocked_by_the_gateway_rules', { nothing_sent: true, hint: 'The person\'s own Gateway settings block this text: it would not leave.' }) };
  let n = 0; const tipos = {};
  for (const [k, v] of Object.entries(r.json.tapados_por_tipo ?? {})) if (/^[a-z_]{2,40}$/.test(k) && Number.isFinite(v)) { tipos[k] = v; n += v; }
  return { tapado: r.json.despues, n, tipos };
}

const INSTRUCCION = 'Summarise the text in its own language in five short lines at most. Keep every name, code and label exactly as written.';

/** The real request, as the person's app would make it. → {ok, respuesta, tapados, devueltos} or {r}. */
async function enviar(ctx, h, k, ajustes, args, texto) {
  const listos = proveedoresDe(ajustes).filter((x) => x.clave && PROVEEDORES[x.id]);
  const el = args.provider ? listos.find((x) => x.id === args.provider) : (listos.find((x) => x.principal) ?? listos[0]);
  if (!el) return { r: h.mal(ctx, args.provider ? 'provider_not_served_by_this_gateway' : 'provider_key_missing_in_gateway', { nothing_sent: true, providers_ready: listos.map((x) => x.id), next: 'Pass one of providers_ready as provider, or leave send out to see only what would be masked.' }) };
  const P = PROVEEDORES[el.id];
  const modelo = /^[A-Za-z0-9._:/-]{1,80}$/.test(args.model ?? '') ? args.model : P.modelo;
  if (!modelo) return { r: h.mal(ctx, 'model_required', { nothing_sent: true, hint: 'For Azure OpenAI pass the deployment name as model.' }) };
  const anth = P.puerta === 'anthropic';
  const cuerpo = anth ? { model: modelo, max_tokens: 500, system: INSTRUCCION, messages: [{ role: 'user', content: texto }] }
    : { model: modelo, max_tokens: 500, messages: [{ role: 'system', content: INSTRUCCION }, { role: 'user', content: texto }] };
  const r = await porElGateway(k.gw, k.clave, anth ? 'anthropic' : 'openai', cuerpo, el.multi ? el.id : null);
  if (r.codigo !== 200) return { r: h.mal(ctx, 'test_failed', { provider: el.id, http: r.codigo, reason: codigo(r.json?.error?.type ?? r.json?.error?.legacy_type ?? r.json?.error ?? r.error, CODIGOS) }) };
  const respuesta = anth ? (Array.isArray(r.json?.content) ? r.json.content : []).map((b) => (typeof b?.text === 'string' ? b.text : '')).join('') : String(r.json?.choices?.[0]?.message?.content ?? '');
  const cab = (x) => { const v = r.cabeceras?.get?.(x); return v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null; };
  return { ok: true, proveedor: el.id, respuesta, tapados: cab('x-nonimo-tapados'), devueltos: cab('x-nonimo-devueltos') };
}

export const DEF_PROBAR = { name: 'test_file', title: 'Nonimo Gateway: test with one file and show what is masked', annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  description: 'Needs the Gateway connected in this project. Shows the person what their Gateway would mask in one text file they name: what their AI provider would receive. Read on this computer, never by you: you get counts and types, never the text or the names, and the result opens for the person. Nothing goes to the AI provider. Then it offers to add the names left in view to their vocabulary. With send "yes" the masked text does go to their own AI provider, as their app would send it, and the result has the answer too: first tell them that, and that a name may still be in view, and do it only after a yes. It costs a fraction of a cent on their AI provider account.',
  inputSchema: { type: 'object', properties: {
    path: { type: 'string', description: 'The text file the person named (txt, md, csv, json, eml…; about 4 KB of text, some 600 words).' },
    send: { type: 'string', enum: ['yes', 'no'], description: 'Default no. "yes" only after the person has seen the result without it and said yes to sending the masked text to their AI provider.' },
    add: { type: 'string', description: 'Only after the person said yes to adding the names left in view: "all", or the ones they chose, separated by commas. Sends nothing to the AI provider. The names wait in the dashboard until the person ticks them.' },
    provider: { type: 'string', enum: ['openai', 'anthropic', 'gemini', 'azure-openai', 'mistral'], description: 'Optional: by default the Gateway\'s main one.' },
    model: { type: 'string', description: 'Model id. Required for azure-openai (the deployment name).' } }, required: ['path'], additionalProperties: false } };

/** A name the person chose: a whole word (or words) of their file, and not a common word that would get in the way of everything. */
function elegible(x, aLaVista, texto) {
  if (aLaVista.some((y) => y.toLocaleLowerCase() === x.toLocaleLowerCase())) return true;
  return x.length >= 2 && x.length <= 120 && !porQueNo(x, { codigo: /\d/.test(x) })
    && new RegExp(`(?<![\\p{L}\\d])${x.replace(/[.*+?^${}()|[\]\\-]/g, (c) => (c === '-' ? '-' : `\\${c}`))}(?![\\p{L}\\d])`, 'iu').test(texto);
}

const unaLinea = (xs) => xs.join(', ');

async function anadir(ctx, h, k, args, aLaVista, texto) {
  const L = lenguaDe(ctx);
  const pedidos = String(args.add).trim().toLowerCase() === 'all' ? aLaVista
    : [...new Set(String(args.add).split(',').map((x) => x.trim()).filter((x) => elegible(x, aLaVista, texto)))];
  if (!pedidos.length) return h.mal(ctx, 'nothing_to_add', { hint: 'None of those names is in this file. To add other names: import_custom_terms, or by hand in Customise.' });
  const pz = await k.p.get('/api/personalizar');
  if (pz.codigo !== 200) return errorDelPanel(ctx, h, pz);
  if (pz.json?.propia === true) return h.mal(ctx, 'gateway_uses_a_fixed_list', { tell_the_person: T(L, 'im_lista_fija') });
  const panel = async () => { try { return JSON.parse((await H_R1.open_panel(ctx, { section: 'customize' }, h)).content[0].text); } catch { return {}; } };
  if (pz.json?.proponer !== true) {
    const a = await panel();
    return h.res(ctx, { ok: false, status: 'not_added', sent: 0, panel_opened: a.opened === true, tell_the_person: T(L, a.opened === true ? 'im_viejo' : 'im_viejo_enlace', { enlace: a.panel ?? k.gw.base }) });
  }
  const r = await k.p.post('/api/personalizar/proponer', { candidatos: pedidos.map((t) => ({ t, k: 'empresa' })), origen: 'conector', archivos: 1 });
  if (r.codigo !== 200 || r.json?.ok !== true) return errorDelPanel(ctx, h, r);
  const n = Number.isFinite(r.json.propuestos) ? r.json.propuestos : pedidos.length;
  if (!n) return h.res(ctx, { ok: true, waiting_in_the_dashboard: 0, next: 'Those names were already in the vocabulary, or already waiting in the dashboard (open_panel, section customize). Tell the person so.' });
  const a = await panel();
  return h.res(ctx, { ok: true, waiting_in_the_dashboard: n, panel_opened: a.opened === true,
    tell_the_person: [T(L, 'im_revisar', { n }), T(L, a.opened === true ? 'im_revisar_abierto' : 'im_revisar_enlace', { enlace: a.panel ?? k.gw.base })].join(' '),
    next: 'Show tell_the_person as it is. Nothing is masked until the person ticks the names and saves: do not say they are masked already.' });
}

export async function probarFichero(ctx, args, h) {
  const k = conPanel(ctx, h); if (k.r) return k.r;
  const L = lenguaDe(ctx);
  const f = ficheroDePrueba(ctx, args.path);
  if (f.e) return h.mal(ctx, f.e, { nothing_sent: true, ...(f.mas ?? {}) });
  const s = await tapar(ctx, h, k.p, f.texto);
  if (s.r) return s.r;
  const aLaVista = nombresALaVista(s.tapado);
  if (args.add !== undefined) return anadir(ctx, h, k, args, aLaVista, f.texto);
  let e = null;
  if (args.send === 'yes') {
    if (!k.clave) return h.mal(ctx, h.SIN_GATEWAY.error, { next: h.SIN_GATEWAY.next });
    const a = await k.p.get('/api/ajustes');
    if (a.codigo !== 200) return errorDelPanel(ctx, h, a);
    e = await enviar(ctx, h, k, a.json, args, f.texto);
    if (e.r) return e.r;
  }
  const tapados = e?.tapados ?? s.n;
  const resumen = e ? T(L, 'pf_resumen', { f: f.nombre, tapados, devueltos: e.devueltos ?? 0 }) : T(L, 'pf_resumen_sin', { f: f.nombre, tapados });
  const out = { ok: true, file: f.nombre, sent_to_the_provider: Boolean(e), ...(e ? { provider: e.proveedor } : {}), masked_on_the_way_out: tapados, ...(e ? { returned_in_the_answer: e.devueltos } : {}),
    masked_by_type: s.tipos, names_left_in_view: aLaVista.length };
  const partes = [`── ${T(L, 'pf_t_sale')} ──`, s.tapado.trimEnd(), '', ...(e ? [`── ${T(L, 'pf_t_vuelve')} ──`, e.respuesta.trimEnd(), ''] : []),
    ...(aLaVista.length ? [`── ${T(L, 'pf_t_vista')} ──`, ...aLaVista, ''] : [])].join('\n');
  // Their own terminal (`--mostrar`): printed there, nothing saved. `ctx.enSuTerminal` is set only by src/terminal-probar.mjs, never by the MCP server.
  if (typeof ctx.enSuTerminal === 'function') {
    ctx.enSuTerminal(ctx.secretos.tapar([resumen, '', partes, ...(aLaVista.length ? [T(L, 'pf_anadir', { lista: unaLinea(aLaVista), n: aLaVista.length })] : [])].join('\n')));
    return h.res(ctx, out);
  }
  // For the person only: one file in their private folder, never in the project; gone with the next test, after MS_ULTIMA_PRUEBA, or on disconnect.
  const ruta = rutaUltimaPrueba(ctx.env);
  fs.mkdirSync(carpetaDeConfig(ctx.env), { recursive: true, mode: 0o700 });
  // A key the Gateway does not know stays in the text: hidden here too, so it is not copied into one more file.
  escribirSeguro(ruta, ctx.secretos.tapar([resumen, '', partes].join('\n')), 0o600);
  setTimeout(() => borrarUltimaPrueba(ctx.env, MS_ULTIMA_PRUEBA), MS_ULTIMA_PRUEBA + 1000).unref();
  const abierto = await abrirFichero(ctx.env, ruta);
  return h.res(ctx, { ...out, result_opened: abierto, ...(abierto ? {} : { result_file: ruta }),
    tell_the_person: [resumen, T(L, abierto ? 'pf_abierto' : 'pf_guardado', { ruta }), aLaVista.length ? T(L, 'pf_anadir_sin', { n: aLaVista.length }) : null].filter(Boolean).join(abierto ? ' ' : '\n'),
    next: `Show tell_the_person as it is. Never open or read the result or the file yourself: they hold the person's text.${aLaVista.length ? ' Only after the person says yes: test_file with the same path and add = "all", or the names they tell you.' : ''}${e ? '' : ' If they want to see the answer of their AI provider too: tell them the masked text goes to it, and that a name may still be in view; only after a yes, the same call with send "yes".'}` });
}
