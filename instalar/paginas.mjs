// The "Add to …" pages (idea 3, MCP-PANEL-1): one static page per assistant on each Gateway site, which the email buttons point at
// (Gmail and Outlook drop non-https links such as cursor:// or vscode:). Each page:
//   · is STATIC: no form, no query or fragment read, nothing sent anywhere, nothing a bot can call in a loop;
//   · opens ONE fixed install link for the public package @nonimo/mcp (built here from constants, never from the URL);
//   · explains what to do if it did not open; Codex (no install link) shows its command with a Copy button;
//   · has a strict CSP: default-src 'none', the one script allowed by its sha256, no frames, no forms, no referrer.
// No key, token or customer data is ever in a link, a page, a .mcpb or a sample config: the connector asks for them later, locally.
//
//   node instalar/paginas.mjs <out-folder>   → <out>/eu/conectar/<assistant>/index.html (es) and <out>/au/connect/<assistant>/index.html (en-AU)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const PAQUETE = '@nonimo/mcp@latest';
const CONFIG = { command: 'npx', args: ['-y', PAQUETE] };

/** The install links, built ONLY from constants. */
export const ENLACES = {
  cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=nonimo&config=${Buffer.from(JSON.stringify(CONFIG)).toString('base64')}`,
  vscode: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'nonimo', ...CONFIG }))}`,
  'vscode-insiders': `vscode-insiders:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'nonimo', ...CONFIG }))}`,
};
/** The one-line commands (no deeplink exists for these). */
export const ORDENES = {
  'claude-code': 'claude mcp add nonimo -- npx -y @nonimo/mcp@latest',
  codex: 'codex mcp add nonimo -- npx -y @nonimo/mcp@latest',
  gemini: 'gemini mcp add nonimo npx -y @nonimo/mcp@latest',
};
/** Claude Desktop: the .mcpb from the GitHub release of the public repo (same package, with provenance and sha256). */
export const MCPB = 'https://github.com/nonimoai/nonimo-mcp/releases/latest';

