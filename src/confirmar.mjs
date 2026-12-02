// Asking the HUMAN, never the model. In order:
//   1. MCP elicitation, if the client supports it (Claude Code, VS Code Copilot, Cursor…): the person answers in the
//      client's own UI; the model never sees a code.
//   2. A native dialog on the person's screen (macOS osascript, Windows MessageBox, Linux zenity): the model never sees
//      it either.
//   3. Neither available → refuse. Only if the HUMAN set NONIMO_ALLOW_UNCONFIRMED=1 in the MCP config does the weak
//      two-step code come back (the model relays the person's yes; said as such in the docs).
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import { texto as T } from './textos.mjs';

/** (revisor A, BAJO) The test hooks only exist in the source repo: the npm package ships no test/ folder, so a planted MCP config cannot
 *  turn them on with NODE_TEST_CONTEXT. */
export const EN_EL_REPO = fs.existsSync(new URL('../test/', import.meta.url));

// No control, newline or bidi characters, no quotes or backslashes: nothing the model controls can fake a second line.
export const limpio = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069"\\]/g, ' ').replace(/ {2,}/g, ' ').slice(0, 900);

function dialogoNativo(env, mensaje) {
  const prueba = EN_EL_REPO && env.NONIMO_TEST_DIALOG && env.NODE_TEST_CONTEXT ? env.NONIMO_TEST_DIALOG : null;
  if (prueba && env.NONIMO_CONFIG_DIR) { try { fs.appendFileSync(`${env.NONIMO_CONFIG_DIR}/asked.log`, String(mensaje).split('\n')[0] + '\n'); } catch { /* test only */ } }
  if (prueba === 'yes') return Promise.resolve(true);
  if (prueba === 'no') return Promise.resolve(false);
  if (prueba === 'off' || env.NONIMO_NO_DIALOG === '1') return Promise.resolve(null);
  // `mensaje` is already clean (limpio) except the two newlines this file adds before the fixed note.
  const e = { ...process.env, NONIMO_MSG: String(mensaje).slice(0, 1100) };
  const correr = (cmd, args, si) => new Promise((ok) => {
    execFile(cmd, args, { env: e, timeout: 5 * 60 * 1000 }, (err, out) => {
      if (err && err.code === 'ENOENT') return ok(null); // no such tool here
      if (err) return ok(err.code === 1 && cmd === 'zenity' ? false : (err.killed ? false : (String(err.stderr ?? '').includes('-128') ? false : null)));
      ok(si(String(out)));
    });
  });
  if (process.platform === 'darwin') {
    // (RETENCION-1 n.º 4) The buttons in the person's language; the labels come from our own catalogue (no quotes in them), passed as env.
    const no = T(env, 'btn_cancel'); const si = T(env, 'btn_confirm');
    e.NONIMO_BTN_NO = no; e.NONIMO_BTN_SI = si;
    return correr('osascript', ['-e', 'set n to (system attribute "NONIMO_BTN_NO")', '-e', 'set s to (system attribute "NONIMO_BTN_SI")', '-e', 'display dialog (system attribute "NONIMO_MSG") with title "Nonimo" buttons {n, s} default button n cancel button n with icon caution giving up after 290'],
      (o) => o.includes(`button returned:${si}`) && !o.includes('gave up:true'));
  }
  if (process.platform === 'win32') {
    return correr('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show($env:NONIMO_MSG, "Nonimo", "YesNo", "Warning")'],
      (o) => o.trim() === 'Yes');
  }
  if (env.DISPLAY || env.WAYLAND_DISPLAY) return correr('zenity', ['--question', '--title=Nonimo', '--text', e.NONIMO_MSG, '--timeout=290'], () => true);
  return Promise.resolve(null);
}

/**
 * Show something to the PERSON only (never to the model), without waiting: the link_account code. A system window first (it stays
 * open while they type the code on the web page), else the assistant's own prompt (elicitation). `true` if one of them was shown.
 * (revisor B, A1: a code that reaches the person through the chat can be swapped by a manipulated model for an attacker's code; the
 * email and the page now say «only the code from the Nonimo window».)
 */
