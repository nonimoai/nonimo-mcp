// The words a PERSON reads (confirmation windows, the code window, their buttons), in the customer's language (RETENCION-1 n.º 4/8,
// Joaquín 1-dic): Spanish (with voseo for es-AR / es-UY), German, English. What only the assistant reads stays in English.
// Language: NONIMO_LANG in the connector's config, else the system's (LC_ALL, LC_MESSAGES, LANG, then Intl). ⚠️ Written by the session
// MCP-PANEL-1: pending a native writer and reviewer (es, de).

export const IDIOMAS = ['en', 'es', 'es-vos', 'de'];

export function idiomaDe(env = process.env) {
  let l = String(env.NONIMO_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG || '').trim();
  if (!l || l === 'C' || l === 'POSIX') { try { l = Intl.DateTimeFormat().resolvedOptions().locale; } catch { l = 'en'; } }
  l = l.toLowerCase().replace('_', '-').split('.')[0];
  if (/^es-(ar|uy)/.test(l)) return 'es-vos';
  if (l.startsWith('es')) return 'es';
  if (l.startsWith('de')) return 'de';
  return 'en';
}

const EN = {
  ext_alias: 'Account holder',
  ext_abierta: 'I have opened the Nonimo extension in the {navegador} store. Add it, click the Nonimo icon in your browser, paste this line and click Connect: {linea} . The line works only once and expires in 7 days.',
  ext_enlace: 'Open {tienda} in {navegador} and add the Nonimo extension. Then click the Nonimo icon in your browser, paste this line and click Connect: {linea} . The line works only once and expires in 7 days.',
  entorno: 'the environment',
  nota_gemini: 'Google processes Gemini API requests outside the EU.', nota_mistral: 'Mistral runs on its EU address (api.eu.mistral.ai).',
  nota_azure: 'Nonimo then emails you a one-time link to confirm this Azure resource; until you open it, your Gateway uses OpenAI.',

  btn_cancel: 'Cancel', btn_confirm: 'Confirm', btn_ok: 'OK',
  footer: '(Your AI assistant asked for this. Click Confirm only if you asked for it.)',
  allow_host: 'WARNING: this connector is set to also accept {host}, which is NOT a Nonimo address. Cancel unless you set that yourself. ',
  signup: 'Start a 10-day Nonimo Gateway trial ({plan}, market {mercado}, Gateway in {donde}, provider {prov}) and email a link to {correo}?',
  donde_au: 'Australia', donde_eu: 'the EU (Ireland)',
  save_keys: '{accion} Gateway {gw} in {carpeta}? Is it YOURS (the address in YOUR Nonimo email)? Keys file {fichero}{dentro}, access key {acceso} → .env, panel key {panel} → your private config.',
  usar: 'Use', reemplazar: 'REPLACE {antes} with', dentro: ' (inside the project)',
  set_provider_key: 'Send your {prov} key ({final}, from {variable} in {origen}) to your own Gateway {gw}? It goes only there, and replaces the {cual} key it has now.',
  compatible: 'OpenAI-compatible',
  install_keys_prov: '{accion} the Gateway {gw} of the Nonimo account {cuenta} in the folder {carpeta}, and connect {prov} to it? Only if that account is YOURS. Saved: the access key in that folder\'s .env and the panel key in your private config (Nonimo shows them only once). Connected: your {prov} key ({final}, from {variable} in {origen}) goes only to your own Gateway and replaces the {prov} key it has now.',
  app_create: 'Create an access key for the app {nombre} in your Gateway {gw}? It goes to {variable} in the .env of {carpeta} and is not shown. Requests with it are counted as {nombre}; the usual access key keeps working.',
  app_revoke: 'Revoke the access key of the app {nombre} (ending {fin}) in your Gateway {gw}? The app that uses it stops working AT ONCE. The other keys keep working.',
  install_keys: '{accion} the Gateway {gw} of the Nonimo account {cuenta} in the folder {carpeta}? Only if that account is YOURS. Its access key goes to that folder\'s .env and its panel key to your private config. Nonimo shows the keys only once.',
  cuenta_aqui: 'linked here', usar2: 'Use',
  billing_pay: 'Open Paddle\'s checkout for your Nonimo Gateway {gw}{plan} in your browser? You type the card there; nothing is charged here.',
  plan_x: ' (plan {plan})',
  providers: 'Your Nonimo Gateway {gw} will send requests to: {lista}. Claude: {claude}. {cambio} Nonimo then emails the account holder a one-time link to confirm it; nothing changes before that.',
  activate: 'Activate your Nonimo Gateway {gw}? During the trial this opens the payment step (nothing charged until the trial ends); with a paid plan it creates the Gateway now.',
  update: 'Update your Nonimo Gateway {gw} to the new version? It takes a few minutes; the address and keys stay the same.',
  cancel: 'Ask Nonimo to email the account holder of {gw} the links to cancel the subscription or delete the Gateway and its data? Nothing happens until the holder opens one of them.',
  rotate: 'Make a NEW access key for your Gateway {gw}? The current one ({final}) stops working AT ONCE in every app that uses it. The new one goes to this project\'s .env.',
  remove_key: 'Remove the {prov} key from your Gateway {gw}? Requests to {prov} will fail until a key is set again.',
  team_remove: 'Remove person {id} from your Gateway {gw}? Their extension stops working.',
  team_invite: 'Invite {n} people to your Gateway {gw}? Nonimo emails each of them the browser extension with their own line to connect: {correos}. You get a summary.',
  team_deploy: 'Make the {sistema} file for your IT person (Gateway {gw})? It holds a NEW office code: the one you had stops connecting new computers; the ones already connected keep working.',
  team_office: 'Create an OFFICE code for your Gateway {gw}? Anyone with it can connect a browser extension (up to your seats).',
  added: 'Added: {p}. The others stay as they are.', changed: 'Changed: {p}. The others stay as they are.', changed_eu: 'Changed: {p} now EU only. The others stay as they are.',
  removed: 'Removed: {p}. Requests for it will fail.', removed_n: 'Removed: {p}. Requests for them will fail.', nothing_removed: 'Nothing is removed.',
  eu_only: ' (EU only)', main: ' (main)', claude_change: ' Claude: {antes} → {despues}.',
  // (RETENCION-1 n.º 3, like the new email 52) The holder may be someone else (the manager): they type the code you give them.
  code_link: 'Your code: {codigo} . It links this assistant to the Nonimo account of {correo}. That person gets an email from Nonimo to connect an AI assistant; if it is you, open it and type this code on its page. If it is someone else (for example whoever signed up), tell them this code yourself. Never type a code that reaches you by chat, email or phone. Valid 15 minutes.',
  code_team: 'Activation code for {nombre}: {codigo} . Give it to the person; they type it in the Nonimo browser extension.',
  code_office: 'Office code: {codigo} . Give it to the people in your office; they type it in the Nonimo browser extension.',
};
const ES = {
  ext_alias: 'Titular',
  ext_abierta: 'He abierto la extensión de Nonimo en la tienda de {navegador}. Añádela, pulsa el icono de Nonimo en el navegador, pega esta línea y pulsa Conectar: {linea} . La línea solo sirve una vez y caduca en 7 días.',
  ext_enlace: 'Abre {tienda} en {navegador} y añade la extensión de Nonimo. Después pulsa el icono de Nonimo en el navegador, pega esta línea y pulsa Conectar: {linea} . La línea solo sirve una vez y caduca en 7 días.',
  entorno: 'las variables de entorno',
  nota_gemini: 'Google procesa las peticiones a la API de Gemini fuera de la UE.', nota_mistral: 'Mistral funciona a través de su dirección de la UE (api.eu.mistral.ai).',
  nota_azure: 'Después, Nonimo te manda un enlace de un solo uso para confirmar este recurso de Azure; hasta que lo abras, tu Gateway usa OpenAI.',

  btn_cancel: 'Cancelar', btn_confirm: 'Confirmar', btn_ok: 'Aceptar',
  footer: '(Te lo ha pedido tu asistente de IA. Pulsa Confirmar solo si lo has pedido tú.)',
  allow_host: 'ATENCIÓN: este conector también acepta {host}, que NO es una dirección de Nonimo. Cancela si no lo has configurado tú. ',
  signup: '¿Empezar la prueba de 10 días de Nonimo Gateway ({plan}, mercado {mercado}, Gateway en {donde}, proveedor {prov}) y mandar un enlace a {correo}?',
  donde_au: 'Australia', donde_eu: 'la UE (Irlanda)',
  save_keys: '¿{accion} el Gateway {gw} en {carpeta}? ¿Es TUYO (la dirección que aparece en TU correo de Nonimo)? Fichero de claves {fichero}{dentro}; la clave de acceso {acceso} va al .env y la clave del panel {panel} a tu configuración privada.',
  usar: 'Usar', reemplazar: 'SUSTITUIR {antes} por', dentro: ' (dentro del proyecto)',
  set_provider_key: '¿Mandar tu clave de {prov} ({final}, de {variable} en {origen}) a tu propio Gateway {gw}? Solo va allí y sustituye a la clave de {cual} que tiene ahora.',
  compatible: 'la salida compatible con OpenAI',
  install_keys_prov: '¿{accion} el Gateway {gw} de la cuenta de Nonimo {cuenta} en la carpeta {carpeta} y conectarle {prov}? Solo si esa cuenta es TUYA. Se guardan dos claves: la clave de acceso, en el .env de esa carpeta, y la clave del panel, en tu configuración privada (Nonimo solo las muestra una vez). Se conecta {prov}: tu clave de {prov} ({final}, sacada de {variable} en {origen}) va solo a tu propio Gateway y sustituye a la que tenga ahora.',
  app_create: '¿Crear una clave de acceso para la aplicación {nombre} en tu Gateway {gw}? Se guarda en {variable}, en el .env de {carpeta}, y no se muestra en pantalla. Lo que se haga con ella se cuenta a nombre de {nombre}. Tu clave de acceso de siempre sigue funcionando.',
  app_revoke: '¿Anular la clave de acceso de la aplicación {nombre} (termina en {fin}) en tu Gateway {gw}? La aplicación que la use dejará de funcionar EN EL ACTO. Las demás claves siguen funcionando.',
  install_keys: '¿{accion} el Gateway {gw} de la cuenta de Nonimo {cuenta} en la carpeta {carpeta}? Solo si esa cuenta es TUYA. La clave de acceso va al .env de esa carpeta y la clave del panel a tu configuración privada. Nonimo muestra las claves una sola vez.',
  cuenta_aqui: 'enlazada aquí', usar2: 'Usar',
  billing_pay: '¿Abrir en tu navegador el pago de Paddle de tu Nonimo Gateway {gw}{plan}? La tarjeta la escribes tú allí; aquí no se cobra nada.',
  plan_x: ' (plan {plan})',
  providers: 'Tu Nonimo Gateway {gw} enviará las peticiones a: {lista}. Claude: {claude}. {cambio} Después, Nonimo manda al titular de la cuenta un enlace de un solo uso para confirmarlo; hasta entonces no cambia nada.',
  activate: '¿Activar tu Nonimo Gateway {gw}? En la prueba, esto abre el pago (no se cobra nada hasta que acaba la prueba); con un plan de pago, crea el Gateway ahora.',
  update: '¿Actualizar tu Nonimo Gateway {gw} a la versión nueva? Tarda unos minutos; la dirección y las claves no cambian.',
  cancel: '¿Pedir a Nonimo que mande al titular de {gw} los enlaces para cancelar la suscripción o borrar el Gateway y sus datos? No pasa nada hasta que el titular abra uno de ellos.',
  rotate: '¿Crear una clave de acceso NUEVA para tu Gateway {gw}? La actual ({final}) deja de funcionar AL MOMENTO en todas las aplicaciones que la usan. La nueva va al .env de este proyecto.',
  remove_key: '¿Quitar la clave de {prov} de tu Gateway {gw}? Las peticiones a {prov} fallarán hasta que vuelvas a poner una clave.',
  team_remove: '¿Dar de baja a la persona {id} de tu Gateway {gw}? Su extensión deja de funcionar.',
  team_invite: '¿Invitar a {n} personas a tu Gateway {gw}? Nonimo manda a cada una la extensión del navegador con su línea para conectarse: {correos}. A ti te llega un resumen.',
  team_deploy: '¿Preparar el fichero de {sistema} para tu informático (Gateway {gw})? Lleva un código de oficina NUEVO: el que tenías deja de dar de alta equipos nuevos; los que ya están conectados siguen funcionando.',
  team_office: '¿Crear un código de OFICINA para tu Gateway {gw}? Quien lo tenga puede conectar una extensión del navegador (hasta el límite de plazas de tu plan).',
  added: 'Se añade: {p}. Los demás se quedan como están.', changed: 'Cambia: {p}. Los demás se quedan como están.', changed_eu: 'Cambia: {p}, ahora solo en la UE. Los demás se quedan como están.',
  removed: 'Se quita: {p}. Las peticiones a ese proveedor fallarán.', removed_n: 'Se quitan: {p}. Las peticiones a esos proveedores fallarán.', nothing_removed: 'No se quita nada.',
  eu_only: ' (solo UE)', main: ' (principal)', claude_change: ' Claude: {antes} → {despues}.',
  code_link: 'Tu código: {codigo} . Conecta este asistente a la cuenta de Nonimo de {correo}. A esa persona le llega un correo de Nonimo para conectar un asistente de IA: si eres tú, ábrelo y escribe este código en su página. Si es otra persona (por ejemplo, quien contrató Nonimo), dale tú este código. Nunca escribas un código que te llegue por chat, correo o teléfono. Vale 15 minutos.',
  code_team: 'Código de activación para {nombre}: {codigo} . Dáselo a esa persona; lo escribe en la extensión de Nonimo de su navegador.',
  code_office: 'Código de oficina: {codigo} . Dáselo a las personas de tu oficina; lo escriben en la extensión de Nonimo de su navegador.',
};
const ES_VOS = {
  ...ES,
  ext_abierta: 'Abrí la extensión de Nonimo en la tienda de {navegador}. Agregala, hacé clic en el ícono de Nonimo en el navegador, pegá esta línea y hacé clic en Conectar: {linea} . La línea sirve una sola vez y vence en 7 días.',
  ext_enlace: 'Abrí {tienda} en {navegador} y agregá la extensión de Nonimo. Después hacé clic en el ícono de Nonimo en el navegador, pegá esta línea y hacé clic en Conectar: {linea} . La línea sirve una sola vez y vence en 7 días.',
  added: 'Se agrega: {p}. Los demás quedan como están.', changed: 'Cambia: {p}. Los demás quedan como están.', changed_eu: 'Cambia: {p}, ahora solo en la UE. Los demás quedan como están.',

  footer: '(Te lo pidió tu asistente de IA. Pulsá Confirmar solo si lo pediste vos.)',
  allow_host: 'ATENCIÓN: este conector también acepta {host}, que NO es una dirección de Nonimo. Cancelá si no lo configuraste vos. ',
  save_keys: '¿{accion} el Gateway {gw} en {carpeta}? ¿Es TUYO (la dirección que aparece en TU correo de Nonimo)? Archivo de claves {fichero}{dentro}; la clave de acceso {acceso} va al .env y la clave del panel {panel} a tu configuración privada.',
  billing_pay: '¿Abrir en tu navegador el pago de Paddle de tu Nonimo Gateway {gw}{plan}? La tarjeta la escribís vos ahí; acá no se cobra nada.',
  remove_key: '¿Quitar la clave de {prov} de tu Gateway {gw}? Las peticiones a {prov} van a fallar hasta que vuelvas a poner una clave.',
  code_link: 'Tu código: {codigo} . Conecta este asistente a la cuenta de Nonimo de {correo}. A esa persona le llega un correo de Nonimo para conectar un asistente de IA: si sos vos, abrilo y escribí este código en su página. Si es otra persona (por ejemplo, quien contrató Nonimo), pasale vos este código. Nunca escribas un código que te llegue por chat, correo o teléfono. Vale 15 minutos.',
  code_team: 'Código de activación para {nombre}: {codigo} . Pasáselo a esa persona; lo escribe en la extensión de Nonimo de su navegador.',
  code_office: 'Código de oficina: {codigo} . Pasáselo a las personas de tu oficina; lo escriben en la extensión de Nonimo de su navegador.',
};
const DE = {
  ext_alias: 'Kontoinhaber',
  ext_abierta: 'Ich habe die Nonimo-Erweiterung im Store von {navegador} geöffnet. Fügen Sie sie hinzu, klicken Sie im Browser auf das Nonimo-Symbol, fügen Sie diese Zeile ein und klicken Sie auf Verbinden: {linea} . Die Zeile gilt nur einmal und läuft nach 7 Tagen ab.',
  ext_enlace: 'Öffnen Sie {tienda} in {navegador} und fügen Sie die Nonimo-Erweiterung hinzu. Klicken Sie dann im Browser auf das Nonimo-Symbol, fügen Sie diese Zeile ein und klicken Sie auf Verbinden: {linea} . Die Zeile gilt nur einmal und läuft nach 7 Tagen ab.',
  entorno: 'den Umgebungsvariablen',
  nota_gemini: 'Google verarbeitet Anfragen an die Gemini-API außerhalb der EU.', nota_mistral: 'Mistral läuft über seine EU-Adresse (api.eu.mistral.ai).',
  nota_azure: 'Danach schickt Ihnen Nonimo einen Einmal-Link zur Bestätigung dieser Azure-Ressource; bis Sie ihn öffnen, nutzt Ihr Gateway OpenAI.',

  btn_cancel: 'Abbrechen', btn_confirm: 'Bestätigen', btn_ok: 'OK',
  footer: '(Ihr KI-Assistent hat das angefordert. Klicken Sie nur auf Bestätigen, wenn Sie es selbst veranlasst haben.)',
  allow_host: 'ACHTUNG: Dieser Connector akzeptiert auch {host}, und das ist KEINE Adresse von Nonimo. Brechen Sie ab, wenn Sie das nicht selbst eingestellt haben. ',
  signup: '10-tägige Testphase für Nonimo Gateway starten ({plan}, Markt {mercado}, Gateway in {donde}, Anbieter {prov}) und einen Link an {correo} senden?',
  donde_au: 'Australien', donde_eu: 'der EU (Irland)',
  save_keys: 'Das Gateway {gw} in {carpeta} {accion}? Gehört es IHNEN (die Adresse aus IHRER Nonimo-E-Mail)? Schlüsseldatei {fichero}{dentro}; der Zugangsschlüssel {acceso} kommt in die .env, der Dashboard-Schlüssel {panel} in Ihre private Konfiguration.',
  usar: 'verwenden', reemplazar: 'statt {antes} verwenden', dentro: ' (im Projekt)',
  set_provider_key: 'Ihren Schlüssel für {prov} ({final}, aus {variable} in {origen}) an Ihr eigenes Gateway {gw} senden? Er geht nur dorthin und ersetzt den bisherigen Schlüssel für {cual}.',
  compatible: 'den OpenAI-kompatiblen Anbieter',
  install_keys_prov: 'Im Ordner {carpeta} das Gateway {gw} des Nonimo-Kontos {cuenta} {accion} und {prov} damit verbinden? Bestätigen Sie nur, wenn dieses Konto IHNEN gehört. Gespeichert werden: der Zugangsschlüssel in der .env dieses Ordners und der Dashboard-Schlüssel in Ihrer privaten Konfiguration. Nonimo zeigt beide nur einmal. Verbunden wird {prov}: Ihr Schlüssel für {prov} ({final}, aus {variable} in {origen}) geht nur an Ihr eigenes Gateway und ersetzt dort den bisherigen.',
  app_create: 'Einen Zugangsschlüssel für die Anwendung {nombre} in Ihrem Gateway {gw} erstellen? Er wird in {variable} in der .env von {carpeta} gespeichert und nicht angezeigt. Anfragen mit diesem Schlüssel werden der Anwendung {nombre} zugeordnet. Ihr bisheriger Zugangsschlüssel bleibt gültig.',
  app_revoke: 'Den Zugangsschlüssel der Anwendung {nombre} (endet auf {fin}) in Ihrem Gateway {gw} sperren? Die Anwendung, die ihn nutzt, funktioniert SOFORT nicht mehr. Ihre anderen Zugangsschlüssel bleiben gültig.',
  install_keys: 'Das Gateway {gw} des Nonimo-Kontos {cuenta} im Ordner {carpeta} {accion}? Nur wenn dieses Konto IHNEN gehört. Der Zugangsschlüssel kommt in die .env dieses Ordners, der Dashboard-Schlüssel in Ihre private Konfiguration. Nonimo zeigt die Schlüssel nur einmal.',
  cuenta_aqui: ' (hier verbunden)', usar2: 'verwenden',
  billing_pay: 'Die Zahlungsseite von Paddle für Ihr Nonimo Gateway {gw}{plan} im Browser öffnen? Ihre Karte geben Sie dort selbst ein; hier wird nichts berechnet.',
  plan_x: ' (Tarif {plan})',
  providers: 'Ihr Nonimo Gateway {gw} sendet Anfragen künftig an: {lista}. Claude: {claude}. {cambio} Danach schickt Nonimo dem Kontoinhaber einen Einmal-Link zur Bestätigung; bis dahin ändert sich nichts.',
  activate: 'Ihr Nonimo Gateway {gw} aktivieren? In der Testphase öffnet das den Zahlungsschritt (berechnet wird erst nach der Testphase); mit einem bezahlten Tarif wird das Gateway jetzt erstellt.',
  update: 'Ihr Nonimo Gateway {gw} auf die neue Version aktualisieren? Das dauert einige Minuten; Adresse und Schlüssel bleiben gleich.',
  cancel: 'Nonimo bitten, dem Kontoinhaber von {gw} die Links zum Kündigen des Abonnements oder zum Löschen des Gateways und seiner Daten zu senden? Es passiert nichts, bis der Kontoinhaber einen davon öffnet.',
  rotate: 'Einen NEUEN Zugangsschlüssel für Ihr Gateway {gw} erstellen? Der aktuelle ({final}) funktioniert SOFORT in keiner Anwendung mehr. Der neue kommt in die .env dieses Projekts.',
  remove_key: 'Den Schlüssel für {prov} aus Ihrem Gateway {gw} entfernen? Anfragen an {prov} schlagen fehl, bis wieder ein Schlüssel hinterlegt ist.',
  team_remove: 'Person {id} aus Ihrem Gateway {gw} entfernen? Die Erweiterung dieser Person funktioniert dann nicht mehr.',
  team_invite: '{n} Personen zu Ihrem Gateway {gw} einladen? Nonimo schickt jeder Person die Browser-Erweiterung mit ihrer eigenen Zeile zum Verbinden: {correos}. Sie erhalten eine Zusammenfassung.',
  team_deploy: 'Die {sistema}-Datei für Ihre IT erstellen (Gateway {gw})? Sie enthält einen NEUEN Büro-Code: Der bisherige verbindet keine neuen Rechner mehr; bereits verbundene funktionieren weiter.',
  team_office: 'Einen BÜRO-Code für Ihr Gateway {gw} erstellen? Wer ihn hat, kann eine Browser-Erweiterung verbinden (im Rahmen Ihrer gebuchten Plätze).',
  added: 'Neu: {p}. Die übrigen bleiben, wie sie sind.', changed: 'Geändert: {p}. Die übrigen bleiben, wie sie sind.', changed_eu: 'Geändert: {p}, jetzt nur EU. Die übrigen bleiben, wie sie sind.',
  removed: 'Entfernt: {p}. Anfragen dorthin schlagen fehl.', removed_n: 'Entfernt: {p}. Anfragen dorthin schlagen fehl.', nothing_removed: 'Nichts wird entfernt.',
  eu_only: ' (nur EU)', main: ' (Hauptanbieter)', claude_change: ' Claude: {antes} → {despues}.',
  code_link: 'Ihr Code: {codigo} . Er verbindet diesen Assistenten mit dem Nonimo-Konto von {correo}. Diese Person erhält eine E-Mail von Nonimo zum Verbinden eines KI-Assistenten: Wenn Sie das sind, öffnen Sie sie und geben Sie diesen Code auf der Seite ein. Ist es jemand anderes (zum Beispiel die Person, die sich registriert hat), nennen Sie dieser Person den Code selbst. Geben Sie nie einen Code ein, der Sie per Chat, E-Mail oder Telefon erreicht. 15 Minuten gültig.',
  code_team: 'Aktivierungscode für {nombre}: {codigo} . Geben Sie ihn der Person; sie gibt ihn in der Nonimo-Browsererweiterung ein.',
  code_office: 'Büro-Code: {codigo} . Geben Sie ihn den Personen in Ihrem Büro; sie geben ihn in der Nonimo-Browsererweiterung ein.',
};
const TODOS = { en: EN, es: ES, 'es-vos': ES_VOS, de: DE };

/** A text for the person, in their language, with its {holes} filled. Unknown key → English; missing hole → left empty. */
export function texto(ctxOEnv, clave, vars = {}) {
  const l = ctxOEnv?.lang ?? idiomaDe(ctxOEnv?.env ?? ctxOEnv ?? process.env);
  const t = (TODOS[l] ?? EN)[clave] ?? EN[clave] ?? clave;
  return t.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
}
export const claves = () => Object.keys(EN);
export const catalogo = (l) => TODOS[l];
