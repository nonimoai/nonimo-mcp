// 0.2.5 (ORQ-53) Native review of 10-dic-2026 (NATIVOS-es-pt, NATIVOS-en-de, NATIVOS-fr-it-resto) and Joaquín's decisions:
//  a) `es` serves Spain AND Mexico, Colombia, Chile, Peru and Panama: neutral words only (equipo, archivo, haz clic en, muestre).
//  b) English says «dashboard», as the dashboard itself, the card and the emails do.
//  c) German: the new texts reach Switzerland, so none has «ß»; the revoked key is the APP's, never «Ihr» (the person's).
//  d) Italian «mascherato», e) Brazil «ocultados», as their dashboards say.
//  f) The trial is a «periodo de prueba», never «tu prueba» (that is the test through the Gateway in the same flow).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDIOMAS, catalogo, NOMBRES_DEL_MERCADO } from '../src/textos.mjs';
import { leeme } from '../src/despliegue.mjs';

const NUEVAS = /^(cod_|tope_|c_|sk_|p_|im_|ext_tope|ext_lleno|err_|ab_|la_que|rot_hecho|gasto_|eq_|des_|vn_|rot_app|rotate_app|rot_reconexion|install_keys_rota)/;
const sinHuecos = (t) => String(t).replace(/\{\w+\}/g, '');

/** Returns the broken rules for one catalogue (language → { key: text }); [] when the native review holds. */
export function fallosNativos(cat) {
  const f = [];
  for (const [k, v] of Object.entries(cat.es ?? {})) if (/ordenador|fichero|\bpuls[ae]\b|vuestr|enseñ/i.test(sinHuecos(v))) f.push(`es.${k}: Spain-only word`);
  for (const [k, v] of Object.entries(cat.en ?? {})) if (/\bpanel\b|\btick\b|\bcovered\b|\buncovered\b/i.test(v)) f.push(`en.${k}: panel/tick/covered`);
  for (const [k, v] of Object.entries(cat.de ?? {})) {
    if (NUEVAS.test(k) && /ß/.test(v)) f.push(`de.${k}: ß reaches Switzerland`);
    if (/^Ihr eigener Zugangsschlüssel/.test(v)) f.push(`de.${k}: reads as the person's key`);
  }
  for (const [k, v] of Object.entries(cat.it ?? {})) if (/\b(s?copert[oaie])\b/.test(v)) f.push(`it.${k}: coperto, not mascherato`);
  for (const [k, v] of Object.entries(cat['pt-br'] ?? {})) if (/\bcobert[oa]s?\b|\bapp\b/.test(v)) f.push(`pt-br.${k}: cobertos/app`);
  for (const [k, v] of Object.entries(cat.pt ?? {})) if (/\btapad[oa]s?\b|o próprio no/.test(sinHuecos(v))) f.push(`pt.${k}: tapados/o próprio`);
  const trial = { es: /periodo de prueba/, 'es-vos': /período de prueba/, 'pt-br': /período de teste/, it: /periodo di prova/, fr: /période d’essai/ };
  for (const [l, r] of Object.entries(trial)) if (cat[l]?.err_trial_ended !== undefined && !r.test(cat[l].err_trial_ended)) f.push(`${l}.err_trial_ended: reads as the test`);
  return f;
}

test('native review: the whole catalogue follows the native reviewers and decisions a-f', () => {
  const cat = Object.fromEntries(IDIOMAS.map((l) => [l, catalogo(l)]));
  assert.deepEqual(fallosNativos(cat), []);
});

test('native review planted reds: each rule catches the wording it replaced', () => {
  const malos = {
    es: { tope_hoy: 'Has llegado al límite de hoy en este ordenador.', sk_pegar: 'Pégala en tu panel y pulsa «Guardar clave».', err_trial_ended: 'Tu prueba ha terminado.' },
    en: { sk_pegar: 'Paste it in step 1 of “Get started” in your panel.' },
    de: { sk_sigo: 'mache ich den Test und schließe alles selbst ab.', des_app_anulada: 'Ihr eigener Zugangsschlüssel in Ihrem Gateway (x) ist widerrufen.' },
    it: { im_anadidos: 'd’ora in poi vengono sempre coperti.', err_trial_ended: 'La tua prova è finita.' },
    'pt-br': { im_anadidos: 'eles são sempre cobertos.', err_trial_ended: 'Seu teste terminou.' },
    pt: { des_falta_clave: 'coloque-a o próprio no ficheiro .env' },
    'es-vos': { err_trial_ended: 'Tu prueba terminó.' },
    fr: { err_trial_ended: 'Votre essai est terminé.' },
  };
  const f = fallosNativos(malos);
  for (const esperado of ['es.tope_hoy', 'es.sk_pegar', 'es.err_trial_ended', 'en.sk_pegar', 'de.sk_sigo', 'de.des_app_anulada', 'it.im_anadidos',
    'it.err_trial_ended', 'pt-br.im_anadidos', 'pt-br.err_trial_ended', 'pt.des_falta_clave', 'es-vos.err_trial_ended', 'fr.err_trial_ended']) {
    assert.ok(f.some((x) => x.startsWith(esperado + ':')), `${esperado} not caught: ${f.join(' | ')}`);
  }
  assert.deepEqual(fallosNativos({ es: { des_pregunta: 'Dejaré todo como estaba antes{ficheros}.' } }), [], 'a hole named {ficheros} is not a word');
});

test('native review: the Spanish deployment README is neutral too; en-us page «My Gateway», en-ie as the product names it', () => {
  for (const s of ['mac', 'windows']) {
    const t = leeme(s, 'es', { gateway: 'https://k7m2qd9x.gw.nonimo.ai' });
    assert.match(t, /archivo|equipo/, s); assert.doesNotMatch(t, /fichero|vuestr|enseñ|\bpuls[ae]\b/, s);
  }
  assert.equal(NOMBRES_DEL_MERCADO['en-us'][0], 'My Gateway');
  assert.equal(NOMBRES_DEL_MERCADO['en-ie'][0], 'Your Gateway here');
});