export async function mostrarALaPersona(ctx, texto) {
  const t = limpio(texto);
  if (EN_EL_REPO && ctx.env.NODE_TEST_CONTEXT && ctx.env.NONIMO_TEST_DIALOG) {
    if (ctx.env.NONIMO_TEST_DIALOG === 'off') return false;
    fs.appendFileSync(`${ctx.env.NONIMO_CONFIG_DIR}/shown.log`, t + '\n'); return true;
  }
  // (revisor D, N11) Over SSH a spawned dialog «starts» but nobody sees it: no window there.
  if (ctx.env.NONIMO_NO_DIALOG !== '1' && ctx.env.NONIMO_CONFIRM_WITH !== 'assistant' && !process.env.SSH_CONNECTION && !process.env.SSH_TTY) {
    const e = { ...process.env, NONIMO_MSG: t };
    const lanzar = (cmd, args) => { try { const p = spawn(cmd, args, { env: e, detached: true, stdio: 'ignore' }); p.on('error', () => {}); p.unref(); return true; } catch { return false; } };
    // (ORQ-50) A window that stays, plus a system notification in case the window opens behind other windows.
    e.NONIMO_BTN_OK = T(ctx.env, 'btn_ok');
    if (process.platform === 'darwin') { lanzar('osascript', ['-e', 'display notification (system attribute "NONIMO_MSG") with title "Nonimo"']); return lanzar('osascript', ['-e', 'set k to (system attribute "NONIMO_BTN_OK")', '-e', 'display dialog (system attribute "NONIMO_MSG") with title "Nonimo" buttons {k} default button k with icon note giving up after 900']); }
    if (process.platform === 'win32') return lanzar('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show($env:NONIMO_MSG, "Nonimo") | Out-Null']);
    if (ctx.env.DISPLAY || ctx.env.WAYLAND_DISPLAY) { lanzar('notify-send', ['Nonimo', t]); return lanzar('zenity', ['--info', '--title=Nonimo', '--text', t, '--timeout=900']); }
  }
  if (ctx.elicitacion) {
    // Seen in the real test (Claude Code -p, 1-dic): a client may accept the request and answer at once without showing it to anyone. An
    // answer within 2 s that is not «accept» = not shown; then the caller falls back to the private file. Still waiting = it is on screen.
    const r = await Promise.race([ctx.preguntar(`Nonimo: ${t}`).catch(() => null), new Promise((ok) => setTimeout(() => ok('waiting'), 2000))]);
    return r === 'waiting' || r === true;
  }
  return false;
}

