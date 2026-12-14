// 0.2.9 · VOCABULARIO-EMPRESA-14DIC · The company's own names, read by their header, with the REAL folder of Joaquín's test of
// 14-dic-2026 (test/fixtures/vallelozano: all fiction). What leaked then, and the rubbish that went in, must not happen again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as V from '../src/vocabulario.mjs';
import * as O from '../src/tablas-ofimatica.mjs';
import { terminosDeLista } from '../src/r1.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'vallelozano');
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const de = (f) => terminosDeLista(leer(f), f.split('.').pop(), { nombre: f });
/** Never a header, a common or technical word, a person's name from a contact column, a plate, a tax ID, an amount, a table line. */
const BASURA = /^(codigo|mote|tipo|cliente|proyecto|obra|nif|contacto|telefono|correo|nombre en clave)$|\||^-+$|@|^\d|^SN |LKM|^B\d{8}$|Llopis|Ferrándiz|Belda|Esteve|Ferri|Ortells|Pla Roig|Iranzo|Lledó|Sanchís/i;
const sinBasura = (ts) => ts.filter((t) => BASURA.test(t));

test('clientes.csv: the client AND the project columns; never NIF, contact, phone or e-mail; never the header', () => {
  const r = de('clientes.csv');
  assert.deepEqual(r.columnas, ['cliente', 'proyecto']);
  assert.deepEqual(r.sin_usar, ['nif', 'contacto', 'telefono', 'correo']);
  for (const t of ['Grupo Albarelo', 'Frutas Vallecarda', 'Clínica Dental Sorolla Norte', 'Transportes Aitana Cid', 'Bodegas Monteviña Alta', 'Residencial Los Arcos de Bétera',
    'Proyecto Ribera Azul', 'Nave Logística Quart-3', 'Plan Halcón', 'Obra Torre Marjal', 'Operación Naranjo']) assert.ok(r.terminos.includes(t), t);
  assert.deepEqual(sinBasura(r.terminos), []);
  assert.ok(!r.terminos.includes('Reforma gabinetes'), 'a generic phrase is not a name');
  assert.equal(r.motivos.generic_phrase, 1);
});

test('maquinaria-y-flota.csv: the codes and the NICKNAMES (La Tortuga, Pepa…); «codigo» never learned; the row with «2,5 t» stays in its columns', () => {
  const r = de('maquinaria-y-flota.csv');
  assert.deepEqual(r.columnas, ['codigo', 'mote', 'obra_actual']);
  for (const t of ['GT-40', 'EX-27', 'CE-12', 'FG-07', 'HM-03', 'La Tortuga', 'Pepa', 'Rayo', 'La Blanca', 'El Abuelo', 'Obra Torre Marjal']) assert.ok(r.terminos.includes(t), t);
  assert.deepEqual(sinBasura(r.terminos), [], 'no header, no operator, no plate, no serial');
  assert.equal(r.filas_descuadradas, 1);
  assert.ok(!r.terminos.includes('Joan Ferri Calvo'), 'the misaligned row does not put a person into the project column');
});

test('obras-y-proyectos.md: the TABLE by its header; no title, header row or |---|; «Cliente Delta» from the note', () => {
  const r = de('obras-y-proyectos.md');
  assert.deepEqual(r.columnas, ['Nombre en clave', 'Obra', 'Cliente']);
  assert.deepEqual(r.sin_usar, ['Jefe de obra', 'Dirección']);
  for (const t of ['Proyecto Ribera Azul', 'Obra Torre Marjal', 'Nave Logística Quart-3', 'Plan Halcón', 'Operación Naranjo', 'Cliente Delta', 'Grupo Albarelo']) assert.ok(r.terminos.includes(t), t);
  assert.deepEqual(sinBasura(r.terminos), []);
  for (const t of r.terminos) assert.ok(!/Obras en curso|viviendas|Bodega y sala|Rehabilitación de fachadas|Alboraya 46120/.test(t), t);
});

