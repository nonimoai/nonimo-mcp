// 0.2.2 · CONECTOR-EQUIPO-1 · The files for the company's IT person: install the Nonimo browser extension on every computer, already
// connected to this Gateway, so nobody in the office types anything. The SAME values as the Gateway panel ("People" → files for IT,
// gateway 0.1.10 `panel/panel_personas.js`) and `app/extension/politicas/` of the monorepo:
//   · force-install from the official store (Chrome Web Store / Edge Add-ons): ExtensionInstallForcelist;
//   · the extension's managed policy (`3rdparty/extensions/<id>/policy` on Windows, `com.google.Chrome.extensions.<id>` on the Mac):
//     Gateway (https origin) + GatewayCodigo (the OFFICE code, NGO-…) + optional Modo / SinAppNoSeEnvia.
// Measured on real machines: the Mac profile (DESPLIEGUE-MAC-1, 22-oct-2026) and the Windows 3rdparty path and Chrome force-install
// (WIN-0-4-2, 21-oct-2026). Edge force-install with the PUBLISHED id (live since 1-dic-2026) is still to be tried on the Dell.
// Google Workspace and Intune: no importable file is generated (nothing to validate them against without a tenant); the README gives the
// same values to type in their consoles.

import crypto from 'node:crypto';

/** Store ids of the extension (the Gateway's CORS allows exactly these). Both checked live on 5-dic-2026 (0.4.5). */
export const ID_CHROME = 'iafldhgmnojpoijccdejbcjkdgjfbhin';
export const ID_EDGE = 'ajbalfgdnbcmippjhnhlkgehhhnolaca';
export const ACTUALIZAR_CHROME = 'https://clients2.google.com/service/update2/crx';
export const ACTUALIZAR_EDGE = 'https://edge.microsoft.com/extensionwebstorebase/v1/crx';
export const SISTEMAS = ['mac', 'windows'];
export const RE_CODIGO_DE_OFICINA = /^NGO-[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/;

/** The values that go into the extension's policy. `gateway` is an https ORIGIN (no path); `codigo` an office code. */
function valoresDe({ gateway, codigo, taparSiempre = true, sinAppNoSeEnvia = false }) {
  const u = new URL(gateway);
  // Contract EXT-GW-1 §10: https only; http only towards localhost (what the extension itself accepts).
  const local = u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname);
  if ((u.protocol !== 'https:' && !local) || u.pathname !== '/' || u.search || u.hash || u.username) throw new Error('gateway_not_an_https_origin');
  if (!RE_CODIGO_DE_OFICINA.test(codigo)) throw new Error('not_an_office_code');
  return { gateway: u.origin, codigo, taparSiempre, sinAppNoSeEnvia };
}

/** Windows (GPO, or double-click as admin): Chrome AND Edge in one .reg. CRLF, as regedit expects. */
export function ficheroReg(o) {
  const v = valoresDe(o);
  const filas = [['Gateway', v.gateway], ['GatewayCodigo', v.codigo], ...(v.taparSiempre ? [['Modo', 'tapar_siempre']] : [])];
  const rama = (nav, id, lista) => [
    `[HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\${nav}\\ExtensionInstallForcelist]`, `"9101"="${lista}"`, '',
    `[HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\${nav}\\3rdparty\\extensions\\${id}\\policy]`,
    ...filas.map(([k, x]) => `"${k}"="${x}"`), ...(v.sinAppNoSeEnvia ? ['"SinAppNoSeEnvia"=dword:00000001'] : []), ''].join('\r\n');
  return ['Windows Registry Editor Version 5.00', '',
    rama('Google\\Chrome', ID_CHROME, `${ID_CHROME};${ACTUALIZAR_CHROME}`),
    rama('Microsoft\\Edge', ID_EDGE, `${ID_EDGE};${ACTUALIZAR_EDGE}`)].join('\r\n');
}

