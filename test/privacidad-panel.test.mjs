// The Privacy tab of the dashboard and the `privacy` tool say the same thing with the same words. Every sentence of the tab is here: either the
// connector says it (in which answer), or it is an exception with its reason. `privacidad-panel.json` is a copy of those sentences.
// NONIMO_PANEL_TEXTS=<the dashboard's own file> compares the copy with the real one too; without it, that part shows as skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PREGUNTAS } from '../src/privacidad.mjs';

const PANEL = JSON.parse(fs.readFileSync(new URL('./privacidad-panel.json', import.meta.url), 'utf8'));
const POR_ID = Object.fromEntries(PREGUNTAS.map((p) => [p.id, p]));

/** Said in the connector, word for word: sentence of the dashboard → answer (question and answer). */
const DICHO = {
  'pv.q.nombres': 'names', 'pv.a.nombres': 'dashboard', 'pv.mas.nombres': 'names', 'pv.si.textos': 'names', 'pv.si.camino': 'names', 'pv.si.cifrado': 'dashboard', 'pv.si.equipo': 'names',
  'pv.q.recibe': 'received', 'pv.a.recibe': 'received', 'pv.recibe.uso': 'received', 'pv.recibe.cuenta': 'received', 'pv.recibe.proveedor': 'received',
  'pv.recibe.envio': 'received', 'pv.mas.recibe': 'received', 'pv.q.quien': 'who', 'pv.quien.apps': 'who', 'pv.quien.apps_v': 'who', 'pv.quien.gateway': 'who', 'pv.quien.gateway_v': 'who',
  'pv.quien.proveedor': 'who', 'pv.quien.proveedor_v': 'who', 'pv.quien.nonimo': 'who', 'pv.quien.nonimo_v': 'who', 'pv.q.tabla': 'labels', 'pv.a.tabla': 'labels', 'pv.mas.tabla': 'labels',
  'pv.q.entrenar': 'training', 'pv.a.entrenar': 'training', 'pv.mas.entrenar': 'training', 'pv.q.baja': 'deletion', 'pv.a.baja': 'deletion', 'pv.ficha.borrado_v': 'deletion', 'pv.mas.baja': 'deletion',
  'pv.q.rgpd': 'gdpr', 'pv.a.rgpd': 'gdpr', 'pv.q.modelo': 'models', 'pv.a.modelo': 'models', 'pv.q.personas': 'access', 'pv.a.personas': 'access', 'pv.mas.personas': 'access',
  'pv.q.apps': 'apps', 'pv.a.apps': 'apps', 'pv.ficha.formatos_v': 'apps', 'pv.q.documentos': 'unreadable', 'pv.a.documentos': 'unreadable',
  'pv.ficha.donde_v': 'sheet', 'pv.ficha.guarda_v': 'sheet', 'pv.ficha.cifrado_v': 'sheet', 'pv.dpo.guardar_pdf': 'sheet', 'pv.dpo.t': 'sheet', 'pv.ficha.contacto_v': 'gdpr',
  'pv.solo.sub': 'covered', 'pv.cat.personas': 'covered', 'pv.cat.empresas': 'covered', 'pv.cat.contacto': 'covered', 'pv.cat.identidad': 'covered', 'pv.cat.bancos': 'covered', 'pv.cat.fechas': 'covered',
  'pv.cat.vehiculos': 'covered', 'pv.cat.claves': 'covered', 'pv.sector.sub': 'own_terms', 'pv.sector.salud': 'own_terms', 'pv.sector.sindicato': 'own_terms', 'pv.sector.centros': 'own_terms',
  'pv.sector.codigos': 'own_terms', 'pv.sector.como': 'own_terms',
};
/** Said in the connector in other words, or not a sentence about privacy: with the reason. */
const EXCEPCIONES = {
  'a heading, a button or a label of the page': ['pv.sub', 'pv.preg.t', 'pv.solo.t', 'pv.solo.boton', 'pv.sector.t', 'pv.sector.boton', 'pv.dpo.sub', 'pv.dpo.leer', 'pv.dpo.abrir', 'pv.dpo.pedir', 'pv.dpo.mas', 'pv.dpo.seguridad', 'pv.mas',
    'pv.ficha.titulo', 'pv.ficha.direccion', 'pv.ficha.version', 'pv.ficha.fecha', 'pv.ficha.donde', 'pv.ficha.cifrado', 'pv.ficha.guarda', 'pv.ficha.nonimo_recibe', 'pv.ficha.borrado', 'pv.ficha.formatos',
    'pv.ficha.idiomas', 'pv.ficha.papeles', 'pv.ficha.contacto'],
  'what the person sends from the page': ['pv.dpo.eipd_msj', 'pv.dpo.contrato_msj'],
  'in `gdpr`, as part of what to take to the DPO': ['pv.dpo.ficha', 'pv.dpo.ficha_d', 'pv.dpo.wp', 'pv.dpo.wp_d', 'pv.dpo.informe', 'pv.dpo.informe_d', 'pv.dpo.registro', 'pv.dpo.eipd', 'pv.dpo.eipd_d', 'pv.dpo.contrato', 'pv.dpo.contrato_d', 'pv.ficha.papeles_v'],
  'in `access`, with the export': ['pv.dpo.registro_d'],
  'in `received`, said as «if you write to us»: it covers any message, not only a request for help': ['pv.recibe.ayuda'],
  'in `received`, as a list': ['pv.ficha.nonimo_recibe_v'],
  'in `languages`, with the countries': ['pv.idiomas', 'pv.ficha.idiomas_v'],
};
/** Only in the connector: with the reason. */
const SOLO_AQUI = { breach: 'asked of an assistant', microsoft: 'asked of an assistant', own_server: 'asked before there is a dashboard', misses: 'asked of an assistant', why_nonimo: 'asked before there is a dashboard',
  images: 'asked of an assistant', spend: 'its own page in the dashboard', documents: 'about this chat', languages: 'with the list of countries' };

