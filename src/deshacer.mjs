// 0.2.3 · ORQ-52 (P10, punto 28) · «Desconecta Nonimo»: put the app back EXACTLY as it was, without leaving it broken.
//
// To undo, the connector keeps, in the user's private config (0600, never the project), what it needs to give back:
//   · connect_project (it runs BEFORE any edit: the safe order is keys → test → edit): a copy of each file where the project creates its
//     AI client, as it was before Nonimo (a file that already points at Nonimo is never copied, and a copy is never overwritten);
//     and the provider's base-URL variables of the .env (OPENAI_BASE_URL…) with their values before Nonimo.
//   · finish_connection with remove_provider_key_from_env: the exact .env line of the provider key it takes out of the project.
// `disconnect` (two calls, like import_custom_terms: the first one changes nothing and says what it will do) then, in this order:
//   1. checks everything can be put back (each changed file has its copy; each provider key the app reads is there or kept here). If
//      not, it changes NOTHING: the app keeps working through Nonimo, and the result says what is missing.
//   2. puts back the files, the provider key line(s) and the base-URL variables;
//   3. only then removes NONIMO_GATEWAY_URL and NONIMO_GATEWAY_KEY from the .env, and forgets the copy.
// The Gateway, the account and the subscription are not touched.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { carpetaDeConfig, escribirSeguro, noEsFicheroNormal, esProyecto, dentro, gatewayDelProyecto, leerPanel, leerEnv, borrarUltimaPrueba } from './config.mjs';
import { panel } from './red.mjs';
import { leerAppDe, olvidarAppDe } from './aplicacion.mjs';
import { escanear } from './escanear.mjs';
import { paraLaPersona } from './textos.mjs';
import { cerrarAprobaciones } from './confirmar.mjs';

const MARCA_NONIMO = /NONIMO_GATEWAY_(URL|KEY)|\.gw\.nonimo\.ai/;
/** The variables an app reads its provider key from (as `conectar` looks for them). */
export const VARIABLES_DE_CLAVE = Object.freeze(['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GENAI_API_KEY', 'AZURE_OPENAI_API_KEY', 'AZURE_OPENAI_KEY', 'MISTRAL_API_KEY']);
const VAR_BASE = /^(OPENAI|ANTHROPIC|GEMINI|GOOGLE|AZURE_OPENAI|MISTRAL)_(BASE_URL|API_BASE|ENDPOINT|BASE)$/;
const RE_LINEA = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)?\s*$/;
const MAX_FICHEROS = 30;
const MAX_BYTES = 512 * 1024;

