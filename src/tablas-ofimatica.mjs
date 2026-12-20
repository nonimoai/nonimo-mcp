import zlib from 'node:zlib';

const MAX_ENTRADA = 30 * 1024 * 1024;
const MAX_HOJAS = 20;

function indiceZip(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) return null;
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i -= 1) if (buf.readUInt32LE(i) === 0x06054b50) { fin = i; break; }
  if (fin < 0) return null;
  const n = buf.readUInt16LE(fin + 10); let p = buf.readUInt32LE(fin + 16);
  const out = new Map();
  for (let k = 0; k < n; k += 1) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) return null;
    const metodo = buf.readUInt16LE(p + 10); const comprimido = buf.readUInt32LE(p + 20); const tamano = buf.readUInt32LE(p + 24);
    const ln = buf.readUInt16LE(p + 28); const lx = buf.readUInt16LE(p + 30); const lc = buf.readUInt16LE(p + 32); const local = buf.readUInt32LE(p + 42);
    out.set(buf.subarray(p + 46, p + 46 + ln).toString('utf8'), { metodo, comprimido, tamano, local });
    p += 46 + ln + lx + lc;
  }
  return out;
}

function leerEntrada(buf, e) {
  if (!e || e.tamano > MAX_ENTRADA || e.local + 30 > buf.length || buf.readUInt32LE(e.local) !== 0x04034b50) return null;
  const ini = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28);
  const datos = buf.subarray(ini, ini + e.comprimido);
  try {
    if (e.metodo === 0) return datos.toString('utf8');
    if (e.metodo === 8) return zlib.inflateRawSync(datos, { maxOutputLength: MAX_ENTRADA }).toString('utf8');
  } catch { return null; }
  return null;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const desXml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => (e[0] === '#'
  ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m));
const textoDe = (xml, t) => desXml([...xml.matchAll(new RegExp(`<${t}(?:\\s[^>]*)?>([^<]*)</${t}>|<w:(?:tab|br)\\b[^>]*/>`, 'g'))]
  .map((m) => m[1] ?? ' ').join('')).replace(/\s+/g, ' ').trim();

export function tablasDeDocx(buf) {
  const z = indiceZip(buf); const xml = z && leerEntrada(buf, z.get('word/document.xml'));
  if (!xml) return null;
  const tablas = [];
  for (const t of xml.split(/<w:tbl>|<w:tbl\s[^>]*>/).slice(1)) {
    const cuerpo = t.split('</w:tbl>')[0];
    const filas = [...cuerpo.matchAll(/<w:tr[\s>][\s\S]*?<\/w:tr>/g)].map((r) => [...r[0].matchAll(/<w:tc[\s>][\s\S]*?<\/w:tc>/g)].map((c) => textoDe(c[0], 'w:t')));
    if (filas.length >= 2) tablas.push(filas);
  }
  return tablas;
}

const columna = (ref) => { let n = 0; for (const ch of String(ref).replace(/\d+$/, '').toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

export function tablasDeXlsx(buf) {
  const z = indiceZip(buf);
  if (!z) return null;
  const ss = leerEntrada(buf, z.get('xl/sharedStrings.xml'));
  const compartidas = ss ? [...ss.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textoDe(m[1], 't')) : [];
  const hojas = [...z.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10)).slice(0, MAX_HOJAS);
  const tablas = [];
  for (const h of hojas) {
    const xml = leerEntrada(buf, z.get(h));
    if (!xml) continue;
    const filas = [];
    for (const r of xml.matchAll(/<row[\s>][\s\S]*?<\/row>/g)) {
      const fila = [];
      for (const c of r[0].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = c[1]; const dentro = c[2] ?? '';
        const ref = (at.match(/\br="([A-Z]+\d+)"/) ?? [])[1];
        const tipo = (at.match(/\bt="(\w+)"/) ?? [])[1];
        const v = (dentro.match(/<v>([\s\S]*?)<\/v>/) ?? [])[1];
        let txt = '';
        if (tipo === 's') txt = compartidas[Number(v)] ?? '';
        else if (tipo === 'inlineStr') txt = textoDe(dentro, 't');
        else if (v !== undefined) txt = desXml(v);
        const i = ref ? columna(ref) : fila.length;
        while (fila.length < i) fila.push('');
        fila[i] = txt;
      }
      filas.push(fila);
    }
    if (filas.length >= 2) tablas.push(filas);
  }
  return tablas;
}

export function tablasDe(buf, ext) {
  if (ext === 'docx') return tablasDeDocx(buf);
  if (ext === 'xlsx') return tablasDeXlsx(buf);
  return null;
}
