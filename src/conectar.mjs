// 0.2.3 · F08 / AG11-01 (ORQ-52, Joaquín insists) · Connect a project FROM THE TERMINAL, with no MCP server loaded:
//
//   npx -y @nonimo/mcp@0.2.3 conectar --gateway <https://<id>.gw.nonimo.ai | id> [--proyecto <folder>]
//   npx -y @nonimo/mcp@0.2.3 conectar --terminar [--proyecto <folder>] [--quitar-clave OPENAI_API_KEY]
//
// The assistant runs it with its own shell tool, so nothing has to be installed, restarted or pasted twice. It runs the SAME tools as
// the MCP server (herramientas.mjs · ejecutar), in the safe order: link_account (a 6-letter code; the account holder confirms ONCE on the
// Nonimo page) → install_keys (the Gateway keys into the project's .env, the provider key into the Gateway) → test through the Gateway.
// It never changes the app's code: it prints what to change, and only after a passing test. `--terminar` = finish_connection once the
// app is changed. Keys are never printed (every result goes through Secretos.tapar, and only chosen fields are printed).
// Exit codes: 0 done · 2 waiting for the account holder to confirm on the Nonimo page (run the SAME command again: same code) · 1 error.
import fs from 'node:fs';
import path from 'node:path';
import { ejecutar } from './herramientas.mjs';
import { Secretos } from './secretos.mjs';
import { leerEnv } from './config.mjs';
import { VERSION } from './servidor.mjs';

const NPX = `npx -y @nonimo/mcp@${VERSION}`;

export const USO = [
  'Usage:',
  `  ${NPX} conectar --gateway <https://<id>.gw.nonimo.ai or id> [--proyecto <folder>]`,
  `  ${NPX} conectar --terminar [--proyecto <folder>] [--quitar-clave <VARIABLE>]`,
  'Options: --proveedor openai|anthropic|gemini|azure-openai|mistral  --variable <NAME>  --region eu|au  --asistente <name>  --esperar <seconds>  --json',
].join('\n');

/** The variables a provider key is usually in, by provider (the first one present in the project's .env or the environment wins). */
const VARIABLES = {
  openai: ['OPENAI_API_KEY'], anthropic: ['ANTHROPIC_API_KEY'], gemini: ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GENAI_API_KEY'],
  'azure-openai': ['AZURE_OPENAI_API_KEY', 'AZURE_OPENAI_KEY'], mistral: ['MISTRAL_API_KEY'],
};
const OPCIONES = { gateway: 'gateway', proyecto: 'proyecto', project: 'proyecto', proveedor: 'proveedor', provider: 'proveedor', variable: 'variable', region: 'region',
  asistente: 'asistente', assistant: 'asistente', esperar: 'esperar', wait: 'esperar', 'quitar-clave': 'quitar', 'remove-key': 'quitar' };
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

/**
 * Run the subcommand. `escribir(line)` prints one line. Returns the exit code. Pure apart from the tools it calls (tested with a fake
 * Worker and a fake Gateway).
 */
