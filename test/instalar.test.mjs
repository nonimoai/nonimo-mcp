// Idea 3 (one-click install): the "Add to …" pages and the manifests. Static, fixed links, no data from the address, no keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { pagina, ENLACES, RUTAS } from '../instalar/paginas.mjs';
import { PAQUETE } from '../src/version.mjs';

const leer = (f) => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const V = leer('package.json').version;
const IDS = ['cursor', 'vscode', 'codex', 'claude-code', 'gemini', 'claude-desktop'];

test('each page: one fixed install link, nothing read from the address, CSP matches its only script', () => {
  for (const [lengua] of Object.values(RUTAS)) for (const id of IDS) {
    const { html, csp, cabeceras } = pagina(id, lengua);
    assert.ok(!/location\.(search|hash)|URLSearchParams|document\.referrer|document\.URL|window\.name|postMessage|fetch\(|XMLHttpRequest|<form|<iframe/i.test(html), `${id} ${lengua}`);
    assert.match(cabeceras['Content-Security-Policy'], /frame-ancestors 'none'/);
    assert.match(csp, /default-src 'none'/);
    const s = /<script>([\s\S]*?)<\/script>/.exec(html);
    if (s) assert.ok(csp.includes(`'sha256-${crypto.createHash('sha256').update(s[1]).digest('base64')}'`), `${id}: CSP hash`);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    for (const h of hrefs) assert.ok(Object.values(ENLACES).includes(h) || h === 'https://github.com/nonimoai/nonimo-mcp/releases/latest', `${id}: unexpected link ${h}`);
    assert.ok(!/(sk-|AIza|ngw_|\b[0-9a-f]{40,}\b|token|password|NONIMO_GATEWAY_KEY)/i.test(html.replace(/sha256-[A-Za-z0-9+/=]+/g, '')), `${id}: no secrets`);
  }
});

test('the install links carry the public package and nothing else', () => {
  const cur = JSON.parse(Buffer.from(new URL(ENLACES.cursor.replace('cursor://', 'https://')).searchParams.get('config'), 'base64').toString());
  assert.deepEqual(cur, { command: 'npx', args: ['-y', PAQUETE] });
  const vs = JSON.parse(decodeURIComponent(ENLACES.vscode.split('?')[1]));
  assert.deepEqual(vs, { name: 'nonimo', command: 'npx', args: ['-y', PAQUETE] });
});

test('manifests (registry, .mcpb, plugin, marketplace): same version as package.json, no secret settings', () => {
  assert.equal(leer('server.json').version, V); assert.equal(leer('server.json').packages[0].version, V);
  assert.equal(leer('mcpb/manifest.json').version, V); assert.equal(leer('plugin/.claude-plugin/plugin.json').version, V);
  assert.equal(leer('.claude-plugin/marketplace.json').plugins[0].version, V);
  assert.deepEqual(leer('plugin/.mcp.json').mcpServers.nonimo.args, ['-y', PAQUETE]);
  assert.equal(leer('package.json').mcpName, leer('server.json').name);
  // The official MCP Registry takes at most 100 characters of description: a longer one was cut by hand to "... Run" (0.2.0-0.2.4).
  const d = leer('server.json').description;
  assert.ok(d.length <= 100 && /\.$/.test(d), `server.json description: at most 100 characters and a whole sentence (${d.length})`);
  const todo = JSON.stringify([leer('server.json'), leer('mcpb/manifest.json'), leer('plugin/.mcp.json')]) + fs.readFileSync(new URL('../smithery.yaml', import.meta.url), 'utf8');
  assert.ok(!/"isSecret":\s*true|sensitive|api_?key|password|token|NONIMO_(GATEWAY_KEY|PANEL_KEY|ALLOW_UNCONFIRMED|ALLOW_HOST|API)/i.test(todo), 'no key, no unsafe switch in any manifest');
});
