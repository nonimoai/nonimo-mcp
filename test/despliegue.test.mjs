// 0.2.2 · CONECTOR-EQUIPO-1 · the files for IT: the store ids, the policy keys, https only, and the office code only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ficheroReg, ficheroMobileconfig, leeme, ID_CHROME, ID_EDGE } from '../src/despliegue.mjs';

const O = { gateway: 'https://k7m2qd9x.gw.nonimo.ai', codigo: 'NGO-AB12-CD34-EF56-GH78' };

test('the .reg: Chrome and Edge, force-installed from their stores, with the Gateway origin and the office code, CRLF', () => {
  const r = ficheroReg(O);
  assert.ok(r.startsWith('Windows Registry Editor Version 5.00\r\n'));
  assert.ok(!/[^\r]\n/.test(r), 'CRLF only');
  assert.ok(r.includes(`"9101"="${ID_CHROME};https://clients2.google.com/service/update2/crx"`));
  assert.ok(r.includes(`"9101"="${ID_EDGE};https://edge.microsoft.com/extensionwebstorebase/v1/crx"`));
  for (const [nav, id] of [['Google\\Chrome', ID_CHROME], ['Microsoft\\Edge', ID_EDGE]]) assert.ok(r.includes(`[HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\${nav}\\3rdparty\\extensions\\${id}\\policy]`));
  assert.equal(r.match(/"Gateway"="https:\/\/k7m2qd9x\.gw\.nonimo\.ai"/g).length, 2);
  assert.equal(r.match(/"GatewayCodigo"="NGO-AB12-CD34-EF56-GH78"/g).length, 2);
  assert.ok(!r.includes('SinAppNoSeEnvia'));
  assert.ok(ficheroReg({ ...O, sinAppNoSeEnvia: true }).includes('"SinAppNoSeEnvia"=dword:00000001'));
});

test('the .mobileconfig: four payloads, a valid plist (plutil on the Mac), fresh UUIDs', () => {
  const p = ficheroMobileconfig(O);
  for (const t of ['com.google.Chrome', `com.google.Chrome.extensions.${ID_CHROME}`, 'com.microsoft.Edge', `com.microsoft.Edge.extensions.${ID_EDGE}`]) assert.ok(p.includes(`<key>PayloadType</key><string>${t}</string>`), t);
  assert.equal(new Set(p.match(/[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}/g)).size, 5);
  if (process.platform === 'darwin') {
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nonimo-perfil-')), 'n.mobileconfig');
    fs.writeFileSync(f, p);
    execFileSync('plutil', ['-lint', f]);
  }
});

test('only an https origin (http only to localhost, as the extension) and only an OFFICE code', () => {
  assert.throws(() => ficheroReg({ ...O, gateway: 'http://k7m2qd9x.gw.nonimo.ai' }));
  assert.throws(() => ficheroReg({ ...O, gateway: 'https://k7m2qd9x.gw.nonimo.ai/v1' }));
  assert.throws(() => ficheroReg({ ...O, gateway: 'https://u:p@k7m2qd9x.gw.nonimo.ai' }));
  assert.doesNotThrow(() => ficheroReg({ ...O, gateway: 'http://127.0.0.1:8443' }));
  assert.throws(() => ficheroReg({ ...O, codigo: 'NGP-AB12-CD34-EF56-GH78' }), 'a personal code is not for a policy');
  assert.throws(() => ficheroMobileconfig({ ...O, codigo: 'NGO-AB12</string><key>x' }));
});

test('the README: in the person\'s language, with the ids and the Gateway for Intune and Google Workspace', () => {
  assert.match(leeme('windows', 'es', O), /^Nonimo en todos los Windows de la oficina/);
  assert.match(leeme('mac', 'es-vos', O), /^Nonimo en todos los Mac/);
  assert.match(leeme('mac', 'de', O), /^Nonimo auf allen Macs/);
  assert.match(leeme('mac', 'fr', O), /^Nonimo sur tous les Mac/);
  assert.match(leeme('mac', 'pt-br', O), /^Nonimo/); assert.match(leeme('mac', 'nl', O), /^Nonimo for every Mac/);
  const t = leeme('windows', 'en', O);
  assert.ok(t.includes(ID_CHROME) && t.includes(ID_EDGE) && t.includes('Gateway = https://k7m2qd9x.gw.nonimo.ai'));
  assert.ok(!t.includes('NGO-'), 'the README never holds the code');
});

test('the store ids are the ones the monorepo uses (templates and the extension), when that copy is here', () => {
  const raiz = new URL('../../app/extension/politicas/', import.meta.url).pathname;
  if (!fs.existsSync(raiz)) return;   // the public repo nonimoai/nonimo-mcp has only the package
  assert.ok(fs.readFileSync(path.join(raiz, 'chrome-windows.reg'), 'utf8').includes(ID_CHROME));
  assert.ok(fs.readFileSync(path.join(raiz, 'edge-windows.reg'), 'utf8').includes(ID_EDGE));
});
