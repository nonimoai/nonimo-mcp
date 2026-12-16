// 0.2.9 · VOCABULARIO-EMPRESA-14DIC · What a file of the company's own names really holds, read on this computer (pure; tested).
//
// The real test of 14-dic-2026 (the Vallelozano folder) let half of the names out and learned rubbish:
// · a CSV gave only its FIRST column (the nicknames «La Tortuga», «Pepa» and the projects were lost);
// · a header that was not in a closed set («codigo») was learned as a name to cover, which can break the API calls of an app;
// · a Markdown table went line by line: the title, the header row and the `|---|` separator went in, the rows (> 120) went out;
// · two e-mails went in as «lists», one name per line («Un saludo,», «Buenos dias,»).
// Here every table (csv, tsv, Markdown, and the tables of docx/xlsx) is read BY ITS HEADER: only the columns whose header says
// «name of a client / project / code name / nickname / machine / product / service» (six languages); contact people, phones,
// e-mails, tax ids, amounts, dates, number plates, serials, addresses, types and descriptions are never taken. A header is never
// a name. Every value goes through a stop list (common and technical words: what would break an API) and a few shape rules
// (no prose, no generic phrases). Nothing is guessed silently: every file says which columns it used, which it left and why.

/** Lower case, no accents, every non letter/digit a space, single spaces. */
export const plegar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const conjunto = (txt) => new Set(txt.trim().split(/\s+/).map(plegar));

/** Header words of a column that holds the company's OWN names (es, en, de, fr, it, pt). */
const CAB_NOMBRE = conjunto(`
  cliente clientes client clients customer customers kunde kunden empresa empresas company companies compania compagnie firma firmen
  unternehmen societe societes entreprise entreprises societa azienda aziende razon social denominacion organizacion organisation
  organization organizzazione organizacao proveedor proveedores supplier suppliers vendor vendors lieferant lieferanten fournisseur
  fornitore fornecedor partner partners socio socios aliado
  obra obras proyecto proyectos project projects projekt projekte projet projets progetto progetti projeto projetos chantier cantiere
  baustelle expediente expedientes matter matters caso casos asunto
  clave codename codenames deckname codinome mote motes apodo apodos alias aliases nickname nicknames spitzname surnom soprannome apelido
  maquina maquinas machine machines maschine maschinen macchina macchine equipo equipos equipment asset assets activo activos
  vehiculo vehiculos vehicle vehicles fahrzeug vehicule veicolo veiculo flota fleet flotte grua
  producto productos product products produkt produkte produit produits prodotto prodotti produto produtos articulo articulos item items
  servicio servicios service services dienstleistung dienst prestation servizio servizi servico servicos marca marcas brand brands marke
  marken marque marques marchio marchi
  nombre nombres name names nom noms nome nomi bezeichnung termino terminos term terms operacion operation`);
/** (0.2.10, S4) What KIND of name a column holds, so the label says it (a project, a machine, a product) and not always «company». */
const CAB_PROYECTO = conjunto(`obra obras proyecto proyectos project projects projekt projekte projet projets progetto progetti projeto projetos chantier
  chantiers cantiere cantieri baustelle bauvorhaben expediente expedientes matter matters caso casos codename codenames deckname codinome operacion operation`);
const CAB_MAQUINA = conjunto(`maquina maquinas machine machines maschine maschinen macchina macchine vehiculo vehiculos vehicle vehicles fahrzeug fahrzeuge vehicule
  vehicules veicolo veicoli veiculo veiculos flota fleet flotte frota grua crane kran grue gru`);
const CAB_PRODUCTO = conjunto(`producto productos product products produkt produkte produit produits prodotto prodotti produto produtos articulo articulos item items
  article articles artikel articolo articoli artigo artigos servicio servicios service services dienstleistung prestation servizio servizi servico servicos
  marca marcas brand brands marke marken marque marques marchio marchi`);
const CAB_CLIENTE = conjunto(`cliente clientes client clients customer customers kunde kunden proveedor proveedores supplier suppliers vendor vendors lieferant
  lieferanten fournisseur fournisseurs fornitore fornitori fornecedor fornecedores empresa empresas company companies`);
