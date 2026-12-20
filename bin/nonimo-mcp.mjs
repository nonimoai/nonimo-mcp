#!/usr/bin/env node
const sub = process.argv[2];
if (sub === 'conectar' || sub === 'connect') {
  const { conectar } = await import('../src/conectar.mjs');
  const codigo = await conectar(process.argv.slice(3), { env: process.env, cwd: process.cwd() });
  process.exit(codigo);
} else if (sub === 'probar' || sub === 'try') {
  const { probar } = await import('../src/terminal-probar.mjs');
  process.exit(await probar(process.argv.slice(3), { env: process.env, cwd: process.cwd() }));
} else if (sub === 'tool' || sub === 'herramienta') {
  const { herramienta } = await import('../src/conectar.mjs');
  process.exit(await herramienta(process.argv.slice(3), { env: process.env, cwd: process.cwd() }));
} else {
  const { arrancar } = await import('../src/servidor.mjs');
  arrancar(process.stdin, process.stdout, { cwd: process.env.NONIMO_PROJECT_DIR || process.cwd(), env: process.env });
}
