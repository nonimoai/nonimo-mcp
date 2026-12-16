// ORQ-52: THE closing message is one list, the same everywhere; every option is a real tool; and no surface tells the person to
// restart, reload or paste again, nor installs the «latest» tag. Planted reds prove the checks catch what they guard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OPCIONES_FINALES, IDIOMAS_FINALES, mensajeFinal, opcionesDe, idiomaFinal } from '../src/final.mjs';
import { herramientas } from '../src/herramientas.mjs';
import { INSTRUCCIONES } from '../src/servidor.mjs';
import { textoDeLaOrden } from '../src/ordenes.mjs';
import { catalogo, claves } from '../src/textos.mjs';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/** The list as a surface shows it: the numbered lines, whatever the indentation. */
const lista = (t) => t.split('\n').map((l) => l.trim()).filter((l) => /^\d\. /.test(l));
/** Does a surface carry the English list exactly (all 7, in order, word for word, nothing added) in its «The end» section? */
export function llevaLaLista(t) {
  const i = t.indexOf('## The end');
  if (i < 0) return false;
  const fin = t.indexOf('\n## ', i + 1);
  const vista = lista(t.slice(i, fin < 0 ? undefined : fin));
  return JSON.stringify(vista) === JSON.stringify(opcionesDe('en').map((o, n) => `${n + 1}. ${o}`));
}
/** The phrases a person must never be told (Joaquín, 9-dic). */
export const PROHIBIDO = /\b(restart|reload|relaunch|paste (it |this |that )?again|reinici\w*|recarg\w*|recarreg\w*|vuelve a pegar|volvé a pegar|neu (starten|laden)|erneut einfügen|redémarr\w*|relanc\w* (l'|votre )?(assistant|application|éditeur)|recharg\w*|riavvi\w*|ricaric\w*|ripristin\w*|riincoll\w*|recoll\w*|cole (de )?novo|cole outra vez)\b|@l[a]test\b/i;

test('the final message: 7 options, each one a real tool, the same order in every language', () => {
  const nombres = new Set(herramientas().map((t) => t.name));
  assert.equal(OPCIONES_FINALES.length, 7);
  for (const o of OPCIONES_FINALES) assert.ok(nombres.has(o.tool), `${o.id}: ${o.tool} is a real tool`);
  const team = herramientas().find((t) => t.name === 'team');
  assert.ok(JSON.stringify(team.inputSchema).includes('"invite"'), 'team has invite');
  for (const l of IDIOMAS_FINALES) {
    assert.equal(opcionesDe(l).length, 7, l);
    const m = mensajeFinal(l, 3);
    assert.deepEqual(lista(m).map((x) => x[0]), ['1', '2', '3', '4', '5', '6', '7'], l);
    assert.ok(!/_[a-z]+_|\b[a-z]+_[a-z]+\b|\bkey\b|clave|Schlüssel|\.env/i.test(m), `${l}: no tool names, no keys: ${m}`);
    assert.ok(!PROHIBIDO.test(m), l);
    // (0.2.9, D40) One line more, what is protected and what is not: the cap is the one-click message's (un-clic.test.mjs, 1000).
    assert.ok(m.length < 1000, `${l}: short`);
    assert.ok(m.split('\n')[1].length > 40 && m.split('\n')[1].length < 110, `${l}: D40, one short line under «done»: ${m.split('\n')[1]}`);
  }
  assert.match(mensajeFinal('es', 1), /se tapó 1 dato personal y volvió bien/);
  assert.match(mensajeFinal('de', 2), /wurden 2 personenbezogene Angaben/);
  assert.deepEqual(idiomaFinal('es_AR', {}), { l: 'es-vos', traducir: false });
  assert.deepEqual(idiomaFinal('ja', {}), { l: 'en', traducir: true });
  assert.equal(idiomaFinal('', { NONIMO_LANG: 'de' }).l, 'de');
});

/** What each option must say, per language (order AND meaning): one anchor per option. Brand names are anchors everywhere. */
const SENTIDO = {
  en: [/names/, /extension.*browser/, /team/, /another AI/, /usage/, /panel/, /Undo everything.*disconnect Nonimo/],
  es: [/nombres/, /extensión.*navegador/, /equipo/, /otra IA/, /usado/, /panel/, /Deshacerlo todo.*desconecta Nonimo/],
  'es-vos': [/nombres/, /extensión.*navegador/, /equipo/, /otra IA/, /usó/, /panel/, /Deshacer todo.*desconectá Nonimo/],
  de: [/Namen/, /Erweiterung.*Browser/, /Team/, /weitere KI/, /genutzt/, /Dashboard/, /rückgängig.*Nonimo trennen/],
  fr: [/noms/, /extension.*navigateur/, /équipe/, /autre IA/, /utilisation/, /tableau de bord/, /annuler.*déconnecter Nonimo/],
  it: [/nomi/, /estensione.*browser/, /team/, /altra IA/, /utilizzo/, /pannello/, /Annullare tutto.*disconnettere Nonimo/],
  pt: [/nomes/, /extensão.*navegador/, /equipa/, /outra IA/, /utilização/, /painel/, /Desfazer tudo.*desligue o Nonimo/],
  'pt-br': [/nomes/, /extensão.*navegador/, /equipe/, /outra IA/, /uso/, /painel/, /Desfazer tudo.*desconecte o Nonimo/],
};
/** Do these 7 options say, in this order, what the 7 tools do? */
export function mismoSentido(l, ops) {
  const s = SENTIDO[l];
  return Array.isArray(ops) && ops.length === 7 && ops.every((o, i) => s[i].test(o))
    && /ChatGPT, Claude/.test(ops[1]) && /Gemini, Mistral, Azure OpenAI/.test(ops[3]);
}

test('fr, it, pt and pt-br: the 7 options in the same order and meaning as every other language (planted reds)', () => {
  assert.deepEqual([...IDIOMAS_FINALES].sort(), ['de', 'en', 'es', 'es-vos', 'fr', 'it', 'pt', 'pt-br']);
  for (const l of IDIOMAS_FINALES) assert.ok(mismoSentido(l, opcionesDe(l)), `${l}: ${opcionesDe(l).join(' | ')}`);
  for (const [p, l] of [['fr-FR', 'fr'], ['fr_CA', 'fr'], ['it', 'it'], ['pt-PT', 'pt'], ['pt', 'pt'], ['pt-BR', 'pt-br'], ['pt_br', 'pt-br']]) assert.deepEqual(idiomaFinal(p, {}), { l, traducir: false }, p);
  assert.deepEqual(idiomaFinal('nl', {}), { l: 'en', traducir: true }, 'only languages outside the list are translated by the assistant');
  assert.match(mensajeFinal('fr', 1), /^C'est fait/); assert.match(mensajeFinal('pt-br', 2), / 2 /);
  for (const l of ['fr', 'it', 'pt', 'pt-br']) { assert.ok(!mensajeFinal(l, 2).includes('{n}'), l); assert.ok(!mensajeFinal(l, 1).includes('{n}'), l); }
  // Planted reds: two options swapped, one dropped, one changed in meaning.
  for (const l of IDIOMAS_FINALES) {
    const o = [...opcionesDe(l)];
    assert.ok(!mismoSentido(l, [o[1], o[0], ...o.slice(2)]), `${l}: swapped`);
    assert.ok(!mismoSentido(l, o.slice(0, 6)), `${l}: dropped`);
    assert.ok(!mismoSentido(l, [...o.slice(0, 6), o[5]]), `${l}: undo replaced`);
  }
});

test('the same list everywhere: llms.txt carries it word for word; the instructions and the connect command end with finish_connection', () => {
  assert.ok(llevaLaLista(leer('llms.txt')), 'llms.txt shows the list as finish_connection gives it');
  // The WHOLE message, not only the list: every line of the English one is in llms.txt, in order.
  const lleva = (doc) => { let i = 0; return mensajeFinal('en', 3).split('\n').filter(Boolean).every((l) => { i = doc.indexOf(`    ${l}\n`, i); return i >= 0; }); };
  assert.ok(lleva(leer('llms.txt')), 'llms.txt shows the closing message as finish_connection gives it');
  assert.ok(!lleva(leer('llms.txt').replace(/\n {4}Your Gateway protects[^\n]*/, '')), '🌱 a missing line → NOT caught');
  assert.match(INSTRUCCIONES, /LAST, finish_connection with language .* show its message_for_the_person exactly as it comes/);
  const c = textoDeLaOrden('connect', { gateway: 'https://abcdef1234.gw.nonimo.ai' });
  assert.match(c.split('\n').filter((l) => /^\d\./.test(l)).at(-1), /^7\. LAST: finish_connection .*message_for_the_person exactly as it comes/);
  assert.match(leer('src/conectar.mjs'), /decir\(r\.message_for_the_person\)/, 'conectar --terminar prints the same message');
  // Planted reds: a surface with its own list (one option changed, one missing, one extra) is caught.
  const bien = leer('llms.txt');
  assert.ok(!llevaLaLista(bien.replace('6. Open your panel.', '6. Open the dashboard.')), 'a reworded option');
  assert.ok(!llevaLaLista(bien.replace(/\n\s*7\. Undo everything[^\n]*/, '')), 'a missing option');
  assert.ok(!llevaLaLista(bien.replace('6. Open your panel.', '6. Open your panel.\n    8. Rate us.')), 'an extra option');
});

test('nothing tells the person to restart, reload or paste again, and nothing installs the «latest» tag (src, instalar, llms.txt, README, texts)', () => {
  const sitios = ['llms.txt', 'README.md', 'smithery.yaml', 'plugin/.mcp.json'];
  for (const d of ['src', 'instalar']) for (const f of fs.readdirSync(path.join(RAIZ, d)).filter((x) => x.endsWith('.mjs'))) sitios.push(`${d}/${f}`);
  for (const f of sitios) {
    // Code comments are for us, not the person: only what can reach the person or the assistant counts.
    const t = leer(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n');
    const m = t.match(PROHIBIDO);
    assert.equal(m, null, `${f}: «${m?.[0]}»`);
  }
  for (const l of IDIOMAS_FINALES) for (const k of claves()) if (catalogo(l)[k]) assert.ok(!PROHIBIDO.test(catalogo(l)[k]), `${l}.${k}`);
  assert.ok(!PROHIBIDO.test(INSTRUCCIONES));
  for (const o of ['connect', 'status', 'test', 'report', 'rotate_key', 'add_provider']) assert.ok(!PROHIBIDO.test(textoDeLaOrden(o, {}) ?? ''), o);
  // Planted reds.
  for (const malo of ['Restart Claude Code so it loads the connector.', 'Recarga la ventana de VS Code', 'paste it again in the chat', 'Bitte Cursor neu starten', 'npx -y @nonimo/mcp@' + 'latest', 'Reinicia tu asistente'])
    assert.ok(PROHIBIDO.test(malo), malo);
});

test('«Gateway down» and other failures reach the person in plain words, with what to do (never a bare code)', async () => {
  const { mal, PARA_LA_PERSONA } = await import('../src/herramientas.mjs');
  const { Secretos } = await import('../src/secretos.mjs');
  const ctx = { env: {}, secretos: new Secretos() };
  const r = JSON.parse(mal(ctx, 'gateway_unreachable').content[0].text);
  assert.equal(r.error, 'gateway_unreachable');
  assert.equal(r.tell_the_person, PARA_LA_PERSONA.gateway_unreachable);
  assert.match(r.tell_the_person, /sends nothing to the AI, so no unmasked data leaves.*try again shortly.*support@nonimo\.ai/);
  assert.equal(JSON.parse(mal(ctx, 'gateway_unreachable', { tell_the_person: 'x' }).content[0].text).tell_the_person, 'x', 'a site that says more wins');
  for (const [k, v] of Object.entries(PARA_LA_PERSONA)) assert.ok(!/[a-z]+_[a-z]+/.test(v) && !PROHIBIDO.test(v), k);
});
