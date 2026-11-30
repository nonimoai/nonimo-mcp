// The keys file as "Your Gateway" writes it ("Download .txt" / "Copy both"), in each of the 22 markets.
// Labels copied from the page (nonimo-web reportes/src/alojado-textos.js, textosDe), 30-nov-2026. Until 0.1.1 the
// connector only knew a few exact labels and refused every real file ("not_a_keys_file") in all 22 markets.
import test from "node:test";
import assert from "node:assert/strict";
import { leerClaves } from "../src/herramientas.mjs";

const PAGINA = [
  ["en","Access key (the one your app uses)","Dashboard key","Address (base_url)","Dashboard (to add your AI provider’s key)"],
  ["en-gb","Access key for your app","Key for the dashboard","base_url (the address)","Dashboard (where your provider key goes)"],
  ["en-us","Access key (set it in your app)","Dashboard login key","Endpoint (base_url)","Dashboard URL (add your AI provider key here)"],
  ["en-au","App access key","Dashboard access key","Gateway address (base_url)","Dashboard link (for your provider key)"],
  ["en-ie","The key your app will use","The dashboard’s own key","base_url, the address to use","The dashboard (where your provider’s key goes in)"],
  ["es","Clave de acceso (la que pone tu programa)","Clave del panel","Dirección (base_url)","Panel (para poner la clave de tu proveedor de IA)"],
  ["es-mx","Clave de acceso (la que configuras en tu programa)","Clave del panel","Dirección (base_url)","Panel (ahí capturas la llave de OpenAI o Claude)"],
  ["es-ar","Tu clave de acceso (va en tu aplicación)","Clave para entrar al panel","URL (base_url)","Panel (ahí va la API key de OpenAI o Claude)"],
  ["es-cl","Clave de acceso que usará tu aplicación","Clave del panel de control","Endpoint (base_url)","Panel de control (para la clave de tu proveedor de IA)"],
  ["es-co","Clave de acceso (es la que usa tu programa)","Clave del panel","Dirección (base_url)","Panel (para ingresar la clave API de OpenAI o Claude)"],
  ["es-pe","Clave de acceso para tu aplicación","Clave para tu panel","URL del Gateway (base_url)","Tu panel (ahí colocas la clave de OpenAI o Claude)"],
  ["es-uy","Clave de acceso para configurar en tu aplicación","Clave de ingreso al panel","base_url (dirección)","Panel (allí ingresás la clave de tu proveedor de IA)"],
  ["es-pa","Clave de acceso (va en la configuración de tu programa)","Clave del panel","Dirección (base_url)","Panel (donde va la clave de tu proveedor de IA)"],
  ["de","Zugangsschlüssel (für Ihr Programm)","Dashboard-Schlüssel","Adresse (base_url)","Dashboard (für den Schlüssel Ihres KI-Anbieters)"],
  ["de-ch","Schlüssel für Ihre Anwendung","Schlüssel fürs Dashboard","base_url (Adresse)","Dashboard (Schlüssel des KI-Anbieters)"],
  ["de-lu","Zugangsschlüssel der Anwendung","Dashboard-Zugang","Endpunkt (base_url)","Dashboard (für den Anbieterschlüssel)"],
  ["fr","Clé d’accès (à mettre dans votre logiciel)","Clé du tableau de bord","Adresse (base_url)","Tableau de bord (pour la clé de votre fournisseur d’IA)"],
  ["fr-ch","Clé d’accès pour votre application","Clé d’accès au tableau de bord","Adresse à utiliser (base_url)","Tableau de bord (pour saisir la clé du fournisseur d’IA)"],
  ["fr-lu","Clé d’accès applicative","Clé pour le tableau de bord","URL de base (base_url)","Tableau de bord (saisie de la clé du fournisseur d’IA)"],
  ["it","Chiave di accesso (quella che usa il tuo programma)","Chiave del pannello","Indirizzo (base_url)","Pannello (per inserire la chiave del tuo fornitore di IA)"],
  ["pt","Chave de acesso (a que o seu programa usa)","Chave do painel","Endereço (base_url)","Painel (para colocar a chave do seu fornecedor de IA)"],
  ["pt-br","Chave de acesso para o seu sistema","Senha do painel","Endereço (base_url)","Painel (onde entra a chave do provedor de IA)"],
];
const ACCESO = "a1".repeat(32);
const PANEL = "b2".repeat(32);
const URL_BASE = "https://k7m2qd9x.gw.nonimo.ai";

test("the keys file from \"Your Gateway\" is read in every market (labels as the page writes them)", () => {
  for (const [m, acceso, panel, base, urlPanel] of PAGINA) {
    const txt = `${acceso}: ${ACCESO}\n${panel}: ${PANEL}\n${base}: ${URL_BASE}\n${urlPanel}: ${URL_BASE}/\n`;
    assert.deepEqual(leerClaves(txt), { acceso: ACCESO, panel: PANEL, url: URL_BASE }, m);
    assert.deepEqual(leerClaves(txt.replace(/\n/g, "\r\n")), { acceso: ACCESO, panel: PANEL, url: URL_BASE }, m + " (CRLF)");
  }
});

test("the old exact labels and env-style lines still work", () => {
  assert.deepEqual(leerClaves(`Gateway URL: ${URL_BASE}\nAccess key: ${ACCESO}\nPanel key: ${PANEL}`), { url: URL_BASE, acceso: ACCESO, panel: PANEL });
  assert.deepEqual(leerClaves(`NONIMO_GATEWAY_URL=${URL_BASE}\nNONIMO_GATEWAY_KEY=${ACCESO}\nclave_panel=${PANEL}`), { url: URL_BASE, acceso: ACCESO, panel: PANEL });
});

test("a key under a panel/dashboard label is never taken as the access key, whatever the order", () => {
  assert.deepEqual(leerClaves(`Dashboard access key: ${PANEL}\nApp access key: ${ACCESO}\nGateway address (base_url): ${URL_BASE}`), { panel: PANEL, acceso: ACCESO, url: URL_BASE });
  assert.deepEqual(leerClaves(`Senha do painel: ${PANEL}\nChave de acesso para o seu sistema: ${ACCESO}\nEndereço (base_url): ${URL_BASE}`), { panel: PANEL, acceso: ACCESO, url: URL_BASE });
});

test("lines that are not a key or an address are ignored; no file, no keys", () => {
  assert.deepEqual(leerClaves("hola\nNota: guarda esto\nclave: corta"), {});
  assert.deepEqual(leerClaves(""), {});
});