const CAB_MOTE = conjunto('mote motes apodo apodos alias nickname nicknames spitzname surnom surnoms soprannome soprannomi alcunha apelido');
const CAB_CLAVE = conjunto('clave code codice codigo');
/** These say the table is a list of machines: then a nickname column holds machine nicknames. */
const CAB_DE_MAQUINAS = conjunto(`matricula bastidor serie serial plate vin operario operator driver seriennummer kennzeichen fahrer immatriculation conducteur targa
  autista motorista operador`);
/** 'proyecto' | 'maquina' | 'producto' | null (a company, or nothing said) for a name column, given its whole header row. */
export function tipoDeCabecera(celda, fila = []) {
  const ps = plegar(celda).split(' ').filter(Boolean); const hay = (c) => ps.some((p) => c.has(p));
  if (hay(CAB_GENERICA) && hay(CAB_CLAVE)) return 'proyecto'; // «Nombre en clave», «Code name», «Nom de code»
  if (hay(CAB_MOTE)) return fila.some((c) => plegar(c).split(' ').some((p) => CAB_DE_MAQUINAS.has(p) || CAB_MAQUINA.has(p))) ? 'maquina' : null;
  if (hay(CAB_CLIENTE)) return null;
  return hay(CAB_MAQUINA) ? 'maquina' : hay(CAB_PROYECTO) ? 'proyecto' : hay(CAB_PRODUCTO) ? 'producto' : null;
}
/** Header words of a column of the company's own CODES (GT-40, VLZ-H30): kept only when the value mixes letters and digits. */
const CAB_CODIGO = conjunto('codigo codigos code codes ref referencia referencias reference sku kennung codice codici cod');
/** Header words that rule a column OUT, whatever else its header says (they win over the two lists above). */
const CAB_FUERA = conjunto(`
  contacto contactos contact contacts persona personas person people ansprechpartner referente interlocuteur responsable responsables
  operario operarios operator jefe jefa encargado encargada manager gerente director directora empleado empleados employee staff
  tecnico mitarbeiter fahrer conductor chofer driver
  apellido apellidos surname lastname first last vorname nachname prenom cognome sobrenome
  telefono telefonos tel tlf phone phones movil mobile cell fax telefon telephone telefone whatsapp
  correo correos email emails mail mails courriel posta
  nif cif dni nie vat iva abn acn tax fiscal fiscale steuernummer ust ustid siret siren tva partita cnpj cpf ruc rut cuit ssn tfn
  iban swift bic banco bank cuenta account konto conto compte
  precio precios price prices importe importes amount total totales coste costes cost costs tarifa tarifas rate fee eur euros usd
  preis betrag prix montant prezzo importo preco valor moneda currency
  fecha fechas date dates dia day hora time datum jour giorno dia
  matricula matriculas plate plates rego registration kennzeichen immatriculation targa placa bastidor vin serie series serial sn
  seriennummer
  direccion direcciones address addresses calle street domicilio adresse anschrift indirizzo endereco morada
  ciudad city localidad poblacion municipio provincia state region cp postal zip postcode stadt ort ville citta cidade pais country
  land pays paese
  tipo tipos type types categoria category kategorie typ
  descripcion description beschreibung descrizione descricao detalle detalles notas nota notes note comentario comentarios comments
  observaciones bemerkung remarque
  contatto contatti kontakt bauleiter polier leiter chef conducteur capocantiere autista operatore encarregado motorista operador funcionario
  web url website sitio link enlace
  estado status cantidad quantity unidades units peso weight medida medidas`);

/**
 * What a header cell says: 'nombre' (a column of names), 'codigo' (a column of codes), 'fuera' (ruled out) or null (unknown).
 * «matricula_o_serie» → fuera; «obra_actual» → nombre; «jefe de obra» → fuera (the exclusion wins); «nombre en clave» → nombre.
 */