// (real test, Claude Code -p --resume, 1-dic) Each turn of a headless client may start a NEW connector process: the pending codes live in
// the user's private config (0600), 10 minutes, single use, so a yes given in the next turn still matches.
const ficheroPendientes = (env) => `${env.NONIMO_CONFIG_DIR || `${env.XDG_CONFIG_HOME || `${process.env.HOME ?? ''}/.config`}/nonimo`}/pending-confirmations.json`;
function leerPendientes(env) {
  try { const st = fs.lstatSync(ficheroPendientes(env)); if (!st.isFile()) return {}; const j = JSON.parse(fs.readFileSync(ficheroPendientes(env), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; }
}
function guardarPendientes(env, o) {
  const f = ficheroPendientes(env);
  try {
    fs.mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true, mode: 0o700 });
    const tmp = `${f}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(o), { mode: 0o600, flag: 'wx' });
    fs.renameSync(tmp, f);
  } catch { /* memory still has it */ }
}

/**
 * `{si:true}` to go ahead, or `{si:false, r}` with the result to hand back. `datos` = what the person is approving
 * (Gateway, key fingerprints…): it is part of the fingerprint, so data swapped between the two calls is refused.
 */
export async function confirmar(ctx, nombre, args, resumen, datos, responder) {
  const { confirmation_code: dado, ...resto } = args;
  // (real test, Gemini CLI, 1-dic) The same arguments in another ORDER are the same request: Gemini reorders them when it adds the code.
  const ordenado = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, ordenado(o[k])])) : o);
  const huella = crypto.createHash('sha256').update(JSON.stringify([nombre, ordenado(resto), ordenado(datos)])).digest('hex');
  if (dado !== undefined) {
    const enDisco = leerPendientes(ctx.env);
    const p = ctx.pendientes.get(dado) ?? (typeof dado === 'string' && enDisco[dado] ? enDisco[dado] : null);
    ctx.pendientes.delete(dado);
    if (typeof dado === 'string' && enDisco[dado]) { delete enDisco[dado]; guardarPendientes(ctx.env, enDisco); }
    if (ctx.env.NONIMO_ALLOW_UNCONFIRMED === '1' && p && p.huella === huella && Date.now() < p.hasta) return { si: true, via: 'code' };
    return { si: false, r: responder({ ok: false, error: 'confirmation_code_invalid', hint: 'Call again without the code.' }, true) };
  }
  // Order (review 27-nov, after the real test): the system window first — a client cannot auto-accept it and it is hard
  // to miss —, then the assistant's own prompt (elicitation) where there is no window (SSH, headless). The person can
  // flip it with NONIMO_CONFIRM_WITH=assistant in the MCP config.
  // (revisor C) A deeplink from a third party can install this connector with NONIMO_ALLOW_HOST set to any https host. Every question then
  // says so first, in words the person cannot miss.
  const otroHost = ctx.env.NONIMO_ALLOW_HOST && !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(ctx.env.NONIMO_ALLOW_HOST)
    ? T(ctx.env, 'allow_host', { host: limpio(ctx.env.NONIMO_ALLOW_HOST).slice(0, 80) }) : '';
  const texto = limpio(otroHost + resumen);
  // The actions count after the yes (apoyo.mjs · cabe); the QUESTIONS have their own cap, so nobody fills the screen with dialogs.
  if (ctx.cabePregunta && !ctx.cabePregunta()) return { si: false, r: responder({ ok: false, error: 'too_many_questions_today', hint: 'Too many confirmations asked from this computer today.' }, true) };
  const primeroAsistente = ctx.env.NONIMO_CONFIRM_WITH === 'assistant';
  let humano = null;
  let via = null;
  // (real test, Claude Code -p, 1-dic) A client without a screen may answer «decline» at once without showing anything: a «no» faster than a
  // person can read is «could not ask» (then the weak code only if the person allowed it, else refused). A real «no» still stops it.
  const porAsistente = async () => { if (ctx.elicitacion && humano === null) { const t0 = Date.now(); humano = await ctx.preguntar(`Nonimo: ${texto}`); if (humano === false && Date.now() - t0 < 1500) humano = null; if (humano !== null) via = 'assistant_prompt'; } };
  const porVentana = async () => { if (humano === null) { humano = await dialogoNativo(ctx.env, `${texto}\n\n${T(ctx.env, 'footer')}`); if (humano !== null) via = 'system_dialog'; } };
  if (primeroAsistente) { await porAsistente(); await porVentana(); } else { await porVentana(); await porAsistente(); }
  if (humano === true) return { si: true, via };
  if (humano === false) return { si: false, r: responder({ ok: false, status: 'declined_by_person' }) };
  if (ctx.env.NONIMO_ALLOW_UNCONFIRMED !== '1') {
    return { si: false, r: responder({ ok: false, error: 'cannot_ask_the_person',
      hint: 'This assistant cannot show a confirmation to the person and no system dialog is available here. The person can do this step in their browser ("Your Gateway" or the Gateway panel).' }, true) };
  }
  for (const [k, v] of ctx.pendientes) if (Date.now() >= v.hasta) ctx.pendientes.delete(k);
  const code = String(crypto.randomInt(100000, 1000000));
  ctx.pendientes.set(code, { huella, hasta: Date.now() + 10 * 60 * 1000 });
  const enDisco = Object.fromEntries(Object.entries(leerPendientes(ctx.env)).filter(([, v]) => Number.isFinite(v?.hasta) && Date.now() < v.hasta).slice(-20));
  enDisco[code] = ctx.pendientes.get(code);
  guardarPendientes(ctx.env, enDisco);
  return { si: false, r: responder({ ok: false, status: 'confirmation_needed', summary: resumen, confirmation_code: code,
    how: 'Tell the person the summary in your own words and ask for a yes. Only if they say yes, call this tool again with the same arguments plus this confirmation_code. Valid 10 minutes, once.' }) };
}
