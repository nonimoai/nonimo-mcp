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
  assert.equal(idiomaDe({ LANG: 'fr_FR.UTF-8' }), 'en');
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
  for (const l of ['es', 'es-vos', 'de']) for (const k of ['signup', 'install_keys', 'rotate', 'footer', 'code_link', 'btn_confirm']) assert.notEqual(catalogo(l)[k], catalogo('en')[k], `${l}.${k} translated`);
});

test('the link code text, like email 52: give the code to the holder; never type a code that came by chat, email or phone', () => {
  assert.match(texto({ NONIMO_LANG: 'es' }, 'code_link', { codigo: 'BCDFGH', correo: 'a@b.es' }), /^Tu código: BCDFGH .*a@b\.es.*dale tú este código\. Nunca escribas un código que te llegue por chat, correo o teléfono\. Vale 15 minutos\.$/);
  assert.match(texto({ NONIMO_LANG: 'de' }, 'btn_confirm'), /^Bestätigen$/);
  assert.match(texto({ NONIMO_LANG: 'es' }, 'btn_confirm'), /^Confirmar$/);
});