/** The header words that say only «name»: enough in a list (csv, xlsx), not in the tables of a document (a form «Nombre | Ana…»). */
const CAB_GENERICA = conjunto('nombre nombres name names nom noms nome nomi bezeichnung termino terminos term terms');
export function claseDeCabecera(celda, { sinGenericos = false } = {}) {
  const ps = plegar(celda).split(' ').filter(Boolean);
  if (!ps.length) return null;
  if (ps.some((p) => CAB_FUERA.has(p))) return 'fuera';
  if (ps.some((p) => CAB_GENERICA.has(p)) && ps.some((p) => CAB_CLAVE.has(p))) return 'nombre'; // «Nom de code», «Nome in codice»
  if (ps.some((p) => CAB_NOMBRE.has(p) && !(sinGenericos && CAB_GENERICA.has(p)))) return 'nombre';
  if (ps.some((p) => CAB_CODIGO.has(p)) || ps.join(' ') === 'id interno') return 'codigo';
  return null;
}

/**
 * The words that are never a name of the company, even if a file says so: common words and the words of an API (a field called
 * «codigo», «status», «model» or «user» covered in every request breaks the app), the AI providers and their models, and the
 * header words themselves. Compared on the WHOLE term, folded.
 */
const COMUNES = conjunto(`
  codigo codigos code codes cliente clientes client clients customer customers user users usuario usuarios system sistema assistant
  asistente model models modelo modelos role rol content contenido message messages mensaje mensajes name nombre names nombres id ids
  key keys clave claves token tokens secret secreto password contrasena api apis json xml html csv pdf null none true false yes no si
  test tests prueba pruebas demo ejemplo example sample default admin root data datos dato value valor values error errors status
  estado type tipo types tipos list lista item items tool tools function functions herramienta funcion request response respuesta
  input output prompt prompts query consulta select from where insert update delete table tabla field campo record registro
  project projects proyecto proyectos product products producto productos company companies empresa empresas service services
  servicio servicios obra obras plan plans planes precio price total fecha date nota notas note notes texto text titulo title
  hola hello gracias thanks saludo saludos regards atentamente dear estimado estimada
  openai anthropic claude gemini mistral gpt chatgpt copilot llama deepseek sonnet opus haiku
  whatsapp excel word outlook gmail nonimo
  uid uuid codice statut stato nom nome payload body header version result index delta chunk stream format schema enum ok pending
  active draft done failed success join group order limit class return import export const async await string number boolean array
  object dict map panel host port path url uri env prod dev staging debug info warn
  proveedor tarifa importe factura pedido cuenta contacto correo telefono direccion grupo oro plata bronce norte sur este oeste alta
  baja media normal general interno externo vendor supplier rate amount invoice account contact email phone address gold silver
  bronze north south east west high low medium internal external kunde lieferant projekt produkt preis betrag datum rechnung auftrag
  konto kontakt adresse firma gruppe silber fehler fournisseur projet produit prix montant facture commande compte societe groupe
  argent erreur fornitore progetto prodotto servizio prezzo importo totale fattura ordine conto contatto indirizzo azienda gruppo
  argento errore fornecedor projeto produto servico preco fatura conta morada ouro prata erro
  gpt-4 gpt-4o gpt-5 o1 o3 flash qwen
  `);

