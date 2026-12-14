// (0.2.9, ORQ53 VERIF-CLAUDE-PROMESAS-ASISTENTE-14DIC) What the assistant promises has a way that works: promesas 1, 3, 6, 7 y 8
// (la 2 está en un-clic.test.mjs, la 4 y la 5 en r1.test.mjs). Rojo: quitar cualquiera de los arreglos hace fallar su caso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { INSTRUCCIONES } from '../src/servidor.mjs';
import { errorDelPanel, errorDeCuenta } from '../src/mas.mjs';
import { guardarCuenta } from '../src/apoyo.mjs';
import { gatewayDe } from '../src/config.mjs';
import { mal } from '../src/herramientas.mjs';
import { IDIOMAS, catalogo } from '../src/textos.mjs';
import { Secretos } from '../src/secretos.mjs';

const GW = 'https://abcdef1234.gw.nonimo.ai';
const TESTIGO = `ag.NLG-${'0'.repeat(8)}-0000-0000-0000-${'0'.repeat(12)}.${Date.now() + 86400000}.1.${'a'.repeat(32)}`;
const h = { mal, proyecto: () => ({ gw: gatewayDe(GW, {}) }) };

function cuenta(sinCodigo) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-prom-'));
  const env = { NONIMO_LANG: 'es', NONIMO_CONFIG_DIR: d };
  assert.ok(guardarCuenta(env, gatewayDe(GW, {}), TESTIGO, Date.now() + 86400000, null, null, { sinCodigo }) !== null, 'the token is saved');
  return { env, idioma: 'es', secretos: new Secretos(), limpiar: () => fs.rmSync(d, { recursive: true, force: true }) };
}
const leer = (r) => JSON.parse(r.content[0].text);

test('promesa 1: the instructions say billing and cancelling need a link made with a code (one click: the holder)', () => {
  const t = Array.isArray(INSTRUCCIONES) ? INSTRUCCIONES.join('\n') : String(INSTRUCCIONES);
  assert.match(t, /billing and cancel_subscription need a link made with a code/);
  assert.match(t, /linked with ONE click \(no code\), billing, cancel_subscription and team invite are the account holder's/);
  assert.doesNotMatch(t, /hand them the link, never try/, 'with one click no link reaches the assistant');
});

test('promesa 3: trial ended with a one-click link never sends the assistant to billing pay (403)', () => {
  const uno = cuenta(true); const dos = cuenta(false);
  try {
    const a = leer(errorDelPanel(uno, h, { codigo: 402 }));
    assert.equal(a.error, 'trial_ended'); assert.match(a.next, /Do not call billing/); assert.ok(a.tell_the_person);
    const b = leer(errorDelPanel(dos, h, { codigo: 402 }));
    assert.equal(b.next, 'billing with action pay.');
  } finally { uno.limpiar(); dos.limpiar(); }
});

test('promesa 7: every dead end has a sentence with the way out, in all 8 languages; an expired link never asks for an email', () => {
  for (const e of ['no_terms_found', 'the_gateway_could_not_read_it', 'account_link_expired_or_revoked', 'already_paid', 'audit_off', 'bad_country', 'provider_not_served_by_this_gateway']) {
    for (const l of IDIOMAS) {
      const r = leer(mal({ env: { NONIMO_LANG: l }, idioma: l, secretos: new Secretos() }, e));
      assert.ok(typeof r.tell_the_person === 'string' && r.tell_the_person.length > 40 && !/[{}]/.test(r.tell_the_person), `${l}.${e}: ${r.tell_the_person}`);
      assert.ok(l === 'en' || catalogo(l)[`err_${e}`] !== catalogo('en')[`err_${e}`], `${l}.err_${e} translated`);
    }
  }
  const c = cuenta(false);
  try {
    const r = leer(errorDeCuenta(c, h, gatewayDe(GW, {}), { codigo: 401, json: { error: 'enlace_caducado' } }));
    assert.equal(r.error, 'account_link_expired_or_revoked'); assert.ok(r.tell_the_person);
    assert.doesNotMatch(r.next, /holder's email/); assert.match(r.next, /never ask the person for an email/);
  } finally { c.limpiar(); }
});

test('promesa 8: saying no on the page is said for what was asked; never «nothing was connected» for inviting, rotating or removing', () => {
  for (const l of IDIOMAS) {
    const otro = catalogo(l).cod_rechazado_otro;
    assert.ok(otro && !/conect|connect|verbunden|ligad|collegat/i.test(otro), `${l}: ${otro}`);
    for (const k of ['cod_rechazado', 'cod_rechazado_otro']) assert.match(catalogo(l)[k], /\?|!|\.$/, `${l}.${k}`);
  }
  const src = fs.readFileSync(new URL('../src/confirmar.mjs', import.meta.url), 'utf8');
  assert.equal(src.split("T(tl, op === 'conectar' ? 'cod_rechazado' : 'cod_rechazado_otro')").length, 2, 'the rejection follows the operation');
});

test('D40: after connecting and in status, what is protected and what is not — this chat never goes through the Gateway', async () => {
  const { mensajeFinal } = await import('../src/final.mjs');
  const NO_PASA = { en: /does not go through/, es: /no pasa por/, 'es-vos': /no pasa por/, de: /läuft nicht/, fr: /n’y passe pas|ne passe pas par/, it: /non ci passa|non passa dal/, pt: /não passa/, 'pt-br': /não passa/ };
  for (const [l, re] of Object.entries(NO_PASA)) {
    assert.match(mensajeFinal(l, 2).split('\n')[1], re, `${l}: the line under «done»`);
    assert.match(catalogo(l).d40_alcance, re, `${l}: status`);
    assert.match(catalogo(l).d40_alcance, /ChatGPT.*Gemini/, `${l}: the extension is named`);
  }
  const src = fs.readFileSync(new URL('../src/herramientas.mjs', import.meta.url), 'utf8');
  assert.equal(src.split("what_is_protected: paraLaPersona(ctx, 'd40_alcance')").length, 2, 'status says it');
  const t = Array.isArray(INSTRUCCIONES) ? INSTRUCCIONES.join('\n') : String(INSTRUCCIONES);
  assert.match(t, /This conversation with you does NOT go through the Gateway/); assert.match(t, /never say Nonimo protects that/);
});
