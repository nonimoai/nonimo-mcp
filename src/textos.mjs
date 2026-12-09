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
  nota_gemini: 'Google processes Gemini API requests outside the EU.', nota_mistral: 'Mistral: in the EU.',
  nota_azure: 'Nonimo then emails you a one-time link to confirm this Azure resource; until you open it, your Gateway uses OpenAI.',

  btn_cancel: 'Cancel', btn_confirm: 'Confirm', btn_ok: 'OK',
  footer: '(Your AI assistant asked for this. Click Confirm only if you asked for it.)',
  allow_host: 'WARNING: this connector is set to also accept {host}, which is NOT a Nonimo address. Cancel unless you set that yourself. ',
  signup: 'Start the 10-day Nonimo Gateway {plan} trial (in {donde}, with {prov}) and email the link to {correo}?',
  donde_au: 'Australia', donde_eu: 'the EU (Ireland)',
  save_keys: '{accion} Gateway {gw} in {carpeta}? Only if it is YOURS (the address in YOUR Nonimo email).',
  usar: 'Use', reemplazar: 'REPLACE {antes} with', dentro: ' (inside the project)',
  set_provider_key: 'Send your {prov} key ({final}, from {variable} in {origen}) to your own Gateway {gw}? It goes only there, and replaces the {cual} key it has now.',
  compatible: 'OpenAI-compatible',
  install_keys_prov: '{accion} the Gateway {gw} of the Nonimo account {cuenta} in the folder {carpeta}, and connect {prov} to it? Only if that account is YOURS. Its access key goes to that folder\'s .env, and your {prov} key ({final}, from {variable} in {origen}) goes only to your own Gateway, replacing the one it has now.',
  app_create: 'Create an access key for the app {nombre} in your Gateway {gw}? It goes to {variable} in the .env of {carpeta} and is not shown. Requests with it are counted as {nombre}; the usual access key keeps working.',
  app_revoke: 'Revoke the access key of the app {nombre} (ending in {fin}) in your Gateway {gw}? The app that uses it stops working AT ONCE. The other keys keep working.',
  install_keys: '{accion} the Gateway {gw} of the Nonimo account {cuenta} in the folder {carpeta}? Only if that account is YOURS. Its access key goes to that folder\'s .env.',
  cuenta_aqui: 'linked here', usar2: 'Use',
  billing_pay: 'Open the Paddle checkout for your Nonimo Gateway {gw}{plan} in your browser? You enter your card details there; nothing is charged here.',
  plan_x: ' (plan {plan})',
  providers: 'Your Nonimo Gateway {gw} will send requests to: {lista}. Claude: {claude}. {cambio} Nonimo then emails the account holder a one-time link to confirm it; nothing changes before that.',
  activate: 'Activate your Nonimo Gateway {gw}? During the trial this opens the payment step (nothing charged until the trial ends); with a paid plan it creates the Gateway now.',
  update: 'Update your Nonimo Gateway {gw}?',
  cancel: 'Ask Nonimo to email the account holder of {gw} the links to cancel the subscription or delete the Gateway and its data? Nothing happens until the holder opens one of them.',
  rotate: 'Make a NEW access key for your Gateway {gw}? It goes to this project\'s .env; other apps that use the current one ({final}) will need the new one.',
  remove_key: 'Remove the {prov} key from your Gateway {gw}? Requests to {prov} will fail until a key is set again.',
  team_remove: 'Remove person {id} from your Gateway {gw}? Their extension stops working.',
  team_invite: 'Invite {n} people to your Gateway {gw}? Nonimo emails each of them the browser extension with their own line to connect: {correos}. You get a summary.',
  team_deploy: 'Create the {sistema} file for your IT person (Gateway {gw})? It holds a NEW office code: the old one can no longer connect new computers, but computers already connected keep working.',
  team_office: 'Create an OFFICE code for your Gateway {gw}? Anyone with it can connect a browser extension (up to your number of seats).',
  added: 'Added: {p}. The others stay as they are.', changed: 'Changed: {p}. The others stay as they are.', changed_eu: 'Changed: {p} is now EU only. The others stay as they are.',
  removed: 'Removed: {p}. Requests for it will fail.', removed_n: 'Removed: {p}. Requests for them will fail.', nothing_removed: 'Nothing is removed.',
  eu_only: ' (EU only)', main: ' (main)', claude_change: ' Claude: {antes} → {despues}.',
  // (RETENCION-1 n.º 3, like the new email 52) The holder may be someone else (the manager): they type the code you give them.
  code_team: 'Activation code for {nombre}: {codigo} . Give it to the person; they type it in the Nonimo browser extension.',
  code_office: 'Office code: {codigo} . Give it to the people in your office; they type it in the Nonimo browser extension.',
};
const ES = {
  ext_alias: 'Titular',
  ext_abierta: 'He abierto la extensión de Nonimo en la tienda de {navegador}. Añádela, pulsa el icono de Nonimo en el navegador, pega esta línea y pulsa Conectar: {linea} . La línea solo sirve una vez y caduca en 7 días.',
  ext_enlace: 'Abre {tienda} en {navegador} y añade la extensión de Nonimo. Después pulsa el icono de Nonimo en el navegador, pega esta línea y pulsa Conectar: {linea} . La línea solo sirve una vez y caduca en 7 días.',
  entorno: 'las variables de entorno',
  nota_gemini: 'Google procesa las peticiones a la API de Gemini fuera de la UE.', nota_mistral: 'Mistral: en la UE.',
  nota_azure: 'Después, Nonimo te manda un enlace de un solo uso para confirmar este recurso de Azure; hasta que lo abras, tu Gateway seguirá usando OpenAI.',

  btn_cancel: 'Cancelar', btn_confirm: 'Confirmar', btn_ok: 'Aceptar',
  footer: '(Te lo ha pedido tu asistente de IA. Pulsa Confirmar solo si lo has pedido tú.)',
  allow_host: 'ATENCIÓN: este conector también acepta {host}, que NO es una dirección de Nonimo. Cancela si no lo has configurado tú. ',
  signup: '¿Empezar la prueba de 10 días de Nonimo Gateway {plan} (en {donde}, con {prov}) y mandar el enlace a {correo}?',
  donde_au: 'Australia', donde_eu: 'la UE (Irlanda)',
  save_keys: '¿{accion} el Gateway {gw} en {carpeta}? Solo si es TUYO (el de tu correo de Nonimo).',
  usar: 'Usar', reemplazar: 'SUSTITUIR {antes} por', dentro: ' (dentro del proyecto)',
  set_provider_key: '¿Mandar tu clave de {prov} ({final}, de {variable} en {origen}) a tu propio Gateway {gw}? Solo va allí y sustituye a la clave de {cual} que tiene ahora.',
  compatible: 'la salida compatible con OpenAI',
  install_keys_prov: '¿{accion} el Gateway {gw} de la cuenta de Nonimo {cuenta} en la carpeta {carpeta} y conectarle {prov}? Solo si esa cuenta es TUYA. Su clave de acceso va al .env de esa carpeta, y tu clave de {prov} ({final}, sacada de {variable} en {origen}) va solo a tu propio Gateway y sustituye a la que tenga ahora.',
  app_create: '¿Crear una clave de acceso para la aplicación {nombre} en tu Gateway {gw}? Se guarda en {variable}, en el .env de {carpeta}, y no se muestra en pantalla. Su uso se apunta a nombre de {nombre}. Tu clave de acceso de siempre sigue funcionando.',
  app_revoke: '¿Anular la clave de acceso de la aplicación {nombre} (termina en {fin}) en tu Gateway {gw}? La aplicación que la use dejará de funcionar EN EL ACTO. Las demás claves siguen funcionando.',
  install_keys: '¿{accion} el Gateway {gw} de la cuenta de Nonimo {cuenta} en la carpeta {carpeta}? Solo si esa cuenta es TUYA. Su clave de acceso va al .env de esa carpeta.',
  cuenta_aqui: 'enlazada aquí', usar2: 'Usar',
  billing_pay: '¿Abrir en tu navegador el pago de Paddle de tu Nonimo Gateway {gw}{plan}? La tarjeta la escribes tú allí; aquí no se cobra nada.',
  plan_x: ' (plan {plan})',
  providers: 'Tu Nonimo Gateway {gw} enviará las peticiones a: {lista}. Claude: {claude}. {cambio} Después, Nonimo manda al titular de la cuenta un enlace de un solo uso para confirmarlo; hasta entonces no cambia nada.',
  activate: '¿Activar tu Nonimo Gateway {gw}? Si estás en la prueba, se abre el pago (no se cobra nada hasta que acabe la prueba); con un plan de pago, el Gateway se crea ahora.',
  update: '¿Actualizar tu Nonimo Gateway {gw}?',
  cancel: '¿Pedir a Nonimo que mande al titular de {gw} los enlaces para cancelar la suscripción o borrar el Gateway y sus datos? No pasa nada hasta que el titular abra uno de ellos.',
  rotate: '¿Crear una clave de acceso NUEVA para tu Gateway {gw}? Va al .env de este proyecto; las demás aplicaciones que usen la actual ({final}) necesitarán la nueva.',
  remove_key: '¿Quitar la clave de {prov} de tu Gateway {gw}? Las peticiones a {prov} fallarán hasta que vuelvas a poner una clave.',
  team_remove: '¿Dar de baja a la persona {id} de tu Gateway {gw}? Su extensión deja de funcionar.',
  team_invite: '¿Invitar a {n} personas a tu Gateway {gw}? Nonimo manda a cada una la extensión del navegador con su línea para conectarse: {correos}. A ti te llega un resumen.',
  team_deploy: '¿Preparar el fichero de {sistema} para tu informático (Gateway {gw})? Lleva un código de oficina NUEVO: el que tenías ya no servirá para dar de alta equipos nuevos; los que ya están conectados siguen funcionando.',
  team_office: '¿Crear un código de OFICINA para tu Gateway {gw}? Quien lo tenga puede conectar una extensión del navegador (hasta el límite de plazas de tu plan).',
  added: 'Se añade: {p}. Los demás se quedan como están.', changed: 'Cambia: {p}. Los demás se quedan como están.', changed_eu: 'Cambia: {p}, ahora solo en la UE. Los demás se quedan como están.',
  removed: 'Se quita: {p}. Las peticiones a ese proveedor fallarán.', removed_n: 'Se quitan: {p}. Las peticiones a esos proveedores fallarán.', nothing_removed: 'No se quita nada.',
  eu_only: ' (solo UE)', main: ' (principal)', claude_change: ' Claude: {antes} → {despues}.',
  code_team: 'Código de activación para {nombre}: {codigo} . Dáselo a esa persona; lo escribe en la extensión de Nonimo de su navegador.',
  code_office: 'Código de oficina: {codigo} . Dáselo a las personas de tu oficina; lo escriben en la extensión de Nonimo de su navegador.',
};
const ES_VOS = {
  cuenta_aqui: 'enlazada acá',
  reemplazar: 'REEMPLAZAR {antes} por',
  team_deploy: '¿Preparar el archivo de {sistema} para la persona de sistemas (Gateway {gw})? Lleva un código de oficina NUEVO: el que tenías ya no va a servir para dar de alta equipos nuevos; los que ya están conectados siguen funcionando.',
  team_invite: '¿Invitar a {n} personas a tu Gateway {gw}? Nonimo le manda a cada una la extensión del navegador con su línea para conectarse: {correos}. A vos te llega un resumen.',
  ...ES,
  ext_abierta: 'Ya te abrí la extensión de Nonimo en la tienda de {navegador}. Agregala, hacé clic en el ícono de Nonimo en el navegador, pegá esta línea y hacé clic en Conectar: {linea} . La línea sirve una sola vez y vence en 7 días.',
  ext_enlace: 'Abrí {tienda} en {navegador} y agregá la extensión de Nonimo. Después hacé clic en el ícono de Nonimo en el navegador, pegá esta línea y hacé clic en Conectar: {linea} . La línea sirve una sola vez y vence en 7 días.',
  added: 'Se agrega: {p}. Los demás quedan como están.', changed: 'Cambia: {p}. Los demás quedan como están.', changed_eu: 'Cambia: {p}, ahora solo en la UE. Los demás quedan como están.',

  footer: '(Te lo pidió tu asistente de IA. Hacé clic en Confirmar solo si lo pediste vos.)',
  allow_host: 'ATENCIÓN: este conector también acepta {host}, que NO es una dirección de Nonimo. Cancelá si no lo configuraste vos. ',
  save_keys: '¿{accion} el Gateway {gw} en {carpeta}? Solo si es TUYO (el de tu correo de Nonimo).',
  billing_pay: '¿Abrir en tu navegador el pago de Paddle de tu Nonimo Gateway {gw}{plan}? La tarjeta la escribís vos ahí; acá no se cobra nada.',
  remove_key: '¿Quitar la clave de {prov} de tu Gateway {gw}? Las peticiones a {prov} van a fallar hasta que vuelvas a poner una clave.',
  code_team: 'Código de activación para {nombre}: {codigo} . Pasáselo a esa persona; lo escribe en la extensión de Nonimo de su navegador.',
  code_office: 'Código de oficina: {codigo} . Pasáselo a las personas de tu oficina; lo escriben en la extensión de Nonimo de su navegador.',
};
const DE = {
  ext_alias: 'Kontoinhaber',
  ext_abierta: 'Ich habe die Nonimo-Erweiterung im Store von {navegador} geöffnet. Fügen Sie sie hinzu, klicken Sie im Browser auf das Nonimo-Symbol, fügen Sie diese Zeile ein und klicken Sie auf Verbinden: {linea} . Die Zeile ist nur einmal gültig und läuft nach 7 Tagen ab.',
  ext_enlace: 'Öffnen Sie {tienda} in {navegador} und fügen Sie die Nonimo-Erweiterung hinzu. Klicken Sie dann im Browser auf das Nonimo-Symbol, fügen Sie diese Zeile ein und klicken Sie auf Verbinden: {linea} . Die Zeile ist nur einmal gültig und läuft nach 7 Tagen ab.',
  entorno: 'den Umgebungsvariablen',
  nota_gemini: 'Google verarbeitet Anfragen an die Gemini-API außerhalb der EU.', nota_mistral: 'Mistral: in der EU.',
  nota_azure: 'Danach schickt Ihnen Nonimo einen Einmal-Link zur Bestätigung dieser Azure-Ressource; bis Sie ihn öffnen, nutzt Ihr Gateway OpenAI.',

  btn_cancel: 'Abbrechen', btn_confirm: 'Bestätigen', btn_ok: 'OK',
  footer: '(Ihr KI-Assistent hat das angefordert. Klicken Sie nur auf Bestätigen, wenn Sie es selbst veranlasst haben.)',
  allow_host: 'ACHTUNG: Dieser Connector akzeptiert auch {host}, und das ist KEINE Adresse von Nonimo. Brechen Sie ab, wenn Sie das nicht selbst eingestellt haben. ',
  signup: '10-tägige Testphase von Nonimo Gateway {plan} starten (Gateway in {donde}, mit {prov}) und den Link an {correo} senden?',
  donde_au: 'Australien', donde_eu: 'der EU (Irland)',
  save_keys: 'Das Gateway {gw} in {carpeta} {accion}? Nur wenn es IHNEN gehört (die Adresse aus IHRER Nonimo-E-Mail).',
  usar: 'verwenden', reemplazar: 'statt {antes} verwenden', dentro: ' (im Projekt)',
  set_provider_key: 'Ihren Schlüssel für {prov} ({final}, aus {variable} in {origen}) an Ihr eigenes Gateway {gw} senden? Er wird nur dorthin übertragen und ersetzt den bisherigen Schlüssel für {cual}.',
  compatible: 'den OpenAI-kompatiblen Anbieter',
  install_keys_prov: 'Im Ordner {carpeta} das Gateway {gw} des Nonimo-Kontos {cuenta} {accion} und {prov} damit verbinden? Nur wenn dieses Konto IHNEN gehört. Der Zugangsschlüssel kommt in die .env dieses Ordners, und Ihr Schlüssel für {prov} ({final}, aus {variable} in {origen}) geht nur an Ihr eigenes Gateway und ersetzt dort den bisherigen.',
  app_create: 'Einen Zugangsschlüssel für die Anwendung {nombre} in Ihrem Gateway {gw} erstellen? Er wird in {variable} in der .env von {carpeta} gespeichert und nicht angezeigt. Anfragen mit diesem Schlüssel werden der Anwendung {nombre} zugeordnet. Ihr bisheriger Zugangsschlüssel bleibt gültig.',
  app_revoke: 'Den Zugangsschlüssel der Anwendung {nombre} (endet auf {fin}) in Ihrem Gateway {gw} sperren? Die Anwendung, die ihn nutzt, funktioniert SOFORT nicht mehr. Ihre anderen Zugangsschlüssel bleiben gültig.',
  install_keys: 'Das Gateway {gw} des Nonimo-Kontos {cuenta} im Ordner {carpeta} {accion}? Nur wenn dieses Konto IHNEN gehört. Der Zugangsschlüssel kommt in die .env dieses Ordners.',
  cuenta_aqui: ' (hier verbunden)', usar2: 'verwenden',
  billing_pay: 'Die Zahlungsseite von Paddle für Ihr Nonimo Gateway {gw}{plan} im Browser öffnen? Ihre Kartendaten geben Sie dort selbst ein; hier wird nichts berechnet.',
  plan_x: ' (Tarif {plan})',
  providers: 'Ihr Nonimo Gateway {gw} sendet Anfragen künftig an: {lista}. Claude: {claude}. {cambio} Danach schickt Nonimo dem Kontoinhaber einen Einmal-Link zur Bestätigung; bis dahin ändert sich nichts.',
  activate: 'Ihr Nonimo Gateway {gw} aktivieren? In der Testphase öffnet das den Zahlungsschritt (berechnet wird erst nach der Testphase); mit einem bezahlten Tarif wird das Gateway jetzt erstellt.',
  update: 'Ihr Nonimo Gateway {gw} aktualisieren?',
  cancel: 'Nonimo bitten, dem Kontoinhaber von {gw} die Links zum Kündigen des Abonnements oder zum Löschen des Gateways und seiner Daten zu senden? Es passiert nichts, bis der Kontoinhaber einen davon öffnet.',
  rotate: 'Einen NEUEN Zugangsschlüssel für Ihr Gateway {gw} erstellen? Er kommt in die .env dieses Projekts; andere Anwendungen mit dem aktuellen Schlüssel ({final}) brauchen dann den neuen.',
  remove_key: 'Den Schlüssel für {prov} aus Ihrem Gateway {gw} entfernen? Anfragen an {prov} schlagen fehl, bis wieder ein Schlüssel hinterlegt ist.',
  team_remove: 'Die Person {id} aus Ihrem Gateway {gw} entfernen? Ihre Erweiterung funktioniert dann nicht mehr.',
  team_invite: '{n} Personen zu Ihrem Gateway {gw} einladen ({correos})? Nonimo schickt jeder Person die Browser-Erweiterung mit ihrer eigenen Zeile zum Verbinden. Sie erhalten eine Zusammenfassung.',
  team_deploy: 'Die {sistema}-Datei für Ihre IT erstellen (Gateway {gw})? Sie enthält einen NEUEN Büro-Code: Der bisherige verbindet keine neuen Rechner mehr; bereits verbundene funktionieren weiter.',
  team_office: 'Einen BÜRO-Code für Ihr Gateway {gw} erstellen? Wer ihn hat, kann eine Browser-Erweiterung verbinden (im Rahmen Ihrer gebuchten Plätze).',
  added: 'Neu: {p}. Die übrigen bleiben, wie sie sind.', changed: 'Geändert: {p}. Die übrigen bleiben, wie sie sind.', changed_eu: 'Geändert: {p}, jetzt nur EU. Die übrigen bleiben, wie sie sind.',
  removed: 'Entfernt: {p}. Anfragen dorthin schlagen fehl.', removed_n: 'Entfernt: {p}. Anfragen dorthin schlagen fehl.', nothing_removed: 'Nichts wird entfernt.',
  eu_only: ' (nur EU)', main: ' (Hauptanbieter)', claude_change: ' Claude: {antes} → {despues}.',
  code_team: 'Aktivierungscode für {nombre}: {codigo} . Geben Sie ihn der Person; sie gibt ihn in der Nonimo-Erweiterung ein.',
  code_office: 'Büro-Code: {codigo} . Geben Sie ihn den Personen in Ihrem Büro; sie geben ihn in der Nonimo-Erweiterung ein.',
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
