// `nonimo-mcp tool <name> …` from a terminal (Windows: PowerShell + npx.cmd strip the inner double quotes). The relaxed read never guesses:
// strict JSON, `{k:v}` only when unambiguous, `k=v` arguments; anything ambiguous → an error that shows the right forms, nothing executed.
// A planted red proves the ambiguity check is what the tests rely on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));

/** The checks; `m` is a loaded src/conectar.mjs (the repo's or a mutated copy). Returns what broke. */
async function comprobar(m) {
  const mal = [];
  const ok = (c, que) => { if (!c) mal.push(que); };
  const leer = m.argumentosDeLaTerminal;
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(igual(leer(['{"action":"list"}']), { args: { action: 'list' } }), 'strict JSON');
  ok(igual(leer(['{action:list}']), { args: { action: 'list' } }), '{action:list} (PowerShell ate the quotes)');
  ok(igual(leer(["{ action: 'list' , alias:X }"]), { args: { action: 'list', alias: 'X' } }), '{k:v} with spaces and single quotes');
  ok(igual(leer(['action=list', 'alias=X']), { args: { action: 'list', alias: 'X' } }), 'action=list alias=X');
  ok(igual(leer(['action=invite', 'emails=a@x.com,b@y.com']), { args: { action: 'invite', emails: 'a@x.com,b@y.com' } }), 'emails with k=v');
  ok(leer(['{action:invite,emails:a@x.com,b@y.com}']).ambiguo === true, 'emails inside {…} → ambiguous, never joined');
  ok(leer(['{action:list,action:invite}']).ambiguo === true, '{…} repeated key → ambiguous');
  ok(leer(['action=list', 'action=invite']).ambiguo === true, 'k=v repeated key → ambiguous');
  ok(leer(['{url:https://x.example}']).ambiguo === true, 'a value with : → ambiguous');
  ok(leer(['{Action:list}']).ambiguo === true, 'a key outside ^[a-z_]+$ → ambiguous');
  ok(leer(['token=a=b']).ambiguo === true, 'k=v with two = → ambiguous');
  ok(leer(['hello']).basura === true && leer(['[1,2]']).basura === true && leer(['action', 'list']).basura === true, 'garbage');
  // Through the command: ambiguous → exit 1, nothing done, the two right forms for THAT tool; garbage → the usual error and the usage.
  const correr = async (argv) => { const l = []; const c = await m.herramienta(argv, { env: { NONIMO_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-tool-')) }, cwd: os.tmpdir(), escribir: (x) => l.push(x) }); return { c, t: l.join('\n') }; };
  const a = await correr(['team', '{action:invite,emails:a@x.com,b@y.com}']);
  ok(a.c === 1 && /"ambiguous_arguments"/.test(a.t) && /"nothing_done": true/.test(a.t), `ambiguous → error, nothing done: ${a.t}`);
  ok(a.t.includes('tool team action=invite emails=a@x.com,b@y.com') && a.t.includes('tool team \'{\\"action\\":\\"invite\\",\\"emails\\":\\"a@x.com,b@y.com\\"}\''), `shows both right forms: ${a.t}`);
  const g = await correr(['team', 'hello']);
  ok(g.c === 1 && g.t.startsWith('{"ok":false,"error":"arguments_must_be_json"}') && /Usage:/.test(g.t), 'garbage → arguments_must_be_json + usage');
  const e = await correr(['team', 'action=bogus']);
  ok(e.c === 1 && /"bad_argument_value"/.test(e.t), 'a value outside the enum → error');
  const u = await correr(['team', 'action=list', 'colour=red']);
  ok(u.c === 1 && /"unknown_argument"/.test(u.t), 'an unknown key → the usual error');
  return mal;
}

test('tool: strict JSON, {k:v} and k=v are read; ambiguity and garbage are errors with the right forms (never a guess)', async () => {
  assert.deepEqual(await comprobar(await import('../src/conectar.mjs')), []);
});

test('planted red: a relaxed read that stops detecting ambiguity is caught', async () => {
  for (const [que, de, a] of [
    ['{…} joins fragments without :', "if (partes.length !== 2) return { ambiguo: true };", "if (partes.length !== 2) { if (pares.length) { pares[pares.length - 1][1] += `,${trozo.trim()}`; continue; } return { ambiguo: true }; }"],
    ['repeated k=v key wins', "if (pares.some(([x]) => x === k)) return { ambiguo: true };\n    pares.push([k, v.replace", "pares.push([k, v.replace"],
  ]) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-rojo-tool-'));
    try {
      fs.cpSync(path.join(RAIZ, 'src'), path.join(t, 'src'), { recursive: true });
      const f = path.join(t, 'src', 'conectar.mjs');
      const s = fs.readFileSync(f, 'utf8');
      assert.equal(s.split(de).length, 2, `🌱 ${que}: the text to change is there once`);
      fs.writeFileSync(f, s.replace(de, a));
      const mal = await comprobar(await import(pathToFileURL(f).href));
      assert.ok(mal.length > 0, `🌱 ${que} → NOT caught`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
});
