// (RETENCION-1 n.º 4) The catalogue of what the person reads: every language has every text, with the same {holes}; the language is picked right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idiomaDe, texto, claves, catalogo, IDIOMAS } from '../src/textos.mjs';

test('language from NONIMO_LANG, else LC_ALL / LC_MESSAGES / LANG; es-AR and es-UY use vos; unknown → English', () => {
  assert.equal(idiomaDe({ NONIMO_LANG: 'de', LANG: 'es_ES.UTF-8' }), 'de');
  assert.equal(idiomaDe({ LANG: 'es_ES.UTF-8' }), 'es');
  assert.equal(idiomaDe({ LANG: 'es_AR.UTF-8' }), 'es-vos');
  assert.equal(idiomaDe({ LC_ALL: 'es_UY' }), 'es-vos');
  assert.equal(idiomaDe({ LC_MESSAGES: 'de_CH.UTF-8' }), 'de');
  assert.equal(idiomaDe({ LANG: 'fr_FR.UTF-8' }), 'fr');
  assert.equal(idiomaDe({ LANG: 'it_IT.UTF-8' }), 'it');
  assert.equal(idiomaDe({ LANG: 'pt_PT.UTF-8' }), 'pt');
  assert.equal(idiomaDe({ LANG: 'pt_BR.UTF-8' }), 'pt-br');
  assert.equal(idiomaDe({ LANG: 'nl_NL.UTF-8' }), 'en');
  assert.equal(idiomaDe({ NONIMO_LANG: 'en' }), 'en');
});

test('every language has every text, with the same holes as English, and no English left over', () => {
  const agujeros = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  for (const l of IDIOMAS) {
    for (const k of claves()) {
      assert.ok(typeof catalogo(l)[k] === 'string', `${l}.${k}`);
      assert.equal(agujeros(catalogo(l)[k]), agujeros(catalogo('en')[k]), `${l}.${k} holes`);
      assert.ok(!/["\\\n]/.test(catalogo(l)[k]), `${l}.${k}: no quotes, backslashes or newlines (they go into a dialog)`);
    }
  }
  for (const l of ['es', 'es-vos', 'de', 'fr', 'it', 'pt', 'pt-br']) for (const k of ['signup', 'install_keys', 'rotate', 'footer', 'code_office', 'btn_confirm']) assert.notEqual(catalogo(l)[k], catalogo('en')[k], `${l}.${k} translated`);
});

test('no text tells the person about versions, markets, panel keys or how often keys are shown (TEXTOS-SOBRANTES, ORQ-52)', () => {
  for (const l of IDIOMAS) for (const k of claves()) assert.ok(!/mercado|\bmarket\b|Markt|panel key|clave del panel|Dashboard-Schlüssel|nur einmal\b.*Schlüssel|solo las muestra|muestra las claves una sola vez|shows them only once|shows the keys only once|zeigt beide nur einmal|zeigt die Schlüssel nur einmal|versión nueva|new version|neue Version|nouvelle version|nuova versione|nova versão|marché|mercato|chave do painel|clé du tableau|chiave del pannello|eu\.mistral|AT ONCE|AL MOMENTO|SOFORT/.test(catalogo(l)[k]) || k === 'app_revoke', `${l}.${k}: ${catalogo(l)[k]}`);
  assert.equal(catalogo('es').code_link, undefined, 'the old code text is gone');
  assert.match(texto({ NONIMO_LANG: 'de' }, 'btn_confirm'), /^Bestätigen$/);
  assert.match(texto({ NONIMO_LANG: 'es' }, 'btn_confirm'), /^Confirmar$/);
});