export async function conectar(argv, { env, cwd, escribir = (l) => process.stdout.write(l + '\n') }) {
  const o = leerOpciones(argv);
  const decir = (l) => { if (!o.json) escribir(l); };
  const fin = (codigo, resultado) => { if (o.json) escribir(JSON.stringify(resultado)); return codigo; };
  if (o.error) { escribir(o.error); escribir(USO); return 1; }
  if (o.ayuda) { escribir(USO); return 0; }
  const dir = path.resolve(cwd, o.proyecto ?? env.NONIMO_PROJECT_DIR ?? '.');
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { decir(`Project folder not found: ${path.basename(dir)}`); return fin(1, { ok: false, error: 'project_folder_not_found' }); }
  const asistente = o.asistente ?? (env.CLAUDECODE === '1' ? 'claude-code' : null);
  const ctx = { env, cwd: dir, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null, elicitacion: false, nombreDelCliente: asistente };
  const llamar = async (nombre, args) => {
    const r = await ejecutar(nombre, Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined && v !== null)), ctx);
    try { return JSON.parse(r.content[0].text); } catch { return { ok: false, error: 'internal_error' }; }
  };
  const fallo = (paso, r) => { decir(`✗ ${paso}: ${r.error ?? r.status ?? 'error'}${r.hint ? ` — ${r.hint}` : ''}`); return fin(1, { ok: false, step: paso, result: r }); };

  // Which provider, and the NAME of the variable that holds its key (never the key).
  const enProyecto = leerEnv(path.join(dir, '.env'));
  const tiene = (v) => Boolean(env[v] || enProyecto[v]);
  const escaneo = await llamar('connect_project', {});
  const hallados = Array.isArray(escaneo.providers_found) ? escaneo.providers_found : [];
  let prov = o.proveedor ?? null;
  let variable = o.variable ?? null;
  if (prov && !VARIABLES[prov]) { decir(`Unknown provider: ${prov}`); return fin(1, { ok: false, error: 'bad_provider' }); }
  if (!prov) for (const p of [...hallados, ...Object.keys(VARIABLES)]) { const v = (VARIABLES[p] ?? []).find(tiene); if (v) { prov = p; variable ??= v; break; } }
  if (prov && !variable) variable = (VARIABLES[prov] ?? []).find(tiene) ?? null;
  prov ??= hallados[0] ?? 'openai';
  const ficheros = [...new Set((escaneo.hits ?? []).map((x) => x.file).filter((f) => typeof f === 'string' && !/(^|\/)\.env[^/]*$/.test(f)))];

  if (o.terminar) {
    const r = await llamar('finish_connection', { provider: prov, remove_provider_key_from_env: o.quitar });
    if (!r.ok) return fallo('finish_connection', r);
    decir(`✓ The app goes through the Gateway: ${r.covered_in_test} items covered in the test.${r.removed_from_env ? ` ${r.removed_from_env} removed from .env (it now lives only in the Gateway).` : ''}`);
    decir('Next (offer, do not do): ' + (r.offer_the_person ?? []).join(' · '));
    return fin(0, { ok: true, step: 'finished', result: r });
  }

  // 1 · Link + keys, unless this project already has them.
  const s0 = await llamar('status', {});
  const yaEsta = s0.ok && s0.gateway && s0.local?.access_key_set && s0.local?.panel_key_saved;
  if (!yaEsta) {
    if (!o.gateway && !s0.gateway) { decir('Which Gateway? Pass --gateway https://<id>.gw.nonimo.ai (it is in the Nonimo email).'); return fin(1, { ok: false, error: 'gateway_needed' }); }
    const conProv = variable && tiene(variable) ? { provider: prov, variable } : {};
    const enlazar = { gateway: o.gateway, ...conProv, files: ficheros.slice(0, 4).map((f) => path.basename(f)).join(',') || undefined, region: o.region };
    const hasta = Date.now() + 1000 * (o.esperar !== undefined ? Number(o.esperar) : 90);
    let codigoVisto = null;
    let l;
    for (;;) {
      l = await llamar('link_account', enlazar);   // eslint-disable-line no-await-in-loop
      if (l.status !== 'confirm_on_the_nonimo_page') break;
      if (l.code_to_show_the_person !== codigoVisto) {
        codigoVisto = l.code_to_show_the_person;
        decir(`Code: ${codigoVisto}`);
        decir('Nonimo has emailed the account holder a button "Connect your AI assistant" (an open "Your Gateway" page shows it too). They open it, check what it says, type this code and confirm. Never type it yourself.');
      }
      if (Date.now() >= hasta) {
        decir('Waiting for the confirmation on the Nonimo page. When it is done, run the same command again (same code).');
        return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: codigoVisto, expires_in_minutes: l.expires_in_minutes });
      }
    }
    if (!l.linked) return fallo('link_account', l);
    decir(`✓ Linked to ${l.gateway} (confirmed on the Nonimo page).`);
    const k = await llamar('install_keys', conProv);
    if (!k.ok) return fallo('install_keys', k);
    decir(`✓ Gateway keys saved: ${(k.wrote ?? []).join(', ')} in .env (git-ignored); the panel key in your private config.`);
    if (k.provider_key?.sent) decir(`✓ ${prov} key moved into the Gateway (from ${variable}).`);
    else if (conProv.provider) decir(`! ${prov} key not moved: ${k.provider_key?.error ?? 'not sent'}.`);
  } else decir(`✓ This project already uses ${s0.gateway}.`);

  // 2 · The provider key in the Gateway (when it was not part of the step above).
  const s1 = await llamar('status', {});
  if (s1.provider_key_in_gateway && s1.provider_key_in_gateway[prov] === false) {
    if (!variable || !tiene(variable)) {
      decir(`! The ${prov} key is not in this project (${(VARIABLES[prov] ?? []).join(' or ')}). The person puts it in .env themselves (never in the chat), then run this command again.`);
      return fin(1, { ok: false, error: 'provider_key_not_in_the_project', provider: prov });
    }
    const p = await llamar('set_provider_key', { provider: prov, variable });
    if (p.status === 'confirm_on_the_nonimo_page') { decir(`Code: ${p.code_to_show_the_person} — the account holder confirms it on the Nonimo page; then run the same command again.`); return fin(2, { ok: false, status: 'waiting_for_the_nonimo_page', code_to_show_the_person: p.code_to_show_the_person }); }
    if (!p.ok) return fallo('set_provider_key', p);
    decir(`✓ ${prov} key moved into the Gateway (from ${variable}).`);
  }

  // 3 · Test through the Gateway BEFORE anything in the app changes.
  const t = await llamar('test', { provider: prov });
  if (!t.ok) { decir('Do NOT change the app: the Gateway test did not pass.'); return fallo('test', t); }
  decir(`✓ Test through the Gateway: ${t.covered_on_the_way_out ?? 0} items covered on the way out, ${t.returned_in_the_answer ?? 0} put back.`);

  // 4 · Only now: what to change in the app (the assistant edits it, showing the diff), then --terminar.
  const c = await llamar('connect_project', { provider: prov });
  const cambio = c.change?.by_provider?.[prov] ?? null;
  decir(`Now change the app (only the base URL and the key, read from NONIMO_GATEWAY_URL and NONIMO_GATEWAY_KEY in .env): ${ficheros.slice(0, 8).join(', ') || 'where it creates its AI client'}.`);
  if (cambio?.base_url) decir(`Base URL: ${prov === 'anthropic' ? '${NONIMO_GATEWAY_URL}' : '${NONIMO_GATEWAY_URL}/v1'}${cambio.note ? ` — ${cambio.note}` : ''}`);
  decir(`Then: ${NPX} conectar --terminar${o.proyecto ? ` --proyecto ${o.proyecto}` : ''}${variable ? ` (add --quitar-clave ${variable} only if the person wants the key out of .env)` : ''}`);
  decir('Never delete Nonimo\'s configuration.');
  return fin(0, { ok: true, step: 'tested', provider: prov, variable, files_to_change: ficheros, change: cambio });
}