/** Mac (MDM, or double-click + System Settings › Device Management): one profile for Chrome and Edge. Unsigned: the MDM signs it. */
export function ficheroMobileconfig(o, uuid = () => crypto.randomUUID().toUpperCase()) {
  const v = valoresDe(o);
  const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const dict = [['Gateway', v.gateway], ['GatewayCodigo', v.codigo], ...(v.taparSiempre ? [['Modo', 'tapar_siempre']] : [])]
    .map(([k, s]) => `      <key>${k}</key><string>${x(s)}</string>`).join('\n') + (v.sinAppNoSeEnvia ? '\n      <key>SinAppNoSeEnvia</key><true/>' : '');
  const carga = (tipo, nombre, dentro) => `    <dict>\n      <key>PayloadType</key><string>${tipo}</string>\n      <key>PayloadVersion</key><integer>1</integer>\n      <key>PayloadIdentifier</key><string>ai.nonimo.gateway.${nombre}</string>\n      <key>PayloadUUID</key><string>${uuid()}</string>\n${dentro}\n    </dict>`;
  const forzar = (lista) => `      <key>ExtensionInstallForcelist</key><array><string>${lista}</string></array>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>PayloadContent</key><array>
${[carga('com.google.Chrome', 'chrome', forzar(`${ID_CHROME};${ACTUALIZAR_CHROME}`)),
    carga(`com.google.Chrome.extensions.${ID_CHROME}`, 'chrome-nonimo', dict),
    carga('com.microsoft.Edge', 'edge', forzar(`${ID_EDGE};${ACTUALIZAR_EDGE}`)),
    carga(`com.microsoft.Edge.extensions.${ID_EDGE}`, 'edge-nonimo', dict)].join('\n')}
  </array>
  <key>PayloadDisplayName</key><string>Nonimo</string>
  <key>PayloadIdentifier</key><string>ai.nonimo.gateway.extension</string>
  <key>PayloadScope</key><string>System</string>
  <key>PayloadType</key><string>Configuration</string>
  <key>PayloadUUID</key><string>${uuid()}</string>
  <key>PayloadVersion</key><integer>1</integer>
</dict></plist>
`;
}