test('the two e-mails are not lists: nothing proposed, said why', () => {
  assert.equal(de('correo-obra-ribera.txt').saltado, 'looks_like_an_email');
  assert.equal(de('correo-obra-ribera.txt').terminos.length, 0);
  assert.ok(['looks_like_an_email', 'looks_like_prose'].includes(de('texto-5-correo-espanol.txt').saltado));
  assert.equal(de('texto-5-correo-espanol.txt').terminos.length, 0);
});

test('the words that would break an API never go in, whatever the file says', () => {
  const r = terminosDeLista('Acme Norte\ncodigo\nmodel\nuser\nsystem\nCliente\nstatus\nGPT\nClaude\nnull\nPedidos Grupo Sur\n', 'txt');
  assert.deepEqual(r.terminos, ['Acme Norte', 'Pedidos Grupo Sur']);
  assert.equal(r.motivos.common_or_technical_word, 9);
  // A one-word name in lower case is a common word; with a capital it is a name (a nickname: «Pepa»).
  assert.deepEqual(terminosDeLista('rayo\nRayo\n', 'txt').terminos, ['Rayo']);
});

test('headers in the six languages: a name column is used, a contact/phone/tax/amount/date/plate column never', () => {
  const casos = [
    ['Kunde;Ansprechpartner;Telefon;USt-IdNr;Projekt', ['Kunde', 'Projekt']],
    ['Client,Contact,Téléphone,SIRET,Chantier,Montant', ['Client', 'Chantier']],
    ['Cliente,Referente,Telefono,Partita IVA,Cantiere,Importo', ['Cliente', 'Cantiere']],
    ['Cliente,Contacto,Telefone,NIF,Obra,Valor', ['Cliente', 'Obra']],
    ['Customer,Contact name,Phone,ABN,Project,Amount,Date', ['Customer', 'Project']],
    ['Producto,Descripción,Precio,Fecha', ['Producto']],
    ['Nombre en clave,Jefe de obra,Dirección,Código postal', ['Nombre en clave']],
  ];
  for (const [cab, esperadas] of casos) {
    const sep = cab.includes(';') ? ';' : ',';
    const r = terminosDeLista(`${cab}\n${cab.split(sep).map((_, i) => `Valor Propio ${i}`).join(sep)}\n`, 'csv');
    assert.deepEqual(r.columnas, esperadas, cab);
  }
});

test('a csv without a recognisable header is still a plain list (first column), and its header-like first cell is not learned', () => {
  assert.deepEqual(terminosDeLista('Acme Corp\nBeta Industrias\n', 'csv').terminos, ['Acme Corp', 'Beta Industrias']);
  assert.ok(!terminosDeLista('lista,ciudad\nAcme Corp,Bilbao\n', 'csv').terminos.includes('lista'));
});

test('Markdown: a bullet list stays a list; titles and prose go out', () => {
  const r = terminosDeLista('# Nuestros clientes\n\n- Grupo Albarelo\n- Frutas Vallecarda\n\nEstos son los clientes que tenemos este año en la cartera de obras.\n', 'md');
  assert.deepEqual(r.terminos, ['Grupo Albarelo', 'Frutas Vallecarda']);
});

// ── docx and xlsx tables, read here (a minimal zip is built in the test: stored entries) ──
function zip(ficheros) {
  const locales = []; const centrales = []; let off = 0;
  for (const [nombre, texto] of Object.entries(ficheros)) {
    const n = Buffer.from(nombre); const d = Buffer.from(texto, 'utf8'); const crc = zlib.crc32(d);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt32LE(crc, 14); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(crc, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    locales.push(l, n, d); centrales.push(c, n); off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(centrales); const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(ficheros).length, 8); e.writeUInt16LE(Object.keys(ficheros).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...locales, cd, e]);
}
const tc = (t) => `<w:tc><w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p></w:tc>`;
const tbl = (filas) => `<w:tbl><w:tblPr/>${filas.map((f) => `<w:tr>${f.map(tc).join('')}</w:tr>`).join('')}</w:tbl>`;
const docx = (cuerpo) => zip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': `<?xml version="1.0"?><w:document xmlns:w="x"><w:body><w:p><w:r><w:t>Catálogo · uso interno de Lucía</w:t></w:r></w:p>${cuerpo}</w:body></w:document>` });

