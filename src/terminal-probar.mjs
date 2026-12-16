// `nonimo-mcp probar --fichero <path>`: the tool `test_file` from the terminal, in plain lines. The same rules: it prints
// counts only (whoever runs it may be an assistant) and the result opens for the person. --mostrar prints the text, and only for a person: in a
// real terminal, with no assistant behind it.
import path from 'node:path';
import { ejecutar } from './herramientas.mjs';
import { Secretos } from './secretos.mjs';
import { NPX } from './version.mjs';
import { asistenteDelEntorno, EN_EL_REPO } from './confirmar.mjs';

export const USO_PROBAR = [
  'Usage:',
  `  ${NPX} probar --fichero <path> [--proyecto <folder>]`,
  'Nothing goes to the AI provider. Options: --enviar (send it masked to the AI provider, as the app would, and see the answer: after the person says yes)',
  '  --mostrar (only for a person, in their own terminal: print the result here)',
  '  --anadir todos|"<name>, <name>" (after the person says yes: the names wait in their dashboard)  --proveedor <name>  --modelo <id>  --idioma <es|en|de|…>  --json',
].join('\n');
const CON_VALOR = { fichero: 'path', file: 'path', proyecto: 'proyecto', project: 'proyecto', proveedor: 'provider', provider: 'provider', modelo: 'model', model: 'model', idioma: 'idioma', language: 'idioma', anadir: 'add', add: 'add' };
const BANDERAS = { enviar: 'enviar', send: 'enviar', mostrar: 'mostrar', show: 'mostrar', json: 'json', help: 'ayuda', ayuda: 'ayuda' };

export function leerOpcionesDeProbar(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i += 1) {
    const m = /^--([a-z-]+)(?:=(.*))?$/s.exec(String(argv[i]));
    if (!m) { if (i === 0) { o.path = String(argv[i]); continue; } return { error: 'unexpected_argument' }; }
    if (Object.hasOwn(BANDERAS, m[1])) { o[BANDERAS[m[1]]] = true; continue; }
    if (!Object.hasOwn(CON_VALOR, m[1])) return { error: `unknown_option: --${m[1].slice(0, 30)}` };
    const v = m[2] ?? argv[++i];
    if (v === undefined || (m[2] === undefined && String(v).startsWith('--'))) return { error: `missing_value: --${m[1]}` };
    o[CON_VALOR[m[1]]] = String(v);
  }
  return o;
}

/** A real terminal on both ends, and none of the variables an assistant's shell sets. */
function esUnaPersona(env) {
  const tty = EN_EL_REPO && env.NODE_TEST_CONTEXT && env.NONIMO_TEST_TTY ? env.NONIMO_TEST_TTY === 'yes' : process.stdin.isTTY === true && process.stdout.isTTY === true;
  return tty && !asistenteDelEntorno(env);
}

/** Exit codes: 0 done · 1 error. */
export async function probar(argv, { env, cwd, escribir = (l) => process.stdout.write(l + '\n') }) {
  const o = leerOpcionesDeProbar(argv);
  if (o.error || o.ayuda || !o.path) { if (o.error) escribir(o.error); escribir(USO_PROBAR); return o.ayuda ? 0 : 1; }
  const ctx = { env, cwd: o.proyecto ?? env.NONIMO_PROJECT_DIR ?? cwd, secretos: new Secretos(), pendientes: new Map(), preguntar: async () => null, elicitacion: false, nombreDelCliente: asistenteDelEntorno(env), idioma: o.idioma ?? null };
  // The path is the one the person typed, from where they are, also when the project is another folder.
  ctx.cwd = path.resolve(cwd, ctx.cwd);
  const ruta = /^~(?=[/\\]|$)/.test(o.path) ? o.path : path.resolve(cwd, o.path);
  const add = o.add !== undefined && /^(todos|todas|alle|tous|toutes|tutti|all)$/i.test(o.add.trim()) ? 'all' : o.add;
  const args = { path: ruta, ...(o.provider ? { provider: o.provider } : {}), ...(o.model ? { model: o.model } : {}), ...(o.enviar ? { send: 'yes' } : {}), ...(add !== undefined ? { add } : {}) };
  if (o.mostrar) {
    if (!esUnaPersona(env)) { escribir('✗ show_only_in_your_terminal: --mostrar prints the person\'s text, so it works only when they run it themselves in a terminal. Run it without --mostrar: the result opens for them.'); return 1; }
    ctx.enSuTerminal = escribir;
  }
  const r = await ejecutar('test_file', args, ctx);
  const j = JSON.parse(r.content[0].text);
  if (o.json) { escribir(r.content[0].text); return r.isError ? 1 : 0; }
  if (!j.ok) {
    escribir(`✗ ${j.error ?? j.status}${j.hint ? `: ${j.hint}` : ''}`);
    if (j.tell_the_person) escribir(j.tell_the_person);
    if (j.next) escribir(`Next: ${j.next}`);
    return 1;
  }
  if (o.mostrar && args.add === undefined) return 0;
  escribir(j.tell_the_person ?? `(For the assistant: ${j.next})`);
  if (j.names_left_in_view) escribir(`(For the assistant: only after a yes: ${NPX} probar --fichero <the same path> --anadir todos, or --anadir "<the names they chose>".)`);
  return 0;
}