const T = {
  es: {
    lang: 'es', base: '/conectar/', titulo: (a) => `Añadir Nonimo a ${a}`, abriendo: (a) => `Estamos abriendo ${a}. Si te pregunta, acepta instalar «nonimo».`,
    boton: (a) => `Abrir ${a}`, noabre: '¿No se abre?', noabre_p: (a) => `Comprueba que ${a} está instalado y vuelve a pulsar el botón. O añádelo a mano con esta línea en la terminal:`,
    copiar: 'Copiar', copiado: 'Copiado', luego: 'Luego, en tu proyecto, pide a tu asistente: «Conecta mi app a Nonimo». Las claves te las pide el conector en tu ordenador, nunca aquí.',
    codex_p: 'Codex no tiene botón de instalación. Pega esta línea en la terminal:', claude_p: 'Escribe esta línea en la terminal, en la carpeta de tu proyecto:', gemini_p: 'Escribe esta línea en la terminal, en la carpeta de tu proyecto (Gemini te pedirá confiar en la carpeta):',
    desktop_p: 'Descarga la extensión para Claude Desktop (.mcpb) desde nuestra página de versiones y ábrela con doble clic. Cada versión publica su huella sha256 y su sello de origen.', desktop_b: 'Descargar la extensión',
    pie: '¿Atascado? Escríbenos a support@nonimo.ai.', seguro: 'Esta página no te pide nada y no envía nada.',
  },
  'en-au': {
    lang: 'en-AU', base: '/connect/', titulo: (a) => `Add Nonimo to ${a}`, abriendo: (a) => `We are opening ${a}. If it asks, accept installing “nonimo”.`,
    boton: (a) => `Open ${a}`, noabre: 'Didn’t open?', noabre_p: (a) => `Check that ${a} is installed and press the button again. Or add it by hand with this line in the terminal:`,
    copiar: 'Copy', copiado: 'Copied', luego: 'Then, in your project, ask your assistant: “Connect my app to Nonimo”. The connector asks for the keys on your computer, never here.',
    codex_p: 'Codex has no install button. Paste this line into the terminal:', claude_p: 'Type this line in the terminal, in your project folder:', gemini_p: 'Type this line in the terminal, in your project folder (Gemini asks you to trust the folder):',
    desktop_p: 'Download the Claude Desktop extension (.mcpb) from our releases page and double-click it. Every version publishes its sha256 and its provenance.', desktop_b: 'Download the extension',
    pie: 'Stuck? Email us at support@nonimo.ai.', seguro: 'This page asks you for nothing and sends nothing.',
  },
};
const ASISTENTES = {
  cursor: { nombre: 'Cursor', enlace: 'cursor', manual: ORDENES['claude-code'].replace('claude mcp add nonimo -- ', '') },
  vscode: { nombre: 'VS Code', enlace: 'vscode', manual: null },
  codex: { nombre: 'Codex', orden: 'codex' },
  'claude-code': { nombre: 'Claude Code', orden: 'claude-code' },
  gemini: { nombre: 'Gemini CLI', orden: 'gemini' },
  'claude-desktop': { nombre: 'Claude Desktop', mcpb: true },
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sha = (t) => crypto.createHash('sha256').update(t).digest('base64');

const CSS = 'body{margin:0;padding:40px 16px;background:#fbfcfb;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;color:#10201c}.c{max-width:520px;margin:0 auto;background:#fff;border-radius:14px;padding:28px}h1{font-size:21px;margin:0 0 12px}.b{display:inline-block;background:#0e3b34;color:#fff;border:0;border-radius:10px;padding:12px 20px;font-weight:600;text-decoration:none;cursor:pointer}pre{white-space:pre-wrap;word-break:break-all;background:#f1f4f3;border-radius:10px;padding:12px;font-size:14px;margin:8px 0}.s{font-size:13px;color:#53625e;margin:20px 0 0}h2{font-size:16px;margin:22px 0 6px}';

export function pagina(id, lengua) {
  const L = T[lengua]; const A = ASISTENTES[id];
  if (!L || !A) throw new Error(`unknown ${id} ${lengua}`);
  let cuerpo; let guion = '';
  const copiar = (texto) => `<pre id="o">${esc(texto)}</pre><button class="b" id="k" type="button">${esc(L.copiar)}</button>`;
  if (A.enlace) {
    const url = ENLACES[A.enlace];
    cuerpo = `<p>${esc(L.abriendo(A.nombre))}</p><p><a class="b" id="a" href="${esc(url)}">${esc(L.boton(A.nombre))}</a></p><h2>${esc(L.noabre)}</h2><p>${esc(L.noabre_p(A.nombre))}</p>${copiar(id === 'vscode' ? 'code --add-mcp \'{"name":"nonimo","command":"npx","args":["-y","@nonimo/mcp@latest"]}\'' : `{"mcpServers":{"nonimo":{"command":"npx","args":["-y","${PAQUETE}"]}}}`)}`;
    // Opens the FIXED link once, on load; the link is a constant of this page (the address bar is never read).
    guion = `(function(){var a=document.getElementById('a');setTimeout(function(){location.href=a.getAttribute('href')},400);var k=document.getElementById('k');k.addEventListener('click',function(){navigator.clipboard.writeText(document.getElementById('o').textContent).then(function(){k.textContent=${JSON.stringify(L.copiado)}})})})();`;
  } else if (A.orden) {
    cuerpo = `<p>${esc(id === 'codex' ? L.codex_p : id === 'gemini' ? L.gemini_p : L.claude_p)}</p>${copiar(ORDENES[A.orden])}`;
    guion = `(function(){var k=document.getElementById('k');k.addEventListener('click',function(){navigator.clipboard.writeText(document.getElementById('o').textContent).then(function(){k.textContent=${JSON.stringify(L.copiado)}})})})();`;
  } else {
    cuerpo = `<p>${esc(L.desktop_p)}</p><p><a class="b" href="${esc(MCPB)}" rel="noopener">${esc(L.desktop_b)}</a></p>`;
  }
  const csp = `default-src 'none'; style-src 'sha256-${sha(CSS)}'; ${guion ? `script-src 'sha256-${sha(guion)}'; ` : ''}img-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`;
  // frame-ancestors only works as a HEADER (_headers); the <meta> copy carries the rest, for hosts that drop the headers.
  const html = `<!doctype html><html lang="${L.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="${csp.replace("; frame-ancestors 'none'", '')}"><title>${esc(L.titulo(A.nombre))} · Nonimo Gateway</title><style>${CSS}</style></head><body><main class="c"><h1>${esc(L.titulo(A.nombre))}</h1>${cuerpo}<p>${esc(L.luego)}</p><p class="s">${esc(L.seguro)} ${esc(L.pie)}</p></main>${guion ? `<script>${guion}</script>` : ''}</body></html>`;
  return { html, csp, cabeceras: { 'Content-Security-Policy': csp, 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' } };
}

export const RUTAS = { eu: ['es', '/conectar/'], au: ['en-au', '/connect/'] };

if (process.argv[1] && process.argv[1].endsWith('paginas.mjs')) {
  const out = process.argv[2];
  if (!out) { console.error('usage: node instalar/paginas.mjs <out-folder>'); process.exit(2); }
  for (const [sitio, [lengua, base]] of Object.entries(RUTAS)) {
    const cabeceras = [];
    for (const id of Object.keys(ASISTENTES)) {
      const p = pagina(id, lengua);
      const d = path.join(out, sitio, base, id);
      fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index.html'), p.html);
      cabeceras.push(`${base}${id}/*`, ...Object.entries(p.cabeceras).map(([k, v]) => `  ${k}: ${v}`));
    }
    // (revisor C) Not `_headers`: the site has its own. These lines are merged into it by hand (no second CSP for the same path).
    fs.writeFileSync(path.join(out, sitio, '_headers.conectar'), cabeceras.join('\n') + '\n');
  }
  console.log('ok', out);
}
