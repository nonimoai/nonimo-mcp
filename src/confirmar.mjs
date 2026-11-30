// Asking the HUMAN, never the model. In order:
//   1. MCP elicitation, if the client supports it (Claude Code, VS Code Copilot, Cursor…): the person answers in the
//      client's own UI; the model never sees a code.
//   2. A native dialog on the person's screen (macOS osascript, Windows MessageBox, Linux zenity): the model never sees
//      it either.
//   3. Neither available → refuse. Only if the HUMAN set NONIMO_ALLOW_UNCONFIRMED=1 in the MCP config does the weak
//      two-step code come back (the model relays the person's yes; said as such in the docs).
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';

// No control, newline or bidi characters, no quotes or backslashes: nothing the model controls can fake a second line.
export const limpio = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069"\\]/g, ' ').replace(/ {2,}/g, ' ').slice(0, 900);

function dialogoNativo(env, mensaje) {
  const prueba = env.NONIMO_TEST_DIALOG && env.NODE_TEST_CONTEXT ? env.NONIMO_TEST_DIALOG : null;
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
    return correr('osascript', ['-e', 'display dialog (system attribute "NONIMO_MSG") with title "Nonimo" buttons {"Cancel", "Confirm"} default button "Cancel" cancel button "Cancel" with icon caution giving up after 290'],
      (o) => o.includes('button returned:Confirm') && !o.includes('gave up:true'));
  }
  if (process.platform === 'win32') {
    return correr('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show($env:NONIMO_MSG, "Nonimo", "YesNo", "Warning")'],
      (o) => o.trim() === 'Yes');
  }
  if (env.DISPLAY || env.WAYLAND_DISPLAY) return correr('zenity', ['--question', '--title=Nonimo', '--text', e.NONIMO_MSG, '--timeout=290'], () => true);
  return Promise.resolve(null);
}

/**
 * `{si:true}` to go ahead, or `{si:false, r}` with the result to hand back. `datos` = what the person is approving
 * (Gateway, key fingerprints…): it is part of the fingerprint, so data swapped between the two calls is refused.
 */
export async function confirmar(ctx, nombre, args, resumen, datos, responder) {
  const { confirmation_code: dado, ...resto } = args;
  const huella = crypto.createHash('sha256').update(JSON.stringify([nombre, resto, datos])).digest('hex');
  if (dado !== undefined) {
    const p = ctx.pendientes.get(dado);
    ctx.pendientes.delete(dado);
    if (ctx.env.NONIMO_ALLOW_UNCONFIRMED === '1' && p && p.huella === huella && Date.now() < p.hasta) return { si: true, via: 'code' };
    return { si: false, r: responder({ ok: false, error: 'confirmation_code_invalid', hint: 'Call again without the code.' }, true) };
  }
  // Order (review 27-nov, after the real test): the system window first — a client cannot auto-accept it and it is hard
  // to miss —, then the assistant's own prompt (elicitation) where there is no window (SSH, headless). The person can
  // flip it with NONIMO_CONFIRM_WITH=assistant in the MCP config.
  const texto = limpio(resumen);
  const primeroAsistente = ctx.env.NONIMO_CONFIRM_WITH === 'assistant';
  let humano = null;
  let via = null;
  const porAsistente = async () => { if (ctx.elicitacion && humano === null) { humano = await ctx.preguntar(`Nonimo: ${texto}`); if (humano !== null) via = 'assistant_prompt'; } };
  const porVentana = async () => { if (humano === null) { humano = await dialogoNativo(ctx.env, `${texto}\n\n(Your AI assistant asked for this. Click Confirm only if you asked for it.)`); if (humano !== null) via = 'system_dialog'; } };
  if (primeroAsistente) { await porAsistente(); await porVentana(); } else { await porVentana(); await porAsistente(); }
  if (humano === true) return { si: true, via };
  if (humano === false) return { si: false, r: responder({ ok: false, status: 'declined_by_person' }) };
  if (ctx.env.NONIMO_ALLOW_UNCONFIRMED !== '1') {
    return { si: false, r: responder({ ok: false, error: 'cannot_ask_the_person',
      hint: 'This assistant cannot show a confirmation to the person and no system dialog is available. The person can do this step in their browser, or set NONIMO_ALLOW_UNCONFIRMED=1 in this connector\'s MCP config to let the assistant relay their yes.' }, true) };
  }
  for (const [k, v] of ctx.pendientes) if (Date.now() >= v.hasta) ctx.pendientes.delete(k);
  const code = String(crypto.randomInt(100000, 1000000));
  ctx.pendientes.set(code, { huella, hasta: Date.now() + 10 * 60 * 1000 });
  return { si: false, r: responder({ ok: false, status: 'confirmation_needed', summary: resumen, confirmation_code: code,
    how: 'Tell the person the summary in your own words and ask for a yes. Only if they say yes, call this tool again with the same arguments plus this confirmation_code. Valid 10 minutes, once.' }) };
}