const llano = (s) => s.toLowerCase().replace(/[.:]$/, '');
const trozos = (s) => s.split(/(?<=[.;])\s+/).map(llano);

test('every sentence of the Privacy tab is in the connector, or has its reason not to be', () => {
  const todas = [...Object.keys(DICHO), ...Object.values(EXCEPCIONES).flat()];
  assert.equal(new Set(todas).size, todas.length, 'a sentence is in two places');
  for (const l of ['es', 'en']) assert.deepEqual(Object.keys(PANEL[l]).sort(), [...todas].sort(), l);
});
test('what both say, they say with the same words', () => {
  const mal = [];
  for (const [k, id] of Object.entries(DICHO)) for (const l of ['es', 'en']) {
    const aqui = [...POR_ID[id][l], POR_ID[id].detail?.[l] ?? ''].join('\n').toLowerCase();
    for (const t of trozos(PANEL[l][k])) if (!aqui.includes(t)) mal.push(`${l} ${k} → ${id}: ${t}`);
  }
  assert.deepEqual(mal, []);
});
test('every answer of the connector is in the Privacy tab, or has its reason not to be', () => {
  assert.deepEqual(PREGUNTAS.map((p) => p.id).filter((id) => !Object.values(DICHO).includes(id)).sort(), Object.keys(SOLO_AQUI).sort());
});
const DE_VERDAD = process.env.NONIMO_PANEL_TEXTS;
test('the copy of the sentences is the one in the dashboard today', { skip: DE_VERDAD ? false : 'NONIMO_PANEL_TEXTS is not set: not compared with the dashboard' }, () => {
  const v = JSON.parse(fs.readFileSync(DE_VERDAD, 'utf8')); const mal = [];
  for (const [l, real] of [['es', { ...v.es }], ['en', { ...v.en, ...v['en-ie'] }]]) {
    for (const k of new Set([...Object.keys(real).filter((x) => x.startsWith('pv.')), ...Object.keys(PANEL[l])])) {
      const igual = k === 'pv.ficha.cifrado_v' ? String(real[k]).startsWith(PANEL[l][k]) : real[k] === PANEL[l][k];   // only its first sentence is said here
      if (!igual) mal.push(`${l} ${k}`);
    }
  }
  assert.deepEqual(mal, []);
});