const CONTROL = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g;
const limpio = (c) => String(c ?? '').normalize('NFC').replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();
const palabras = (t) => t.split(' ').filter(Boolean);
/** A word that makes a phrase a NAME: capitalised (not the first word), or letters and digits together (H-30, Quart-3, GT-40). */
const palabraDeNombre = (w) => /^[«"“'(]?\p{Lu}/u.test(w) || (/\p{L}/u.test(w) && /\d/.test(w));
const ABREVIATURA = /^(?:(?:\p{L}\.){1,4}|s\.?l\.?u?|s\.?a\.?u?|ltd|inc|co|corp|cia|gmbh|srl|spa|lda|bros|hnos|av|avda|dr|dra|sr|sra)\.?$/iu;

/**
 * Why a value is not a name (or null: it is one). Every reason is counted and reported, never hidden:
 * empty, too_short, too_long, number, email_or_link, looks_like_a_key, header, common_or_technical_word, common_word (a single
 * word in lower case), generic_phrase (only its first word capitalised: «Reforma gabinetes», «Bodega y sala de catas»), prose,
 * not_a_code (a code column whose value does not mix letters and digits).
 */
export function porQueNo(t, { cabeceras = new Set(), maxPalabras = 8, codigo = false } = {}) {
  if (!t) return 'empty';
  if (t.length < 3) return 'too_short';
  if (t.length > 120) return 'too_long';
  if (/^[\d\s.,:;/+%€$£-]+$/.test(t)) return 'number';
  if (/@|https?:\/\/|www\./i.test(t)) return 'email_or_link';
  if (/^[A-Za-z0-9_-]{32,}$/.test(t)) return 'looks_like_a_key';
  const f = plegar(t);
  if (cabeceras.has(f)) return 'header';
  if (COMUNES.has(f)) return 'common_or_technical_word';
  if (codigo) return (/^(?=.*\p{L})(?=.*\d)[\p{L}\d][\p{L}\d._/-]{1,19}$/u.test(t)) ? null : 'not_a_code';
  const ws = palabras(t);
  if (ws.length > maxPalabras) return 'too_long';
  if (/[:;,]$/.test(t)) return 'prose';
  if (/[.!?]$/.test(t) && ws.length >= 3 && !ABREVIATURA.test(ws[ws.length - 1])) return 'prose';
  if (ws.length === 1 && !/\p{Lu}/u.test(t) && !/\d/.test(t)) return 'common_word';
  if (ws.length >= 2 && !ws.slice(1).some(palabraDeNombre)) return 'generic_phrase';
  if (ws.length >= 2 && /^[\d.,]+$/.test(ws[0])) return 'generic_phrase'; // «42 viviendas en Alboraya», «6.000 m² de nave»: a description
  return null;
}

/** The cells of one Markdown table row («| a | b |» → ['a', 'b']). */
const celdasMd = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((x) => x.trim());
const SEPARADOR_MD = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

/** The header line of an e-mail: «De:», «Para:», «Asunto:», «From:», «Subject:», «Betreff:», «Objet :», «Oggetto:», «Assunto:»… */
const CABECERA_CORREO = /^(de|para|asunto|cc|cco|from|to|subject|sent|date|enviado|fecha|von|an|betreff|gesendet|objet|envoye|a|da|oggetto|inviato|assunto|enviada)\s*:/i;
/** A file NAME that says «this is a letter/e-mail» (txt and md only). */
export const NOMBRE_DE_CORREO = /(^|[^\p{L}])(correo|correos|email|e-mail|mail|mails|carta|letter|brief|courriel|lettera)([^\p{L}]|$)/iu;

/**
 * Is this text an e-mail or prose rather than a list? Two e-mail header lines (or one and an address), or most of its lines are
 * sentences (more than 6 words, or ending in , : ;). Then nothing in it is proposed: the file is reported apart, with the reason.
 */
export function pareceCorreoOProsa(texto) {
  const ls = String(texto).split(/\r?\n|\r/).map(limpio).filter(Boolean);
  const cab = ls.slice(0, 15).filter((l) => CABECERA_CORREO.test(l)).length;
  if (cab >= 2 || (cab >= 1 && ls.slice(0, 15).some((l) => /@/.test(l)))) return 'looks_like_an_email';
  const cuerpo = ls.filter((l) => !/^#{1,6}\s/.test(l) && !l.startsWith('|'));
  if (cuerpo.length >= 4) {
    const frases = cuerpo.filter((l) => palabras(l.replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, '')).length > 6 || /[:;,]$/.test(l)).length;
    if (frases / cuerpo.length >= 0.4) return 'looks_like_prose';
  }
  return null;
}

/**
 * The names of ONE table (rows of cells, the first one maybe its header) → { terminos, columnas, sin_usar, motivos, cabecera }.
 * With a header: only its name and code columns. Without a recognisable header: the first column, as before (a plain list).
 */
export function deTabla(filas, { kind = 'company', estricto = false } = {}) {
  const rows = filas.map((f) => f.map(limpio)).filter((f) => f.some(Boolean));
  if (!rows.length) return { valores: [], columnas: [], sin_usar: [], cabecera: false };
  const clases = rows[0].map((c) => claseDeCabecera(c, { sinGenericos: estricto }));
  // In a document (estricto) a header is a header only if most of its cells say what their column is and one is a name column;
  // otherwise the table is a form or a price list and NOTHING is taken from it (never «the first column» of a document).
  const llenas = rows[0].filter(Boolean).length;
  const cabecera = estricto
    ? clases.filter((c) => c !== null).length * 2 >= llenas && clases.some((c) => c === 'nombre' || c === 'codigo')
    : clases.some((c) => c !== null);
  if (estricto && !cabecera) return { valores: [], columnas: [], sin_usar: [], cabecera: false };
  const cabeceras = new Set(cabecera ? rows[0].map(plegar).filter(Boolean) : []);
  let usar;
  if (!cabecera) usar = [{ i: 0, codigo: false }];
  else if (kind === 'person') {
    usar = rows[0].map((c, i) => ({ i, c: plegar(c) })).filter(({ c }) => /\b(nombre|name|nom|nome|persona|person|contacto|contact|ansprechpartner|referente|empleado|employee|paciente|patient|cliente|client|kunde)\b/.test(c) && !/\b(telefono|phone|correo|email|mail|empresa|company|direccion|address|fecha|date|nif|dni)\b/.test(c)).map(({ i }) => ({ i, codigo: false }));
  } else usar = clases.map((c, i) => ({ i, c })).filter(({ c }) => c === 'nombre' || c === 'codigo').map(({ i, c }) => ({ i, codigo: c === 'codigo' }));
  const datos = cabecera ? rows.slice(1) : rows;
  const valores = []; let descuadradas = 0;
  // A row with MORE cells than its header has a separator inside a field without quotes («Carretilla elevadora 2,5 t»): the columns
  // before the first free-text column are read from the left, the ones after it from the right (never a value from the wrong column).
  const n = rows[0].length;
  const libre = cabecera ? clases.findIndex((c) => c !== 'nombre' && c !== 'codigo') : -1;
  for (const f of datos) {
    const de_mas = cabecera ? f.length - n : 0;
    if (de_mas > 0) descuadradas += 1;
    for (const u of usar) {
      const i = de_mas > 0 && libre >= 0 && u.i > libre ? u.i + de_mas : u.i;
      valores.push({ t: f[i] ?? '', codigo: u.codigo, cabeceras, f: cabecera && !u.codigo && kind !== 'person' ? tipoDeCabecera(rows[0][u.i], rows[0]) : null });
    }
  }
  const nombre = (i) => (rows[0][i] || `#${i + 1}`).slice(0, 40);
  return {
    valores,
    cabecera,
    descuadradas,
    columnas: cabecera ? usar.map((u) => nombre(u.i)) : ['(first column)'],
    sin_usar: cabecera ? rows[0].map((_, i) => i).filter((i) => !usar.some((u) => u.i === i)).map(nombre) : [],
  };
}

/** Parse a Markdown text into its tables and its loose lines (titles skipped, list markers taken off). */
export function trozosDeMarkdown(texto) {
  const ls = String(texto).split(/\r?\n|\r/);
  const tablas = []; const sueltas = []; let t = null;
  for (let i = 0; i < ls.length; i += 1) {
    const l = ls[i].trim();
    if (l.startsWith('|') && l.length > 1) {
      if (SEPARADOR_MD.test(l)) continue;
      if (!t) { t = []; tablas.push(t); }
      t.push(celdasMd(l));
      continue;
    }
    t = null;
    if (!l || /^#{1,6}\s/.test(l) || /^(?:-{3,}|\*{3,}|_{3,})$/.test(l) || /^```/.test(l)) continue;
    sueltas.push(l.replace(/^(?:[-*+•]|\d+[.)])\s+/, ''));
  }
  return { tablas, sueltas };
}

// ── (0.2.10, S4) What an e-mail, a letter or a note says of the company's OWN names ────────────────────────────────────

/** The trade before or after the name: «Instalaciones Riba», «Riba Plumbing» (private trades only: never a town hall or a hospital). */
const OFICIO_DELANTE = conjunto(`construcciones instalaciones carpinteria fontaneria excavaciones talleres transportes reformas bodegas panaderia gruas asesoria
  bauunternehmen tischlerei schreinerei spedition backerei zahnklinik metallbau tiefbau maconnerie menuiserie plomberie boulangerie charpente serrurerie transports
  costruzioni falegnameria impianti panificio trasporti autofficina impresa construcoes carpintaria instalacoes padaria serralharia`);
const OFICIO_DETRAS = conjunto('builders plumbing bakeries bakery constructions joinery haulage roofing scaffolding carpentry landscaping removals');
const MAQUINAS = conjunto(`grua excavadora retroexcavadora carretilla hormigonera camion furgoneta tractor barco dumper crane excavator digger forklift truck van lorry
  loader kran bagger gabelstapler lkw lieferwagen traktor schiff grue pelle pelleteuse chariot camionnette tracteur bateau gru escavatore muletto furgone trattore
  escavadora empilhador camiao carrinha trator`);
const NO_SE_NOMBRA = [
  'no se nombra', 'no se menciona', 'no nombrar', 'no mencionar', 'nunca se nombra', 'never named', 'never be named', 'not be named', 'do not name', 'never mentioned',
  'nie genannt', 'nicht genannt', 'nicht nennen', 'jamais nomme', 'jamais nommee', 'ne pas nommer', 'jamais cite', 'non si nomina', 'non nominare', 'mai nominato',
  'nunca se nomeia', 'nao se nomeia', 'nao nomear'];
/** The roots of those phrases: where none is near, a quote is not read any further. */
const RAIZ_NO_SE_NOMBRA = /nom|nôm|name|men[ct]ion|genannt|nennen|cit/giu;
const CERCA = 300; // how far a note reaches, on each side of the quote
const TOPE_NOTAS = 5000; // quotes read in full in one file: thousands of them is not a note
const MAYUSCULA = /^\p{Lu}/u;
const esEmpresa = (t) => {
  const ws = palabras(t); if (ws.length < 2 || ws.length > 5 || !ws.every((w) => MAYUSCULA.test(w) || /^(de|del|la|las|los|di|du|da|do|y|e|&)$/.test(w))) return false;
  const propio = (xs) => xs.some((w) => MAYUSCULA.test(w) && w.length >= 3 && !ABREVIATURA.test(w) && !/^(the|unser|our|notre)$/i.test(w) && !COMUNES.has(plegar(w)) && !OFICIO_DELANTE.has(plegar(w)));
  if (OFICIO_DELANTE.has(plegar(ws[0]))) return MAYUSCULA.test(ws[1]) && propio(ws.slice(1));
  return OFICIO_DETRAS.has(plegar(ws[ws.length - 1])) && propio(ws.slice(0, 1));
};
/**
 * The company's own names a text gives away by how they are written → [{ t, f, p }]. `p` tells the Gateway how sure it is:
 * 'por_forma' (it waits UNTICKED: a nickname in quotes after a machine, a code like EX-19), 'columna' (a company alone in a title),
 * 'no_se_nombra' (a note says it is never named: it waits ticked, with that reason). People are NOT listed here.
 */
export function pistasDelTexto(texto, { codigos = true } = {}) {
  const s = String(texto ?? ''); const out = []; const vistos = new Set();
  const mete = (t, f, p) => { const k = t.toLocaleLowerCase(); if (vistos.has(k) || porQueNo(t, { maxPalabras: 5, codigo: f === 'codigo' })) return; vistos.add(k); out.push({ t, f, p }); };
  // The text can be as big as the connector takes (20 MB): every quote looks only at what is around it, never at the whole text.
  const raices = Array.from(s.matchAll(RAIZ_NO_SE_NOMBRA), (m) => m.index); let r = 0; let notas = 0;
  for (const m of s.matchAll(/[«“„"]\s?([^«»“”„"\n]{3,60}?)\s?[»”“"]/g)) {
    const t = limpio(m[1]); if (!MAYUSCULA.test(t) || palabras(t).length > 5 || /[.,:;?!]/.test(t)) continue;
    const fin = m.index + m[0].length;
    while (r < raices.length && raices[r] < m.index - CERCA - 1) r += 1;
    if (r < raices.length && raices[r] <= fin + CERCA && notas < TOPE_NOTAS) {
      notas += 1;
      const antes = s.slice(Math.max(0, m.index - CERCA - 1), m.index).split(/\n\s*\n|[.;]\s/).pop();
      const tras = s.slice(fin, fin + CERCA + 1).split(/\n\s*\n|[.;]\s|\.$/)[0];
      if (antes.length < CERCA && tras.length < CERCA && NO_SE_NOMBRA.some((x) => ` ${plegar(`${antes} ${tras}`)} `.includes(` ${x} `))) { mete(t, null, 'no_se_nombra'); continue; }
    }
    const junto = s.slice(Math.max(0, m.index - 48), m.index).split(/\n\s*\n|[.;]\s/).pop();
    if (junto.split(/[^\p{L}\d-]+/u).filter(Boolean).slice(-2).some((w) => MAQUINAS.has(plegar(w)))) mete(t, 'maquina', 'por_forma');
  }
  for (const l of s.split(/\r?\n|\r/)) {
    if (!/^#{1,6}\s/.test(l.trim())) continue;
    for (const x of l.replace(/^\s*#+\s*/, '').split(/[·|–—():]/).map(limpio)) if (esEmpresa(x)) mete(x, null, 'columna');
  }
  // A company named in a sentence by its trade («subcontratamos a Instalaciones Riba»): unticked, the person decides.
  for (const m of s.matchAll(/(?<![\p{L}&’'-])\p{Lu}[\p{L}&’'-]{1,40}(?:[ \t]{1,4}(?:(?:de|del|di|du|da|do)[ \t]{1,4})?\p{Lu}[\p{L}&’'-]{0,40}){1,4}/gu)) {
    const ws = palabras(limpio(m[0]));
    const i = ws.findIndex((w) => OFICIO_DELANTE.has(plegar(w))); const j = ws.findIndex((w) => OFICIO_DETRAS.has(plegar(w)));
    const t = i >= 0 ? ws.slice(i).join(' ') : j > 0 ? [...ws.slice(0, j + 1), ...(ABREVIATURA.test(ws[j + 1] ?? '') ? [ws[j + 1]] : [])].join(' ') : '';
    const u = t.replace(/ \p{Lu}$/u, ''); // «Construcciones Pérez S» (the «S» of «S.L.»)
    if (u && esEmpresa(u.replace(/ (?:Ltd|Inc|Co)$/, ''))) mete(u, null, 'por_forma');
  }
  // A code: capitals and digits with a hyphen. Not a standard, a date or a postcode: the Gateway drops those.
  // Many of them in one text is the numbering of a standard or a catalogue («BT-21», «BT-22»…), not a machine someone mentions.
  if (codigos) {
    const cs = new Set([...s.matchAll(/(?<![\p{L}\d@./_-])\p{Lu}{2,4}-\d{2,4}(?![\p{L}\d@/_-])/gu)].map((m) => m[0]));
    if (cs.size <= 12) for (const c of cs) mete(c, 'codigo', 'por_forma');
  }
  return out;
}

/** Quoted names inside a sentence of a LIST file («Cliente Delta», “Plan Norte”): 1 to 5 words, starting with a capital. */
const ENTRE_COMILLAS = /[«“"]([^«»“”"\n]{3,60})[»”"]/g;

/**
 * A plain list or table file → { terminos, repetidos, descartados, motivos, columnas, sin_usar, forma }.
 * csv/tsv: by header (see `deTabla`); md: its tables by header, its list items one per line, quoted names in its notes;
 * txt: one per line. A file that is an e-mail or prose gives nothing (forma: 'email' or 'prose').
 * `tablas` (docx/xlsx read by `tablas-ofimatica.mjs`): already parsed tables.
 */
export function terminosDeFichero(texto, ext, { kind = 'company', tablas = null, nombre = '' } = {}) {
  const motivos = {}; const no = (m) => { motivos[m] = (motivos[m] ?? 0) + 1; };
  const vistos = new Set(); const terminos = []; let repetidos = 0; const tipos = {};
  const columnas = []; const sinUsar = []; let descuadradas = 0;
  // A cell keeps its quotes (the CSV reader already took the real ones off: «Taller "El Rayo"»); a loose line loses them.
  const entra = (crudo, opts, celda = false) => {
    const t = celda ? limpio(crudo) : limpio(crudo).replace(/^["'«“\s]+|["'»”\s]+$/g, '').trim();
    if (!t) return;
    const m = porQueNo(t, opts);
    if (m) { no(m); return; }
    const k = t.toLocaleLowerCase();
    if (opts.f && !tipos[k]) tipos[k] = opts.f;
    if (vistos.has(k)) { repetidos += 1; return; }
    vistos.add(k); terminos.push(t);
  };
  const deUnaTabla = (filas, estricto = false) => {
    const r = deTabla(filas, { kind, estricto });
    for (const c of r.columnas) if (!columnas.includes(c)) columnas.push(c);
    for (const c of r.sin_usar) if (!sinUsar.includes(c)) sinUsar.push(c);
    descuadradas += r.descuadradas ?? 0;
    for (const v of r.valores) entra(v.t, { cabeceras: v.cabeceras, codigo: v.codigo, f: v.f }, true);
  };
  let forma = 'list';
  const sinBom = String(texto ?? '').replace(/^﻿/, '');
  if (tablas) { forma = 'tables'; for (const t of tablas) deUnaTabla(t, ext === 'docx'); }
  else if (ext === 'csv' || ext === 'tsv') {
    forma = 'table';
    deUnaTabla(filasCsv(sinBom, ext === 'tsv' ? '\t' : separadorCsv(sinBom)));
  } else {
    const p = pareceCorreoOProsa(sinBom) ?? ((ext === 'txt' || ext === 'md') && NOMBRE_DE_CORREO.test(nombre) ? 'looks_like_an_email' : null);
    if (p) return { terminos: [], repetidos: 0, descartados: 0, motivos: {}, columnas: [], sin_usar: [], forma: p === 'looks_like_an_email' ? 'email' : 'prose', saltado: p };
    if (ext === 'md') {
      const { tablas: ts, sueltas } = trozosDeMarkdown(sinBom);
      if (ts.length) forma = 'tables';
      for (const t of ts) deUnaTabla(t);
      for (const l of sueltas) {
        if (palabras(l).length > 6 || /[:;,]$/.test(l)) {
          no('prose');
          for (const m of l.matchAll(ENTRE_COMILLAS)) if (palabras(m[1]).length <= 5 && /^\p{Lu}/u.test(m[1].trim())) entra(m[1], { maxPalabras: 5 });
          continue;
        }
        entra(l, { maxPalabras: 6 });
      }
    } else for (const l of sinBom.split(/\r?\n|\r/)) entra(l, { maxPalabras: 6 });
  }
  const descartados = Object.values(motivos).reduce((n, x) => n + x, 0);
  for (const k of Object.keys(motivos)) if (!motivos[k]) delete motivos[k];
  return { terminos, repetidos, descartados, motivos, columnas, sin_usar: sinUsar, forma, filas_descuadradas: descuadradas, tipos };
}

// ── CSV (moved here from r1.mjs; the same, tested) ─────────────────────────────────────────────────────────────────

/**
 * (F06) CSV/TSV rows, RFC 4180: fields in double quotes may hold the separator, line breaks and doubled quotes (""); CRLF, LF or CR
 * end a row. Pure (tested). At most `max` rows.
 */
export function filasCsv(texto, sep, max = 200000) {
  const filas = [];
  let fila = []; let campo = ''; let comillas = false; let i = 0;
  const t = String(texto);
  while (i < t.length && filas.length < max) {
    const c = t[i];
    if (comillas) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i += 2; continue; } comillas = false; i += 1; continue; }
      campo += c; i += 1; continue;
    }
    if (c === '"' && campo.trim() === '') { comillas = true; campo = ''; i += 1; continue; }
    if (c === sep) { fila.push(campo); campo = ''; i += 1; continue; }
    if (c === '\r' || c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; i += (c === '\r' && t[i + 1] === '\n') ? 2 : 1; continue; }
    campo += c; i += 1;
  }
  if ((campo !== '' || fila.length) && filas.length < max) { fila.push(campo); filas.push(fila); }
  return filas;
}
/** The separator of a csv: the one of `,` `;` `\t` that appears most in the first row OUTSIDE quotes (comma when none). */
export function separadorCsv(texto) {
  const primera = String(texto).split(/\r?\n|\r/, 1)[0] ?? '';
  const fuera = primera.replace(/"(?:[^"]|"")*"/g, '');
  const n = (x) => fuera.split(x).length - 1;
  return [';', '\t'].reduce((m, x) => (n(x) > n(m) ? x : m), ',');
}