const real = (d) => { try { return fs.realpathSync(d); } catch { return null; } };
const fCopia = (env, raiz) => path.join(carpetaDeConfig(env), 'undo', `${crypto.createHash('sha256').update(String(real(raiz))).digest('hex').slice(0, 20)}.json`);
function leerCopia(env, raiz) {
  const f = fCopia(env, raiz);
  if (noEsFicheroNormal(f)) return null;
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j && j.proyecto === real(raiz) ? j : null; } catch { return null; }
}
function escribirCopia(env, raiz, c) {
  const f = fCopia(env, raiz);
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  escribirSeguro(f, JSON.stringify(c) + '\n', 0o600);
}
const nueva = (raiz) => ({ proyecto: real(raiz), ficheros: {}, env_base: {}, lineas_de_clave: {}, guardada: Date.now() });
const lineasEnv = (f) => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/); } catch { return []; } };
const valorEnv = (lineas, nombre) => { for (const l of lineas) { const m = RE_LINEA.exec(l); if (m && m[1] === nombre) return (m[2] ?? '').trim().replace(/^(['"])(.*)\1$/, '$2'); } return undefined; };

/** connect_project: keep, once, how each AI-client file and the base-URL variables were before Nonimo. Best effort, never fails the scan. */
export function guardarCopia(ctx, hits) {
  try {
    if (!esProyecto(ctx.cwd)) return;
    const raiz = real(ctx.cwd);
    const c = leerCopia(ctx.env, raiz) ?? nueva(raiz);
    let cambio = false;
    for (const rel of [...new Set((hits ?? []).map((h) => h.file).filter((f) => typeof f === 'string' && !/(^|\/)\.env[^/]*$/.test(f)))].slice(0, MAX_FICHEROS)) {
      if (Object.hasOwn(c.ficheros, rel)) continue;
      const f = dentro(raiz, rel);
      if (!f || noEsFicheroNormal(f) || !fs.existsSync(f) || fs.statSync(f).size > MAX_BYTES) continue;
      const t = fs.readFileSync(f, 'utf8');
      if (MARCA_NONIMO.test(t)) continue;   // already pointing at Nonimo: this is not «before»
      c.ficheros[rel] = t; cambio = true;
    }
    const lineas = lineasEnv(path.join(raiz, '.env'));
    for (const l of lineas) {
      const m = RE_LINEA.exec(l);
      if (!m || !VAR_BASE.test(m[1]) || Object.hasOwn(c.env_base, m[1]) || MARCA_NONIMO.test(l)) continue;
      c.env_base[m[1]] = l; cambio = true;
    }
    if (cambio) escribirCopia(ctx.env, raiz, c);
  } catch { /* the copy is a convenience: the scan goes on */ }
}

/** finish_connection: before a provider key line leaves the .env, keep that exact line here (so «disconnect» can give it back). */
export function guardarLineaDeClave(ctx, nombre) {
  const raiz = real(ctx.cwd);
  const l = lineasEnv(path.join(raiz, '.env')).find((x) => RE_LINEA.exec(x)?.[1] === nombre);
  if (!l) return false;
  ctx.secretos?.apuntar?.(valorEnv([l], nombre));
  const c = leerCopia(ctx.env, raiz) ?? nueva(raiz);
  c.lineas_de_clave[nombre] = l;
  escribirCopia(ctx.env, raiz, c);
  return true;
}

/** Forget this project's copy (forget_gateway, or after a disconnect). */
export function olvidarCopia(env, raiz) { try { fs.unlinkSync(fCopia(env, raiz)); return true; } catch { return false; } }

export const DEF_DESCONECTAR = { name: 'disconnect', title: 'Nonimo Gateway: disconnect this app from Nonimo (undo)', annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  description: 'When the person asks to disconnect Nonimo ("desconecta Nonimo", "undo"): puts the app back exactly as it was before Nonimo (its own AI address and provider key), and only then removes NONIMO_GATEWAY_URL and NONIMO_GATEWAY_KEY from this project\'s .env. If something cannot be put back, it changes NOTHING and says what is missing, so the app never stops working. Two calls: the first one changes nothing and returns what it will do and a confirmation_code; ask the person; after their yes, call again with that confirmation_code. The Gateway, the account and the subscription are not touched.',
  inputSchema: { type: 'object', properties: { confirmation_code: { type: 'string', description: 'Only after the person said yes to what the previous call returned.' } }, additionalProperties: false } };

const SALTAR = new Set(['node_modules', '.git', 'dist', 'build', 'target', '.next', '.venv', 'venv', '__pycache__', 'vendor', 'coverage', 'nonimo-reports', 'nonimo-deploy']);
const CODIGO = /\.(py|js|mjs|cjs|ts|tsx|jsx|go|rb|java|kt|cs|php|rs|swift|ya?ml|toml|json|ini|cfg|sh|ipynb)$|(^|\/)(Dockerfile|docker-compose[^/]*)$/i;
/** Every code file of the project that mentions the Gateway (relative paths). At most 5000 files looked at, 512 KB each. */
function conMarca(raiz) {
  const fuera = []; let vistos = 0;
  const andar = (d) => {
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      if (vistos > 5000) return;
      if (e.isSymbolicLink() || SALTAR.has(e.name) || (e.name.startsWith('.') && e.isDirectory())) continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) { andar(f); continue; }
      const rel = path.relative(raiz, f);
      if (!e.isFile() || !CODIGO.test(rel)) continue;
      vistos += 1;
      try { if (fs.statSync(f).size <= MAX_BYTES && MARCA_NONIMO.test(fs.readFileSync(f, 'utf8'))) fuera.push(rel); } catch { /* unreadable */ }
    }
  };
  andar(raiz);
  return fuera;
}

/**
 * Every provider key this project has (its .env, the environment, our copy for «disconnect») is registered BEFORE a tool runs, so no result and no
 * error can carry it, whatever its shape (a Mistral or an Azure key has no prefix to recognise). A value with «/», «:» or spaces is not a key.
 */
const ES_DE_CLAVE = /^(?:[A-Z0-9_]*_)?API_?KEY(?:_[A-Z0-9_]+)?$|^(?:OPENAI|ANTHROPIC|CLAUDE|GEMINI|GOOGLE|AZURE|MISTRAL)[A-Z0-9_]*_(?:KEY|TOKEN|SECRET)[A-Z0-9_]*$|^(?:DEEPSEEK|GROQ|COHERE|HF|HUGGINGFACE|OPENROUTER|PERPLEXITY|TOGETHER|XAI)_(?:[A-Z0-9_]+_)?(?:KEY|TOKEN|SECRET)$/i;
export function apuntarClavesDelProyecto(ctx) {
  const apuntar = (n, v) => { if (ES_DE_CLAVE.test(n) && typeof v === 'string' && /^[^\s/:]{16,400}$/.test(v)) ctx.secretos?.apuntar?.(v); };
  for (const [n, v] of Object.entries(ctx.env)) apuntar(n, v);
  for (const [n, v] of Object.entries(leerEnv(path.join(ctx.cwd, '.env')))) apuntar(n, v);
  const c = leerCopia(ctx.env, real(ctx.cwd));
  for (const [n, l] of Object.entries(c?.lineas_de_clave ?? {})) apuntar(n, valorEnv([l], n));
}

/** The plan: what goes back and what is missing. Pure apart from reading files. */
function plan(ctx) {
  const raiz = real(ctx.cwd);
  const c = leerCopia(ctx.env, raiz) ?? nueva(raiz);
  const fEnv = path.join(raiz, '.env');
  const lineas = lineasEnv(fEnv);
  const restaurar = []; const aMano = [];
  // Every file of the app that points at Nonimo now: from the copy if there is one, else it has to be done by hand first.
  const conNonimo = new Set(conMarca(raiz));
  for (const h of escanear(raiz).hits) if (!/(^|\/)\.env[^/]*$/.test(h.file)) conNonimo.add(h.file);
  for (const rel of Object.keys(c.ficheros)) conNonimo.add(rel);
  const despues = {};   // rel → the text the file will have after the undo
  for (const rel of conNonimo) {
    const f = dentro(raiz, rel);
    if (!f || noEsFicheroNormal(f) || !fs.existsSync(f)) continue;
    const ahora = fs.readFileSync(f, 'utf8');
    if (!MARCA_NONIMO.test(ahora)) { despues[rel] = ahora; continue; }
    if (Object.hasOwn(c.ficheros, rel)) { restaurar.push(rel); despues[rel] = c.ficheros[rel]; } else aMano.push(rel);
  }
  // The provider keys the app will read again: each must be in the .env (or the environment), or kept here to put back.
  const claves = [];
  const faltan = [];
  const leidas = new Set();
  for (const t of Object.values(despues)) for (const v of VARIABLES_DE_CLAVE) if (new RegExp(`\\b${v}\\b`).test(t)) leidas.add(v);
  for (const v of Object.keys(c.lineas_de_clave)) leidas.add(v);
  for (const v of leidas) {
    if (valorEnv(lineas, v) || ctx.env[v]) continue;
    if (c.lineas_de_clave[v]) claves.push(v); else faltan.push(v);
  }
  // Base-URL variables that now point at Nonimo: back to their value before, or out if there was none.
  const base = [];
  for (const l of lineas) { const m = RE_LINEA.exec(l); if (m && VAR_BASE.test(m[1]) && MARCA_NONIMO.test(l)) base.push(m[1]); }
  const nonimo = lineas.filter((l) => /^(NONIMO_GATEWAY_URL|NONIMO_GATEWAY_KEY)$/.test(RE_LINEA.exec(l)?.[1] ?? '')).map((l) => RE_LINEA.exec(l)[1]);
  return { raiz, c, fEnv, lineas, restaurar, aMano, claves, faltan, base, nonimo };
}

/** Is the app still pointing at the Gateway (code or .env base URLs)? forget_gateway uses it so it never removes the lines under a working app. */
export function appConNonimo(raiz) { return conMarca(real(raiz)).length > 0; }

export async function desconectar(ctx, args, h) {
  borrarUltimaPrueba(ctx.env);
  if (!esProyecto(ctx.cwd)) return h.mal(ctx, 'no_project_folder');
  const fEnv = path.join(ctx.cwd, '.env');
  if (noEsFicheroNormal(fEnv)) return h.mal(ctx, 'env_is_not_a_plain_file');
  const p = plan(ctx);
  const { gw } = gatewayDelProyecto(ctx.cwd, ctx.env);
  if (!p.nonimo.length && !p.restaurar.length && !p.aMano.length && !p.base.length) {
    return h.res(ctx, { ok: true, already_disconnected: true, tell_the_person: paraLaPersona(ctx, 'des_nada') });
  }
  if (p.aMano.length || p.faltan.length) {
    return h.res(ctx, { ok: false, status: 'nothing_changed', still_connected: true, files_without_a_copy: p.aMano, provider_keys_missing: p.faltan,
      tell_the_person: [paraLaPersona(ctx, 'des_sin_cambios'), p.faltan.length ? paraLaPersona(ctx, 'des_falta_clave', { variables: p.faltan.join(' / ') }) : null,
        p.aMano.length ? paraLaPersona(ctx, 'des_sin_copia', { ficheros: p.aMano.join(', ') }) : null].filter(Boolean).join(' '),
      next: p.aMano.length ? `Edit ${p.aMano.join(', ')} so the AI client uses the provider's own address and key variable again (only the base URL and the key; show the person the diff), then call disconnect again.` : 'Wait for the person to put the key in .env, then call disconnect again.' }, true);
  }
  // (0.2.5, revisión) The app key the connector made for this folder («Mis aplicaciones») is revoked too, so it does not stay alive unused.
  const app = gw ? leerAppDe(ctx.env, gw, p.raiz) : null;
  const huella = crypto.createHash('sha256').update(JSON.stringify([p.raiz, p.restaurar, p.claves, p.base, p.nonimo, app?.id ?? null]));
  for (const rel of p.restaurar) huella.update(`\n${rel}\n`).update(fs.readFileSync(dentro(p.raiz, rel)));
  const cod = huella.digest('hex').slice(0, 12);
  const resumen = { files_put_back: p.restaurar, provider_key_put_back_in_env: p.claves, env_address_variables_put_back: p.base, removed_from_env: p.nonimo };
  if (args.confirmation_code !== cod) {
    return h.res(ctx, { ok: false, status: 'confirmation_needed', changed: false, will: resumen, confirmation_code: cod,
      ...(args.confirmation_code !== undefined ? { previous_code_not_valid: 'Something changed since: ask again with this new code.' } : {}),
      ...(app ? { will_revoke_app_key: app.nombre || app.id } : {}),
      tell_the_person: [paraLaPersona(ctx, 'des_pregunta', { ficheros: p.restaurar.length ? ` (${p.restaurar.join(', ')})` : '',
        claves: p.claves.length ? paraLaPersona(ctx, 'des_pregunta_claves', { variables: p.claves.join(', ') }) : '' }),
      app ? paraLaPersona(ctx, 'des_app_se_anula', { nombre: app.nombre || app.id }) : null].filter(Boolean).join(' '),
      next: 'Ask the person. Only after a yes, call disconnect again with this confirmation_code.' });
  }
  // 1 · The app's files, as they were.
  for (const rel of p.restaurar) {
    const f = dentro(p.raiz, rel);
    const modo = fs.statSync(f).mode & 0o777;
    escribirSeguro(f, p.c.ficheros[rel], modo);
  }
  // 2 · The .env: provider key lines and base-URL variables back; 3 · only then the Nonimo lines out (and our comment).
  const fuera = new Set([...p.nonimo, ...p.base]);
  let lineas = p.lineas.filter((l) => { const m = RE_LINEA.exec(l); return !(m && fuera.has(m[1])) && l.trim() !== '# Nonimo Gateway (written by the Nonimo connector)'; });
  for (const v of p.base) if (p.c.env_base[v]) lineas.push(p.c.env_base[v]);
  for (const v of p.claves) lineas.push(p.c.lineas_de_clave[v]);
  while (lineas.length && lineas[lineas.length - 1] === '') lineas.pop();
  while (lineas.length && lineas[0] === '') lineas.shift();
  escribirSeguro(p.fEnv, lineas.join('\n') + '\n', 0o600);
  olvidarCopia(ctx.env, p.raiz);
  if (gw) cerrarAprobaciones(ctx.env, gw.id, ctx.cwd);   // connecting again is a new yes
  let anulada = null;
  if (app) {
    const pk = leerPanel(ctx.env, gw);
    if (pk) ctx.secretos.apuntar(pk);
    const r = pk ? await panel(gw, pk).post('/api/aplicaciones', { accion: 'anular', id: app.id, confirmar: true }).catch(() => ({ codigo: 0 })) : { codigo: 0 };
    anulada = r.codigo === 200 || r.codigo === 404;   // 404: already gone
    if (anulada) olvidarAppDe(ctx.env, gw, p.raiz);
  }
  return h.res(ctx, { ok: true, disconnected: true, ...resumen, gateway_untouched: gw?.base ?? null,
    ...(app ? { app_key_revoked: anulada === true, ...(anulada ? {} : { hint: `Revoke the app ${app.nombre || app.id} with apps (action revoke) when the Gateway answers.` }) } : {}),
    tell_the_person: [paraLaPersona(ctx, 'des_hecho'), anulada ? paraLaPersona(ctx, 'des_app_anulada', { nombre: app.nombre || app.id }) : null].filter(Boolean).join(' ') });
}