test('docx: a product table is read by its header (the Gateway keeps only people and companies); a form table gives nothing', () => {
  const b = docx(tbl([['Producto', 'Descripción', 'Precio'], ['Hormigón Vallecem H-30', 'Hormigón de planta propia, resistencia 30 MPa', '92 €/m³'],
    ['Panel Termoblock 80', 'Panel sándwich aislante', '38 €/m²'], ['Mantenimiento Oro', 'Servicio anual', '1.450 €/año'], ['Kit Fachada Naranjo', 'Sistema de rehabilitación', '64 €/m²']])
    + tbl([['Nombre', 'Marta Gil Ferrer'], ['Teléfono', '612 345 678'], ['Domicilio', 'Calle Sagunto 12']]));
  const tablas = O.tablasDe(b, 'docx');
  assert.equal(tablas.length, 2);
  const r = terminosDeLista('', 'docx', { tablas });
  assert.deepEqual(r.terminos, ['Hormigón Vallecem H-30', 'Panel Termoblock 80', 'Mantenimiento Oro', 'Kit Fachada Naranjo']);
  assert.deepEqual(r.columnas, ['Producto']);
  // A document whose «table» is only loose paragraphs (the docx of the real test): no table, nothing guessed.
  assert.deepEqual(O.tablasDe(docx('<w:p><w:r><w:t>Producto</w:t></w:r></w:p><w:p><w:r><w:t>Hormigón Vallecem H-30</w:t></w:r></w:p>'), 'docx'), []);
  assert.equal(O.tablasDe(Buffer.from('not a zip'), 'docx'), null);
});

test('xlsx: the sheet by its header, shared and inline strings; a sheet without a name column gives nothing', () => {
  const b = zip({
    'xl/sharedStrings.xml': '<sst><si><t>Cliente</t></si><si><t>Teléfono</t></si><si><t>Grupo Albarelo</t></si><si><t>963 512 208</t></si><si><r><t>Frutas </t></r><r><t>Vallecarda</t></r></si></sst>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2" t="s"><v>3</v></c></row><row r="3"><c r="A3" t="s"><v>4</v></c><c r="C3"><v>964220731</v></c></row><row r="4"><c r="A4" t="inlineStr"><is><t>Bodegas &amp; Viñas Alta</t></is></c></row></sheetData></worksheet>',
    'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Importe</t></is></c></row><row r="2"><c r="A2"><v>1450</v></c></row></sheetData></worksheet>',
  });
  const tablas = O.tablasDe(b, 'xlsx');
  assert.deepEqual(tablas[0], [['Cliente', '', 'Teléfono'], ['Grupo Albarelo', '', '963 512 208'], ['Frutas Vallecarda', '', '964220731'], ['Bodegas & Viñas Alta']]);
  assert.deepEqual(terminosDeLista('', 'xlsx', { tablas }).terminos, ['Grupo Albarelo', 'Frutas Vallecarda', 'Bodegas & Viñas Alta']);
});

test('claseDeCabecera: the exclusion wins («jefe de obra», «codigo postal», «matricula_o_serie»)', () => {
  for (const [c, k] of [['jefe de obra', 'fuera'], ['Código postal', 'fuera'], ['matricula_o_serie', 'fuera'], ['obra_actual', 'nombre'], ['Nombre en clave', 'nombre'],
    ['mote', 'nombre'], ['codigo', 'codigo'], ['SKU', 'codigo'], ['Persona de contacto', 'fuera'], ['ciudad', 'fuera'], ['xyz', null]]) assert.equal(V.claseDeCabecera(c), k, c);
});