const LEEME = {
  en: {
    mac: ['Nonimo for every Mac in the office', 'Load nonimo-extension.mobileconfig in your MDM (Jamf, Kandji, Intune for Mac…) as a custom profile for the computers, or double-click it on one Mac and approve it in System Settings › Device Management.', 'Chrome and Edge install the Nonimo extension from their store and connect it to your Gateway on their own. Nobody types anything.', 'Check: chrome://policy shows ExtensionInstallForcelist, and the extension shows "Installed by your organisation".'],
    windows: ['Nonimo for every Windows computer in the office', 'Import nonimo-extension.reg with a Group Policy (Computer › Preferences › Registry) or double-click it as an administrator on one computer.', 'Chrome and Edge install the Nonimo extension from their store and connect it to your Gateway on their own. Nobody types anything.', 'Check: chrome://policy and edge://policy show ExtensionInstallForcelist.'],
    otros: 'Intune or Google Workspace: use the same values in their console. Extension id (Chrome) {chrome} · (Edge) {edge} · force install. Extension policy: Gateway = {gateway}, GatewayCodigo = the office code in this file{modo}.',
    codigo: 'The file holds your office code: share it only with the person who manages your computers. A new office code (team deploy_file again) replaces this one; computers already connected keep working.',
  },
  es: {
    mac: ['Nonimo en todos los Mac de la oficina', 'Carga nonimo-extension.mobileconfig en tu MDM (Jamf, Kandji, Intune para Mac…) como perfil personalizado de los equipos, o haz doble clic en un Mac y apruébalo en Ajustes del Sistema › Gestión de dispositivos.', 'Chrome y Edge instalan la extensión de Nonimo desde su tienda y la conectan solos a tu Gateway. Nadie tiene que escribir nada.', 'Para comprobarlo: chrome://policy enseña ExtensionInstallForcelist y la extensión dice «Instalada por tu organización».'],
    windows: ['Nonimo en todos los Windows de la oficina', 'Importa nonimo-extension.reg con una directiva de grupo (Equipo › Preferencias › Registro) o haz doble clic como administrador en un equipo.', 'Chrome y Edge instalan la extensión de Nonimo desde su tienda y la conectan solos a tu Gateway. Nadie tiene que escribir nada.', 'Para comprobarlo: chrome://policy y edge://policy enseñan ExtensionInstallForcelist.'],
    otros: 'Intune o Google Workspace: los mismos valores en su consola. ID de la extensión (Chrome) {chrome} · (Edge) {edge} · instalación forzada. Política de la extensión: Gateway = {gateway}, GatewayCodigo = el código de oficina de este fichero{modo}.',
    codigo: 'El fichero lleva tu código de oficina: compártelo solo con quien gestiona vuestros equipos. Un código de oficina nuevo (team deploy_file otra vez) sustituye a este; los equipos ya conectados siguen funcionando.',
  },
  de: {
    mac: ['Nonimo auf allen Macs im Büro', 'Laden Sie nonimo-extension.mobileconfig in Ihr MDM (Jamf, Kandji, Intune für Mac…) als benutzerdefiniertes Profil für die Geräte, oder öffnen Sie es per Doppelklick auf einem Mac und bestätigen Sie es unter Systemeinstellungen › Geräteverwaltung.', 'Chrome und Edge installieren die Nonimo-Erweiterung aus ihrem Store und verbinden sie selbst mit Ihrem Gateway. Niemand muss etwas eingeben.', 'Prüfen: chrome://policy zeigt ExtensionInstallForcelist, und die Erweiterung zeigt „Von Ihrer Organisation installiert“.'],
    windows: ['Nonimo auf allen Windows-Rechnern im Büro', 'Importieren Sie nonimo-extension.reg per Gruppenrichtlinie (Computer › Einstellungen › Registrierung) oder per Doppelklick als Administrator auf einem Rechner.', 'Chrome und Edge installieren die Nonimo-Erweiterung aus ihrem Store und verbinden sie selbst mit Ihrem Gateway. Niemand muss etwas eingeben.', 'Prüfen: chrome://policy und edge://policy zeigen ExtensionInstallForcelist.'],
    otros: 'Intune oder Google Workspace: dieselben Werte in deren Konsole. Erweiterungs-ID (Chrome) {chrome} · (Edge) {edge} · Installation erzwingen. Richtlinie der Erweiterung: Gateway = {gateway}, GatewayCodigo = der Büro-Code aus dieser Datei{modo}.',
    codigo: 'Die Datei enthält Ihren Büro-Code: Geben Sie ihn nur der Person, die Ihre Rechner verwaltet. Ein neuer Büro-Code (team deploy_file erneut) ersetzt diesen; bereits verbundene Rechner funktionieren weiter.',
  },
  'fr': {
    mac: ['Nonimo sur tous les Mac du bureau', 'Chargez nonimo-extension.mobileconfig dans votre MDM (Jamf, Kandji, Intune pour Mac…) comme profil personnalisé pour les ordinateurs, ou double-cliquez dessus sur un Mac et approuvez-le dans Réglages Système › Gestion des appareils.', 'Chrome et Edge installent l\'extension Nonimo depuis leur boutique et la connectent d\'eux-mêmes à votre Gateway. Personne n\'a rien à saisir.', 'Vérification : chrome://policy affiche ExtensionInstallForcelist, et l\'extension indique « Installée par votre organisation ».'],
    windows: ['Nonimo sur tous les PC Windows du bureau', 'Importez nonimo-extension.reg avec une stratégie de groupe (Ordinateur › Préférences › Registre), ou double-cliquez dessus en tant qu\'administrateur sur un ordinateur.', 'Chrome et Edge installent l\'extension Nonimo depuis leur boutique et la connectent d\'eux-mêmes à votre Gateway. Personne n\'a rien à saisir.', 'Vérification : chrome://policy et edge://policy affichent ExtensionInstallForcelist.'],
    otros: 'Intune ou Google Workspace : reprenez les mêmes valeurs dans leur console. ID de l\'extension (Chrome) {chrome} · (Edge) {edge} · installation forcée. Stratégie de l\'extension : Gateway = {gateway}, GatewayCodigo = le code de bureau de ce fichier{modo}.',
    codigo: 'Ce fichier contient votre code de bureau : ne le transmettez qu\'à la personne qui gère vos ordinateurs. Un nouveau code de bureau (en relançant team deploy_file) remplace celui-ci ; les ordinateurs déjà connectés continuent de fonctionner.',
  },
  'it': {
    mac: ['Nonimo su tutti i Mac dell\'ufficio', 'Carica nonimo-extension.mobileconfig nel tuo MDM (Jamf, Kandji, Intune per Mac…) come profilo personalizzato per i computer, oppure aprilo con un doppio clic su un Mac e approvalo in Impostazioni di Sistema › Gestione dispositivi.', 'Chrome ed Edge installano da soli l\'estensione Nonimo dal loro store e la collegano al tuo Gateway. Nessuno deve scrivere nulla.', 'Verifica: chrome://policy mostra ExtensionInstallForcelist, e l\'estensione indica «Installata dalla tua organizzazione».'],
    windows: ['Nonimo su tutti i computer Windows dell\'ufficio', 'Importa nonimo-extension.reg con un Criterio di gruppo (Computer › Preferenze › Registro di sistema) oppure aprilo con un doppio clic come amministratore su un computer.', 'Chrome ed Edge installano da soli l\'estensione Nonimo dal loro store e la collegano al tuo Gateway. Nessuno deve scrivere nulla.', 'Verifica: chrome://policy e edge://policy mostrano ExtensionInstallForcelist.'],
    otros: 'Intune o Google Workspace: usa gli stessi valori nella loro console. ID dell\'estensione (Chrome) {chrome} · (Edge) {edge} · installazione forzata. Criterio dell\'estensione: Gateway = {gateway}, GatewayCodigo = il codice ufficio di questo file{modo}.',
    codigo: 'Il file contiene il tuo codice ufficio: condividilo solo con chi gestisce i tuoi computer. Un nuovo codice ufficio (eseguendo di nuovo team deploy_file) sostituisce questo; i computer già collegati continuano a funzionare.',
  },
  'pt': {
    mac: ['Nonimo em todos os Mac do escritório', 'Carregue o nonimo-extension.mobileconfig no seu MDM (Jamf, Kandji, Intune para Mac…) como perfil personalizado para os computadores, ou abra-o com duplo clique num Mac e aprove-o em Definições do Sistema › Gestão de dispositivos.', 'O Chrome e o Edge instalam sozinhos a extensão Nonimo a partir da loja e ligam-na ao seu Gateway. Ninguém tem de escrever nada.', 'Verificar: chrome://policy mostra ExtensionInstallForcelist e a extensão aparece como «Instalada pela sua organização».'],
    windows: ['Nonimo em todos os computadores Windows do escritório', 'Importe o nonimo-extension.reg com uma Política de Grupo (Computador › Preferências › Registo) ou abra-o com duplo clique como administrador num computador.', 'O Chrome e o Edge instalam sozinhos a extensão Nonimo a partir da loja e ligam-na ao seu Gateway. Ninguém tem de escrever nada.', 'Verificar: chrome://policy e edge://policy mostram ExtensionInstallForcelist.'],
    otros: 'Intune ou Google Workspace: use os mesmos valores na respetiva consola. ID da extensão (Chrome) {chrome} · (Edge) {edge} · instalação forçada. Política da extensão: Gateway = {gateway}, GatewayCodigo = o código de escritório deste ficheiro{modo}.',
    codigo: 'Este ficheiro tem o seu código de escritório: partilhe-o só com quem gere os seus computadores. Um código de escritório novo (team deploy_file outra vez) substitui este; os computadores já ligados continuam a funcionar.',
  },
  'pt-br': {
    mac: ['Nonimo em todos os Macs do escritório', 'Carregue nonimo-extension.mobileconfig no seu MDM (Jamf, Kandji, Intune para Mac…) como perfil personalizado dos computadores, ou dê dois cliques nele em um Mac e aprove em Ajustes do Sistema › Gerenciamento de Dispositivos.', 'O Chrome e o Edge instalam a extensão do Nonimo pela loja deles e conectam ao seu Gateway sozinhos. Ninguém precisa digitar nada.', 'Para conferir: chrome://policy mostra ExtensionInstallForcelist, e a extensão aparece como “Instalada pela sua organização”.'],
    windows: ['Nonimo em todos os computadores Windows do escritório', 'Importe nonimo-extension.reg com uma Política de Grupo (Computador › Preferências › Registro) ou dê dois cliques nele como administrador em um computador.', 'O Chrome e o Edge instalam a extensão do Nonimo pela loja deles e conectam ao seu Gateway sozinhos. Ninguém precisa digitar nada.', 'Para conferir: chrome://policy e edge://policy mostram ExtensionInstallForcelist.'],
    otros: 'Intune ou Google Workspace: use os mesmos valores no console deles. ID da extensão (Chrome) {chrome} · (Edge) {edge} · instalação forçada. Política da extensão: Gateway = {gateway}, GatewayCodigo = o código de escritório deste arquivo{modo}.',
    codigo: 'Este arquivo traz o código do seu escritório: compartilhe só com quem cuida dos seus computadores. Um código de escritório novo (team deploy_file outra vez) substitui este; os computadores que já estão conectados continuam funcionando.',
  },
};

/** The README next to the file, in the person's language (es-vos → es; a language without a README → en). */
export function leeme(sistema, lengua, { gateway, taparSiempre = true }) {
  const L = LEEME[String(lengua).startsWith('es') ? 'es' : LEEME[lengua] ? lengua : 'en'];
  const [titulo, ...pasos] = L[sistema];
  const otros = L.otros.replace('{chrome}', ID_CHROME).replace('{edge}', ID_EDGE).replace('{gateway}', new URL(gateway).origin).replace('{modo}', taparSiempre ? ', Modo = tapar_siempre' : '');
  return `${titulo}\n${'='.repeat(titulo.length)}\n\n${pasos.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n${otros}\n\n${L.codigo}\n`;
}

export const NOMBRES = { mac: 'nonimo-extension.mobileconfig', windows: 'nonimo-extension.reg' };
