// The words a PERSON reads (confirmation windows, the code window, their buttons), in the customer's language (RETENCION-1 n.º 4/8,
// Joaquín 1-dic): Spanish (with voseo for es-AR / es-UY), German, English; French, Italian, Portuguese (Portugal) and Brazilian (ORQ-52). What only the assistant reads stays in English.
// Language: NONIMO_LANG in the connector's config, else the system's (LC_ALL, LC_MESSAGES, LANG, then Intl). ⚠️ Written by the session
// MCP-PANEL-1. ORQ-52 (9-dic): every language written by a native writer and checked by an independent native reviewer.

export const IDIOMAS = ['en', 'es', 'es-vos', 'de', 'fr', 'it', 'pt', 'pt-br'];

const MERCADOS_SERVIDOR = new Set([
  'en', 'en-gb', 'en-us', 'en-au', 'en-ie',
  'es', 'es-mx', 'es-ar', 'es-co', 'es-cl', 'es-pe', 'es-uy', 'es-pa',
  'de', 'de-ch', 'de-lu', 'fr', 'fr-ch', 'fr-lu', 'it', 'pt', 'pt-br',
]);

/** The market/language code to send to the Worker (`iniciar.lengua`). */
export function lenguaDelServidor(env = process.env, explicita = null) {
  const raw = String(explicita || env.NONIMO_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG || '').trim();
  let l = raw;
  if (!l || l === 'C' || l === 'POSIX') { try { l = Intl.DateTimeFormat().resolvedOptions().locale; } catch { l = 'en'; } }
  l = l.toLowerCase().replace('_', '-').split('.')[0];
  if (MERCADOS_SERVIDOR.has(l)) return l;
  const base = l.slice(0, 2);
  return MERCADOS_SERVIDOR.has(base) ? base : 'en';
}

export function idiomaDe(env = process.env) {
  let l = String(env.NONIMO_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG || '').trim();
  if (!l || l === 'C' || l === 'POSIX') { try { l = Intl.DateTimeFormat().resolvedOptions().locale; } catch { l = 'en'; } }
  l = l.toLowerCase().replace('_', '-').split('.')[0];
  if (/^es-(ar|uy)/.test(l)) return 'es-vos';
  if (l.startsWith('es')) return 'es';
  if (l.startsWith('de')) return 'de';
  if (l.startsWith('fr')) return 'fr';
  if (l.startsWith('it')) return 'it';
  if (l === 'pt-br' || l.startsWith('pt-br')) return 'pt-br';
  if (l.startsWith('pt')) return 'pt';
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
  as_cod: 'Your assistant displays the code {codigo}. If you see any other code, it isn’t your assistant, and you shouldn’t connect it.',
  as_p: 'If you’re the one connecting it right now, confirm below. If not, choose No and nothing will be connected.',
  as_si: 'Yes, it’s me',
};
const ES = {
  ext_alias: 'Titular',
  ext_abierta: 'He abierto la extensión de Nonimo en la tienda de {navegador}. Añádela, haz clic en el icono de Nonimo en el navegador, pega esta línea y haz clic en Conectar: {linea} . La línea solo sirve una vez y caduca en 7 días.',
  ext_enlace: 'Abre {tienda} en {navegador} y añade la extensión de Nonimo. Después haz clic en el icono de Nonimo en el navegador, pega esta línea y haz clic en Conectar: {linea} . La línea solo sirve una vez y caduca en 7 días.',
  entorno: 'las variables de entorno',
  nota_gemini: 'Google procesa las peticiones a la API de Gemini fuera de la UE.', nota_mistral: 'Mistral: en la UE.',
  nota_azure: 'Después, Nonimo te manda un enlace de un solo uso para confirmar este recurso de Azure; hasta que lo abras, tu Gateway seguirá usando OpenAI.',

  btn_cancel: 'Cancelar', btn_confirm: 'Confirmar', btn_ok: 'Aceptar',
  footer: '(Te lo ha pedido tu asistente de IA. Haz clic en Confirmar solo si lo has pedido tú.)',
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
  team_deploy: '¿Preparar el archivo de {sistema} para tu informático (Gateway {gw})? Lleva un código de oficina NUEVO: el que tenías ya no servirá para dar de alta equipos nuevos; los que ya están conectados siguen funcionando.',
  team_office: '¿Crear un código de OFICINA para tu Gateway {gw}? Quien lo tenga puede conectar una extensión del navegador (hasta el límite de plazas de tu plan).',
  added: 'Se añade: {p}. Los demás se quedan como están.', changed: 'Cambia: {p}. Los demás se quedan como están.', changed_eu: 'Cambia: {p}, ahora solo en la UE. Los demás se quedan como están.',
  removed: 'Se quita: {p}. Las peticiones a ese proveedor fallarán.', removed_n: 'Se quitan: {p}. Las peticiones a esos proveedores fallarán.', nothing_removed: 'No se quita nada.',
  eu_only: ' (solo UE)', main: ' (principal)', claude_change: ' Claude: {antes} → {despues}.',
  code_team: 'Código de activación para {nombre}: {codigo} . Dáselo a esa persona; lo escribe en la extensión de Nonimo de su navegador.',
  code_office: 'Código de oficina: {codigo} . Dáselo a las personas de tu oficina; lo escriben en la extensión de Nonimo de su navegador.',
  as_cod: 'Tu asistente te muestra el código {codigo}. Si no es ese, no es tu asistente: no lo conectes.',
  as_p: 'Si eres tú quien lo está conectando ahora mismo, confírmalo. Si no, haz clic en No y no se conectará nada.',
  as_si: 'Sí, soy yo',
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
  as_cod: 'Tu asistente te tiene que mostrar el código {codigo}. Si ves otro, no es tu asistente: no lo conectes.',
  as_p: 'Si lo estás conectando vos ahora, confirmalo acá. Si no, tocá No: no se va a conectar nada.',
  as_si: 'Sí, fui yo',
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
  as_cod: 'Ihr Assistent zeigt Ihnen den Code {codigo}. Zeigt er einen anderen, ist es nicht Ihr Assistent: Verbinden Sie ihn nicht.',
  as_p: 'Wenn Sie ihn gerade selbst verbinden, bestätigen Sie das bitte. Andernfalls klicken Sie auf Nein – dann wird nichts verbunden.',
  as_si: 'Ja, das bin ich',
};
const FR = {
  ext_alias: 'Titulaire du compte',
  ext_abierta: 'J\'ai ouvert l\'extension Nonimo dans la boutique {navegador}. Ajoutez-la, cliquez sur l\'icône Nonimo de votre navigateur, collez cette ligne et cliquez sur Connecter : {linea} . La ligne n\'est utilisable qu\'une seule fois et expire dans 7 jours.',
  ext_enlace: 'Ouvrez {tienda} dans {navegador} et ajoutez l\'extension Nonimo. Cliquez ensuite sur l\'icône Nonimo de votre navigateur, collez cette ligne et cliquez sur Connecter : {linea} . La ligne n\'est utilisable qu\'une seule fois et expire dans 7 jours.',
  entorno: 'les variables d\'environnement',
  nota_gemini: 'Google traite les requêtes à l\'API Gemini hors de l\'UE.',
  nota_mistral: 'Mistral : dans l\'UE.',
  nota_azure: 'Nonimo vous envoie ensuite par e-mail un lien à usage unique pour confirmer cette ressource Azure ; tant que vous ne l\'avez pas ouvert, votre Gateway utilise OpenAI.',
  btn_cancel: 'Annuler',
  btn_confirm: 'Confirmer',
  btn_ok: 'OK',
  footer: '(C\'est votre assistant IA qui le demande. Cliquez sur Confirmer uniquement si c\'est vous qui l\'avez demandé.)',
  allow_host: 'ATTENTION : ce connecteur accepte aussi {host}, qui n\'est PAS une adresse Nonimo. Annulez, sauf si c\'est vous qui l\'avez configuré. ',
  signup: 'Démarrer l\'essai de 10 jours de Nonimo Gateway {plan} ({donde}, avec {prov}) et envoyer le lien à {correo} ?',
  donde_au: 'en Australie',
  donde_eu: 'dans l\'UE (Irlande)',
  save_keys: '{accion} le Gateway {gw} dans {carpeta} ? Uniquement s\'il est le VÔTRE (l\'adresse indiquée dans VOTRE e-mail Nonimo).',
  usar: 'Utiliser',
  reemplazar: 'REMPLACER {antes} par',
  dentro: ' (dans le projet)',
  set_provider_key: 'Envoyer votre clé {prov} ({final}, issue de {variable} dans {origen}) à votre propre Gateway {gw} ? Elle n\'est envoyée nulle part ailleurs, et remplace la clé {cual} actuelle.',
  compatible: 'compatible OpenAI',
  install_keys_prov: '{accion} le Gateway {gw} du compte Nonimo {cuenta} dans le dossier {carpeta}, et y connecter {prov} ? Uniquement si ce compte est le VÔTRE. Sa clé d\'accès va dans le .env de ce dossier, et votre clé {prov} ({final}, issue de {variable} dans {origen}) n\'est envoyée qu\'à votre propre Gateway, où elle remplace l\'actuelle.',
  app_create: 'Créer une clé d\'accès pour l\'application {nombre} dans votre Gateway {gw} ? Elle est enregistrée dans {variable}, dans le .env de {carpeta}, sans être affichée. Les requêtes faites avec elle sont comptées au nom de {nombre} ; votre clé d\'accès habituelle continue de fonctionner.',
  app_revoke: 'Révoquer la clé d\'accès de l\'application {nombre} (se terminant par {fin}) dans votre Gateway {gw} ? L\'application qui l\'utilise cesse de fonctionner IMMÉDIATEMENT. Les autres clés continuent de fonctionner.',
  install_keys: '{accion} le Gateway {gw} du compte Nonimo {cuenta} dans le dossier {carpeta} ? Uniquement si ce compte est le VÔTRE. Sa clé d\'accès va dans le .env de ce dossier.',
  cuenta_aqui: 'associé ici',
  usar2: 'Utiliser',
  billing_pay: 'Ouvrir dans votre navigateur le paiement Paddle de votre Nonimo Gateway {gw}{plan} ? Vous y saisissez vous-même vos coordonnées bancaires ; rien n\'est débité ici.',
  plan_x: ' (formule {plan})',
  providers: 'Votre Nonimo Gateway {gw} enverra les requêtes à : {lista}. Claude : {claude}. {cambio} Nonimo envoie ensuite au titulaire du compte un lien à usage unique pour confirmer ; rien ne change d\'ici là.',
  activate: 'Activer votre Nonimo Gateway {gw} ? Pendant l\'essai, cela ouvre l\'étape de paiement (rien n\'est débité avant la fin de l\'essai) ; avec une formule payante, le Gateway est créé tout de suite.',
  update: 'Mettre à jour votre Nonimo Gateway {gw} ?',
  cancel: 'Demander à Nonimo d\'envoyer au titulaire de {gw} les liens pour résilier l\'abonnement ou supprimer le Gateway et ses données ? Rien ne se passe tant que le titulaire n\'a pas ouvert l\'un d\'eux.',
  rotate: 'Créer une NOUVELLE clé d\'accès pour votre Gateway {gw} ? Elle va dans le .env de ce projet ; les autres applications qui utilisent la clé actuelle ({final}) auront besoin de la nouvelle.',
  remove_key: 'Retirer la clé {prov} de votre Gateway {gw} ? Les requêtes vers {prov} échoueront tant qu\'une nouvelle clé n\'aura pas été ajoutée.',
  team_remove: 'Retirer la personne {id} de votre Gateway {gw} ? Son extension cesse de fonctionner.',
  team_invite: 'Inviter {n} personnes à rejoindre votre Gateway {gw} ? Nonimo envoie à chacune l\'extension de navigateur avec sa propre ligne de connexion : {correos}. Vous recevez un récapitulatif.',
  team_deploy: 'Préparer le fichier {sistema} pour la personne qui gère votre informatique (Gateway {gw}) ? Il contient un NOUVEAU code de bureau : l\'ancien ne permet plus de connecter de nouveaux ordinateurs, mais ceux déjà connectés continuent de fonctionner.',
  team_office: 'Créer un code de BUREAU pour votre Gateway {gw} ? Toute personne qui le possède peut connecter une extension de navigateur (dans la limite du nombre de places de votre formule).',
  added: 'Ajouté : {p}. Les autres restent inchangés.',
  changed: 'Modifié : {p}. Les autres restent inchangés.',
  changed_eu: 'Modifié : {p}, désormais uniquement dans l\'UE. Les autres restent inchangés.',
  removed: 'Retiré : {p}. Les requêtes vers ce fournisseur échoueront.',
  removed_n: 'Retirés : {p}. Les requêtes vers ces fournisseurs échoueront.',
  nothing_removed: 'Rien n\'est retiré.',
  eu_only: ' (UE uniquement)',
  main: ' (principal)',
  claude_change: ' Claude : {antes} → {despues}.',
  code_team: 'Code d\'activation pour {nombre} : {codigo} . Donnez-le à cette personne ; elle le saisit dans l\'extension Nonimo de son navigateur.',
  code_office: 'Code de bureau : {codigo} . Donnez-le aux personnes de votre bureau ; elles le saisissent dans l\'extension Nonimo de leur navigateur.',
  as_cod: 'Votre assistant vous affiche le code {codigo}. Si ce n’est pas celui-là, ce n’est pas votre assistant : ne le connectez pas.',
  as_p: 'C’est vous qui le connectez en ce moment ? Confirmez-le. Sinon, cliquez sur Non : rien ne sera connecté.',
  as_si: 'Oui, c’est moi',
};

const IT = {
  ext_alias: 'Titolare',
  ext_abierta: 'Ho aperto l\'estensione Nonimo nello store di {navegador}. Aggiungila, clicca sull\'icona di Nonimo nel browser, incolla questa riga e clicca su Connetti: {linea} . La riga si può usare una sola volta e scade tra 7 giorni.',
  ext_enlace: 'Apri {tienda} in {navegador} e aggiungi l\'estensione Nonimo. Poi clicca sull\'icona di Nonimo nel browser, incolla questa riga e clicca su Connetti: {linea} . La riga si può usare una sola volta e scade tra 7 giorni.',
  entorno: 'le variabili d\'ambiente',
  nota_gemini: 'Google elabora le richieste all\'API di Gemini fuori dall\'UE.',
  nota_mistral: 'Mistral: nell\'UE.',
  nota_azure: 'Poi Nonimo ti manda via email un link monouso per confermare questa risorsa Azure; finché non lo apri, il tuo Gateway continua a usare OpenAI.',
  btn_cancel: 'Annulla',
  btn_confirm: 'Conferma',
  btn_ok: 'OK',
  footer: '(Te l\'ha chiesto il tuo assistente IA. Clicca Conferma solo se l\'hai chiesto tu.)',
  allow_host: 'ATTENZIONE: questo connettore accetta anche {host}, che NON è un indirizzo di Nonimo. Annulla se non l\'hai impostato tu. ',
  signup: 'Avviare la prova di 10 giorni di Nonimo Gateway {plan} (in {donde}, con {prov}) e mandare il link a {correo}?',
  donde_au: 'Australia',
  donde_eu: 'UE (Irlanda)',
  save_keys: '{accion} il Gateway {gw} in {carpeta}? Solo se è TUO (quello indicato nella TUA email di Nonimo).',
  usar: 'Usare',
  reemplazar: 'SOSTITUIRE {antes} con',
  dentro: ' (dentro il progetto)',
  set_provider_key: 'Mandare la tua chiave {prov} ({final}, da {variable} in {origen}) al tuo Gateway {gw}? Va solo lì e sostituisce la chiave {cual} che c\'è adesso.',
  compatible: 'compatibile con OpenAI',
  install_keys_prov: '{accion} il Gateway {gw} dell\'account Nonimo {cuenta} nella cartella {carpeta} e collegarci {prov}? Solo se quell\'account è TUO. La sua chiave di accesso va nel .env di quella cartella, e la tua chiave {prov} ({final}, da {variable} in {origen}) va solo al tuo Gateway, al posto di quella che c\'è adesso.',
  app_create: 'Creare una chiave di accesso per l\'app {nombre} nel tuo Gateway {gw}? Viene salvata in {variable}, nel .env di {carpeta}, e non viene mostrata. Le richieste fatte con questa chiave vengono contate a nome di {nombre}; la chiave di accesso di sempre continua a funzionare.',
  app_revoke: 'Revocare la chiave di accesso dell\'app {nombre} (finisce con {fin}) nel tuo Gateway {gw}? L\'app che la usa smette di funzionare SUBITO. Le altre chiavi continuano a funzionare.',
  install_keys: '{accion} il Gateway {gw} dell\'account Nonimo {cuenta} nella cartella {carpeta}? Solo se quell\'account è TUO. La sua chiave di accesso va nel .env di quella cartella.',
  cuenta_aqui: 'collegato qui',
  usar2: 'Usare',
  billing_pay: 'Aprire nel browser il pagamento Paddle del tuo Nonimo Gateway {gw}{plan}? I dati della carta li inserisci lì; qui non viene addebitato nulla.',
  plan_x: ' (piano {plan})',
  providers: 'Il tuo Nonimo Gateway {gw} manderà le richieste a: {lista}. Claude: {claude}. {cambio} Poi Nonimo manda al titolare dell\'account un link monouso per confermare; fino ad allora non cambia nulla.',
  activate: 'Attivare il tuo Nonimo Gateway {gw}? Durante la prova si apre il pagamento (nessun addebito finché la prova non finisce); con un piano a pagamento il Gateway viene creato subito.',
  update: 'Aggiornare il tuo Nonimo Gateway {gw}?',
  cancel: 'Chiedere a Nonimo di mandare al titolare di {gw} i link per disdire l\'abbonamento o eliminare il Gateway e i suoi dati? Non succede nulla finché il titolare non ne apre uno.',
  rotate: 'Creare una NUOVA chiave di accesso per il tuo Gateway {gw}? Va nel .env di questo progetto; le altre app che usano quella attuale ({final}) avranno bisogno della nuova.',
  remove_key: 'Togliere la chiave {prov} dal tuo Gateway {gw}? Le richieste a {prov} non funzioneranno finché non imposti di nuovo una chiave.',
  team_remove: 'Togliere la persona {id} dal tuo Gateway {gw}? La sua estensione smette di funzionare.',
  team_invite: 'Invitare {n} persone al tuo Gateway {gw}? Nonimo manda a ciascuna l\'estensione del browser con la sua riga per collegarsi: {correos}. A te arriva un riepilogo.',
  team_deploy: 'Preparare il file {sistema} per chi gestisce i tuoi computer (Gateway {gw})? Contiene un NUOVO codice ufficio: con quello vecchio non si possono più collegare computer nuovi, ma quelli già collegati continuano a funzionare.',
  team_office: 'Creare un codice UFFICIO per il tuo Gateway {gw}? Chi ce l\'ha può collegare un\'estensione del browser (fino al numero di posti del tuo piano).',
  added: 'Aggiunto: {p}. Gli altri restano come sono.',
  changed: 'Cambiato: {p}. Gli altri restano come sono.',
  changed_eu: 'Cambiato: {p}, ora solo nell\'UE. Gli altri restano come sono.',
  removed: 'Tolto: {p}. Le richieste a questo provider non funzioneranno.',
  removed_n: 'Tolti: {p}. Le richieste a questi provider non funzioneranno.',
  nothing_removed: 'Non viene tolto nulla.',
  eu_only: ' (solo UE)',
  main: ' (principale)',
  claude_change: ' Claude: {antes} → {despues}.',
  code_team: 'Codice di attivazione per {nombre}: {codigo} . Dallo a questa persona; lo inserisce nell\'estensione Nonimo del suo browser.',
  code_office: 'Codice ufficio: {codigo} . Dallo alle persone del tuo ufficio; lo inseriscono nell\'estensione Nonimo del loro browser.',
  as_cod: 'Il tuo assistente ti mostra il codice {codigo}. Se non è questo, non è il tuo assistente: non collegarlo.',
  as_p: 'Se sei tu a collegarlo proprio adesso, conferma. Altrimenti premi No e non verrà collegato niente.',
  as_si: 'Sì, sono io',
};

const PT = {
  ext_alias: 'Titular',
  ext_abierta: 'Abri a extensão Nonimo na loja do {navegador}. Adicione-a, clique no ícone do Nonimo no navegador, cole esta linha e clique em Ligar: {linea} . A linha só funciona uma vez e expira em 7 dias.',
  ext_enlace: 'Abra {tienda} no {navegador} e adicione a extensão Nonimo. Depois clique no ícone do Nonimo no navegador, cole esta linha e clique em Ligar: {linea} . A linha só funciona uma vez e expira em 7 dias.',
  entorno: 'as variáveis de ambiente',
  nota_gemini: 'A Google trata os pedidos à API do Gemini fora da UE.',
  nota_mistral: 'Mistral: na UE.',
  nota_azure: 'Depois, o Nonimo envia-lhe por e-mail uma ligação de utilização única para confirmar este recurso do Azure; até a abrir, o seu Gateway continua a usar a OpenAI.',
  btn_cancel: 'Cancelar',
  btn_confirm: 'Confirmar',
  btn_ok: 'OK',
  footer: '(Foi o seu assistente de IA que pediu isto. Clique em Confirmar só se tiver sido você a pedi-lo.)',
  allow_host: 'ATENÇÃO: este conector também aceita {host}, que NÃO é um endereço do Nonimo. Cancele, a não ser que tenha sido você a configurá-lo. ',
  signup: 'Iniciar o período de avaliação de 10 dias do Nonimo Gateway {plan} ({donde}, com {prov}) e enviar a ligação por e-mail para {correo}?',
  donde_au: 'na Austrália',
  donde_eu: 'na UE (Irlanda)',
  save_keys: '{accion} Gateway {gw} em {carpeta}? Só se for SEU (o do SEU e-mail do Nonimo).',
  usar: 'Usar o',
  reemplazar: 'SUBSTITUIR {antes} pelo',
  dentro: ' (dentro do projeto)',
  set_provider_key: 'Enviar a sua chave de {prov} ({final}, de {variable} em {origen}) para o seu próprio Gateway {gw}? Vai só para lá e substitui a chave {cual} que lá está agora.',
  compatible: 'compatível com OpenAI',
  install_keys_prov: '{accion} Gateway {gw} da conta Nonimo {cuenta} na pasta {carpeta} e ligar-lhe {prov}? Só se essa conta for SUA. A chave de acesso vai para o .env dessa pasta, e a sua chave de {prov} ({final}, de {variable} em {origen}) vai só para o seu próprio Gateway e substitui a que lá está agora.',
  app_create: 'Criar uma chave de acesso para a aplicação {nombre} no seu Gateway {gw}? Fica em {variable}, no .env de {carpeta}, e não aparece no ecrã. Os pedidos feitos com ela contam como {nombre}; a chave de acesso habitual continua a funcionar.',
  app_revoke: 'Anular a chave de acesso da aplicação {nombre} (termina em {fin}) no seu Gateway {gw}? A aplicação que a usa deixa de funcionar DE IMEDIATO. As outras chaves continuam a funcionar.',
  install_keys: '{accion} Gateway {gw} da conta Nonimo {cuenta} na pasta {carpeta}? Só se essa conta for SUA. A chave de acesso vai para o .env dessa pasta.',
  cuenta_aqui: 'ligada aqui',
  usar2: 'Usar o',
  billing_pay: 'Abrir no seu navegador a página de pagamento da Paddle do seu Nonimo Gateway {gw}{plan}? Os dados do cartão são introduzidos lá; aqui não se cobra nada.',
  plan_x: ' (plano {plan})',
  providers: 'O seu Nonimo Gateway {gw} vai enviar os pedidos para: {lista}. Claude: {claude}. {cambio} Depois, o Nonimo envia ao titular da conta uma ligação de utilização única para confirmar; até lá, nada muda.',
  activate: 'Ativar o seu Nonimo Gateway {gw}? Durante o período de avaliação, abre-se o passo de pagamento (nada é cobrado até ao fim da avaliação); com um plano pago, o Gateway é criado já.',
  update: 'Atualizar o seu Nonimo Gateway {gw}?',
  cancel: 'Pedir ao Nonimo que envie ao titular de {gw} as ligações para cancelar a subscrição ou apagar o Gateway e os seus dados? Nada acontece até o titular abrir uma delas.',
  rotate: 'Criar uma chave de acesso NOVA para o seu Gateway {gw}? Vai para o .env deste projeto; as outras aplicações que usam a atual ({final}) vão precisar da nova.',
  remove_key: 'Retirar a chave de {prov} do seu Gateway {gw}? Os pedidos para {prov} vão falhar até voltar a pôr uma chave.',
  team_remove: 'Retirar a pessoa {id} do seu Gateway {gw}? A extensão dela deixa de funcionar.',
  team_invite: 'Convidar {n} pessoas para o seu Gateway {gw}? O Nonimo envia a cada uma, por e-mail, a extensão do navegador com a sua própria linha de ligação: {correos}. Receberá um resumo.',
  team_deploy: 'Preparar o ficheiro de {sistema} para o seu técnico de informática (Gateway {gw})? Leva um código de escritório NOVO: o anterior deixa de servir para ligar computadores novos, mas os que já estão ligados continuam a funcionar.',
  team_office: 'Criar um código de ESCRITÓRIO para o seu Gateway {gw}? Quem o tiver pode ligar uma extensão do navegador (até ao número de lugares do seu plano).',
  added: 'A acrescentar: {p}. Os outros ficam como estão.',
  changed: 'A alterar: {p}. Os outros ficam como estão.',
  changed_eu: 'A alterar: {p}, que passa a ser só na UE. Os outros ficam como estão.',
  removed: 'A retirar: {p}. Os pedidos para esse fornecedor vão falhar.',
  removed_n: 'A retirar: {p}. Os pedidos para esses fornecedores vão falhar.',
  nothing_removed: 'Não se retira nada.',
  eu_only: ' (só na UE)',
  main: ' (principal)',
  claude_change: ' Claude: {antes} → {despues}.',
  code_team: 'Código de ativação para {nombre}: {codigo} . Entregue-o a essa pessoa; ela escreve-o na extensão Nonimo do navegador.',
  code_office: 'Código de escritório: {codigo} . Entregue-o às pessoas do seu escritório; elas escrevem-no na extensão Nonimo do navegador.',
  as_cod: 'O seu assistente mostra-lhe o código {codigo}. Se não for esse, não é o seu assistente: não o ligue.',
  as_p: 'Se está a ligá-lo neste momento, confirme. Caso contrário, carregue em Não e nada será ligado.',
  as_si: 'Sim, sou eu',
};

const PT_BR = {
  ext_alias: 'Titular da conta',
  ext_abierta: 'Abri a extensão do Nonimo na loja do {navegador}. Adicione a extensão, clique no ícone do Nonimo no navegador, cole esta linha e clique em Conectar: {linea} . A linha só vale uma vez e expira em 7 dias.',
  ext_enlace: 'Abra {tienda} no {navegador} e adicione a extensão do Nonimo. Depois clique no ícone do Nonimo no navegador, cole esta linha e clique em Conectar: {linea} . A linha só vale uma vez e expira em 7 dias.',
  entorno: 'variáveis de ambiente',
  nota_gemini: 'O Google processa as solicitações à API do Gemini fora da UE.',
  nota_mistral: 'Mistral: na UE.',
  nota_azure: 'Depois, o Nonimo envia para você um link de uso único para confirmar este recurso do Azure. Até você abrir, seu Gateway continua usando a OpenAI.',
  btn_cancel: 'Cancelar',
  btn_confirm: 'Confirmar',
  btn_ok: 'OK',
  footer: '(Quem pediu isto foi o seu assistente de IA. Clique em Confirmar só se foi você que pediu.)',
  allow_host: 'ATENÇÃO: este conector também aceita {host}, que NÃO é um endereço do Nonimo. Cancele se não foi você que configurou isso. ',
  signup: 'Começar o período de teste de 10 dias do Nonimo Gateway {plan} (região: {donde}, com {prov}) e enviar o link para {correo}?',
  donde_au: 'Austrália',
  donde_eu: 'UE (Irlanda)',
  save_keys: '{accion} Gateway {gw} em {carpeta}? Só se ele for SEU (o endereço que está no SEU e-mail do Nonimo).',
  usar: 'Usar o',
  reemplazar: 'TROCAR {antes} pelo',
  dentro: ' (dentro do projeto)',
  set_provider_key: 'Enviar sua chave de {prov} ({final}, de {variable} em {origen}) para o seu próprio Gateway {gw}? Ela vai só para lá e substitui a chave de {cual} que ele tem hoje.',
  compatible: 'API compatível com OpenAI',
  install_keys_prov: '{accion} Gateway {gw} da conta Nonimo {cuenta} na pasta {carpeta} e conectar {prov} a ele? Só se essa conta for SUA. A chave de acesso vai para o .env dessa pasta, e sua chave de {prov} ({final}, de {variable} em {origen}) vai só para o seu próprio Gateway, no lugar da que ele tem hoje.',
  app_create: 'Criar uma chave de acesso para o aplicativo {nombre} no seu Gateway {gw}? Ela vai para {variable} no .env de {carpeta} e não aparece na tela. O uso com ela fica registrado como {nombre}. Sua chave de acesso de sempre continua funcionando.',
  app_revoke: 'Revogar a chave de acesso do aplicativo {nombre} (terminada em {fin}) no seu Gateway {gw}? O aplicativo que usa essa chave para de funcionar NA HORA. As outras chaves continuam funcionando.',
  install_keys: '{accion} Gateway {gw} da conta Nonimo {cuenta} na pasta {carpeta}? Só se essa conta for SUA. A chave de acesso vai para o .env dessa pasta.',
  cuenta_aqui: 'vinculada aqui',
  usar2: 'Usar o',
  billing_pay: 'Abrir no seu navegador o pagamento pela Paddle do seu Nonimo Gateway {gw}{plan}? Você digita os dados do cartão lá; nada é cobrado aqui.',
  plan_x: ' (plano {plan})',
  providers: 'Seu Nonimo Gateway {gw} vai enviar as solicitações para: {lista}. Claude: {claude}. {cambio} Depois, o Nonimo envia ao titular da conta um link de uso único para confirmar; até lá, nada muda.',
  activate: 'Ativar seu Nonimo Gateway {gw}? Durante o período de teste, isso abre o pagamento (nada é cobrado até o fim do teste); com um plano pago, o Gateway é criado agora.',
  update: 'Atualizar seu Nonimo Gateway {gw}?',
  cancel: 'Pedir ao Nonimo que envie ao titular de {gw} os links para cancelar a assinatura ou apagar o Gateway e seus dados? Nada acontece até o titular abrir um deles.',
  rotate: 'Criar uma chave de acesso NOVA para o seu Gateway {gw}? Ela vai para o .env deste projeto; outros apps que usam a atual ({final}) vão precisar da nova.',
  remove_key: 'Tirar a chave de {prov} do seu Gateway {gw}? As solicitações para {prov} vão falhar até você colocar uma chave de novo.',
  team_remove: 'Remover a pessoa {id} do seu Gateway {gw}? A extensão dela para de funcionar.',
  team_invite: 'Convidar {n} pessoas para o seu Gateway {gw}? O Nonimo envia a cada uma a extensão do navegador com a linha dela para conectar: {correos}. Você recebe um resumo.',
  team_deploy: 'Criar o arquivo de {sistema} para quem cuida dos seus computadores (Gateway {gw})? Ele traz um código de escritório NOVO: o antigo não conecta mais computadores novos, mas os que já estão conectados continuam funcionando.',
  team_office: 'Criar um código de ESCRITÓRIO para o seu Gateway {gw}? Quem tiver o código pode conectar uma extensão do navegador (até o número de licenças do seu plano).',
  added: 'Entra: {p}. Os outros ficam como estão.',
  changed: 'Muda: {p}. Os outros ficam como estão.',
  changed_eu: 'Muda: {p}, agora só na UE. Os outros ficam como estão.',
  removed: 'Sai: {p}. As solicitações para ele vão falhar.',
  removed_n: 'Saem: {p}. As solicitações para eles vão falhar.',
  nothing_removed: 'Nada é removido.',
  eu_only: ' (só UE)',
  main: ' (principal)',
  claude_change: ' Claude: {antes} → {despues}.',
  code_team: 'Código de ativação para {nombre}: {codigo} . Passe para essa pessoa; ela digita o código na extensão do Nonimo no navegador.',
  code_office: 'Código do escritório: {codigo} . Passe para as pessoas do seu escritório; elas digitam o código na extensão do Nonimo no navegador.',
  as_cod: 'Seu assistente mostra o código {codigo}. Se no chat aparecer outro, não é o seu assistente: não conecte.',
  as_p: 'Se é você quem está fazendo a conexão agora, confirme. Se não for, clique em Não e nada será conectado.',
  as_si: 'Sim, fui eu',
};

// ⟦ORQ53 · 0.2.5⟧ What the PERSON reads in conectar, the 6-letter code, open_panel, import_custom_terms and install_extension (B-03, B-09,
// B-10): every language, no fixed English left in confirmar.mjs, conectar.mjs or r1.mjs (test/textos-025.test.mjs is the guard). Written
// 10-dic-2026 for native review (PIEZA-1-CONECTOR.md has the table). Generated from a script: edit the strings here directly.
const NUEVOS_025 = {
  "en": {
    "cod_dos": "Security code: {codigo}. If you have “{pagina}” open, check that it shows this same code and click “{boton}”. If you closed it, open the Nonimo email “{asunto}” and type the code there. I will carry on as soon as you confirm.",
    "cod_espera": "Still waiting for you to confirm the code {codigo}: on “{pagina}” (click “{boton}”) or in the Nonimo email “{asunto}”.",
    "cod_rechazado": "You said no on the Nonimo page, so nothing was connected.",
    "cod_caducado": "The code expired before it was confirmed. Nothing was changed; here is a new one.",
    "cod_no_comprobado": "The confirmation could not be checked. Nothing was changed; here is a new code.",
    "tope_hoy": "You have reached today’s limit on this computer. Try again tomorrow, or do it on “{pagina}”.",
    "tope_hora": "Too many tries in a short time. Try again in an hour, or do it on “{pagina}”.",
    "c_enlazado": "✓ Linked to {gw} (confirmed on the Nonimo page).",
    "c_claves": "✓ Your Gateway’s address and access key are saved in this project’s .env (kept out of git).",
    "c_app": "✓ This project has its own access key in your Gateway, as the app {nombre}: you will see it in your dashboard.",
    "c_prov_movida": "✓ Your {prov} key is now in your Gateway (moved from {variable}).",
    "c_prov_no_movida": "! Your {prov} key was not moved to your Gateway ({error}).",
    "c_ya_usa": "✓ This project already uses {gw}.",
    "c_rotadas": "! Your Gateway no longer accepts this project’s access key (the keys were changed): getting the current ones.",
    "c_prov_lista": "✓ Your {prov} key is in your Gateway.",
    "c_prueba_ok": "✓ Test through your Gateway: {tapados} items masked on the way out, {devueltos} restored in the reply.",
    "c_sin_codigo": "This folder has no app code yet, so there is nothing to change in it: your Gateway’s address and access key are ready in .env.",
    "sk_abierto": "I have opened your Gateway dashboard in your browser (you are already signed in). Never paste keys into this chat.",
    "sk_no_abierto": "Your key goes in your Gateway dashboard, never in this chat.",
    "sk_crear": "If you do not have a key yet, open your AI provider’s page, create a new key and copy it:",
    "sk_pegar": "Paste it into step 1 of “Get started” in your dashboard and click “Save key”.",
    "sk_varios": "If you want more than one provider ready, add the others right there.",
    "sk_sigo": "As soon as you save it, I will run the test and finish on my own.",
    "sk_espera": "Still waiting for your {prov} key in your dashboard. As soon as you save it, I will carry on.",
    "sk_tope": "After 30 minutes your {prov} key is still not in your Gateway, so I have stopped waiting. Once you have saved it in your dashboard, tell me and I will carry on.",
    "p_abierto": "Your Gateway dashboard is open in your browser, and you are already signed in.",
    "p_sin_navegador": "No browser could be opened on this computer. On a computer with a browser, open {gw} and choose to sign in with your email (Nonimo emails a sign-in link to the account holder), or open your dashboard from “{pagina}” (the link is in your Nonimo email).",
    "p_a_mano": "Open {gw} in your browser and choose to sign in with your email: Nonimo emails a sign-in link to the account holder.",
    "im_nada_proyecto": "I found no list of names in this project. Which folder has your client, project or product lists?",
    "im_nada_carpeta": "I found no list of names in that folder. Is there another folder where you keep them?",
    "im_encontre": "{donde} I found {que}. Shall I add them to your Gateway so they are always masked? They are read on this computer and go only to your Gateway; I never see them.",
    "im_en_uno": "In {f}",
    "im_en_varios": "In {n} files ({lista})",
    "im_nombres_1": "{n} names from one list",
    "im_un_nombre": "one name",
    "im_nombres_n": "{n} names from {l} lists",
    "im_docs_1": "one document for your Gateway to find names in (you choose which to keep in your dashboard)",
    "im_docs_n": "{d} documents for your Gateway to find names in (you choose which to keep in your dashboard)",
    "im_y": " and ",
    "im_lista_fija": "Your Gateway uses a fixed list of names set up with Nonimo, so names cannot be added here. Write to support@nonimo.ai and we will add them for you.",
    "im_revision": "You have {n} names waiting for your review in your dashboard. Save or clear them there first, then I will add these.",
    "im_anadidos": "Added {n} names to your Gateway: from now on they are always masked.",
    "im_docs_hallados": "Names your Gateway found in the documents: {n}. Choose which to keep in your dashboard.",
    "im_revisar": "Names waiting in your dashboard: {n}. Choose the ones to keep and save. Nothing is masked until you save.",
    "im_sueltas": "One-word names (nicknames, first names) not added: {n}. They would be masked wherever that word appears. If you want them, add them in your dashboard.",
    "vt_resumen": "Names your Gateway has learned: {n}. Of them, looking like a common word or a technical term that can get in the way of your apps: {s}.",
    "vt_pausar": "Pausing a name is not available yet. You can remove it now and add it again later.",
    "vt_en_el_panel": "Names are removed by you, in your dashboard: Customise › «Saved terms», where you can see them. I have opened it for you.",
    "vt_en_el_panel_enlace": "Names are removed by you, in your dashboard: Customise › «Saved terms», where you can see them. Open it here: {enlace}",
    "im_viejo": "Your Gateway cannot yet keep names waiting for your review, so I have not activated any. Paste the list in your dashboard, in Customise, and choose there; or update the Gateway. I have opened it for you.",
    "im_viejo_enlace": "Your Gateway cannot yet keep names waiting for your review, so I have not activated any. Paste the list in your dashboard, in Customise, and choose there; or update the Gateway. Open it here: {enlace}",
    "ext_tope": "You have reached today’s limit on this computer. Try again tomorrow, or add the person in your dashboard.",
    "ext_lleno": "All seats on your plan are taken. Free one up in your dashboard, or ask me to show you who has one."
  },
  "es": {
    "cod_dos": "Código de seguridad: {codigo}. Si tienes abierta la página «{pagina}», comprueba que muestra este mismo código y haz clic en «{boton}». Si la cerraste, abre el correo de Nonimo «{asunto}» y escríbelo allí. Sigo yo solo en cuanto lo confirmes.",
    "cod_espera": "Sigo esperando a que confirmes el código {codigo}: en «{pagina}» (haz clic en «{boton}») o en el correo de Nonimo «{asunto}».",
    "cod_rechazado": "Has dicho que no en la página de Nonimo, así que no se ha conectado nada.",
    "cod_caducado": "El código caducó antes de confirmarlo. No ha cambiado nada; aquí tienes uno nuevo.",
    "cod_no_comprobado": "No se ha podido comprobar la confirmación. No ha cambiado nada; aquí tienes un código nuevo.",
    "tope_hoy": "Has llegado al límite de hoy en este equipo. Prueba mañana o hazlo en «{pagina}».",
    "tope_hora": "Demasiados intentos en poco tiempo. Prueba dentro de una hora o hazlo en «{pagina}».",
    "c_enlazado": "✓ Conectado a {gw} (confirmado en la página de Nonimo).",
    "c_claves": "✓ La dirección y la clave de acceso de tu Gateway están guardadas en el .env de este proyecto (fuera de git).",
    "c_app": "✓ Este proyecto tiene su propia clave de acceso en tu Gateway, como la aplicación {nombre}: la verás en tu panel.",
    "c_prov_movida": "✓ Tu clave de {prov} ya está en tu Gateway (sacada de {variable}).",
    "c_prov_no_movida": "! Tu clave de {prov} no se ha pasado a tu Gateway ({error}).",
    "c_ya_usa": "✓ Este proyecto ya usa {gw}.",
    "c_rotadas": "! Tu Gateway ya no acepta la clave de acceso de este proyecto (se cambiaron las claves): traigo las actuales.",
    "c_prov_lista": "✓ Tu clave de {prov} está en tu Gateway.",
    "c_prueba_ok": "✓ Prueba a través del Gateway: {tapados} datos tapados a la salida y {devueltos} restaurados en la respuesta.",
    "c_sin_codigo": "Esta carpeta aún no tiene el código de una aplicación, así que no hay nada que cambiar en ella: la dirección y la clave de acceso de tu Gateway ya están listas en .env.",
    "sk_abierto": "He abierto tu panel de Nonimo en el navegador, con tu sesión ya iniciada. Nunca pegues claves en este chat.",
    "sk_no_abierto": "Tu clave va en tu panel de Nonimo, nunca en este chat.",
    "sk_crear": "Si aún no tienes una clave, abre la página de tu proveedor de IA, crea una clave nueva y cópiala:",
    "sk_pegar": "Pégala en el paso 1 de «Primeros pasos» de tu panel y haz clic en «Guardar clave».",
    "sk_varios": "Si quieres dejar listo más de un proveedor, añade los demás allí mismo.",
    "sk_sigo": "En cuanto la guardes, hago la prueba y termino yo solo.",
    "sk_espera": "Sigo esperando tu clave de {prov} en tu panel. En cuanto la guardes, sigo.",
    "sk_tope": "Han pasado 30 minutos y tu clave de {prov} aún no está en tu Gateway, así que he dejado de esperar. Cuando la hayas guardado en tu panel, dímelo y sigo.",
    "p_abierto": "Tu panel del Gateway está abierto en tu navegador, ya con tu sesión iniciada.",
    "p_sin_navegador": "No se ha podido abrir un navegador en este equipo. En un equipo con navegador, abre {gw} y elige entrar con tu correo (Nonimo manda un enlace de acceso al titular de la cuenta), o abre tu panel desde «{pagina}» (el enlace está en tu correo de Nonimo).",
    "p_a_mano": "Abre {gw} en tu navegador y elige entrar con tu correo: Nonimo manda un enlace de acceso al titular de la cuenta.",
    "im_nada_proyecto": "No he encontrado ninguna lista de nombres en este proyecto. ¿En qué carpeta tienes tus listas de clientes, proyectos o productos?",
    "im_nada_carpeta": "No he encontrado ninguna lista de nombres en esa carpeta. ¿Hay otra carpeta donde las guardes?",
    "im_encontre": "{donde} he encontrado {que}. ¿Los añado a tu Gateway para que se tapen siempre? Se leen en este equipo y van solo a tu Gateway; yo no los veo.",
    "im_en_uno": "En {f}",
    "im_en_varios": "En {n} archivos ({lista})",
    "im_nombres_1": "{n} nombres de una lista",
    "im_un_nombre": "un nombre",
    "im_nombres_n": "{n} nombres de {l} listas",
    "im_docs_1": "un documento en el que tu Gateway buscará nombres (tú eliges en tu panel cuáles se quedan)",
    "im_docs_n": "{d} documentos en los que tu Gateway buscará nombres (tú eliges en tu panel cuáles se quedan)",
    "im_y": " y ",
    "im_lista_fija": "Tu Gateway usa una lista fija de nombres preparada con Nonimo, así que aquí no se pueden añadir nombres. Escríbenos a support@nonimo.ai y los añadimos nosotros.",
    "im_revision": "Tienes {n} nombres esperando tu revisión en el panel de tu Gateway. Guárdalos o descártalos allí primero y después añado estos.",
    "im_anadidos": "He añadido {n} nombres a tu Gateway: a partir de ahora se tapan siempre.",
    "im_docs_hallados": "Nombres que tu Gateway ha encontrado en los documentos: {n}. Marca en tu panel los que quieras conservar.",
    "im_revisar": "Nombres esperando en tu panel: {n}. Marca los que quieras y guarda. No se tapa nada hasta que guardes.",
    "im_sueltas": "Nombres de una sola palabra (motes, nombres de pila) que no he añadido: {n}. Se taparían en cualquier sitio donde salga esa palabra. Si los quieres, añádelos en tu panel.",
    "vt_resumen": "Nombres aprendidos por tu Gateway: {n}. De ellos, parecen una palabra común o un término técnico que puede molestar a tus aplicaciones: {s}.",
    "vt_pausar": "Todavía no se puede pausar un nombre. Puedes quitarlo ahora y volver a añadirlo más adelante.",
    "vt_en_el_panel": "Los nombres los quitas tú en tu panel: Personalizar › «Términos guardados», donde puedes verlos. Te lo he abierto.",
    "vt_en_el_panel_enlace": "Los nombres los quitas tú en tu panel: Personalizar › «Términos guardados», donde puedes verlos. Ábrelo aquí: {enlace}",
    "im_viejo": "Tu Gateway todavía no puede dejar los nombres esperando tu revisión, así que no he activado ninguno. Pega la lista en tu panel, en Personalizar, y elige allí; o actualiza el Gateway. Te lo he abierto.",
    "im_viejo_enlace": "Tu Gateway todavía no puede dejar los nombres esperando tu revisión, así que no he activado ninguno. Pega la lista en tu panel, en Personalizar, y elige allí; o actualiza el Gateway. Ábrelo aquí: {enlace}",
    "ext_tope": "Has llegado al límite de hoy en este equipo. Prueba mañana o añade a la persona en tu panel.",
    "ext_lleno": "Todos los puestos de tu plan están ocupados. Libera uno en tu panel o pídeme que te muestre quién tiene cada uno."
  },
  "es-vos": {
    "cod_dos": "Código de seguridad: {codigo}. Si tenés abierta la página «{pagina}», fijate que muestre este mismo código y hacé clic en «{boton}». Si la cerraste, abrí el correo de Nonimo «{asunto}» y escribilo ahí. Sigo yo solo apenas lo confirmes.",
    "cod_espera": "Sigo esperando a que confirmes el código {codigo}: en «{pagina}» (hacé clic en «{boton}») o en el correo de Nonimo «{asunto}».",
    "cod_rechazado": "Dijiste que no en la página de Nonimo, así que no se conectó nada.",
    "cod_caducado": "El código venció antes de que lo confirmaras. No cambió nada; acá tenés uno nuevo.",
    "cod_no_comprobado": "No se pudo comprobar la confirmación. No cambió nada; acá tenés un código nuevo.",
    "tope_hoy": "Llegaste al límite de hoy en esta computadora. Probá mañana o hacelo en «{pagina}».",
    "tope_hora": "Demasiados intentos en poco tiempo. Probá dentro de una hora o hacelo en «{pagina}».",
    "c_enlazado": "✓ Conectado a {gw} (confirmado en la página de Nonimo).",
    "c_claves": "✓ La dirección y la clave de acceso de tu Gateway están guardadas en el .env de este proyecto (fuera de git).",
    "c_app": "✓ Este proyecto tiene su propia clave de acceso en tu Gateway, como la aplicación {nombre}: la vas a ver en tu panel.",
    "c_prov_movida": "✓ Tu clave de {prov} ya está en tu Gateway (sacada de {variable}).",
    "c_prov_no_movida": "! Tu clave de {prov} no se pasó a tu Gateway ({error}).",
    "c_ya_usa": "✓ Este proyecto ya usa {gw}.",
    "c_rotadas": "! Tu Gateway ya no acepta la clave de acceso de este proyecto (se cambiaron las claves): traigo las actuales.",
    "c_prov_lista": "✓ Tu clave de {prov} está en tu Gateway.",
    "c_prueba_ok": "✓ Prueba a través del Gateway: {tapados} datos tapados a la salida y {devueltos} devueltos.",
    "c_sin_codigo": "Esta carpeta todavía no tiene el código de una aplicación, así que no hay nada que cambiar acá: la dirección y la clave de acceso de tu Gateway ya están listas en .env.",
    "sk_abierto": "Te abrí tu panel de Nonimo en el navegador, ya con tu sesión iniciada. Nunca pegues claves en este chat.",
    "sk_no_abierto": "Tu clave va en tu panel de Nonimo, nunca en este chat.",
    "sk_crear": "Si todavía no tenés una clave, abrí la página de tu proveedor de IA, creá una clave nueva y copiala:",
    "sk_pegar": "Pegala en el paso 1 de «Primeros pasos» de tu panel y hacé clic en «Guardar clave».",
    "sk_varios": "Si querés dejar listo más de un proveedor, agregá los demás ahí mismo.",
    "sk_sigo": "Apenas la guardes, hago la prueba y termino yo solo.",
    "sk_espera": "Sigo esperando tu clave de {prov} en tu panel. Apenas la guardes, sigo.",
    "sk_tope": "Pasaron 30 minutos y tu clave de {prov} todavía no está en tu Gateway, así que dejé de esperar. Cuando la hayas guardado en tu panel, avisame y sigo.",
    "p_abierto": "Tu panel del Gateway está abierto en tu navegador, ya con tu sesión iniciada.",
    "p_sin_navegador": "No se pudo abrir un navegador en esta computadora. En una computadora con navegador, abrí {gw} y elegí entrar con tu correo (Nonimo le manda un enlace de acceso al titular de la cuenta), o abrí tu panel desde «{pagina}» (el enlace está en tu correo de Nonimo).",
    "p_a_mano": "Abrí {gw} en tu navegador y elegí entrar con tu correo: Nonimo le manda un enlace de acceso al titular de la cuenta.",
    "im_nada_proyecto": "No encontré ninguna lista de nombres en este proyecto. ¿En qué carpeta tenés tus listas de clientes, proyectos o productos?",
    "im_nada_carpeta": "No encontré ninguna lista de nombres en esa carpeta. ¿Hay otra carpeta donde las guardes?",
    "im_encontre": "{donde} encontré {que}. ¿Los agrego a tu Gateway para que se tapen siempre? Se leen en esta computadora y van solo a tu Gateway; yo no los veo.",
    "im_en_uno": "En {f}",
    "im_en_varios": "En {n} archivos ({lista})",
    "im_nombres_1": "{n} nombres de una lista",
    "im_un_nombre": "un nombre",
    "im_nombres_n": "{n} nombres de {l} listas",
    "im_docs_1": "un documento en el que tu Gateway va a buscar nombres (vos elegís en tu panel cuáles quedan)",
    "im_docs_n": "{d} documentos en los que tu Gateway va a buscar nombres (vos elegís en tu panel cuáles quedan)",
    "im_y": " y ",
    "im_lista_fija": "Tu Gateway usa una lista fija de nombres armada con Nonimo, así que acá no se pueden agregar nombres. Escribinos a support@nonimo.ai y los agregamos nosotros.",
    "im_revision": "Tenés {n} nombres esperando tu revisión en el panel de tu Gateway. Guardalos o descartalos ahí primero y después agrego estos.",
    "im_anadidos": "Agregué {n} nombres a tu Gateway: desde ahora se tapan siempre.",
    "im_docs_hallados": "Nombres que tu Gateway encontró en los documentos: {n}. Marcá en tu panel los que quieras conservar.",
    "im_revisar": "Nombres esperando en tu panel: {n}. Marcá los que quieras y guardá. No se tapa nada hasta que guardes.",
    "im_sueltas": "Nombres de una sola palabra (apodos, nombres de pila) que no agregué: {n}. Se taparían en cualquier lugar donde aparezca esa palabra. Si los querés, agregalos en tu panel.",
    "vt_resumen": "Nombres aprendidos por tu Gateway: {n}. De ellos, parecen una palabra común o un término técnico que puede molestar a tus aplicaciones: {s}.",
    "vt_pausar": "Todavía no se puede pausar un nombre. Podés sacarlo ahora y volver a agregarlo más adelante.",
    "vt_en_el_panel": "Los nombres los sacás vos en tu panel: Personalizar › «Términos guardados», donde podés verlos. Te lo abrí.",
    "vt_en_el_panel_enlace": "Los nombres los sacás vos en tu panel: Personalizar › «Términos guardados», donde podés verlos. Abrilo acá: {enlace}",
    "im_viejo": "Tu Gateway todavía no puede dejar los nombres esperando tu revisión, así que no activé ninguno. Pegá la lista en tu panel, en Personalizar, y elegí ahí; o actualizá el Gateway. Te lo abrí.",
    "im_viejo_enlace": "Tu Gateway todavía no puede dejar los nombres esperando tu revisión, así que no activé ninguno. Pegá la lista en tu panel, en Personalizar, y elegí ahí; o actualizá el Gateway. Abrilo acá: {enlace}",
    "ext_tope": "Llegaste al límite de hoy en esta computadora. Probá mañana o agregá a la persona en tu panel.",
    "ext_lleno": "Todos los puestos de tu plan están ocupados. Liberá uno en tu panel o pedime que te muestre quién tiene cada uno."
  },
  "de": {
    "cod_dos": "Sicherheitscode: {codigo}. Wenn die Seite „{pagina}“ geöffnet ist, prüfen Sie, ob dort derselbe Code steht, und klicken Sie auf „{boton}“. Haben Sie die Seite geschlossen, öffnen Sie die Nonimo-E-Mail „{asunto}“ und geben Sie den Code dort ein. Sobald Sie bestätigen, mache ich weiter.",
    "cod_espera": "Ich warte noch auf Ihre Bestätigung des Codes {codigo}: auf der Seite „{pagina}“ (auf „{boton}“ klicken) oder in der Nonimo-E-Mail „{asunto}“.",
    "cod_rechazado": "Sie haben auf der Nonimo-Seite abgelehnt, daher wurde nichts verbunden.",
    "cod_caducado": "Der Code ist abgelaufen, bevor er bestätigt wurde. Es wurde nichts geändert; hier ist ein neuer.",
    "cod_no_comprobado": "Die Bestätigung konnte nicht geprüft werden. Es wurde nichts geändert; hier ist ein neuer Code.",
    "tope_hoy": "Sie haben das heutige Limit auf diesem Computer erreicht. Versuchen Sie es morgen wieder oder erledigen Sie es auf der Seite „{pagina}“.",
    "tope_hora": "Zu viele Versuche in kurzer Zeit. Versuchen Sie es in einer Stunde wieder oder erledigen Sie es auf der Seite „{pagina}“.",
    "c_enlazado": "✓ Mit {gw} verbunden (auf der Nonimo-Seite bestätigt).",
    "c_claves": "✓ Adresse und Zugangsschlüssel Ihres Gateways sind in der .env dieses Projekts gespeichert (von git ausgenommen).",
    "c_app": "✓ Dieses Projekt hat in Ihrem Gateway einen eigenen Zugangsschlüssel, als App {nombre}: Sie sehen sie in Ihrem Dashboard.",
    "c_prov_movida": "✓ Ihr {prov}-Schlüssel ist jetzt in Ihrem Gateway (übernommen aus {variable}).",
    "c_prov_no_movida": "! Ihr {prov}-Schlüssel wurde nicht in Ihr Gateway übernommen ({error}).",
    "c_ya_usa": "✓ Dieses Projekt nutzt bereits {gw}.",
    "c_rotadas": "! Ihr Gateway akzeptiert den Zugangsschlüssel dieses Projekts nicht mehr (die Schlüssel wurden geändert): Ich hole die aktuellen.",
    "c_prov_lista": "✓ Ihr {prov}-Schlüssel ist in Ihrem Gateway.",
    "c_prueba_ok": "✓ Test über das Gateway: {tapados} Angaben beim Senden geschwärzt, {devueltos} in der Antwort wieder eingesetzt.",
    "c_sin_codigo": "In diesem Ordner gibt es noch keinen App-Code, hier ist also nichts zu ändern: Adresse und Zugangsschlüssel Ihres Gateways stehen in der .env bereit.",
    "sk_abierto": "Ich habe Ihr Gateway-Dashboard im Browser geöffnet, Sie sind bereits angemeldet. Fügen Sie Schlüssel niemals in diesen Chat ein.",
    "sk_no_abierto": "Ihr Schlüssel gehört in Ihr Gateway-Dashboard, niemals in diesen Chat.",
    "sk_crear": "Wenn Sie noch keinen Schlüssel haben, öffnen Sie die Seite Ihres KI-Anbieters, erstellen Sie einen neuen Schlüssel und kopieren Sie ihn:",
    "sk_pegar": "Fügen Sie ihn in Schritt 1 unter „Erste Schritte“ in Ihrem Dashboard ein und klicken Sie auf „Schlüssel speichern“.",
    "sk_varios": "Wenn Sie mehr als einen Anbieter einrichten möchten, fügen Sie die anderen gleich dort hinzu.",
    "sk_sigo": "Sobald Sie ihn gespeichert haben, mache ich den Test und erledige den Rest selbst.",
    "sk_espera": "Ich warte noch auf Ihren {prov}-Schlüssel im Dashboard. Sobald Sie ihn speichern, mache ich weiter.",
    "sk_tope": "Nach 30 Minuten ist Ihr {prov}-Schlüssel noch nicht in Ihrem Gateway, daher warte ich nicht länger. Wenn Sie ihn im Dashboard gespeichert haben, sagen Sie mir Bescheid, dann mache ich weiter.",
    "p_abierto": "Ihr Gateway-Dashboard ist in Ihrem Browser geöffnet, Sie sind bereits angemeldet.",
    "p_sin_navegador": "Auf diesem Computer konnte kein Browser geöffnet werden. Öffnen Sie auf einem Computer mit Browser {gw} und wählen Sie die Anmeldung per E-Mail (Nonimo schickt dem Kontoinhaber einen Anmeldelink), oder öffnen Sie Ihr Dashboard über „{pagina}“ (der Link steht in Ihrer Nonimo-E-Mail).",
    "p_a_mano": "Öffnen Sie {gw} in Ihrem Browser und wählen Sie die Anmeldung per E-Mail: Nonimo schickt dem Kontoinhaber einen Anmeldelink.",
    "im_nada_proyecto": "In diesem Projekt habe ich keine Namensliste gefunden. In welchem Ordner liegen Ihre Listen mit Kunden, Projekten oder Produkten?",
    "im_nada_carpeta": "In diesem Ordner habe ich keine Namensliste gefunden. Gibt es einen anderen Ordner, in dem Sie sie ablegen?",
    "im_encontre": "{donde} habe ich {que} gefunden. Soll ich sie Ihrem Gateway hinzufügen, damit sie immer geschwärzt werden? Sie werden auf diesem Computer gelesen und gehen nur an Ihr Gateway; ich sehe sie nie.",
    "im_en_uno": "In {f}",
    "im_en_varios": "In {n} Dateien ({lista})",
    "im_nombres_1": "{n} Namen aus einer Liste",
    "im_un_nombre": "einen Namen",
    "im_nombres_n": "{n} Namen aus {l} Listen",
    "im_docs_1": "ein Dokument, in dem Ihr Gateway nach Namen sucht (welche bleiben, legen Sie im Dashboard fest)",
    "im_docs_n": "{d} Dokumente, in denen Ihr Gateway nach Namen sucht (welche bleiben, legen Sie im Dashboard fest)",
    "im_y": " und ",
    "im_lista_fija": "Ihr Gateway nutzt eine feste, mit Nonimo eingerichtete Namensliste, daher lassen sich hier keine Namen hinzufügen. Schreiben Sie an support@nonimo.ai, dann fügen wir sie für Sie hinzu.",
    "im_revision": "In Ihrem Gateway-Dashboard warten {n} Namen auf Ihre Prüfung. Speichern oder verwerfen Sie sie dort zuerst, dann füge ich diese hinzu.",
    "im_anadidos": "{n} Namen zu Ihrem Gateway hinzugefügt: Ab jetzt werden sie immer geschwärzt.",
    "im_docs_hallados": "Von Ihrem Gateway in den Dokumenten gefundene Namen: {n}. Markieren Sie im Dashboard, welche Sie behalten möchten.",
    "im_revisar": "Namen, die in Ihrem Dashboard warten: {n}. Markieren Sie die gewünschten und speichern Sie. Bis dahin wird nichts geschwärzt.",
    "im_sueltas": "Nicht hinzugefügte Namen aus nur einem Wort (Spitznamen, Vornamen): {n}. Sie würden überall geschwärzt, wo dieses Wort vorkommt. Wenn Sie sie möchten, fügen Sie sie im Dashboard hinzu.",
    "vt_resumen": "Von Ihrem Gateway gelernte Namen: {n}. Davon sehen wie ein allgemeines Wort oder ein Fachbegriff aus, der Ihre Anwendungen stören kann: {s}.",
    "vt_pausar": "Einen Namen pausieren geht noch nicht. Sie können ihn jetzt entfernen und später wieder hinzufügen.",
    "vt_en_el_panel": "Namen entfernen Sie selbst in Ihrem Dashboard: Anpassen › «Gespeicherte Begriffe», wo Sie sie sehen. Ich habe es für Sie geöffnet.",
    "vt_en_el_panel_enlace": "Namen entfernen Sie selbst in Ihrem Dashboard: Anpassen › «Gespeicherte Begriffe», wo Sie sie sehen. Hier öffnen: {enlace}",
    "im_viejo": "Ihr Gateway kann Namen noch nicht zur Prüfung zurückhalten, deshalb habe ich keinen aktiviert. Fügen Sie die Liste in Ihrem Dashboard unter Anpassen ein und wählen Sie dort aus, oder aktualisieren Sie das Gateway. Ich habe es für Sie geöffnet.",
    "im_viejo_enlace": "Ihr Gateway kann Namen noch nicht zur Prüfung zurückhalten, deshalb habe ich keinen aktiviert. Fügen Sie die Liste in Ihrem Dashboard unter Anpassen ein und wählen Sie dort aus, oder aktualisieren Sie das Gateway. Hier öffnen: {enlace}",
    "ext_tope": "Sie haben das heutige Limit auf diesem Computer erreicht. Versuchen Sie es morgen wieder oder fügen Sie die Person im Dashboard hinzu.",
    "ext_lleno": "Alle Plätze Ihres Tarifs sind belegt. Geben Sie im Dashboard einen frei, oder lassen Sie sich von mir zeigen, wer welchen hat."
  },
  "fr": {
    "cod_dos": "Code de sécurité : {codigo}. Si la page « {pagina} » est ouverte, vérifiez qu’elle affiche ce même code et cliquez sur « {boton} ». Si vous l’avez fermée, ouvrez l’e-mail de Nonimo « {asunto} » et saisissez-y le code. Je continue tout seul dès que vous confirmez.",
    "cod_espera": "J’attends toujours votre confirmation du code {codigo} : sur « {pagina} » (cliquez sur « {boton} ») ou dans l’e-mail de Nonimo « {asunto} ».",
    "cod_rechazado": "Vous avez refusé sur la page Nonimo : rien n’a été connecté.",
    "cod_caducado": "Le code a expiré avant d’être confirmé. Rien n’a changé ; en voici un nouveau.",
    "cod_no_comprobado": "Impossible de vérifier la confirmation. Rien n’a changé ; voici un nouveau code.",
    "tope_hoy": "Vous avez atteint la limite du jour sur cet ordinateur. Réessayez demain, ou faites-le sur « {pagina} ».",
    "tope_hora": "Trop de tentatives en peu de temps. Réessayez dans une heure, ou faites-le sur « {pagina} ».",
    "c_enlazado": "✓ Connecté à {gw} (confirmé sur la page Nonimo).",
    "c_claves": "✓ L’adresse et la clé d’accès de votre Gateway sont enregistrées dans le .env de ce projet (exclu de git).",
    "c_app": "✓ Ce projet a sa propre clé d’accès dans votre Gateway, en tant qu’application {nombre} : vous la verrez dans votre tableau de bord.",
    "c_prov_movida": "✓ Votre clé {prov} est maintenant dans votre Gateway (reprise de {variable}).",
    "c_prov_no_movida": "! Votre clé {prov} n’a pas été transférée dans votre Gateway ({error}).",
    "c_ya_usa": "✓ Ce projet utilise déjà {gw}.",
    "c_rotadas": "! Votre Gateway n’accepte plus la clé d’accès de ce projet (les clés ont changé) : je récupère les clés actuelles.",
    "c_prov_lista": "✓ Votre clé {prov} est dans votre Gateway.",
    "c_prueba_ok": "✓ Test via le Gateway : {tapados} données masquées à l’envoi, {devueltos} restituées.",
    "c_sin_codigo": "Ce dossier ne contient pas encore le code d’une application, il n’y a donc rien à y modifier : l’adresse et la clé d’accès de votre Gateway sont prêtes dans le .env.",
    "sk_abierto": "J’ai ouvert votre tableau de bord Nonimo dans votre navigateur, vous êtes déjà connecté. Ne collez jamais de clé dans ce chat.",
    "sk_no_abierto": "Votre clé se colle dans votre tableau de bord Nonimo, jamais dans ce chat.",
    "sk_crear": "Si vous n’avez pas encore de clé, ouvrez la page de votre fournisseur d’IA, créez une nouvelle clé et copiez-la :",
    "sk_pegar": "Collez-la à l’étape 1 de « Démarrer » dans votre tableau de bord et cliquez sur « Enregistrer la clé ».",
    "sk_varios": "Si vous voulez préparer plusieurs fournisseurs, ajoutez les autres au même endroit.",
    "sk_sigo": "Dès que vous l’enregistrez, je fais le test et je termine tout seul.",
    "sk_espera": "J’attends toujours votre clé {prov} dans votre tableau de bord. Dès que vous l’enregistrez, je continue.",
    "sk_tope": "Au bout de 30 minutes, votre clé {prov} n’est toujours pas dans votre Gateway : j’arrête d’attendre. Quand vous l’aurez enregistrée dans votre tableau de bord, dites-le-moi et je continue.",
    "p_abierto": "Le tableau de bord de votre Gateway est ouvert dans votre navigateur, vous êtes déjà connecté.",
    "p_sin_navegador": "Impossible d’ouvrir un navigateur sur cet ordinateur. Sur un ordinateur avec navigateur, ouvrez {gw} et choisissez de vous connecter avec votre e-mail (Nonimo envoie un lien de connexion au titulaire du compte), ou ouvrez votre tableau de bord depuis « {pagina} » (le lien est dans votre e-mail Nonimo).",
    "p_a_mano": "Ouvrez {gw} dans votre navigateur et choisissez de vous connecter avec votre e-mail : Nonimo envoie un lien de connexion au titulaire du compte.",
    "im_nada_proyecto": "Je n’ai trouvé aucune liste de noms dans ce projet. Dans quel dossier se trouvent vos listes de clients, de projets ou de produits ?",
    "im_nada_carpeta": "Je n’ai trouvé aucune liste de noms dans ce dossier. Les rangez-vous dans un autre dossier ?",
    "im_encontre": "{donde}, j’ai trouvé {que}. Je les ajoute à votre Gateway pour qu’ils soient toujours masqués ? Ils sont lus sur cet ordinateur et ne vont qu’à votre Gateway ; je ne les vois jamais.",
    "im_en_uno": "Dans {f}",
    "im_en_varios": "Dans {n} fichiers ({lista})",
    "im_nombres_1": "{n} noms dans une liste",
    "im_un_nombre": "un nom",
    "im_nombres_n": "{n} noms dans {l} listes",
    "im_docs_1": "un document où votre Gateway cherchera des noms (vous choisissez lesquels garder dans votre tableau de bord)",
    "im_docs_n": "{d} documents où votre Gateway cherchera des noms (vous choisissez lesquels garder dans votre tableau de bord)",
    "im_y": " et ",
    "im_lista_fija": "Votre Gateway utilise une liste de noms fixe, mise en place avec Nonimo : on ne peut donc pas en ajouter ici. Écrivez à support@nonimo.ai et nous les ajouterons pour vous.",
    "im_revision": "{n} noms attendent votre validation dans le tableau de bord de votre Gateway. Enregistrez-les ou écartez-les d’abord, puis j’ajouterai ceux-ci.",
    "im_anadidos": "{n} noms ajoutés à votre Gateway : désormais, ils sont toujours masqués.",
    "im_docs_hallados": "Noms trouvés par votre Gateway dans les documents : {n}. Cochez dans votre tableau de bord ceux que vous voulez garder.",
    "im_revisar": "Noms en attente dans votre tableau de bord : {n}. Cochez ceux à garder et enregistrez. Rien n’est masqué avant l’enregistrement.",
    "im_sueltas": "Noms d’un seul mot (surnoms, prénoms) non ajoutés : {n}. Ils seraient masqués partout où ce mot apparaît. Si vous les voulez, ajoutez-les dans votre tableau de bord.",
    "vt_resumen": "Noms appris par votre Gateway : {n}. Parmi eux, ressemblent à un mot courant ou à un terme technique qui peut gêner vos applications : {s}.",
    "vt_pausar": "Mettre un nom en pause n’est pas encore possible. Vous pouvez le retirer maintenant et l’ajouter de nouveau plus tard.",
    "vt_en_el_panel": "C’est vous qui retirez les noms, dans votre tableau de bord : Personnaliser › « Termes enregistrés », où vous pouvez les voir. Je l’ai ouvert pour vous.",
    "vt_en_el_panel_enlace": "C’est vous qui retirez les noms, dans votre tableau de bord : Personnaliser › « Termes enregistrés », où vous pouvez les voir. Ouvrez-le ici : {enlace}",
    "im_viejo": "Votre Gateway ne peut pas encore garder les noms en attente de votre vérification, je n’en ai donc activé aucun. Collez la liste dans votre tableau de bord, dans Personnaliser, et choisissez-y ; ou mettez à jour le Gateway. Je l’ai ouvert pour vous.",
    "im_viejo_enlace": "Votre Gateway ne peut pas encore garder les noms en attente de votre vérification, je n’en ai donc activé aucun. Collez la liste dans votre tableau de bord, dans Personnaliser, et choisissez-y ; ou mettez à jour le Gateway. Ouvrez-le ici : {enlace}",
    "ext_tope": "Vous avez atteint la limite du jour sur cet ordinateur. Réessayez demain, ou ajoutez la personne dans votre tableau de bord.",
    "ext_lleno": "Toutes les places de votre offre sont prises. Libérez-en une dans votre tableau de bord, ou demandez-moi qui les occupe."
  },
  "it": {
    "cod_dos": "Codice di sicurezza: {codigo}. Se hai aperto la pagina «{pagina}», controlla che mostri questo stesso codice e premi «{boton}». Se l’hai chiusa, apri l’email di Nonimo «{asunto}» e inseriscilo lì. Appena confermi, vado avanti da solo.",
    "cod_espera": "Sto ancora aspettando che confermi il codice {codigo}: in «{pagina}» (premi «{boton}») o nell’email di Nonimo «{asunto}».",
    "cod_rechazado": "Hai detto di no nella pagina di Nonimo, quindi non è stato collegato niente.",
    "cod_caducado": "Il codice è scaduto prima della conferma. Non è cambiato niente; eccone uno nuovo.",
    "cod_no_comprobado": "Non è stato possibile verificare la conferma. Non è cambiato niente; ecco un codice nuovo.",
    "tope_hoy": "Hai raggiunto il limite di oggi su questo computer. Riprova domani o fallo nella pagina «{pagina}».",
    "tope_hora": "Troppi tentativi in poco tempo. Riprova tra un’ora o fallo nella pagina «{pagina}».",
    "c_enlazado": "✓ Collegato a {gw} (confermato nella pagina di Nonimo).",
    "c_claves": "✓ L’indirizzo e la chiave di accesso del tuo Gateway sono salvati nel .env di questo progetto (escluso da git).",
    "c_app": "✓ Questo progetto ha una sua chiave di accesso nel tuo Gateway, come app {nombre}: la vedrai nel tuo pannello.",
    "c_prov_movida": "✓ La tua chiave di {prov} ora è nel tuo Gateway (presa da {variable}).",
    "c_prov_no_movida": "! La tua chiave di {prov} non è stata spostata nel tuo Gateway ({error}).",
    "c_ya_usa": "✓ Questo progetto usa già {gw}.",
    "c_rotadas": "! Il tuo Gateway non accetta più la chiave di accesso di questo progetto (le chiavi sono state cambiate): prendo quelle attuali.",
    "c_prov_lista": "✓ La tua chiave di {prov} è nel tuo Gateway.",
    "c_prueba_ok": "✓ Prova attraverso il Gateway: {tapados} dati mascherati in uscita, {devueltos} reinseriti nella risposta.",
    "c_sin_codigo": "Questa cartella non contiene ancora il codice di un’app, quindi non c’è niente da cambiare: l’indirizzo e la chiave di accesso del tuo Gateway sono già pronti nel .env.",
    "sk_abierto": "Ti ho aperto il tuo pannello di Nonimo nel browser: hai già effettuato l’accesso. Non incollare mai chiavi in questa chat.",
    "sk_no_abierto": "La tua chiave va nel tuo pannello di Nonimo, mai in questa chat.",
    "sk_crear": "Se non hai ancora una chiave, apri la pagina del tuo fornitore di IA, crea una chiave nuova e copiala:",
    "sk_pegar": "Incollala al passo 1 di «Per iniziare» nel tuo pannello e premi «Salva la chiave».",
    "sk_varios": "Se vuoi preparare più di un fornitore, aggiungi gli altri nello stesso punto.",
    "sk_sigo": "Appena la salvi, faccio la prova e finisco da solo.",
    "sk_espera": "Sto ancora aspettando la tua chiave di {prov} nel pannello. Appena la salvi, vado avanti.",
    "sk_tope": "Dopo 30 minuti la tua chiave di {prov} non è ancora nel tuo Gateway, quindi ho smesso di aspettare. Quando l’avrai salvata nel pannello, dimmelo e vado avanti.",
    "p_abierto": "Il pannello del tuo Gateway è aperto nel browser e hai già effettuato l’accesso.",
    "p_sin_navegador": "Non è stato possibile aprire un browser su questo computer. Su un computer con browser, apri {gw} e scegli di accedere con la tua email (Nonimo manda un link di accesso al titolare dell’account), oppure apri il pannello da «{pagina}» (il link è nella tua email di Nonimo).",
    "p_a_mano": "Apri {gw} nel browser e scegli di accedere con la tua email: Nonimo manda un link di accesso al titolare dell’account.",
    "im_nada_proyecto": "Non ho trovato nessuna lista di nomi in questo progetto. In quale cartella tieni le liste di clienti, progetti o prodotti?",
    "im_nada_carpeta": "Non ho trovato nessuna lista di nomi in quella cartella. C’è un’altra cartella dove le tieni?",
    "im_encontre": "{donde} ho trovato {que}. Li aggiungo al tuo Gateway così vengono sempre mascherati? Vengono letti su questo computer e vanno solo al tuo Gateway; io non li vedo.",
    "im_en_uno": "In {f}",
    "im_en_varios": "In {n} file ({lista})",
    "im_nombres_1": "{n} nomi da una lista",
    "im_un_nombre": "un nome",
    "im_nombres_n": "{n} nomi da {l} liste",
    "im_docs_1": "un documento in cui il tuo Gateway cercherà dei nomi (scegli tu nel pannello quali tenere)",
    "im_docs_n": "{d} documenti in cui il tuo Gateway cercherà dei nomi (scegli tu nel pannello quali tenere)",
    "im_y": " e ",
    "im_lista_fija": "Il tuo Gateway usa una lista fissa di nomi preparata con Nonimo, quindi qui non si possono aggiungere nomi. Scrivi a support@nonimo.ai e li aggiungiamo noi.",
    "im_revision": "Hai {n} nomi in attesa di revisione nel pannello del tuo Gateway. Prima salvali o scartali lì, poi aggiungo questi.",
    "im_anadidos": "Ho aggiunto {n} nomi al tuo Gateway: d’ora in poi vengono sempre mascherati.",
    "im_docs_hallados": "Nomi trovati dal tuo Gateway nei documenti: {n}. Segna nel pannello quelli da tenere.",
    "im_revisar": "Nomi in attesa nel tuo pannello: {n}. Segna quelli da tenere e salva. Niente viene mascherato finché non salvi.",
    "im_sueltas": "Nomi di una sola parola (soprannomi, nomi di battesimo) non aggiunti: {n}. Verrebbero mascherati ovunque compaia quella parola. Se li vuoi, aggiungili nel pannello.",
    "vt_resumen": "Nomi appresi dal tuo Gateway: {n}. Tra questi, sembrano una parola comune o un termine tecnico che può dare fastidio alle tue applicazioni: {s}.",
    "vt_pausar": "Mettere in pausa un nome non è ancora possibile. Puoi toglierlo ora e aggiungerlo di nuovo più avanti.",
    "vt_en_el_panel": "I nomi li togli tu nel tuo pannello: Personalizza › «Termini salvati», dove puoi vederli. Te l’ho aperto.",
    "vt_en_el_panel_enlace": "I nomi li togli tu nel tuo pannello: Personalizza › «Termini salvati», dove puoi vederli. Aprilo qui: {enlace}",
    "im_viejo": "Il tuo Gateway non può ancora tenere i nomi in attesa della tua revisione, quindi non ne ho attivato nessuno. Incolla l’elenco nel tuo pannello, in Personalizza, e scegli lì; oppure aggiorna il Gateway. Te l’ho aperto.",
    "im_viejo_enlace": "Il tuo Gateway non può ancora tenere i nomi in attesa della tua revisione, quindi non ne ho attivato nessuno. Incolla l’elenco nel tuo pannello, in Personalizza, e scegli lì; oppure aggiorna il Gateway. Aprilo qui: {enlace}",
    "ext_tope": "Hai raggiunto il limite di oggi su questo computer. Riprova domani o aggiungi la persona dal tuo pannello.",
    "ext_lleno": "Tutti i posti del tuo piano sono occupati. Liberane uno nel pannello, o chiedimi di mostrarti chi li ha."
  },
  "pt": {
    "cod_dos": "Código de segurança: {codigo}. Se tem a página «{pagina}» aberta, confirme que mostra este mesmo código e clique em «{boton}». Se a fechou, abra o e-mail do Nonimo «{asunto}» e introduza lá o código. Continuo sozinho assim que confirmar.",
    "cod_espera": "Continuo à espera de que confirme o código {codigo}: em «{pagina}» (clique em «{boton}») ou no e-mail do Nonimo «{asunto}».",
    "cod_rechazado": "Disse que não na página do Nonimo, por isso nada foi ligado.",
    "cod_caducado": "O código expirou antes de ser confirmado. Nada mudou; aqui tem um novo.",
    "cod_no_comprobado": "Não foi possível verificar a confirmação. Nada mudou; aqui tem um código novo.",
    "tope_hoy": "Atingiu o limite de hoje neste computador. Tente amanhã ou faça-o em «{pagina}».",
    "tope_hora": "Demasiadas tentativas em pouco tempo. Tente daqui a uma hora ou faça-o em «{pagina}».",
    "c_enlazado": "✓ Ligado a {gw} (confirmado na página do Nonimo).",
    "c_claves": "✓ O endereço e a chave de acesso do seu Gateway estão guardados no .env deste projeto (fora do git).",
    "c_app": "✓ Este projeto tem a sua própria chave de acesso no seu Gateway, como a aplicação {nombre}: vai vê-la no seu painel.",
    "c_prov_movida": "✓ A sua chave de {prov} já está no seu Gateway (tirada de {variable}).",
    "c_prov_no_movida": "! A sua chave de {prov} não foi passada para o seu Gateway ({error}).",
    "c_ya_usa": "✓ Este projeto já usa {gw}.",
    "c_rotadas": "! O seu Gateway já não aceita a chave de acesso deste projeto (as chaves foram alteradas): vou buscar as atuais.",
    "c_prov_lista": "✓ A sua chave de {prov} está no seu Gateway.",
    "c_prueba_ok": "✓ Teste através do Gateway: {tapados} dados ocultados à saída, {devueltos} devolvidos.",
    "c_sin_codigo": "Esta pasta ainda não tem o código de uma aplicação, por isso não há nada a alterar: o endereço e a chave de acesso do seu Gateway já estão prontos no .env.",
    "sk_abierto": "Abri o seu painel do Nonimo no navegador, já com a sessão iniciada. Nunca cole chaves neste chat.",
    "sk_no_abierto": "A sua chave vai para o seu painel do Nonimo, nunca para este chat.",
    "sk_crear": "Se ainda não tem uma chave, abra a página do seu fornecedor de IA, crie uma chave nova e copie-a:",
    "sk_pegar": "Cole-a no passo 1 de «Primeiros passos» do seu painel e clique em «Guardar chave».",
    "sk_varios": "Se quiser deixar mais do que um fornecedor pronto, adicione os outros aí mesmo.",
    "sk_sigo": "Assim que a guardar, faço o teste e termino sozinho.",
    "sk_espera": "Continuo à espera da sua chave de {prov} no painel. Assim que a guardar, continuo.",
    "sk_tope": "Passaram 30 minutos e a sua chave de {prov} ainda não está no seu Gateway, por isso deixei de esperar. Quando a tiver guardado no painel, diga-me e eu continuo.",
    "p_abierto": "O painel do seu Gateway está aberto no navegador, já com a sessão iniciada.",
    "p_sin_navegador": "Não foi possível abrir um navegador neste computador. Num computador com navegador, abra {gw} e escolha entrar com o seu e-mail (o Nonimo envia uma ligação de acesso ao titular da conta), ou abra o seu painel a partir de «{pagina}» (a ligação está no seu e-mail do Nonimo).",
    "p_a_mano": "Abra {gw} no navegador e escolha entrar com o seu e-mail: o Nonimo envia uma ligação de acesso ao titular da conta.",
    "im_nada_proyecto": "Não encontrei nenhuma lista de nomes neste projeto. Em que pasta tem as suas listas de clientes, projetos ou produtos?",
    "im_nada_carpeta": "Não encontrei nenhuma lista de nomes nessa pasta. Há outra pasta onde as guarde?",
    "im_encontre": "{donde} encontrei {que}. Adiciono-os ao seu Gateway para ficarem sempre ocultados? São lidos neste computador e vão só para o seu Gateway; eu nunca os vejo.",
    "im_en_uno": "Em {f}",
    "im_en_varios": "Em {n} ficheiros ({lista})",
    "im_nombres_1": "{n} nomes de uma lista",
    "im_un_nombre": "um nome",
    "im_nombres_n": "{n} nomes de {l} listas",
    "im_docs_1": "um documento onde o seu Gateway vai procurar nomes (escolhe no painel quais ficam)",
    "im_docs_n": "{d} documentos onde o seu Gateway vai procurar nomes (escolhe no painel quais ficam)",
    "im_y": " e ",
    "im_lista_fija": "O seu Gateway usa uma lista fixa de nomes preparada com o Nonimo, por isso não é possível adicionar nomes aqui. Escreva para support@nonimo.ai e nós adicionamo-los.",
    "im_revision": "Tem {n} nomes à espera da sua revisão no painel do seu Gateway. Guarde-os ou descarte-os lá primeiro e depois adiciono estes.",
    "im_anadidos": "Adicionei {n} nomes ao seu Gateway: a partir de agora ficam sempre ocultados.",
    "im_docs_hallados": "Nomes que o seu Gateway encontrou nos documentos: {n}. Marque no painel os que quer manter.",
    "im_revisar": "Nomes à espera no seu painel: {n}. Marque os que quer manter e guarde. Nada é ocultado até guardar.",
    "im_sueltas": "Nomes de uma só palavra (alcunhas, nomes próprios) que não adicionei: {n}. Seriam ocultados em qualquer sítio onde essa palavra apareça. Se os quiser, adicione-os no seu painel.",
    "vt_resumen": "Nomes aprendidos pelo seu Gateway: {n}. Destes, parecem uma palavra comum ou um termo técnico que pode atrapalhar as suas aplicações: {s}.",
    "vt_pausar": "Ainda não é possível pausar um nome. Pode retirá-lo agora e voltar a adicioná-lo mais tarde.",
    "vt_en_el_panel": "Os nomes retira-os você no seu painel: Personalizar › «Termos guardados», onde os pode ver. Já o abri.",
    "vt_en_el_panel_enlace": "Os nomes retira-os você no seu painel: Personalizar › «Termos guardados», onde os pode ver. Abra-o aqui: {enlace}",
    "im_viejo": "O seu Gateway ainda não consegue deixar os nomes à espera da sua revisão, por isso não ativei nenhum. Cole a lista no seu painel, em Personalizar, e escolha aí; ou atualize o Gateway. Já o abri.",
    "im_viejo_enlace": "O seu Gateway ainda não consegue deixar os nomes à espera da sua revisão, por isso não ativei nenhum. Cole a lista no seu painel, em Personalizar, e escolha aí; ou atualize o Gateway. Abra-o aqui: {enlace}",
    "ext_tope": "Atingiu o limite de hoje neste computador. Tente amanhã ou adicione a pessoa no seu painel.",
    "ext_lleno": "Todos os lugares do seu plano estão ocupados. Liberte um no painel ou peça-me para lhe mostrar quem ocupa cada um."
  },
  "pt-br": {
    "cod_dos": "Código de segurança: {codigo}. Se a página “{pagina}” estiver aberta, confira se ela mostra este mesmo código e clique em “{boton}”. Se você fechou a página, abra o e-mail do Nonimo “{asunto}” e digite o código lá. Eu sigo sozinho assim que você confirmar.",
    "cod_espera": "Ainda estou esperando você confirmar o código {codigo}: em “{pagina}” (clique em “{boton}”) ou no e-mail do Nonimo “{asunto}”.",
    "cod_rechazado": "Você disse não na página do Nonimo, então nada foi conectado.",
    "cod_caducado": "O código expirou antes de ser confirmado. Nada mudou; aqui está um novo.",
    "cod_no_comprobado": "Não foi possível verificar a confirmação. Nada mudou; aqui está um código novo.",
    "tope_hoy": "Você atingiu o limite de hoje neste computador. Tente amanhã ou faça isso em “{pagina}”.",
    "tope_hora": "Muitas tentativas em pouco tempo. Tente de novo daqui a uma hora ou faça isso em “{pagina}”.",
    "c_enlazado": "✓ Conectado a {gw} (confirmado na página do Nonimo).",
    "c_claves": "✓ O endereço e a chave de acesso do seu Gateway estão salvos no .env deste projeto (fora do git).",
    "c_app": "✓ Este projeto tem a própria chave de acesso no seu Gateway, como o aplicativo {nombre}: você vai ver no seu painel.",
    "c_prov_movida": "✓ Sua chave de {prov} já está no seu Gateway (tirada de {variable}).",
    "c_prov_no_movida": "! Sua chave de {prov} não foi passada para o seu Gateway ({error}).",
    "c_ya_usa": "✓ Este projeto já usa {gw}.",
    "c_rotadas": "! Seu Gateway não aceita mais a chave de acesso deste projeto (as chaves foram trocadas): vou buscar as atuais.",
    "c_prov_lista": "✓ Sua chave de {prov} está no seu Gateway.",
    "c_prueba_ok": "✓ Teste pelo Gateway: {tapados} dados ocultados na saída, {devueltos} restaurados na resposta.",
    "c_sin_codigo": "Esta pasta ainda não tem o código de um aplicativo, então não há nada para mudar: o endereço e a chave de acesso do seu Gateway já estão prontos no .env.",
    "sk_abierto": "Abri seu painel do Nonimo no navegador, já com o login feito. Nunca cole chaves neste chat.",
    "sk_no_abierto": "Sua chave vai no seu painel do Nonimo, nunca neste chat.",
    "sk_crear": "Se você ainda não tem uma chave, abra a página do seu provedor de IA, crie uma chave nova e copie:",
    "sk_pegar": "Cole no passo 1 de “Primeiros passos” do seu painel e clique em “Salvar chave”.",
    "sk_varios": "Se quiser deixar mais de um provedor pronto, adicione os outros ali mesmo.",
    "sk_sigo": "Assim que você salvar, eu faço o teste e termino sozinho.",
    "sk_espera": "Ainda estou esperando sua chave de {prov} no painel. Assim que você salvar, eu continuo.",
    "sk_tope": "Já se passaram 30 minutos e sua chave de {prov} ainda não está no seu Gateway, então parei de esperar. Quando tiver salvado no painel, me avise que eu continuo.",
    "p_abierto": "O painel do seu Gateway está aberto no navegador, já com o login feito.",
    "p_sin_navegador": "Não foi possível abrir um navegador neste computador. Em um computador com navegador, abra {gw} e escolha entrar com seu e-mail (o Nonimo envia um link de acesso para o titular da conta), ou abra seu painel pela página “{pagina}” (o link está no seu e-mail do Nonimo).",
    "p_a_mano": "Abra {gw} no navegador e escolha entrar com seu e-mail: o Nonimo envia um link de acesso para o titular da conta.",
    "im_nada_proyecto": "Não encontrei nenhuma lista de nomes neste projeto. Em qual pasta ficam suas listas de clientes, projetos ou produtos?",
    "im_nada_carpeta": "Não encontrei nenhuma lista de nomes nessa pasta. Tem outra pasta onde você guarda essas listas?",
    "im_encontre": "{donde} encontrei {que}. Quer que eu adicione esses nomes ao seu Gateway para que sejam sempre ocultados? Eles são lidos neste computador e vão só para o seu Gateway; eu nunca vejo esses nomes.",
    "im_en_uno": "Em {f}",
    "im_en_varios": "Em {n} arquivos ({lista})",
    "im_nombres_1": "{n} nomes de uma lista",
    "im_un_nombre": "um nome",
    "im_nombres_n": "{n} nomes de {l} listas",
    "im_docs_1": "um documento em que o seu Gateway vai procurar nomes (você escolhe no painel quais ficam)",
    "im_docs_n": "{d} documentos em que o seu Gateway vai procurar nomes (você escolhe no painel quais ficam)",
    "im_y": " e ",
    "im_lista_fija": "Seu Gateway usa uma lista fixa de nomes configurada com o Nonimo, então não dá para adicionar nomes aqui. Escreva para support@nonimo.ai que a gente adiciona para você.",
    "im_revision": "Você tem {n} nomes esperando sua revisão no painel do seu Gateway. Salve ou descarte esses nomes lá primeiro e depois eu adiciono estes.",
    "im_anadidos": "Adicionei {n} nomes ao seu Gateway: a partir de agora eles são sempre ocultados.",
    "im_docs_hallados": "Nomes que seu Gateway encontrou nos documentos: {n}. Marque no painel os que quer manter.",
    "im_revisar": "Nomes esperando no seu painel: {n}. Marque os que quer manter e salve. Nada é ocultado até você salvar.",
    "im_sueltas": "Nomes de uma palavra só (apelidos, primeiros nomes) que não adicionei: {n}. Eles seriam ocultados em qualquer lugar onde essa palavra aparecer. Se quiser, adicione no seu painel.",
    "vt_resumen": "Nomes aprendidos pelo seu Gateway: {n}. Desses, parecem uma palavra comum ou um termo técnico que pode atrapalhar seus aplicativos: {s}.",
    "vt_pausar": "Ainda não é possível pausar um nome. Você pode tirá-lo agora e adicionar de novo mais tarde.",
    "vt_en_el_panel": "Os nomes você mesmo tira no seu painel: Personalizar › “Termos salvos”, onde pode vê-los. Já abri para você.",
    "vt_en_el_panel_enlace": "Os nomes você mesmo tira no seu painel: Personalizar › “Termos salvos”, onde pode vê-los. Abra aqui: {enlace}",
    "im_viejo": "Seu Gateway ainda não consegue deixar os nomes esperando sua revisão, então não ativei nenhum. Cole a lista no seu painel, em Personalizar, e escolha lá; ou atualize o Gateway. Já abri para você.",
    "im_viejo_enlace": "Seu Gateway ainda não consegue deixar os nomes esperando sua revisão, então não ativei nenhum. Cole a lista no seu painel, em Personalizar, e escolha lá; ou atualize o Gateway. Abra aqui: {enlace}",
    "ext_tope": "Você atingiu o limite de hoje neste computador. Tente amanhã ou adicione a pessoa no seu painel.",
    "ext_lleno": "Todas as licenças do seu plano estão ocupadas. Libere uma no painel ou peça para eu mostrar quem está com cada uma."
  }
};
for (const [l, t] of Object.entries(NUEVOS_025)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

// (0.2.5, decisión 5 de Joaquín) Las frases para la persona que quedaban fuera del catálogo (errores, desconectar, equipo, abrir, gasto…).
// Generado desde gen/textos025b.py del informe; {pagina} es el nombre real de «Tu Gateway» del mercado.
const NUEVOS_025B = {
  "en": {
    "err_gateway_unreachable": "Your Gateway is not answering right now. While it is down, your app sends nothing to the AI, so no unmasked data leaves. It usually comes back within minutes: try again shortly. If it lasts, write to support@nonimo.ai.",
    "err_panel_key_rejected": "This computer’s access to your Gateway no longer works (the keys were changed). Ask me to connect again: you only need to confirm once on the Nonimo page.",
    "err_trial_ended": "Your trial has ended. To keep going, add a payment method on the “{pagina}” page.",
    "err_rate_limited_here": "Try again tomorrow, or do it on the “{pagina}” page.",
    "err_internal_error": "Something went wrong on this computer. Nothing was changed. Try again; if it happens again, write to support@nonimo.ai.",
    "err_not_available_yet": "This is not available yet. Use the “{pagina}” page.",
    "err_rate_limited": "Too many tries in a short time. Try again later, or use the “{pagina}” page.",
    "err_sin_estado": "To change this, create your Gateway again on the “{pagina}” page. The current one keeps working until then.",
    "ab_sin_navegador": "No browser could be opened on this computer. Open “{pagina}” from your Nonimo email and do it there.",
    "ab_enviado": "No browser could be opened on this computer, so Nonimo has emailed the link to the account holder.",
    "ab_correo": "Open “{pagina}” from your Nonimo email and do it there.",
    "la_que_gateway": "Which Gateway do I connect? Paste its address here: it is in your Nonimo email and looks like https://….gw.nonimo.ai.",
    "rot_hecho_min": "Done: this project already uses the new access key. The previous one keeps working for {min} more minutes, so you have time to give the new one to any other app that uses it.",
    "rot_hecho": "Done: this project already uses the new access key. Any other app that used the previous one needs the new one.",
    "gasto_aprox": "about {importe} {moneda}",
    "eq_invitados": "Each person got an email with the extension and their own line to connect with (valid for 7 days). You got a summary.",
    "eq_nadie": "Nobody was invited.",
    "eq_despliegue": "Give these two files to whoever manages the office computers. The settings file (.mobileconfig or .reg) holds your office code: share it only with them. A new office code replaces this one; computers already connected keep working.",
    "des_nada": "This app is not connected to Nonimo: there is nothing to undo.",
    "des_sin_cambios": "Nothing has changed: your app keeps working through Nonimo.",
    "des_falta_clave": "To disconnect it, your provider key has to be back in this project first: put it in the .env file as {variables} yourself (never in the chat), then ask me again.",
    "des_sin_copia": "I have no copy of {ficheros} from before Nonimo, so I will put the AI address and key back there myself first.",
    "des_pregunta": "Disconnect Nonimo from this app? I will restore how it was before{ficheros}{claves}, and then remove the Nonimo lines. Your Gateway and your subscription stay as they are.",
    "des_pregunta_claves": ", return your {variables} to the .env",
    "des_hecho": "Done: your app is back to how it was before Nonimo and talks to your AI provider directly again. Your Gateway and your subscription are untouched; to connect again, just ask me.",
    "vn_no_esta": "{variable} is not in this project. Your AI provider key goes in your Gateway dashboard, never in this chat: I will open it for you and tell you where to paste it."
  },
  "es": {
    "err_gateway_unreachable": "Tu Gateway no responde ahora mismo. Mientras está caído, tu aplicación no envía nada a la IA, así que ningún dato sale sin tapar. Suele volver en unos minutos: prueba otra vez dentro de un rato. Si sigue así, escribe a support@nonimo.ai.",
    "err_panel_key_rejected": "El acceso de este equipo a tu Gateway ya no funciona (se cambiaron las claves). Pídeme que lo conecte otra vez: solo tendrás que confirmarlo una vez en la página de Nonimo.",
    "err_trial_ended": "Tu periodo de prueba ha terminado. Para seguir, añade una forma de pago en la página «{pagina}».",
    "err_rate_limited_here": "Prueba mañana o hazlo en la página «{pagina}».",
    "err_internal_error": "Algo ha fallado en este equipo. No se ha cambiado nada. Prueba otra vez; si vuelve a pasar, escribe a support@nonimo.ai.",
    "err_not_available_yet": "Esto aún no está disponible. Usa la página «{pagina}».",
    "err_rate_limited": "Demasiados intentos en poco tiempo. Prueba más tarde o usa la página «{pagina}».",
    "err_sin_estado": "Para cambiar esto, crea tu Gateway de nuevo en la página «{pagina}». El actual sigue funcionando hasta entonces.",
    "ab_sin_navegador": "No se ha podido abrir un navegador en este equipo. Abre «{pagina}» desde tu correo de Nonimo y hazlo allí.",
    "ab_enviado": "No se ha podido abrir un navegador en este equipo, así que Nonimo ha enviado el enlace por correo al titular de la cuenta.",
    "ab_correo": "Abre «{pagina}» desde tu correo de Nonimo y hazlo allí.",
    "la_que_gateway": "¿Qué Gateway conecto? Pega aquí su dirección: está en tu correo de Nonimo y es como https://….gw.nonimo.ai.",
    "rot_hecho_min": "Hecho: este proyecto ya usa la clave de acceso nueva. La anterior sigue funcionando {min} minutos más, así que tienes tiempo de dar la nueva a cualquier otra aplicación que la use.",
    "rot_hecho": "Hecho: este proyecto ya usa la clave de acceso nueva. Cualquier otra aplicación que usara la anterior necesita la nueva.",
    "gasto_aprox": "unos {importe} {moneda}",
    "eq_invitados": "Cada persona ha recibido un correo con la extensión y su propia línea para conectarse (vale 7 días). Tú has recibido un resumen.",
    "eq_nadie": "No se ha invitado a nadie.",
    "eq_despliegue": "Dale estos dos archivos a quien gestiona los equipos de la oficina. El archivo lleva tu código de oficina: compártelo solo con esa persona. Un código de oficina nuevo sustituye a este; los equipos ya conectados siguen funcionando.",
    "des_nada": "Esta aplicación no está conectada a Nonimo: no hay nada que deshacer.",
    "des_sin_cambios": "No ha cambiado nada: tu aplicación sigue funcionando a través de Nonimo.",
    "des_falta_clave": "Para desconectarla, antes tu clave del proveedor tiene que volver a este proyecto: ponla tú en el archivo .env como {variables} (nunca en el chat) y vuelve a pedírmelo.",
    "des_sin_copia": "No tengo copia de {ficheros} de antes de Nonimo, así que primero volveré a poner allí yo mismo la dirección y la clave de la IA.",
    "des_pregunta": "¿Desconecto Nonimo de esta aplicación? Dejaré todo como estaba antes{ficheros}{claves} y después quitaré las líneas de Nonimo. Tu Gateway y tu suscripción se quedan como están.",
    "des_pregunta_claves": ", devolveré tu {variables} al .env",
    "des_hecho": "Hecho: tu aplicación vuelve a estar como antes de Nonimo y habla otra vez directamente con tu proveedor de IA. Tu Gateway y tu suscripción no se han tocado; para conectarla de nuevo, solo pídemelo.",
    "vn_no_esta": "{variable} no está en este proyecto. La clave de tu proveedor de IA va en tu panel de Nonimo, nunca en este chat: te lo abro y te digo dónde pegarla."
  },
  "es-vos": {
    "err_gateway_unreachable": "Tu Gateway no responde en este momento. Mientras está caído, tu aplicación no le manda nada a la IA, así que ningún dato sale sin tapar. Suele volver en unos minutos: probá otra vez en un rato. Si sigue así, escribí a support@nonimo.ai.",
    "err_panel_key_rejected": "El acceso de esta computadora a tu Gateway ya no funciona (se cambiaron las claves). Pedime que lo conecte otra vez: solo vas a tener que confirmarlo una vez en la página de Nonimo.",
    "err_trial_ended": "Tu período de prueba terminó. Para seguir, agregá una forma de pago en la página «{pagina}».",
    "err_rate_limited_here": "Probá mañana o hacelo en la página «{pagina}».",
    "err_internal_error": "Algo falló en esta computadora. No se cambió nada. Probá otra vez; si vuelve a pasar, escribí a support@nonimo.ai.",
    "err_not_available_yet": "Esto todavía no está disponible. Usá la página «{pagina}».",
    "err_rate_limited": "Demasiados intentos en poco tiempo. Probá más tarde o usá la página «{pagina}».",
    "err_sin_estado": "Para cambiar esto, creá tu Gateway de nuevo en la página «{pagina}». El actual sigue funcionando hasta entonces.",
    "ab_sin_navegador": "No se pudo abrir un navegador en esta computadora. Abrí «{pagina}» desde tu correo de Nonimo y hacelo ahí.",
    "ab_enviado": "No se pudo abrir un navegador en esta computadora, así que Nonimo le mandó el enlace por correo al titular de la cuenta.",
    "ab_correo": "Abrí «{pagina}» desde tu correo de Nonimo y hacelo ahí.",
    "la_que_gateway": "¿Qué Gateway conecto? Pegá acá su dirección: está en tu correo de Nonimo y es como https://….gw.nonimo.ai.",
    "rot_hecho_min": "Listo: este proyecto ya usa la clave de acceso nueva. La anterior sigue funcionando {min} minutos más, así que tenés tiempo de darle la nueva a cualquier otra aplicación que la use.",
    "rot_hecho": "Listo: este proyecto ya usa la clave de acceso nueva. Cualquier otra aplicación que usara la anterior necesita la nueva.",
    "gasto_aprox": "unos {importe} {moneda}",
    "eq_invitados": "Cada persona recibió un correo con la extensión y su propia línea para conectarse (vale 7 días). Vos recibiste un resumen.",
    "eq_nadie": "No se invitó a nadie.",
    "eq_despliegue": "Dale estos dos archivos a quien maneja las computadoras de la oficina. El archivo lleva tu código de oficina: compartilo solo con esa persona. Un código de oficina nuevo reemplaza a este; las computadoras ya conectadas siguen funcionando.",
    "des_nada": "Esta aplicación no está conectada a Nonimo: no hay nada que deshacer.",
    "des_sin_cambios": "No cambió nada: tu aplicación sigue funcionando a través de Nonimo.",
    "des_falta_clave": "Para desconectarla, antes tu clave del proveedor tiene que volver a este proyecto: ponela vos en el archivo .env como {variables} (nunca en el chat) y volvé a pedírmelo.",
    "des_sin_copia": "No tengo copia de {ficheros} de antes de Nonimo, así que primero voy a volver a poner ahí yo mismo la dirección y la clave de la IA.",
    "des_pregunta": "¿Desconecto Nonimo de esta aplicación? Voy a dejar todo como estaba antes{ficheros}{claves} y después voy a sacar las líneas de Nonimo. Tu Gateway y tu suscripción quedan como están.",
    "des_pregunta_claves": ", voy a devolver tu {variables} al .env",
    "des_hecho": "Listo: tu aplicación vuelve a estar como antes de Nonimo y habla otra vez directamente con tu proveedor de IA. Tu Gateway y tu suscripción no se tocaron; para conectarla de nuevo, solo pedímelo.",
    "vn_no_esta": "{variable} no está en este proyecto. La clave de tu proveedor de IA va en tu panel de Nonimo, nunca en este chat: te lo abro y te digo dónde pegarla."
  },
  "de": {
    "err_gateway_unreachable": "Ihr Gateway antwortet gerade nicht. Solange es nicht erreichbar ist, sendet Ihre App nichts an die KI, es gehen also keine ungeschwärzten Daten hinaus. Meist ist es in wenigen Minuten wieder da: Versuchen Sie es gleich noch einmal. Wenn es länger dauert, schreiben Sie an support@nonimo.ai.",
    "err_panel_key_rejected": "Der Zugang dieses Computers zu Ihrem Gateway funktioniert nicht mehr (die Schlüssel wurden geändert). Bitten Sie mich, erneut zu verbinden: Sie bestätigen nur einmal auf der Nonimo-Seite.",
    "err_trial_ended": "Ihr Testzeitraum ist abgelaufen. Um weiterzumachen, hinterlegen Sie auf der Seite „{pagina}“ eine Zahlungsmethode.",
    "err_rate_limited_here": "Versuchen Sie es morgen wieder oder erledigen Sie es auf der Seite „{pagina}“.",
    "err_internal_error": "Auf diesem Computer ist etwas schiefgelaufen. Es wurde nichts geändert. Versuchen Sie es noch einmal; wenn es wieder passiert, schreiben Sie an support@nonimo.ai.",
    "err_not_available_yet": "Das ist noch nicht verfügbar. Nutzen Sie die Seite „{pagina}“.",
    "err_rate_limited": "Zu viele Versuche in kurzer Zeit. Versuchen Sie es später noch einmal oder nutzen Sie die Seite „{pagina}“.",
    "err_sin_estado": "Um das zu ändern, erstellen Sie Ihr Gateway auf der Seite „{pagina}“ neu. Das aktuelle funktioniert bis dahin weiter.",
    "ab_sin_navegador": "Auf diesem Computer konnte kein Browser geöffnet werden. Öffnen Sie „{pagina}“ über Ihre Nonimo-E-Mail und erledigen Sie es dort.",
    "ab_enviado": "Auf diesem Computer konnte kein Browser geöffnet werden, daher hat Nonimo den Link per E-Mail an den Kontoinhaber geschickt.",
    "ab_correo": "Öffnen Sie „{pagina}“ über Ihre Nonimo-E-Mail und erledigen Sie es dort.",
    "la_que_gateway": "Welches Gateway soll ich verbinden? Fügen Sie hier seine Adresse ein: Sie steht in Ihrer Nonimo-E-Mail und sieht so aus: https://….gw.nonimo.ai.",
    "rot_hecho_min": "Erledigt: Dieses Projekt nutzt schon den neuen Zugangsschlüssel. Der bisherige funktioniert noch {min} Minuten, Sie haben also Zeit, den neuen in jeder anderen App einzutragen, die ihn nutzt.",
    "rot_hecho": "Erledigt: Dieses Projekt nutzt schon den neuen Zugangsschlüssel. Jede andere App, die den bisherigen genutzt hat, braucht den neuen.",
    "gasto_aprox": "etwa {importe} {moneda}",
    "eq_invitados": "Jede Person hat eine E-Mail mit der Erweiterung und ihrer eigenen Verbindungszeile bekommen (7 Tage gültig). Sie haben eine Zusammenfassung bekommen.",
    "eq_nadie": "Niemand wurde eingeladen.",
    "eq_despliegue": "Geben Sie diese beiden Dateien der Person, die die Bürocomputer verwaltet. Die Konfigurationsdatei (.mobileconfig bzw. .reg) enthält Ihren Bürocode: Geben Sie ihn nur an diese Person weiter. Ein neuer Bürocode ersetzt diesen; bereits verbundene Computer funktionieren weiter.",
    "des_nada": "Diese App ist nicht mit Nonimo verbunden: Es gibt nichts rückgängig zu machen.",
    "des_sin_cambios": "Es hat sich nichts geändert: Ihre App läuft weiter über Nonimo.",
    "des_falta_clave": "Zum Trennen muss Ihr Anbieterschlüssel zuerst wieder in diesem Projekt sein: Tragen Sie ihn selbst als {variables} in die Datei .env ein (nie in den Chat) und fragen Sie mich dann noch einmal.",
    "des_sin_copia": "Ich habe keine Kopie von {ficheros} aus der Zeit vor Nonimo, daher setze ich dort zuerst selbst die KI-Adresse und den Schlüssel wieder ein.",
    "des_pregunta": "Nonimo von dieser App trennen? Ich stelle den Zustand von vorher wieder her{ficheros}{claves} und entferne dann die Nonimo-Zeilen. Ihr Gateway und Ihr Abo bleiben, wie sie sind.",
    "des_pregunta_claves": ", trage {variables} wieder in die .env ein",
    "des_hecho": "Erledigt: Ihre App ist wieder wie vor Nonimo und spricht wieder direkt mit Ihrem KI-Anbieter. Ihr Gateway und Ihr Abo bleiben unverändert; um wieder zu verbinden, sagen Sie es mir einfach.",
    "vn_no_esta": "{variable} ist in diesem Projekt nicht vorhanden. Der Schlüssel Ihres KI-Anbieters gehört in Ihr Gateway-Dashboard, niemals in diesen Chat: Ich öffne es Ihnen und sage Ihnen, wo Sie ihn einfügen."
  },
  "fr": {
    "err_gateway_unreachable": "Votre Gateway ne répond pas pour le moment. Tant qu’il est indisponible, votre application n’envoie rien à l’IA, donc aucune donnée ne sort sans être masquée. Il revient en général en quelques minutes : réessayez d’ici peu. Si cela dure, écrivez à support@nonimo.ai.",
    "err_panel_key_rejected": "L’accès de cet ordinateur à votre Gateway ne fonctionne plus (les clés ont été changées). Demandez-moi de le reconnecter : il vous suffira de confirmer une fois sur la page Nonimo.",
    "err_trial_ended": "Votre période d’essai est terminée. Pour continuer, ajoutez un moyen de paiement sur la page « {pagina} ».",
    "err_rate_limited_here": "Réessayez demain, ou faites-le sur la page « {pagina} ».",
    "err_internal_error": "Un problème est survenu sur cet ordinateur. Rien n’a été modifié. Réessayez ; si cela se reproduit, écrivez à support@nonimo.ai.",
    "err_not_available_yet": "Ce n’est pas encore disponible. Utilisez la page « {pagina} ».",
    "err_rate_limited": "Trop de tentatives en peu de temps. Réessayez plus tard, ou utilisez la page « {pagina} ».",
    "err_sin_estado": "Pour changer cela, créez à nouveau votre Gateway sur la page « {pagina} ». L’actuel continue de fonctionner jusque-là.",
    "ab_sin_navegador": "Impossible d’ouvrir un navigateur sur cet ordinateur. Ouvrez « {pagina} » depuis votre e-mail Nonimo et faites-le là.",
    "ab_enviado": "Impossible d’ouvrir un navigateur sur cet ordinateur, Nonimo a donc envoyé le lien par e-mail au titulaire du compte.",
    "ab_correo": "Ouvrez « {pagina} » depuis votre e-mail Nonimo et faites-le là.",
    "la_que_gateway": "Quel Gateway dois-je connecter ? Collez ici son adresse : elle figure dans votre e-mail Nonimo et ressemble à https://….gw.nonimo.ai.",
    "rot_hecho_min": "C’est fait : ce projet utilise déjà la nouvelle clé d’accès. L’ancienne fonctionne encore {min} minutes, vous avez donc le temps de donner la nouvelle aux autres applications qui l’utilisent.",
    "rot_hecho": "C’est fait : ce projet utilise déjà la nouvelle clé d’accès. Toute autre application qui utilisait l’ancienne a besoin de la nouvelle.",
    "gasto_aprox": "environ {importe} {moneda}",
    "eq_invitados": "Chaque personne a reçu un e-mail avec l’extension et sa propre ligne de connexion (valable 7 jours). Vous avez reçu un récapitulatif.",
    "eq_nadie": "Personne n’a été invité.",
    "eq_despliegue": "Remettez ces deux fichiers à la personne qui gère les ordinateurs du bureau. Le fichier contient votre code de bureau : ne le partagez qu’avec elle. Un nouveau code de bureau remplace celui-ci ; les ordinateurs déjà connectés continuent de fonctionner.",
    "des_nada": "Cette application n’est pas connectée à Nonimo : il n’y a rien à annuler.",
    "des_sin_cambios": "Rien n’a changé : votre application continue de passer par Nonimo.",
    "des_falta_clave": "Pour la déconnecter, la clé de votre fournisseur d’IA doit d’abord revenir dans ce projet : mettez-la vous-même dans le fichier .env sous le nom {variables} (jamais dans le chat), puis redemandez-le-moi.",
    "des_sin_copia": "Je n’ai pas de copie de {ficheros} d’avant Nonimo, je vais donc d’abord y remettre moi-même l’adresse et la clé de l’IA.",
    "des_pregunta": "Déconnecter Nonimo de cette application ? Je vais tout remettre comme avant{ficheros}{claves}, puis retirer les lignes de Nonimo. Votre Gateway et votre abonnement restent tels quels.",
    "des_pregunta_claves": ", replacer votre {variables} dans le .env",
    "des_hecho": "C’est fait : votre application est revenue à son état d’avant Nonimo et parle de nouveau directement à votre fournisseur d’IA. Votre Gateway et votre abonnement ne sont pas touchés ; pour la reconnecter, demandez-le-moi simplement.",
    "vn_no_esta": "{variable} n’est pas dans ce projet. La clé de votre fournisseur d’IA va dans votre tableau de bord, jamais dans ce chat : je vous l’ouvre et je vous dis où la coller."
  },
  "it": {
    "err_gateway_unreachable": "Il tuo Gateway non risponde in questo momento. Finché è fermo, la tua app non invia nulla all’IA, quindi nessun dato esce senza essere mascherato. Di solito torna in pochi minuti: riprova tra poco. Se continua, scrivi a support@nonimo.ai.",
    "err_panel_key_rejected": "L’accesso di questo computer al tuo Gateway non funziona più (le chiavi sono state cambiate). Chiedimi di ricollegarlo: dovrai solo confermare una volta sulla pagina di Nonimo.",
    "err_trial_ended": "Il tuo periodo di prova è terminato. Per continuare, aggiungi un metodo di pagamento nella pagina «{pagina}».",
    "err_rate_limited_here": "Riprova domani o fallo nella pagina «{pagina}».",
    "err_internal_error": "Qualcosa è andato storto su questo computer. Non è stato cambiato nulla. Riprova; se succede di nuovo, scrivi a support@nonimo.ai.",
    "err_not_available_yet": "Non è ancora disponibile. Usa la pagina «{pagina}».",
    "err_rate_limited": "Troppi tentativi in poco tempo. Riprova più tardi o usa la pagina «{pagina}».",
    "err_sin_estado": "Per cambiarlo, crea di nuovo il tuo Gateway nella pagina «{pagina}». Quello attuale continua a funzionare fino ad allora.",
    "ab_sin_navegador": "Non è stato possibile aprire un browser su questo computer. Apri «{pagina}» dalla tua email di Nonimo e fallo lì.",
    "ab_enviado": "Non è stato possibile aprire un browser su questo computer, quindi Nonimo ha mandato il link via email al titolare dell’account.",
    "ab_correo": "Apri «{pagina}» dalla tua email di Nonimo e fallo lì.",
    "la_que_gateway": "Quale Gateway collego? Incolla qui il suo indirizzo: è nella tua email di Nonimo ed è simile a https://….gw.nonimo.ai.",
    "rot_hecho_min": "Fatto: questo progetto usa già la nuova chiave di accesso. Quella precedente funziona ancora per {min} minuti, così hai il tempo di dare la nuova alle altre app che la usano.",
    "rot_hecho": "Fatto: questo progetto usa già la nuova chiave di accesso. Ogni altra app che usava quella precedente ha bisogno della nuova.",
    "gasto_aprox": "circa {importe} {moneda}",
    "eq_invitados": "Ogni persona ha ricevuto un’email con l’estensione e la propria riga per collegarsi (valida 7 giorni). Tu hai ricevuto un riepilogo.",
    "eq_nadie": "Non è stato invitato nessuno.",
    "eq_despliegue": "Dai questi due file a chi gestisce i computer dell’ufficio. Il file contiene il tuo codice ufficio: condividilo solo con quella persona. Un nuovo codice ufficio sostituisce questo; i computer già collegati continuano a funzionare.",
    "des_nada": "Questa app non è collegata a Nonimo: non c’è niente da annullare.",
    "des_sin_cambios": "Non è cambiato nulla: la tua app continua a funzionare tramite Nonimo.",
    "des_falta_clave": "Per scollegarla, prima la chiave del tuo fornitore di IA deve tornare in questo progetto: mettila tu nel file .env come {variables} (mai nella chat), poi chiedimelo di nuovo.",
    "des_sin_copia": "Non ho una copia di {ficheros} di prima di Nonimo, quindi prima ci rimetterò io stesso l’indirizzo e la chiave dell’IA.",
    "des_pregunta": "Scollego Nonimo da questa app? Rimetterò tutto com’era prima{ficheros}{claves} e poi toglierò le righe di Nonimo. Il tuo Gateway e il tuo abbonamento restano come sono.",
    "des_pregunta_claves": ", riporterò la tua {variables} nel .env",
    "des_hecho": "Fatto: la tua app è tornata com’era prima di Nonimo e parla di nuovo direttamente con il tuo fornitore di IA. Il tuo Gateway e il tuo abbonamento non sono stati toccati; per ricollegarla, basta chiedermelo.",
    "vn_no_esta": "{variable} non è in questo progetto. La chiave del tuo fornitore di IA va nel tuo pannello, mai in questa chat: te lo apro e ti dico dove incollarla."
  },
  "pt": {
    "err_gateway_unreachable": "O seu Gateway não está a responder neste momento. Enquanto está em baixo, a sua aplicação não envia nada à IA, por isso nenhum dado sai sem ser ocultado. Costuma voltar em poucos minutos: tente de novo daqui a pouco. Se continuar, escreva para support@nonimo.ai.",
    "err_panel_key_rejected": "O acesso deste computador ao seu Gateway deixou de funcionar (as chaves foram alteradas). Peça-me para ligar de novo: só tem de confirmar uma vez na página do Nonimo.",
    "err_trial_ended": "O seu período de teste terminou. Para continuar, adicione um método de pagamento na página «{pagina}».",
    "err_rate_limited_here": "Tente amanhã ou faça-o na página «{pagina}».",
    "err_internal_error": "Algo correu mal neste computador. Não foi alterado nada. Tente de novo; se voltar a acontecer, escreva para support@nonimo.ai.",
    "err_not_available_yet": "Isto ainda não está disponível. Use a página «{pagina}».",
    "err_rate_limited": "Demasiadas tentativas em pouco tempo. Tente mais tarde ou use a página «{pagina}».",
    "err_sin_estado": "Para mudar isto, crie de novo o seu Gateway na página «{pagina}». O atual continua a funcionar até lá.",
    "ab_sin_navegador": "Não foi possível abrir um navegador neste computador. Abra «{pagina}» a partir do seu e-mail do Nonimo e faça-o lá.",
    "ab_enviado": "Não foi possível abrir um navegador neste computador, por isso o Nonimo enviou a ligação por e-mail ao titular da conta.",
    "ab_correo": "Abra «{pagina}» a partir do seu e-mail do Nonimo e faça-o lá.",
    "la_que_gateway": "Que Gateway devo ligar? Cole aqui o endereço: está no seu e-mail do Nonimo e é parecido com https://….gw.nonimo.ai.",
    "rot_hecho_min": "Feito: este projeto já usa a nova chave de acesso. A anterior continua a funcionar mais {min} minutos, por isso tem tempo de dar a nova a qualquer outra aplicação que a use.",
    "rot_hecho": "Feito: este projeto já usa a nova chave de acesso. Qualquer outra aplicação que usasse a anterior precisa da nova.",
    "gasto_aprox": "cerca de {importe} {moneda}",
    "eq_invitados": "Cada pessoa recebeu um e-mail com a extensão e a sua própria linha para se ligar (válida 7 dias). Recebeu um resumo.",
    "eq_nadie": "Ninguém foi convidado.",
    "eq_despliegue": "Entregue estes dois ficheiros a quem gere os computadores do escritório. O ficheiro tem o seu código de escritório: partilhe-o só com essa pessoa. Um código de escritório novo substitui este; os computadores já ligados continuam a funcionar.",
    "des_nada": "Esta aplicação não está ligada ao Nonimo: não há nada para desfazer.",
    "des_sin_cambios": "Não mudou nada: a sua aplicação continua a funcionar através do Nonimo.",
    "des_falta_clave": "Para a desligar, primeiro a sua chave do fornecedor tem de voltar a este projeto: coloque-a pessoalmente no ficheiro .env como {variables} (nunca no chat) e depois volte a pedir-me.",
    "des_sin_copia": "Não tenho cópia de {ficheros} de antes do Nonimo, por isso primeiro vou lá repor eu mesmo o endereço e a chave da IA.",
    "des_pregunta": "Desligar o Nonimo desta aplicação? Vou repor tudo como estava antes{ficheros}{claves} e depois retirar as linhas do Nonimo. O seu Gateway e a sua subscrição ficam como estão.",
    "des_pregunta_claves": ", devolver a sua {variables} ao .env",
    "des_hecho": "Feito: a sua aplicação voltou a estar como antes do Nonimo e fala de novo diretamente com o seu fornecedor de IA. O seu Gateway e a sua subscrição não foram tocados; para ligar de novo, basta pedir-me.",
    "vn_no_esta": "{variable} não está neste projeto. A chave do seu fornecedor de IA vai para o seu painel, nunca para este chat: eu abro-lho e digo-lhe onde a colar."
  },
  "pt-br": {
    "err_gateway_unreachable": "Seu Gateway não está respondendo agora. Enquanto ele estiver fora do ar, seu aplicativo não envia nada para a IA, então nenhum dado sai sem ser ocultado. Costuma voltar em poucos minutos: tente de novo daqui a pouco. Se continuar, escreva para support@nonimo.ai.",
    "err_panel_key_rejected": "O acesso deste computador ao seu Gateway não funciona mais (as chaves foram trocadas). Peça para eu conectar de novo: você só precisa confirmar uma vez na página do Nonimo.",
    "err_trial_ended": "Seu período de teste terminou. Para continuar, adicione uma forma de pagamento na página “{pagina}”.",
    "err_rate_limited_here": "Tente amanhã ou faça isso na página “{pagina}”.",
    "err_internal_error": "Algo deu errado neste computador. Nada foi alterado. Tente de novo; se acontecer outra vez, escreva para support@nonimo.ai.",
    "err_not_available_yet": "Isso ainda não está disponível. Use a página “{pagina}”.",
    "err_rate_limited": "Tentativas demais em pouco tempo. Tente mais tarde ou use a página “{pagina}”.",
    "err_sin_estado": "Para mudar isso, crie seu Gateway de novo na página “{pagina}”. O atual continua funcionando até lá.",
    "ab_sin_navegador": "Não deu para abrir um navegador neste computador. Abra “{pagina}” pelo seu e-mail do Nonimo e faça isso lá.",
    "ab_enviado": "Não deu para abrir um navegador neste computador, então o Nonimo mandou o link por e-mail para o titular da conta.",
    "ab_correo": "Abra “{pagina}” pelo seu e-mail do Nonimo e faça isso lá.",
    "la_que_gateway": "Qual Gateway eu conecto? Cole aqui o endereço dele: está no seu e-mail do Nonimo e é parecido com https://….gw.nonimo.ai.",
    "rot_hecho_min": "Pronto: este projeto já usa a nova chave de acesso. A anterior continua funcionando por mais {min} minutos, então você tem tempo de passar a nova para qualquer outro aplicativo que use a chave.",
    "rot_hecho": "Pronto: este projeto já usa a nova chave de acesso. Qualquer outro aplicativo que usava a anterior precisa da nova.",
    "gasto_aprox": "cerca de {importe} {moneda}",
    "eq_invitados": "Cada pessoa recebeu um e-mail com a extensão e a própria linha para se conectar (válida por 7 dias). Você recebeu um resumo.",
    "eq_nadie": "Ninguém foi convidado.",
    "eq_despliegue": "Entregue estes dois arquivos para quem cuida dos computadores do escritório. O arquivo tem seu código de escritório: compartilhe só com essa pessoa. Um código de escritório novo substitui este; os computadores já conectados continuam funcionando.",
    "des_nada": "Este aplicativo não está conectado ao Nonimo: não há nada para desfazer.",
    "des_sin_cambios": "Nada mudou: seu aplicativo continua funcionando pelo Nonimo.",
    "des_falta_clave": "Para desconectar, primeiro sua chave do provedor precisa voltar para este projeto: coloque você mesmo no arquivo .env como {variables} (nunca no chat) e depois me peça de novo.",
    "des_sin_copia": "Não tenho cópia de {ficheros} de antes do Nonimo, então primeiro eu mesmo vou colocar de volta lá o endereço e a chave da IA.",
    "des_pregunta": "Desconectar o Nonimo deste aplicativo? Vou deixar tudo como era antes{ficheros}{claves} e depois tirar as linhas do Nonimo. Seu Gateway e sua assinatura continuam como estão.",
    "des_pregunta_claves": ", devolver sua {variables} para o .env",
    "des_hecho": "Pronto: seu aplicativo voltou a ser como antes do Nonimo e fala de novo direto com seu provedor de IA. Seu Gateway e sua assinatura não foram mexidos; para conectar de novo, é só me pedir.",
    "vn_no_esta": "{variable} não está neste projeto. A chave do seu provedor de IA vai no seu painel, nunca neste chat: eu abro o painel para você e digo onde colar."
  }
};
for (const [l, t] of Object.entries(NUEVOS_025B)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

// (0.2.5, revisión independiente) La frase del código sin el asunto literal, la espera sin proveedor, el tope pasado, rotar la clave de la
// aplicación y desconectar con la clave de la aplicación. Generado desde gen/textos025c.py.
const NUEVOS_025C = {
  "en": {
    "sk_espera_gen": "Still waiting for your AI provider key in your dashboard. As soon as you save it, I will carry on.",
    "sk_tope_gen": "After 30 minutes your AI provider key is still not in your Gateway, so I have stopped waiting. Once you have saved it in your dashboard, tell me and I will carry on.",
    "sk_tope_sigue": "Your {prov} key is still not in your Gateway. Save it in your dashboard and tell me when it is done; I will check again then.",
    "sk_tope_sigue_gen": "Your AI provider key is still not in your Gateway. Save it in your dashboard and tell me when it is done; I will check again then.",
    "rotate_app": "Make a NEW access key for the app {nombre} in your Gateway {gw}? It goes to this project’s .env; the current one ({final}) will stop working.",
    "rot_app_hecho_min": "Done: this project already uses its new access key. The previous one keeps working for {min} more minutes, then stops.",
    "rot_app_hecho": "Done: this project already uses its new access key; the previous one no longer works.",
    "des_app_se_anula": "Its own access key in your Gateway ({nombre}) is cancelled too.",
    "des_app_anulada": "Its own access key in your Gateway ({nombre}) has been cancelled.",
    "cod_dos_sin": "Security code: {codigo}. If you have “{pagina}” open, check that it shows this same code and click “{boton}”. If you closed it, open the Nonimo email to connect your AI assistant and type the code there. I will carry on as soon as you confirm.",
    "cod_espera_sin": "Still waiting for you to confirm the code {codigo}: on “{pagina}” (click “{boton}”) or in the Nonimo email to connect your AI assistant."
  },
  "es": {
    "sk_espera_gen": "Sigo esperando la clave de tu proveedor de IA en tu panel. En cuanto la guardes, sigo.",
    "sk_tope_gen": "Han pasado 30 minutos y la clave de tu proveedor de IA aún no está en tu Gateway, así que he dejado de esperar. Cuando la hayas guardado en tu panel, dímelo y sigo.",
    "sk_tope_sigue": "Tu clave de {prov} sigue sin estar en tu Gateway. Guárdala en tu panel y dime cuando esté; entonces lo vuelvo a comprobar.",
    "sk_tope_sigue_gen": "La clave de tu proveedor de IA sigue sin estar en tu Gateway. Guárdala en tu panel y dime cuando esté; entonces lo vuelvo a comprobar.",
    "rotate_app": "¿Crear una clave de acceso NUEVA para la aplicación {nombre} de tu Gateway {gw}? Va al .env de este proyecto; la actual ({final}) dejará de funcionar.",
    "rot_app_hecho_min": "Hecho: este proyecto ya usa su clave de acceso nueva. La anterior sigue funcionando {min} minutos más y después deja de valer.",
    "rot_app_hecho": "Hecho: este proyecto ya usa su clave de acceso nueva; la anterior ya no funciona.",
    "des_app_se_anula": "También se anula su clave de acceso propia en tu Gateway ({nombre}).",
    "des_app_anulada": "Su clave de acceso propia en tu Gateway ({nombre}) ya está anulada.",
    "cod_dos_sin": "Código de seguridad: {codigo}. Si tienes abierta la página «{pagina}», comprueba que muestra este mismo código y haz clic en «{boton}». Si la cerraste, abre el correo de Nonimo para conectar tu asistente de IA y escríbelo allí. Sigo yo solo en cuanto lo confirmes.",
    "cod_espera_sin": "Sigo esperando a que confirmes el código {codigo}: en «{pagina}» (haz clic en «{boton}») o en el correo de Nonimo para conectar tu asistente de IA."
  },
  "es-vos": {
    "sk_espera_gen": "Sigo esperando la clave de tu proveedor de IA en tu panel. Apenas la guardes, sigo.",
    "sk_tope_gen": "Pasaron 30 minutos y la clave de tu proveedor de IA todavía no está en tu Gateway, así que dejé de esperar. Cuando la hayas guardado en tu panel, avisame y sigo.",
    "sk_tope_sigue": "Tu clave de {prov} sigue sin estar en tu Gateway. Guardala en tu panel y avisame cuando esté; ahí lo vuelvo a comprobar.",
    "sk_tope_sigue_gen": "La clave de tu proveedor de IA sigue sin estar en tu Gateway. Guardala en tu panel y avisame cuando esté; ahí lo vuelvo a comprobar.",
    "rotate_app": "¿Crear una clave de acceso NUEVA para la aplicación {nombre} de tu Gateway {gw}? Va al .env de este proyecto; la actual ({final}) va a dejar de funcionar.",
    "rot_app_hecho_min": "Listo: este proyecto ya usa su clave de acceso nueva. La anterior sigue funcionando {min} minutos más y después deja de valer.",
    "rot_app_hecho": "Listo: este proyecto ya usa su clave de acceso nueva; la anterior ya no funciona.",
    "des_app_se_anula": "También se anula su clave de acceso propia en tu Gateway ({nombre}).",
    "des_app_anulada": "Su clave de acceso propia en tu Gateway ({nombre}) ya está anulada.",
    "cod_dos_sin": "Código de seguridad: {codigo}. Si tenés abierta la página «{pagina}», fijate que muestre este mismo código y hacé clic en «{boton}». Si la cerraste, abrí el correo de Nonimo para conectar tu asistente de IA y escribilo ahí. Sigo yo solo apenas lo confirmes.",
    "cod_espera_sin": "Sigo esperando a que confirmes el código {codigo}: en «{pagina}» (hacé clic en «{boton}») o en el correo de Nonimo para conectar tu asistente de IA."
  },
  "de": {
    "sk_espera_gen": "Ich warte noch auf den Schlüssel Ihres KI-Anbieters im Dashboard. Sobald Sie ihn speichern, mache ich weiter.",
    "sk_tope_gen": "Nach 30 Minuten ist der Schlüssel Ihres KI-Anbieters noch nicht in Ihrem Gateway, daher warte ich nicht länger. Wenn Sie ihn im Dashboard gespeichert haben, sagen Sie mir Bescheid, dann mache ich weiter.",
    "sk_tope_sigue": "Ihr {prov}-Schlüssel ist noch nicht in Ihrem Gateway. Speichern Sie ihn im Dashboard und sagen Sie mir Bescheid, dann prüfe ich es erneut.",
    "sk_tope_sigue_gen": "Der Schlüssel Ihres KI-Anbieters ist noch nicht in Ihrem Gateway. Speichern Sie ihn im Dashboard und sagen Sie mir Bescheid, dann prüfe ich es erneut.",
    "rotate_app": "Einen NEUEN Zugangsschlüssel für die App {nombre} in Ihrem Gateway {gw} erstellen? Er kommt in die .env dieses Projekts; der aktuelle ({final}) funktioniert dann nicht mehr.",
    "rot_app_hecho_min": "Erledigt: Dieses Projekt nutzt schon seinen neuen Zugangsschlüssel. Der bisherige funktioniert noch {min} Minuten, danach nicht mehr.",
    "rot_app_hecho": "Erledigt: Dieses Projekt nutzt schon seinen neuen Zugangsschlüssel; der bisherige funktioniert nicht mehr.",
    "des_app_se_anula": "Auch der eigene Zugangsschlüssel dieser App in Ihrem Gateway ({nombre}) wird widerrufen.",
    "des_app_anulada": "Der eigene Zugangsschlüssel dieser App in Ihrem Gateway ({nombre}) wurde widerrufen.",
    "cod_dos_sin": "Sicherheitscode: {codigo}. Wenn die Seite „{pagina}“ geöffnet ist, prüfen Sie, ob dort derselbe Code steht, und klicken Sie auf „{boton}“. Haben Sie die Seite geschlossen, öffnen Sie die Nonimo-E-Mail zum Verbinden Ihres KI-Assistenten und geben Sie den Code dort ein. Sobald Sie bestätigen, mache ich weiter.",
    "cod_espera_sin": "Ich warte noch auf Ihre Bestätigung des Codes {codigo}: auf der Seite „{pagina}“ (auf „{boton}“ klicken) oder in der Nonimo-E-Mail zum Verbinden Ihres KI-Assistenten."
  },
  "fr": {
    "sk_espera_gen": "J’attends toujours la clé de votre fournisseur d’IA dans votre tableau de bord. Dès que vous l’enregistrez, je continue.",
    "sk_tope_gen": "Au bout de 30 minutes, la clé de votre fournisseur d’IA n’est toujours pas dans votre Gateway : j’arrête d’attendre. Quand vous l’aurez enregistrée dans votre tableau de bord, dites-le-moi et je continue.",
    "sk_tope_sigue": "Votre clé {prov} n’est toujours pas dans votre Gateway. Enregistrez-la dans votre tableau de bord et dites-moi quand c’est fait ; je vérifierai alors à nouveau.",
    "sk_tope_sigue_gen": "La clé de votre fournisseur d’IA n’est toujours pas dans votre Gateway. Enregistrez-la dans votre tableau de bord et dites-moi quand c’est fait ; je vérifierai alors à nouveau.",
    "rotate_app": "Créer une NOUVELLE clé d’accès pour l’application {nombre} de votre Gateway {gw} ? Elle va dans le .env de ce projet ; la clé actuelle ({final}) cessera de fonctionner.",
    "rot_app_hecho_min": "C’est fait : ce projet utilise déjà sa nouvelle clé d’accès. L’ancienne fonctionne encore {min} minutes, puis plus du tout.",
    "rot_app_hecho": "C’est fait : ce projet utilise déjà sa nouvelle clé d’accès ; l’ancienne ne fonctionne plus.",
    "des_app_se_anula": "La clé d’accès propre à ce projet ({nombre}) est aussi révoquée.",
    "des_app_anulada": "La clé d’accès propre à ce projet ({nombre}) a été révoquée.",
    "cod_dos_sin": "Code de sécurité : {codigo}. Si la page « {pagina} » est ouverte, vérifiez qu’elle affiche ce même code et cliquez sur « {boton} ». Si vous l’avez fermée, ouvrez l’e-mail de Nonimo pour connecter votre assistant IA et saisissez-y le code. Je continue tout seul dès que vous confirmez.",
    "cod_espera_sin": "J’attends toujours votre confirmation du code {codigo} : sur « {pagina} » (cliquez sur « {boton} ») ou dans l’e-mail de Nonimo pour connecter votre assistant IA."
  },
  "it": {
    "sk_espera_gen": "Sto ancora aspettando la chiave del tuo fornitore di IA nel pannello. Appena la salvi, vado avanti.",
    "sk_tope_gen": "Dopo 30 minuti la chiave del tuo fornitore di IA non è ancora nel tuo Gateway, quindi ho smesso di aspettare. Quando l’avrai salvata nel pannello, dimmelo e vado avanti.",
    "sk_tope_sigue": "La tua chiave di {prov} non è ancora nel tuo Gateway. Salvala nel pannello e dimmelo quando hai fatto; allora ricontrollo.",
    "sk_tope_sigue_gen": "La chiave del tuo fornitore di IA non è ancora nel tuo Gateway. Salvala nel pannello e dimmelo quando hai fatto; allora ricontrollo.",
    "rotate_app": "Creare una NUOVA chiave di accesso per l’app {nombre} del tuo Gateway {gw}? Va nel .env di questo progetto; quella attuale ({final}) smetterà di funzionare.",
    "rot_app_hecho_min": "Fatto: questo progetto usa già la sua nuova chiave di accesso. Quella precedente funziona ancora per {min} minuti, poi smette.",
    "rot_app_hecho": "Fatto: questo progetto usa già la sua nuova chiave di accesso; quella precedente non funziona più.",
    "des_app_se_anula": "Viene revocata anche la chiave di accesso di questo progetto ({nombre}).",
    "des_app_anulada": "La chiave di accesso di questo progetto ({nombre}) è stata revocata.",
    "cod_dos_sin": "Codice di sicurezza: {codigo}. Se hai aperto la pagina «{pagina}», controlla che mostri questo stesso codice e premi «{boton}». Se l’hai chiusa, apri l’email di Nonimo per collegare il tuo assistente di IA e inseriscilo lì. Appena confermi, vado avanti da solo.",
    "cod_espera_sin": "Sto ancora aspettando che confermi il codice {codigo}: in «{pagina}» (premi «{boton}») o nell’email di Nonimo per collegare il tuo assistente di IA."
  },
  "pt": {
    "sk_espera_gen": "Continuo à espera da chave do seu fornecedor de IA no painel. Assim que a guardar, continuo.",
    "sk_tope_gen": "Passaram 30 minutos e a chave do seu fornecedor de IA ainda não está no seu Gateway, por isso deixei de esperar. Quando a tiver guardado no painel, diga-me e eu continuo.",
    "sk_tope_sigue": "A sua chave de {prov} continua a não estar no seu Gateway. Guarde-a no painel e diga-me quando estiver; nessa altura volto a verificar.",
    "sk_tope_sigue_gen": "A chave do seu fornecedor de IA continua a não estar no seu Gateway. Guarde-a no painel e diga-me quando estiver; nessa altura volto a verificar.",
    "rotate_app": "Criar uma chave de acesso NOVA para a aplicação {nombre} do seu Gateway {gw}? Vai para o .env deste projeto; a atual ({final}) vai deixar de funcionar.",
    "rot_app_hecho_min": "Feito: este projeto já usa a sua nova chave de acesso. A anterior continua a funcionar mais {min} minutos e depois deixa de valer.",
    "rot_app_hecho": "Feito: este projeto já usa a sua nova chave de acesso; a anterior já não funciona.",
    "des_app_se_anula": "A chave de acesso própria desta aplicação no seu Gateway ({nombre}) também é anulada.",
    "des_app_anulada": "A chave de acesso própria desta aplicação no seu Gateway ({nombre}) foi anulada.",
    "cod_dos_sin": "Código de segurança: {codigo}. Se tem a página «{pagina}» aberta, confirme que mostra este mesmo código e clique em «{boton}». Se a fechou, abra o e-mail do Nonimo para ligar o seu assistente de IA e introduza lá o código. Continuo sozinho assim que confirmar.",
    "cod_espera_sin": "Continuo à espera de que confirme o código {codigo}: em «{pagina}» (clique em «{boton}») ou no e-mail do Nonimo para ligar o seu assistente de IA."
  },
  "pt-br": {
    "sk_espera_gen": "Ainda estou esperando a chave do seu provedor de IA no painel. Assim que você salvar, eu continuo.",
    "sk_tope_gen": "Já se passaram 30 minutos e a chave do seu provedor de IA ainda não está no seu Gateway, então parei de esperar. Quando tiver salvado no painel, me avise que eu continuo.",
    "sk_tope_sigue": "Sua chave de {prov} ainda não está no seu Gateway. Salve no painel e me avise quando estiver lá; aí eu confiro de novo.",
    "sk_tope_sigue_gen": "A chave do seu provedor de IA ainda não está no seu Gateway. Salve no painel e me avise quando estiver lá; aí eu confiro de novo.",
    "rotate_app": "Criar uma chave de acesso NOVA para o aplicativo {nombre} do seu Gateway {gw}? Ela vai para o .env deste projeto; a atual ({final}) vai parar de funcionar.",
    "rot_app_hecho_min": "Pronto: este projeto já usa sua nova chave de acesso. A anterior continua funcionando por mais {min} minutos e depois para.",
    "rot_app_hecho": "Pronto: este projeto já usa sua nova chave de acesso; a anterior não funciona mais.",
    "des_app_se_anula": "A chave de acesso própria dele no seu Gateway ({nombre}) também é cancelada.",
    "des_app_anulada": "A chave de acesso própria dele no seu Gateway ({nombre}) foi cancelada.",
    "cod_dos_sin": "Código de segurança: {codigo}. Se a página “{pagina}” estiver aberta, confira se ela mostra este mesmo código e clique em “{boton}”. Se você fechou a página, abra o e-mail do Nonimo para conectar seu assistente de IA e digite o código lá. Eu sigo sozinho assim que você confirmar.",
    "cod_espera_sin": "Ainda estou esperando você confirmar o código {codigo}: em “{pagina}” (clique em “{boton}”) ou no e-mail do Nonimo para conectar seu assistente de IA."
  }
};
for (const [l, t] of Object.entries(NUEVOS_025C)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

// (0.2.5, segunda revisión) Rotar la clave de la aplicación al reconectar (dicho antes y después, con la hora) y el proveedor que el Gateway
// aún no tiene. Generado desde gen/textos025d.py.
const NUEVOS_025D = {
  "en": {
    "install_keys_rota": "This folder already has its app {nombre} in your Gateway: it gets a new key, and the previous one stops working shortly after (I will tell you the exact time). If a server or a deployment uses it, you will have to update it there.",
    "rot_reconexion": "This project now has a new access key. The previous one stops working at {hora}: if a server or a deployment uses it, update it there with the new one from this project’s .env.",
    "rot_reconexion_ya": "This project now has a new access key, and the previous one no longer works: if a server or a deployment uses it, update it there with the new one from this project’s .env.",
    "c_prov_no_servido": "Your Gateway does not have {prov} yet, so that key cannot go in. Add {prov} on the “{pagina}” page (AI providers), or ask me to add it: you confirm it once from the email Nonimo sends you. Your other providers keep working. Then I will carry on."
  },
  "es": {
    "install_keys_rota": "Esta carpeta ya tiene su aplicación {nombre} en tu Gateway: recibe una clave nueva y la anterior deja de valer poco después (te diré la hora exacta). Si la usa un servidor o un despliegue, tendrás que actualizarla allí.",
    "rot_reconexion": "Este proyecto ya tiene una clave de acceso nueva. La anterior deja de valer a las {hora}: si la usa un servidor o un despliegue, actualízala allí con la nueva del .env de este proyecto.",
    "rot_reconexion_ya": "Este proyecto ya tiene una clave de acceso nueva y la anterior ya no vale: si la usa un servidor o un despliegue, actualízala allí con la nueva del .env de este proyecto.",
    "c_prov_no_servido": "Tu Gateway aún no tiene {prov}, así que esa clave no puede entrar. Añade {prov} en la página «{pagina}» (proveedores de IA) o pídeme que lo añada yo: lo confirmas una vez desde el correo que te manda Nonimo. Tus otros proveedores siguen funcionando. Después sigo yo."
  },
  "es-vos": {
    "install_keys_rota": "Esta carpeta ya tiene su aplicación {nombre} en tu Gateway: recibe una clave nueva y la anterior deja de valer poco después (te voy a decir la hora exacta). Si la usa un servidor o un despliegue, vas a tener que actualizarla ahí.",
    "rot_reconexion": "Este proyecto ya tiene una clave de acceso nueva. La anterior deja de valer a las {hora}: si la usa un servidor o un despliegue, actualizala ahí con la nueva del .env de este proyecto.",
    "rot_reconexion_ya": "Este proyecto ya tiene una clave de acceso nueva y la anterior ya no vale: si la usa un servidor o un despliegue, actualizala ahí con la nueva del .env de este proyecto.",
    "c_prov_no_servido": "Tu Gateway todavía no tiene {prov}, así que esa clave no puede entrar. Agregá {prov} en la página «{pagina}» (proveedores de IA) o pedime que lo agregue yo: lo confirmás una vez desde el correo que te manda Nonimo. Tus otros proveedores siguen funcionando. Después sigo yo."
  },
  "de": {
    "install_keys_rota": "Dieser Ordner hat in Ihrem Gateway schon seine App {nombre}: Sie bekommt einen neuen Schlüssel, und der bisherige funktioniert kurz danach nicht mehr (ich sage Ihnen die genaue Uhrzeit). Wenn ein Server oder ein Deployment ihn nutzt, müssen Sie ihn dort aktualisieren.",
    "rot_reconexion": "Dieses Projekt hat jetzt einen neuen Zugangsschlüssel. Der bisherige funktioniert ab {hora} Uhr nicht mehr: Wenn ein Server oder ein Deployment ihn nutzt, ersetzen Sie ihn dort durch den neuen aus der .env dieses Projekts.",
    "rot_reconexion_ya": "Dieses Projekt hat jetzt einen neuen Zugangsschlüssel, und der bisherige funktioniert nicht mehr: Wenn ein Server oder ein Deployment ihn nutzt, ersetzen Sie ihn dort durch den neuen aus der .env dieses Projekts.",
    "c_prov_no_servido": "Ihr Gateway hat {prov} noch nicht, daher kann dieser Schlüssel nicht hinein. Fügen Sie {prov} auf der Seite „{pagina}“ hinzu (KI-Anbieter) oder bitten Sie mich darum: Sie bestätigen es einmal über die E-Mail, die Nonimo Ihnen schickt. Ihre anderen Anbieter funktionieren weiter. Danach mache ich weiter."
  },
  "fr": {
    "install_keys_rota": "Ce dossier a déjà son application {nombre} dans votre Gateway : elle reçoit une nouvelle clé, et l’ancienne cesse de fonctionner peu après (je vous donnerai l’heure exacte). Si un serveur ou un déploiement l’utilise, il faudra la mettre à jour là-bas.",
    "rot_reconexion": "Ce projet a maintenant une nouvelle clé d’accès. L’ancienne cesse de fonctionner à {hora} : si un serveur ou un déploiement l’utilise, remplacez-la là-bas par la nouvelle, qui est dans le .env de ce projet.",
    "rot_reconexion_ya": "Ce projet a maintenant une nouvelle clé d’accès, et l’ancienne ne fonctionne plus : si un serveur ou un déploiement l’utilise, remplacez-la là-bas par la nouvelle, qui est dans le .env de ce projet.",
    "c_prov_no_servido": "Votre Gateway n’a pas encore {prov} : je ne peux donc pas y enregistrer cette clé. Ajoutez {prov} sur la page « {pagina} » (fournisseurs d’IA), ou demandez-moi de l’ajouter : vous le confirmez une fois depuis l’e-mail que Nonimo vous envoie. Vos autres fournisseurs continuent de fonctionner. Ensuite, je continue."
  },
  "it": {
    "install_keys_rota": "Questa cartella ha già la sua app {nombre} nel tuo Gateway: riceve una nuova chiave e quella precedente smette di funzionare poco dopo (ti dirò l’ora esatta). Se la usa un server o un deploy, dovrai aggiornarla lì.",
    "rot_reconexion": "Questo progetto ha ora una nuova chiave di accesso. Quella precedente smette di funzionare alle {hora}: se la usa un server o un deploy, aggiornala lì con quella nuova del .env di questo progetto.",
    "rot_reconexion_ya": "Questo progetto ha ora una nuova chiave di accesso e quella precedente non funziona più: se la usa un server o un deploy, aggiornala lì con quella nuova del .env di questo progetto.",
    "c_prov_no_servido": "Il tuo Gateway non ha ancora {prov}, quindi non posso salvarci questa chiave. Aggiungi {prov} nella pagina «{pagina}» (fornitori di IA) o chiedimi di aggiungerlo: lo confermi una volta dall’email che ti manda Nonimo. Gli altri fornitori continuano a funzionare. Poi vado avanti io."
  },
  "pt": {
    "install_keys_rota": "Esta pasta já tem a sua aplicação {nombre} no seu Gateway: recebe uma chave nova e a anterior deixa de funcionar pouco depois (digo-lhe a hora exata). Se um servidor ou uma implementação a usar, terá de a atualizar lá.",
    "rot_reconexion": "Este projeto já tem uma chave de acesso nova. A anterior deixa de funcionar às {hora}: se um servidor ou uma implementação a usar, atualize-a lá com a nova do .env deste projeto.",
    "rot_reconexion_ya": "Este projeto já tem uma chave de acesso nova e a anterior já não funciona: se um servidor ou uma implementação a usar, atualize-a lá com a nova do .env deste projeto.",
    "c_prov_no_servido": "O seu Gateway ainda não tem {prov}, por isso essa chave não pode entrar. Adicione {prov} na página «{pagina}» (fornecedores de IA) ou peça-me para o adicionar: confirma uma vez a partir do e-mail que o Nonimo lhe envia. Os seus outros fornecedores continuam a funcionar. Depois continuo eu."
  },
  "pt-br": {
    "install_keys_rota": "Esta pasta já tem o aplicativo {nombre} no seu Gateway: ele recebe uma chave nova e a anterior para de funcionar pouco depois (eu te digo o horário exato). Se um servidor ou um deploy usa essa chave, você vai precisar atualizar lá.",
    "rot_reconexion": "Este projeto agora tem uma chave de acesso nova. A anterior para de funcionar às {hora}: se um servidor ou um deploy usa essa chave, atualize lá com a nova do .env deste projeto.",
    "rot_reconexion_ya": "Este projeto agora tem uma chave de acesso nova e a anterior não funciona mais: se um servidor ou um deploy usa essa chave, atualize lá com a nova do .env deste projeto.",
    "c_prov_no_servido": "Seu Gateway ainda não tem {prov}, então essa chave não pode entrar. Adicione {prov} na página “{pagina}” (provedores de IA) ou peça para eu adicionar: você confirma uma vez pelo e-mail que o Nonimo envia. Seus outros provedores continuam funcionando. Depois eu sigo."
  }
};
for (const [l, t] of Object.entries(NUEVOS_025D)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

/** (0.2.5, Antigravity) A Gateway older than 0.1.13 only saves its MAIN provider's key in step 1 (panel 0.1.12 `formularioDeClave(pr.id)`, several
 *  outputs → no box at all): for any other provider, update first or use «Use another provider» (`inicio.otro_proveedor`, it opens the providers). */
const NUEVOS_025E = {
  "en": {
    "sk_pegar_elige": "In step 1 of “Get started” in your dashboard, choose “{opcion}” under “AI provider”, paste the key there and click “Save key”.",
    "sk_pegar_viejo": "Your Gateway is not up to date yet: step 1 of “Get started” only saves the key of its main provider. First click “{actualizar}” on the “{pagina}” page (the link is in your Nonimo email), then ask me to carry on. If you cannot update it now, click “Use another provider” in “Get started” in your dashboard: it takes you to your providers. Paste the key in the {prov} box there and click “Save key”."
  },
  "es": {
    "sk_pegar_elige": "En el paso 1 de «Primeros pasos» de tu panel, elige «{opcion}» en «Proveedor de IA», pega ahí la clave y haz clic en «Guardar clave».",
    "sk_pegar_viejo": "Tu Gateway aún no está actualizado: el paso 1 de «Primeros pasos» solo guarda la clave de su proveedor principal. Primero haz clic en «{actualizar}» en la página «{pagina}» (el enlace está en tu correo de Nonimo) y después pídeme que siga. Si ahora no puedes actualizarlo, haz clic en «Usar otro proveedor» en «Primeros pasos» de tu panel: te lleva a tus proveedores. Pega allí la clave en el apartado de {prov} y haz clic en «Guardar clave»."
  },
  "es-vos": {
    "sk_pegar_elige": "En el paso 1 de «Primeros pasos» de tu panel, elegí «{opcion}» en «Proveedor de IA», pegá ahí la clave y hacé clic en «Guardar clave».",
    "sk_pegar_viejo": "Tu Gateway todavía no está actualizado: el paso 1 de «Primeros pasos» solo guarda la clave de su proveedor principal. Primero hacé clic en «{actualizar}» en la página «{pagina}» (el enlace está en tu correo de Nonimo) y después pedime que siga. Si ahora no podés actualizarlo, hacé clic en «Usar otro proveedor» en «Primeros pasos» de tu panel: te lleva a tus proveedores. Pegá ahí la clave en el apartado de {prov} y hacé clic en «Guardar clave»."
  },
  "de": {
    "sk_pegar_elige": "Wählen Sie in Ihrem Dashboard in Schritt 1 unter „Erste Schritte“ bei „KI-Anbieter“ die Option „{opcion}“, fügen Sie dort den Schlüssel ein und klicken Sie auf „Schlüssel speichern“.",
    "sk_pegar_viejo": "Ihr Gateway ist noch nicht auf dem neuesten Stand: Schritt 1 unter „Erste Schritte“ speichert nur den Schlüssel seines Hauptanbieters. Klicken Sie zuerst auf der Seite „{pagina}“ auf „{actualizar}“ (der Link steht in Ihrer Nonimo-E-Mail) und bitten Sie mich dann weiterzumachen. Wenn Sie es jetzt nicht aktualisieren können, klicken Sie in Ihrem Dashboard unter „Erste Schritte“ auf „Anderen Anbieter nutzen“: Dort sehen Sie Ihre Anbieter. Fügen Sie den Schlüssel im Feld für {prov} ein und klicken Sie auf „Schlüssel speichern“."
  },
  "fr": {
    "sk_pegar_elige": "À l’étape 1 de « Démarrer » dans votre tableau de bord, choisissez « {opcion} » dans « Fournisseur d’IA », collez-y la clé et cliquez sur « Enregistrer la clé ».",
    "sk_pegar_viejo": "Votre Gateway n’est pas encore à jour : l’étape 1 de « Démarrer » n’enregistre que la clé de son fournisseur principal. Cliquez d’abord sur « {actualizar} » sur la page « {pagina} » (le lien est dans votre e-mail Nonimo), puis demandez-moi de continuer. Si vous ne pouvez pas le mettre à jour maintenant, cliquez sur « Utiliser un autre fournisseur » dans « Démarrer » de votre tableau de bord : vous arrivez à vos fournisseurs. Collez-y la clé dans le champ de {prov} et cliquez sur « Enregistrer la clé »."
  },
  "it": {
    "sk_pegar_elige": "Al passo 1 di «Per iniziare» nel tuo pannello, scegli «{opcion}» in «Fornitore di IA», incolla lì la chiave e premi «Salva la chiave».",
    "sk_pegar_viejo": "Il tuo Gateway non è ancora aggiornato: il passo 1 di «Per iniziare» salva solo la chiave del suo fornitore principale. Prima premi «{actualizar}» nella pagina «{pagina}» (il link è nella tua email di Nonimo), poi chiedimi di andare avanti. Se ora non puoi aggiornarlo, premi «Usa un altro fornitore» in «Per iniziare» nel tuo pannello: ti porta ai tuoi fornitori. Lì incolla la chiave nel campo di {prov} e premi «Salva la chiave»."
  },
  "pt": {
    "sk_pegar_elige": "No passo 1 de «Primeiros passos» do seu painel, escolha «{opcion}» em «Fornecedor de IA», cole aí a chave e clique em «Guardar chave».",
    "sk_pegar_viejo": "O seu Gateway ainda não está atualizado: o passo 1 de «Primeiros passos» só guarda a chave do seu fornecedor principal. Primeiro clique em «{actualizar}» na página «{pagina}» (a ligação está no seu e-mail do Nonimo) e depois peça-me para continuar. Se não o puder atualizar agora, clique em «Usar outro fornecedor» em «Primeiros passos» do seu painel: leva-o aos seus fornecedores. Cole aí a chave no campo de {prov} e clique em «Guardar chave»."
  },
  "pt-br": {
    "sk_pegar_elige": "No passo 1 de “Primeiros passos” do seu painel, escolha “{opcion}” em “Provedor de IA”, cole ali a chave e clique em “Salvar chave”.",
    "sk_pegar_viejo": "Seu Gateway ainda não está atualizado: o passo 1 de “Primeiros passos” só salva a chave do provedor principal dele. Primeiro clique em “{actualizar}” na página “{pagina}” (o link está no seu e-mail do Nonimo) e depois me peça para continuar. Se não der para atualizar agora, clique em “Usar outro provedor” em “Primeiros passos” do seu painel: ele leva você aos seus provedores. Cole ali a chave no campo de {prov} e clique em “Salvar chave”."
  }
};
for (const [l, t] of Object.entries(NUEVOS_025E)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

/** (0.2.5, Antigravity 2) What the 6-letter code authorises when it is not «connect», and the provider change confirmed only by the email link. */
const NUEVOS_025F = {
  "en": {
    "cod_op_poner_clave": "This code confirms sending your AI provider key to your Gateway.",
    "cod_op_cambiar_clave": "This code confirms replacing your AI provider key in your Gateway.",
    "cod_op_rotar_claves": "This code confirms replacing your Gateway’s main access key with a new one.",
    "cod_op_otro_proyecto": "This code confirms a new access key for another app.",
    "cod_op_dar_acceso": "This code confirms giving other people access to your Gateway.",
    "cod_op_quitar_clave": "This code confirms removing your AI provider key from your Gateway (the provider itself stays).",
    "cod_op_rotar_app": "This code confirms replacing the access key of one of your apps with a new one.",
    "cod_op_anular_app": "This code confirms revoking the access key of one of your apps: that app will no longer be able to use your Gateway.",
    "cod_op_quitar_persona": "This code confirms removing a person’s access to your Gateway.",
    "c_prov_minutos": "The link is valid for 60 minutes. Once it is opened, your Gateway takes a few minutes to switch over."
  },
  "es": {
    "cod_op_poner_clave": "Este código confirma que se envíe la clave de tu proveedor de IA a tu Gateway.",
    "cod_op_cambiar_clave": "Este código confirma que se sustituya la clave de tu proveedor de IA en tu Gateway.",
    "cod_op_rotar_claves": "Este código confirma que se sustituya la clave de acceso principal de tu Gateway por una nueva.",
    "cod_op_otro_proyecto": "Este código confirma una clave de acceso nueva para otra aplicación.",
    "cod_op_dar_acceso": "Este código confirma que otras personas tengan acceso a tu Gateway.",
    "cod_op_quitar_clave": "Este código confirma que se quite la clave de tu proveedor de IA de tu Gateway (el proveedor se queda).",
    "cod_op_rotar_app": "Este código confirma que se sustituya por una nueva la clave de acceso de una de tus aplicaciones.",
    "cod_op_anular_app": "Este código confirma que se anule la clave de acceso de una de tus aplicaciones: esa aplicación ya no podrá usar tu Gateway.",
    "cod_op_quitar_persona": "Este código confirma que una persona deje de tener acceso a tu Gateway.",
    "c_prov_minutos": "El enlace vale 60 minutos. Cuando se abra, tu Gateway tarda unos minutos en aplicar el cambio."
  },
  "es-vos": {
    "cod_op_poner_clave": "Este código confirma que se envíe la clave de tu proveedor de IA a tu Gateway.",
    "cod_op_cambiar_clave": "Este código confirma que se reemplace la clave de tu proveedor de IA en tu Gateway.",
    "cod_op_rotar_claves": "Este código confirma que se reemplace la clave de acceso principal de tu Gateway por una nueva.",
    "cod_op_otro_proyecto": "Este código confirma una clave de acceso nueva para otra aplicación.",
    "cod_op_dar_acceso": "Este código confirma que otras personas tengan acceso a tu Gateway.",
    "cod_op_quitar_clave": "Este código confirma que se saque la clave de tu proveedor de IA de tu Gateway (el proveedor sigue).",
    "cod_op_rotar_app": "Este código confirma que se reemplace por una nueva la clave de acceso de una de tus aplicaciones.",
    "cod_op_anular_app": "Este código confirma que se anule la clave de acceso de una de tus aplicaciones: esa aplicación ya no va a poder usar tu Gateway.",
    "cod_op_quitar_persona": "Este código confirma que una persona deje de tener acceso a tu Gateway.",
    "c_prov_minutos": "El enlace vale 60 minutos. Cuando se abra, tu Gateway tarda unos minutos en aplicar el cambio."
  },
  "de": {
    "cod_op_poner_clave": "Dieser Code bestätigt, dass der Schlüssel Ihres KI-Anbieters an Ihr Gateway gesendet wird.",
    "cod_op_cambiar_clave": "Dieser Code bestätigt, dass der Schlüssel Ihres KI-Anbieters in Ihrem Gateway ersetzt wird.",
    "cod_op_rotar_claves": "Dieser Code bestätigt, dass der Hauptzugangsschlüssel Ihres Gateways durch einen neuen ersetzt wird.",
    "cod_op_otro_proyecto": "Dieser Code bestätigt einen neuen Zugangsschlüssel für eine weitere App.",
    "cod_op_dar_acceso": "Dieser Code bestätigt, dass weitere Personen Zugang zu Ihrem Gateway erhalten.",
    "cod_op_quitar_clave": "Dieser Code bestätigt, dass der Schlüssel Ihres KI-Anbieters aus Ihrem Gateway entfernt wird (der Anbieter selbst bleibt).",
    "cod_op_rotar_app": "Dieser Code bestätigt, dass der Zugangsschlüssel einer Ihrer Apps durch einen neuen ersetzt wird.",
    "cod_op_anular_app": "Dieser Code bestätigt, dass der Zugangsschlüssel einer Ihrer Apps widerrufen wird: Diese App kann Ihr Gateway danach nicht mehr nutzen.",
    "cod_op_quitar_persona": "Dieser Code bestätigt, dass einer Person der Zugang zu Ihrem Gateway entzogen wird.",
    "c_prov_minutos": "Der Link ist 60 Minuten gültig. Sobald er geöffnet wurde, braucht Ihr Gateway einige Minuten für die Umstellung."
  },
  "fr": {
    "cod_op_poner_clave": "Ce code confirme l’envoi de la clé de votre fournisseur d’IA à votre Gateway.",
    "cod_op_cambiar_clave": "Ce code confirme le remplacement de la clé de votre fournisseur d’IA dans votre Gateway.",
    "cod_op_rotar_claves": "Ce code confirme le remplacement de la clé d’accès principale de votre Gateway par une nouvelle.",
    "cod_op_otro_proyecto": "Ce code confirme une nouvelle clé d’accès pour une autre application.",
    "cod_op_dar_acceso": "Ce code confirme l’accès d’autres personnes à votre Gateway.",
    "cod_op_quitar_clave": "Ce code confirme le retrait de la clé de votre fournisseur d’IA de votre Gateway (le fournisseur lui-même reste).",
    "cod_op_rotar_app": "Ce code confirme le remplacement de la clé d’accès de l’une de vos applications par une nouvelle.",
    "cod_op_anular_app": "Ce code confirme la révocation de la clé d’accès de l’une de vos applications : cette application ne pourra plus utiliser votre Gateway.",
    "cod_op_quitar_persona": "Ce code confirme le retrait de l’accès d’une personne à votre Gateway.",
    "c_prov_minutos": "Le lien est valable 60 minutes. Une fois ouvert, votre Gateway met quelques minutes à appliquer le changement."
  },
  "it": {
    "cod_op_poner_clave": "Questo codice conferma l’invio della chiave del tuo fornitore di IA al tuo Gateway.",
    "cod_op_cambiar_clave": "Questo codice conferma la sostituzione della chiave del tuo fornitore di IA nel tuo Gateway.",
    "cod_op_rotar_claves": "Questo codice conferma la sostituzione della chiave di accesso principale del tuo Gateway con una nuova.",
    "cod_op_otro_proyecto": "Questo codice conferma una nuova chiave di accesso per un’altra app.",
    "cod_op_dar_acceso": "Questo codice conferma l’accesso di altre persone al tuo Gateway.",
    "cod_op_quitar_clave": "Questo codice conferma la rimozione della chiave del tuo fornitore di IA dal tuo Gateway (il fornitore resta).",
    "cod_op_rotar_app": "Questo codice conferma la sostituzione della chiave di accesso di una delle tue app con una nuova.",
    "cod_op_anular_app": "Questo codice conferma la revoca della chiave di accesso di una delle tue app: quell’app non potrà più usare il tuo Gateway.",
    "cod_op_quitar_persona": "Questo codice conferma la rimozione dell’accesso di una persona al tuo Gateway.",
    "c_prov_minutos": "Il link è valido 60 minuti. Una volta aperto, il tuo Gateway impiega qualche minuto ad applicare la modifica."
  },
  "pt": {
    "cod_op_poner_clave": "Este código confirma o envio da chave do seu fornecedor de IA para o seu Gateway.",
    "cod_op_cambiar_clave": "Este código confirma a substituição da chave do seu fornecedor de IA no seu Gateway.",
    "cod_op_rotar_claves": "Este código confirma a substituição da chave de acesso principal do seu Gateway por uma nova.",
    "cod_op_otro_proyecto": "Este código confirma uma nova chave de acesso para outra aplicação.",
    "cod_op_dar_acceso": "Este código confirma o acesso de outras pessoas ao seu Gateway.",
    "cod_op_quitar_clave": "Este código confirma a remoção da chave do seu fornecedor de IA do seu Gateway (o fornecedor mantém-se).",
    "cod_op_rotar_app": "Este código confirma a substituição da chave de acesso de uma das suas aplicações por uma nova.",
    "cod_op_anular_app": "Este código confirma a revogação da chave de acesso de uma das suas aplicações: essa aplicação deixa de poder usar o seu Gateway.",
    "cod_op_quitar_persona": "Este código confirma a remoção do acesso de uma pessoa ao seu Gateway.",
    "c_prov_minutos": "A ligação é válida durante 60 minutos. Depois de aberta, o seu Gateway demora alguns minutos a aplicar a alteração."
  },
  "pt-br": {
    "cod_op_poner_clave": "Este código confirma o envio da chave do seu provedor de IA para o seu Gateway.",
    "cod_op_cambiar_clave": "Este código confirma a troca da chave do seu provedor de IA no seu Gateway.",
    "cod_op_rotar_claves": "Este código confirma a troca da chave de acesso principal do seu Gateway por uma nova.",
    "cod_op_otro_proyecto": "Este código confirma uma nova chave de acesso para outro aplicativo.",
    "cod_op_dar_acceso": "Este código confirma o acesso de outras pessoas ao seu Gateway.",
    "cod_op_quitar_clave": "Este código confirma a remoção da chave do seu provedor de IA do seu Gateway (o provedor continua).",
    "cod_op_rotar_app": "Este código confirma a troca da chave de acesso de um dos seus aplicativos por uma nova.",
    "cod_op_anular_app": "Este código confirma a revogação da chave de acesso de um dos seus aplicativos: esse aplicativo não vai mais poder usar o seu Gateway.",
    "cod_op_quitar_persona": "Este código confirma a remoção do acesso de uma pessoa ao seu Gateway.",
    "c_prov_minutos": "O link vale por 60 minutos. Depois de aberto, seu Gateway leva alguns minutos para aplicar a mudança."
  }
};

for (const [l, t] of Object.entries(NUEVOS_025F)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

/** (0.2.6, Antigravity 6) Replacing a provider key that is already in the panel: «Settings» → «AI providers» → «Replace key», EXACTLY as panels
 *  0.1.12 and 0.1.13 name them (nav.settings, ajustes.proveedores / ajustes.varios_t with several outputs, clave.cambiar; es-AR and pt-BR
 *  variants included). Same in both versions, for every provider the Gateway serves. */
const NUEVOS_026 = {
  "en": {
    "pn_ajustes": "Settings",
    "pn_proveedores": "AI providers",
    "pn_varios": "Several AI providers on this Gateway",
    "pn_cambiar": "Replace key",
    "sk_crear_nueva": "First create the new key on your AI provider’s page and copy it:",
    "sk_cambiar": "Then go to “{ajustes}” → “{seccion}”, paste the new key in the “{apartado}” section and click “{boton}”. Tell me when it is done and I will run the test.",
    "sk_cambiar_ya": "Your {prov} key is already saved in your Gateway: replace it with a new one.",
    "sk_cambiar_servidor": "Your {prov} key is set on your Gateway’s server, so it can’t be replaced from the dashboard: change it on the “{pagina}” page (the dashboard can email you the link). Tell me when it is done and I will run the test.",
    "pn_activar": "Turn on {opcion}",
    "c_prov_activar": "Or, in step 1 of “Get started” in your dashboard, choose “{opcion}” under “AI provider” and click “{activar}”: the account holder confirms it from an email too."
  },
  "es": {
    "pn_ajustes": "Ajustes",
    "pn_proveedores": "Proveedores de IA",
    "pn_varios": "Varios proveedores de IA en este Gateway",
    "pn_cambiar": "Cambiar clave",
    "sk_crear_nueva": "Primero crea la clave nueva en la página de tu proveedor de IA y cópiala:",
    "sk_cambiar": "Después ve a «{ajustes}» → «{seccion}», pega la clave nueva en el apartado «{apartado}» y haz clic en «{boton}». Avísame cuando lo hayas hecho y hago la prueba.",
    "sk_cambiar_ya": "Tu clave de {prov} ya está guardada en tu Gateway: vas a sustituirla por una nueva.",
    "sk_cambiar_servidor": "Tu clave de {prov} está puesta en el servidor de tu Gateway, así que no se puede cambiar desde el panel: se cambia en la página «{pagina}» (el panel te manda el enlace por correo). Avísame cuando lo hayas hecho y hago la prueba.",
    "pn_activar": "Activar {opcion}",
    "c_prov_activar": "O bien, en el paso 1 de «Primeros pasos» de tu panel, elige «{opcion}» en «Proveedor de IA» y haz clic en «{activar}»: el titular de la cuenta también lo confirma desde un correo."
  },
  "es-vos": {
    "pn_ajustes": "Configuración",
    "pn_proveedores": "Proveedores de IA",
    "pn_varios": "Varios proveedores de IA en este Gateway",
    "pn_cambiar": "Cambiar clave",
    "sk_crear_nueva": "Primero creá la clave nueva en la página de tu proveedor de IA y copiala:",
    "sk_cambiar": "Después andá a «{ajustes}» → «{seccion}», pegá la clave nueva en la sección «{apartado}» y hacé clic en «{boton}». Avisame cuando lo hayas hecho y hago la prueba.",
    "sk_cambiar_ya": "Tu clave de {prov} ya está guardada en tu Gateway: la vas a reemplazar por una nueva.",
    "sk_cambiar_servidor": "Tu clave de {prov} está configurada en el servidor de tu Gateway, así que no se puede cambiar desde el panel: se cambia en la página «{pagina}» (el panel te manda el enlace por correo). Avisame cuando lo hayas hecho y hago la prueba.",
    "pn_activar": "Activar {opcion}",
    "c_prov_activar": "O, en el paso 1 de «Primeros pasos» de tu panel, elegí «{opcion}» en «Proveedor de IA» y hacé clic en «{activar}»: el titular de la cuenta también lo confirma desde un correo."
  },
  "de": {
    "pn_ajustes": "Einstellungen",
    "pn_proveedores": "KI-Anbieter",
    "pn_varios": "Mehrere KI-Anbieter in diesem Gateway",
    "pn_cambiar": "Schlüssel ersetzen",
    "sk_crear_nueva": "Erstellen Sie zuerst auf der Seite Ihres KI-Anbieters den neuen Schlüssel und kopieren Sie ihn:",
    "sk_cambiar": "Gehen Sie dann zu „{ajustes}“ → „{seccion}“, fügen Sie den neuen Schlüssel im Abschnitt „{apartado}“ ein und klicken Sie auf „{boton}“. Sagen Sie mir Bescheid, wenn das erledigt ist, dann starte ich den Test.",
    "sk_cambiar_ya": "Ihr Schlüssel für {prov} ist bereits in Ihrem Gateway gespeichert: Sie ersetzen ihn durch einen neuen.",
    "sk_cambiar_servidor": "Ihr Schlüssel für {prov} ist auf dem Server Ihres Gateways hinterlegt und lässt sich daher nicht im Dashboard ersetzen: Er wird auf der Seite „{pagina}“ geändert (das Dashboard schickt Ihnen den Link per E-Mail). Sagen Sie mir Bescheid, wenn das erledigt ist, dann starte ich den Test.",
    "pn_activar": "{opcion} aktivieren",
    "c_prov_activar": "Oder wählen Sie in Ihrem Dashboard in Schritt 1 unter „Erste Schritte“ bei „KI-Anbieter“ die Option „{opcion}“ und klicken Sie auf „{activar}“: Auch in diesem Fall bestätigt der Kontoinhaber dies per E-Mail."
  },
  "fr": {
    "pn_ajustes": "Réglages",
    "pn_proveedores": "Fournisseurs d’IA",
    "pn_varios": "Plusieurs fournisseurs d’IA sur ce Gateway",
    "pn_cambiar": "Remplacer la clé",
    "sk_crear_nueva": "Créez d’abord la nouvelle clé sur la page de votre fournisseur d’IA et copiez-la :",
    "sk_cambiar": "Allez ensuite dans « {ajustes} » → « {seccion} », collez la nouvelle clé dans la section « {apartado} » et cliquez sur « {boton} ». Dites-moi quand c’est fait et je lance le test.",
    "sk_cambiar_ya": "Votre clé {prov} est déjà enregistrée dans votre Gateway : vous allez la remplacer par une nouvelle.",
    "sk_cambiar_servidor": "Votre clé {prov} est définie sur le serveur de votre Gateway, elle ne peut donc pas être remplacée depuis le tableau de bord : elle se change sur la page « {pagina} » (le tableau de bord vous envoie le lien par e-mail). Dites-moi quand c’est fait et je lance le test.",
    "pn_activar": "Activer {opcion}",
    "c_prov_activar": "Ou bien, à l’étape 1 de « Démarrer » dans votre tableau de bord, choisissez « {opcion} » dans « Fournisseur d’IA » et cliquez sur « {activar} » : le titulaire du compte le confirme là aussi par e-mail."
  },
  "it": {
    "pn_ajustes": "Impostazioni",
    "pn_proveedores": "Fornitori di IA",
    "pn_varios": "Più fornitori di IA su questo Gateway",
    "pn_cambiar": "Sostituisci la chiave",
    "sk_crear_nueva": "Prima crea la nuova chiave nella pagina del tuo fornitore di IA e copiala:",
    "sk_cambiar": "Poi vai in «{ajustes}» → «{seccion}», incolla la nuova chiave nella sezione «{apartado}» e fai clic su «{boton}». Dimmi quando hai finito e avvio il test.",
    "sk_cambiar_ya": "La tua chiave di {prov} è già salvata nel tuo Gateway: la sostituirai con una nuova.",
    "sk_cambiar_servidor": "La tua chiave di {prov} è impostata sul server del tuo Gateway, quindi non si può sostituire dal pannello: si cambia nella pagina «{pagina}» (il pannello ti manda il link via email). Dimmi quando hai finito e avvio il test.",
    "pn_activar": "Attiva {opcion}",
    "c_prov_activar": "Oppure, al passo 1 di «Per iniziare» nel tuo pannello, scegli «{opcion}» in «Fornitore di IA» e fai clic su «{activar}»: anche così il titolare dell’account lo conferma tramite email."
  },
  "pt": {
    "pn_ajustes": "Definições",
    "pn_proveedores": "Fornecedores de IA",
    "pn_varios": "Vários fornecedores de IA neste Gateway",
    "pn_cambiar": "Substituir chave",
    "sk_crear_nueva": "Primeiro crie a nova chave na página do seu fornecedor de IA e copie-a:",
    "sk_cambiar": "Depois vá a «{ajustes}» → «{seccion}», cole a nova chave na secção «{apartado}» e clique em «{boton}». Diga-me quando tiver terminado e eu faço o teste.",
    "sk_cambiar_ya": "A sua chave de {prov} já está guardada no seu Gateway: vai substituí-la por uma nova.",
    "sk_cambiar_servidor": "A sua chave de {prov} está definida no servidor do seu Gateway, por isso não pode ser substituída no painel: muda-se na página «{pagina}» (o painel envia-lhe a ligação por e-mail). Diga-me quando tiver terminado e eu faço o teste.",
    "pn_activar": "Ativar {opcion}",
    "c_prov_activar": "Ou, no passo 1 de «Primeiros passos» do seu painel, escolha «{opcion}» em «Fornecedor de IA» e clique em «{activar}»: o titular da conta também confirma por e-mail."
  },
  "pt-br": {
    "pn_ajustes": "Configurações",
    "pn_proveedores": "Provedores de IA",
    "pn_varios": "Vários fornecedores de IA neste Gateway",
    "pn_cambiar": "Substituir chave",
    "sk_crear_nueva": "Primeiro crie a nova chave na página do seu provedor de IA e copie a chave:",
    "sk_cambiar": "Depois vá em “{ajustes}” → “{seccion}”, cole a nova chave na seção “{apartado}” e clique em “{boton}”. Me avise quando terminar e eu faço o teste.",
    "sk_cambiar_ya": "Sua chave de {prov} já está salva no seu Gateway: você vai substituí-la por uma nova.",
    "sk_cambiar_servidor": "Sua chave de {prov} está configurada no servidor do seu Gateway, então não dá para substituí-la pelo painel: ela é trocada na página “{pagina}” (o painel envia o link por e-mail). Me avise quando terminar e eu faço o teste.",
    "pn_activar": "Ativar {opcion}",
    "c_prov_activar": "Ou, no passo 1 de “Primeiros passos” do seu painel, escolha “{opcion}” em “Provedor de IA” e clique em “{activar}”: o titular da conta também confirma por e-mail."
  }
};

for (const [l, t] of Object.entries(NUEVOS_026)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

// (0.2.7, decisión 27, 13-dic) Conectar con UN clic en «Tu Gateway», sin código: la frase de cada vuelta (con y sin el correo de respaldo
// ya enviado), el Gateway que aún se prepara, la petición caducada o rechazada, y la clave del proveedor pegada en la MISMA tarjeta.
// Nunca «te he abierto una página»: el conector no abre nada para enlazar. es neutro (haz clic, nunca «pulsa»); en dice dashboard; de sin ß.
const NUEVOS_027 = {
  "en": {
    "un_despacio_largo": "Nonimo asks me to wait about {minutos} minutes before asking again. When they have passed, tell me and I will carry on.",
    "un_despacio_largo_1": "Nonimo asks me to wait about a minute before asking again. When it has passed, tell me and I will carry on.",
    "un_despacio": "Nonimo asked me to wait a moment before sending a new request. I will ask again by myself shortly; there is nothing for you to do yet.",
    "un_dos": "Go back to the Nonimo tab “{pagina}”, where you copied this, and click “{boton}”. If you closed it, a Nonimo email with a button to open it will reach you in a few minutes. As soon as you click, I will carry on by myself.",
    "un_correo": "Go back to the Nonimo tab “{pagina}”, where you copied this, and click “{boton}”. If you closed it, open the Nonimo email about your assistant and click its button. As soon as you click, I will carry on by myself.",
    "un_no_listo": "Your Gateway is still being set up. Nonimo will email you when it is ready; meanwhile I keep waiting by myself.",
    "un_no_listo_tope": "Your Gateway is still being set up, so I have stopped waiting for now. When the Nonimo email saying it is ready arrives, tell me and I will carry on.",
    "un_caducado": "The request to connect expired before anyone clicked “{boton}”. Nothing was changed. When you are ready, tell me and I will ask for a new one.",
    "un_rechazado": "You said no on the Nonimo page, so nothing was connected. If that was a mistake, tell me and I will ask again.",
    "un_no_comprobado": "I could not check whether you clicked. Nothing was changed; I am asking again by myself.",
    "uk_pegar": "Now paste your {prov} key into the Nonimo card, in the same tab where you clicked “{boton}” (never into this chat). If you do not have one yet, create it here:",
    "uk_pegar_gen": "Now paste your AI provider key into the Nonimo card, in the same tab where you clicked “{boton}” (never into this chat). If you do not have one yet, create it here:",
    "uk_sigo": "As soon as it is saved, I will test it and carry on by myself.",
    "uk_tope": "After 30 minutes your {prov} key is still not in your Gateway, so I have stopped waiting. Once you have pasted it into the Nonimo card (or your dashboard), tell me and I will carry on.",
    "uk_tope_gen": "After 30 minutes your AI provider key is still not in your Gateway, so I have stopped waiting. Once you have pasted it into the Nonimo card (or your dashboard), tell me and I will carry on."
  },
  "es": {
    "un_despacio_largo": "Nonimo me pide esperar unos {minutos} minutos antes de volver a pedirlo. Cuando pasen, dímelo y sigo.",
    "un_despacio_largo_1": "Nonimo me pide esperar un minuto antes de volver a pedirlo. Cuando pase, dímelo y sigo.",
    "un_despacio": "Nonimo me pide esperar un momento antes de mandar una nueva solicitud. Vuelvo a pedirla yo solo enseguida; de momento no tienes que hacer nada.",
    "un_dos": "Vuelve a la pestaña «{pagina}» de Nonimo, donde copiaste esto, y haz clic en «{boton}». Si la cerraste, en unos minutos te llegará un correo de Nonimo con un botón para abrirla. En cuanto hagas clic, sigo yo solo.",
    "un_correo": "Vuelve a la pestaña «{pagina}» de Nonimo, donde copiaste esto, y haz clic en «{boton}». Si la cerraste, abre el correo de Nonimo sobre tu asistente y haz clic en su botón. En cuanto hagas clic, sigo yo solo.",
    "un_no_listo": "Tu Gateway todavía se está preparando. Nonimo te mandará un correo cuando esté listo; mientras tanto, sigo esperando yo solo.",
    "un_no_listo_tope": "Tu Gateway sigue preparándose, así que dejo de esperar por ahora. Cuando te llegue el correo de Nonimo diciendo que está listo, dímelo y sigo.",
    "un_caducado": "La solicitud para conectar caducó sin que nadie hiciera clic en «{boton}». No ha cambiado nada. Cuando quieras, dímelo y pido otra.",
    "un_rechazado": "Has dicho que no en la página de Nonimo, así que no se ha conectado nada. Si fue un error, dímelo y lo pido otra vez.",
    "un_no_comprobado": "No he podido comprobar si hiciste clic. No ha cambiado nada; vuelvo a pedirlo yo solo.",
    "uk_pegar": "Ahora pega tu clave de {prov} en la tarjeta de Nonimo, en la misma pestaña donde hiciste clic en «{boton}» (nunca en este chat). Si aún no tienes una, créala aquí:",
    "uk_pegar_gen": "Ahora pega la clave de tu proveedor de IA en la tarjeta de Nonimo, en la misma pestaña donde hiciste clic en «{boton}» (nunca en este chat). Si aún no tienes una, créala aquí:",
    "uk_sigo": "En cuanto la guardes, la pruebo y sigo yo solo.",
    "uk_tope": "Han pasado 30 minutos y tu clave de {prov} aún no está en tu Gateway, así que he dejado de esperar. Cuando la hayas pegado en la tarjeta de Nonimo (o en tu panel), dímelo y sigo.",
    "uk_tope_gen": "Han pasado 30 minutos y la clave de tu proveedor de IA aún no está en tu Gateway, así que he dejado de esperar. Cuando la hayas pegado en la tarjeta de Nonimo (o en tu panel), dímelo y sigo."
  },
  "es-vos": {
    "un_despacio_largo": "Nonimo me pide esperar unos {minutos} minutos antes de volver a pedirlo. Cuando pasen, avisame y sigo.",
    "un_despacio_largo_1": "Nonimo me pide esperar un minuto antes de volver a pedirlo. Cuando pase, avisame y sigo.",
    "un_despacio": "Nonimo me pide esperar un momento antes de mandar una nueva solicitud. La vuelvo a pedir yo solo enseguida; por ahora no tenés que hacer nada.",
    "un_dos": "Volvé a la pestaña «{pagina}» de Nonimo, donde copiaste esto, y hacé clic en «{boton}». Si la cerraste, en unos minutos te va a llegar un correo de Nonimo con un botón para abrirla. Apenas hagas clic, sigo yo solo.",
    "un_correo": "Volvé a la pestaña «{pagina}» de Nonimo, donde copiaste esto, y hacé clic en «{boton}». Si la cerraste, abrí el correo de Nonimo sobre tu asistente y hacé clic en su botón. Apenas hagas clic, sigo yo solo.",
    "un_no_listo": "Tu Gateway todavía se está preparando. Nonimo te va a mandar un correo cuando esté listo; mientras tanto, sigo esperando yo solo.",
    "un_no_listo_tope": "Tu Gateway sigue preparándose, así que dejo de esperar por ahora. Cuando te llegue el correo de Nonimo que dice que está listo, avisame y sigo.",
    "un_caducado": "La solicitud para conectar venció sin que nadie hiciera clic en «{boton}». No cambió nada. Cuando quieras, avisame y pido otra.",
    "un_rechazado": "Dijiste que no en la página de Nonimo, así que no se conectó nada. Si fue un error, avisame y lo pido de nuevo.",
    "un_no_comprobado": "No pude comprobar si hiciste clic. No cambió nada; lo vuelvo a pedir yo solo.",
    "uk_pegar": "Ahora pegá tu clave de {prov} en la tarjeta de Nonimo, en la misma pestaña donde hiciste clic en «{boton}» (nunca en este chat). Si todavía no tenés una, creala acá:",
    "uk_pegar_gen": "Ahora pegá la clave de tu proveedor de IA en la tarjeta de Nonimo, en la misma pestaña donde hiciste clic en «{boton}» (nunca en este chat). Si todavía no tenés una, creala acá:",
    "uk_sigo": "Apenas la guardes, la pruebo y sigo yo solo.",
    "uk_tope": "Pasaron 30 minutos y tu clave de {prov} todavía no está en tu Gateway, así que dejé de esperar. Cuando la hayas pegado en la tarjeta de Nonimo (o en tu panel), avisame y sigo.",
    "uk_tope_gen": "Pasaron 30 minutos y la clave de tu proveedor de IA todavía no está en tu Gateway, así que dejé de esperar. Cuando la hayas pegado en la tarjeta de Nonimo (o en tu panel), avisame y sigo."
  },
  "de": {
    "un_despacio_largo": "Nonimo bittet mich, etwa {minutos} Minuten zu warten, bevor ich erneut anfrage. Sagen Sie mir danach Bescheid, dann mache ich weiter.",
    "un_despacio_largo_1": "Nonimo bittet mich, etwa eine Minute zu warten, bevor ich erneut anfrage. Sagen Sie mir danach Bescheid, dann mache ich weiter.",
    "un_despacio": "Nonimo bittet mich, kurz zu warten, bevor ich eine neue Anfrage stelle. Ich frage gleich selbstständig noch einmal an; Sie müssen vorerst nichts tun.",
    "un_dos": "Gehen Sie zurück zum Nonimo-Tab „{pagina}“, in dem Sie diesen Text kopiert haben, und klicken Sie auf „{boton}“. Haben Sie ihn geschlossen, erhalten Sie in wenigen Minuten eine Nonimo-E-Mail mit einer Schaltfläche, die ihn wieder öffnet. Sobald Sie geklickt haben, mache ich selbstständig weiter.",
    "un_correo": "Gehen Sie zurück zum Nonimo-Tab „{pagina}“, in dem Sie diesen Text kopiert haben, und klicken Sie auf „{boton}“. Haben Sie ihn geschlossen, öffnen Sie die Nonimo-E-Mail zu Ihrem Assistenten und klicken Sie dort auf die Schaltfläche. Sobald Sie geklickt haben, mache ich selbstständig weiter.",
    "un_no_listo": "Ihr Gateway wird noch eingerichtet. Nonimo schickt Ihnen eine E-Mail, sobald es bereit ist; bis dahin warte ich selbstständig weiter.",
    "un_no_listo_tope": "Ihr Gateway wird noch immer eingerichtet, daher warte ich vorerst nicht weiter. Sobald die Nonimo-E-Mail kommt, dass es bereit ist, sagen Sie mir Bescheid, dann mache ich weiter.",
    "un_caducado": "Die Verbindungsanfrage ist abgelaufen, ohne dass jemand auf „{boton}“ geklickt hat. Es wurde nichts geändert. Sagen Sie mir Bescheid, wenn Sie so weit sind, dann stelle ich eine neue.",
    "un_rechazado": "Sie haben auf der Nonimo-Seite abgelehnt, daher wurde nichts verbunden. War das ein Versehen, sagen Sie es mir, dann frage ich noch einmal an.",
    "un_no_comprobado": "Ich konnte nicht prüfen, ob Sie geklickt haben. Es wurde nichts geändert; ich frage selbstständig noch einmal an.",
    "uk_pegar": "Fügen Sie jetzt Ihren {prov}-Schlüssel in die Nonimo-Karte ein, im selben Tab, in dem Sie auf „{boton}“ geklickt haben (niemals in diesen Chat). Falls Sie noch keinen haben, erstellen Sie ihn hier:",
    "uk_pegar_gen": "Fügen Sie jetzt den Schlüssel Ihres KI-Anbieters in die Nonimo-Karte ein, im selben Tab, in dem Sie auf „{boton}“ geklickt haben (niemals in diesen Chat). Falls Sie noch keinen haben, erstellen Sie ihn hier:",
    "uk_sigo": "Sobald er gespeichert ist, teste ich ihn und mache selbstständig weiter.",
    "uk_tope": "Nach 30 Minuten ist Ihr {prov}-Schlüssel noch nicht in Ihrem Gateway, daher warte ich nicht weiter. Sobald Sie ihn in die Nonimo-Karte (oder in Ihr Dashboard) eingefügt haben, sagen Sie mir Bescheid, dann mache ich weiter.",
    "uk_tope_gen": "Nach 30 Minuten ist der Schlüssel Ihres KI-Anbieters noch nicht in Ihrem Gateway, daher warte ich nicht weiter. Sobald Sie ihn in die Nonimo-Karte (oder in Ihr Dashboard) eingefügt haben, sagen Sie mir Bescheid, dann mache ich weiter."
  },
  "fr": {
    "un_despacio_largo": "Nonimo me demande d’attendre environ {minutos} minutes avant de redemander. Une fois ce délai passé, dites-le-moi et je continuerai.",
    "un_despacio_largo_1": "Nonimo me demande d’attendre environ une minute avant de redemander. Une fois ce délai passé, dites-le-moi et je continuerai.",
    "un_despacio": "Nonimo me demande de patienter un instant avant d’envoyer une nouvelle demande. Je la renverrai tout seul dans un moment ; vous n’avez rien à faire pour l’instant.",
    "un_dos": "Revenez à l’onglet Nonimo « {pagina} », où vous avez copié ce texte, et cliquez sur « {boton} ». Si vous l’avez fermé, vous recevrez dans quelques minutes un e-mail de Nonimo avec un bouton pour le rouvrir. Dès que vous aurez cliqué, je continuerai tout seul.",
    "un_correo": "Revenez à l’onglet Nonimo « {pagina} », où vous avez copié ce texte, et cliquez sur « {boton} ». Si vous l’avez fermé, ouvrez l’e-mail de Nonimo au sujet de votre assistant et cliquez sur son bouton. Dès que vous aurez cliqué, je continuerai tout seul.",
    "un_no_listo": "Votre Gateway est encore en préparation. Nonimo vous enverra un e-mail dès qu’il sera prêt ; en attendant, je continue d’attendre tout seul.",
    "un_no_listo_tope": "Votre Gateway est toujours en préparation, j’arrête donc d’attendre pour l’instant. Quand vous recevrez l’e-mail de Nonimo indiquant qu’il est prêt, dites-le-moi et je continuerai.",
    "un_caducado": "La demande de connexion a expiré sans que personne ne clique sur « {boton} ». Rien n’a changé. Quand vous serez prêt, dites-le-moi et j’en demanderai une nouvelle.",
    "un_rechazado": "Vous avez refusé sur la page Nonimo : rien n’a été connecté. Si c’était une erreur, dites-le-moi et je referai la demande.",
    "un_no_comprobado": "Je n’ai pas pu vérifier si vous avez cliqué. Rien n’a changé ; je referai la demande tout seul.",
    "uk_pegar": "Collez maintenant votre clé {prov} dans la carte Nonimo, dans l’onglet où vous avez cliqué sur « {boton} » (jamais dans ce chat). Si vous n’en avez pas encore, créez-la ici :",
    "uk_pegar_gen": "Collez maintenant la clé de votre fournisseur d’IA dans la carte Nonimo, dans l’onglet où vous avez cliqué sur « {boton} » (jamais dans ce chat). Si vous n’en avez pas encore, créez-la ici :",
    "uk_sigo": "Dès qu’elle sera enregistrée, je la testerai et je continuerai tout seul.",
    "uk_tope": "Au bout de 30 minutes, votre clé {prov} n’est toujours pas dans votre Gateway : j’arrête d’attendre. Quand vous l’aurez collée dans la carte Nonimo (ou dans votre tableau de bord), dites-le-moi et je continuerai.",
    "uk_tope_gen": "Au bout de 30 minutes, la clé de votre fournisseur d’IA n’est toujours pas dans votre Gateway : j’arrête d’attendre. Quand vous l’aurez collée dans la carte Nonimo (ou dans votre tableau de bord), dites-le-moi et je continuerai."
  },
  "it": {
    "un_despacio_largo": "Nonimo mi chiede di aspettare circa {minutos} minuti prima di chiedere di nuovo. Quando sono passati, dimmelo e vado avanti.",
    "un_despacio_largo_1": "Nonimo mi chiede di aspettare circa un minuto prima di chiedere di nuovo. Quando è passato, dimmelo e vado avanti.",
    "un_despacio": "Nonimo mi chiede di aspettare un momento prima di inviare una nuova richiesta. La richiedo da solo tra poco; per ora non devi fare niente.",
    "un_dos": "Torna alla scheda di Nonimo «{pagina}», dove hai copiato questo testo, e premi «{boton}». Se l’hai chiusa, tra qualche minuto ti arriverà un’email di Nonimo con un pulsante per riaprirla. Appena premi, vado avanti da solo.",
    "un_correo": "Torna alla scheda di Nonimo «{pagina}», dove hai copiato questo testo, e premi «{boton}». Se l’hai chiusa, apri l’email di Nonimo sul tuo assistente e premi il suo pulsante. Appena premi, vado avanti da solo.",
    "un_no_listo": "Il tuo Gateway è ancora in preparazione. Nonimo ti manderà un’email quando sarà pronto; nel frattempo continuo ad aspettare da solo.",
    "un_no_listo_tope": "Il tuo Gateway è ancora in preparazione, quindi per ora smetto di aspettare. Quando ti arriva l’email di Nonimo che dice che è pronto, dimmelo e vado avanti.",
    "un_caducado": "La richiesta di collegamento è scaduta senza che nessuno premesse «{boton}». Non è cambiato niente. Quando vuoi, dimmelo e ne chiedo una nuova.",
    "un_rechazado": "Hai detto di no nella pagina di Nonimo, quindi non è stato collegato niente. Se è stato un errore, dimmelo e lo chiedo di nuovo.",
    "un_no_comprobado": "Non sono riuscito a verificare se hai premuto. Non è cambiato niente; lo chiedo di nuovo da solo.",
    "uk_pegar": "Ora incolla la tua chiave di {prov} nel riquadro di Nonimo, nella stessa scheda in cui hai premuto «{boton}» (mai in questa chat). Se non ne hai ancora una, creala qui:",
    "uk_pegar_gen": "Ora incolla la chiave del tuo fornitore di IA nel riquadro di Nonimo, nella stessa scheda in cui hai premuto «{boton}» (mai in questa chat). Se non ne hai ancora una, creala qui:",
    "uk_sigo": "Appena è salvata, la provo e vado avanti da solo.",
    "uk_tope": "Dopo 30 minuti la tua chiave di {prov} non è ancora nel tuo Gateway, quindi ho smesso di aspettare. Quando l’avrai incollata nel riquadro di Nonimo (o nel tuo pannello), dimmelo e vado avanti.",
    "uk_tope_gen": "Dopo 30 minuti la chiave del tuo fornitore di IA non è ancora nel tuo Gateway, quindi ho smesso di aspettare. Quando l’avrai incollata nel riquadro di Nonimo (o nel tuo pannello), dimmelo e vado avanti."
  },
  "pt": {
    "un_despacio_largo": "O Nonimo pede-me para esperar cerca de {minutos} minutos antes de voltar a pedir. Quando passarem, diga-me e eu continuo.",
    "un_despacio_largo_1": "O Nonimo pede-me para esperar cerca de um minuto antes de voltar a pedir. Quando passar, diga-me e eu continuo.",
    "un_despacio": "O Nonimo pede-me para esperar um momento antes de enviar um novo pedido. Volto a pedir sozinho daqui a pouco; por agora não tem de fazer nada.",
    "un_dos": "Volte ao separador «{pagina}» do Nonimo, onde copiou isto, e clique em «{boton}». Se o fechou, dentro de alguns minutos recebe um e-mail do Nonimo com um botão para o abrir. Assim que clicar, continuo sozinho.",
    "un_correo": "Volte ao separador «{pagina}» do Nonimo, onde copiou isto, e clique em «{boton}». Se o fechou, abra o e-mail do Nonimo sobre o seu assistente e clique no botão. Assim que clicar, continuo sozinho.",
    "un_no_listo": "O seu Gateway ainda está a ser preparado. O Nonimo envia-lhe um e-mail quando estiver pronto; entretanto, continuo à espera sozinho.",
    "un_no_listo_tope": "O seu Gateway continua a ser preparado, por isso deixo de esperar por agora. Quando receber o e-mail do Nonimo a dizer que está pronto, diga-me e eu continuo.",
    "un_caducado": "O pedido de ligação expirou sem que ninguém clicasse em «{boton}». Nada mudou. Quando quiser, diga-me e peço um novo.",
    "un_rechazado": "Disse que não na página do Nonimo, por isso nada foi ligado. Se foi engano, diga-me e eu peço outra vez.",
    "un_no_comprobado": "Não consegui verificar se clicou. Nada mudou; volto a pedir sozinho.",
    "uk_pegar": "Agora cole a sua chave de {prov} no cartão do Nonimo, no mesmo separador onde clicou em «{boton}» (nunca neste chat). Se ainda não tem uma, crie-a aqui:",
    "uk_pegar_gen": "Agora cole a chave do seu fornecedor de IA no cartão do Nonimo, no mesmo separador onde clicou em «{boton}» (nunca neste chat). Se ainda não tem uma, crie-a aqui:",
    "uk_sigo": "Assim que a guardar, testo-a e continuo sozinho.",
    "uk_tope": "Passaram 30 minutos e a sua chave de {prov} ainda não está no seu Gateway, por isso deixei de esperar. Quando a tiver colado no cartão do Nonimo (ou no painel), diga-me e eu continuo.",
    "uk_tope_gen": "Passaram 30 minutos e a chave do seu fornecedor de IA ainda não está no seu Gateway, por isso deixei de esperar. Quando a tiver colado no cartão do Nonimo (ou no painel), diga-me e eu continuo."
  },
  "pt-br": {
    "un_despacio_largo": "O Nonimo pediu para eu esperar uns {minutos} minutos antes de pedir de novo. Quando passarem, me avise que eu continuo.",
    "un_despacio_largo_1": "O Nonimo pediu para eu esperar um minuto antes de pedir de novo. Quando passar, me avise que eu continuo.",
    "un_despacio": "O Nonimo pediu para eu esperar um pouco antes de enviar um novo pedido. Eu peço de novo sozinho daqui a pouco; por enquanto você não precisa fazer nada.",
    "un_dos": "Volte para a aba “{pagina}” do Nonimo, onde você copiou isto, e clique em “{boton}”. Se você fechou a aba, em alguns minutos vai chegar um e-mail do Nonimo com um botão para abri-la. Assim que você clicar, eu sigo sozinho.",
    "un_correo": "Volte para a aba “{pagina}” do Nonimo, onde você copiou isto, e clique em “{boton}”. Se você fechou a aba, abra o e-mail do Nonimo sobre seu assistente e clique no botão dele. Assim que você clicar, eu sigo sozinho.",
    "un_no_listo": "Seu Gateway ainda está sendo preparado. O Nonimo vai mandar um e-mail quando ele estiver pronto; enquanto isso, eu continuo esperando sozinho.",
    "un_no_listo_tope": "Seu Gateway ainda está sendo preparado, então parei de esperar por enquanto. Quando chegar o e-mail do Nonimo dizendo que ele está pronto, me avise que eu continuo.",
    "un_caducado": "O pedido de conexão expirou sem que ninguém clicasse em “{boton}”. Nada mudou. Quando quiser, me avise que eu peço outro.",
    "un_rechazado": "Você disse não na página do Nonimo, então nada foi conectado. Se foi engano, me avise que eu peço de novo.",
    "un_no_comprobado": "Não consegui verificar se você clicou. Nada mudou; eu peço de novo sozinho.",
    "uk_pegar": "Agora cole sua chave de {prov} no cartão do Nonimo, na mesma aba em que você clicou em “{boton}” (nunca neste chat). Se ainda não tem uma, crie aqui:",
    "uk_pegar_gen": "Agora cole a chave do seu provedor de IA no cartão do Nonimo, na mesma aba em que você clicou em “{boton}” (nunca neste chat). Se ainda não tem uma, crie aqui:",
    "uk_sigo": "Assim que ela for salva, eu testo e sigo sozinho.",
    "uk_tope": "Já se passaram 30 minutos e sua chave de {prov} ainda não está no seu Gateway, então parei de esperar. Quando tiver colado no cartão do Nonimo (ou no painel), me avise que eu continuo.",
    "uk_tope_gen": "Já se passaram 30 minutos e a chave do seu provedor de IA ainda não está no seu Gateway, então parei de esperar. Quando tiver colado no cartão do Nonimo (ou no painel), me avise que eu continuo."
  }
};
for (const [l, t] of Object.entries(NUEVOS_027)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

// (0.2.7, correcciones del contrato tras la revisión del Worker) Un enlace hecho sin código (testigo recortado) no puede pagar, gestionar la
// suscripción, invitar ni pedir la baja: 403 `necesita_correo_del_titular` (el Worker no manda ningún correo). Pagar, gestionar y la baja:
// la página de la web «Gestionar o cancelar la suscripción» (el nombre del enlace del pie de cada idioma; nonimo-web
// src/textos/<idioma>.ts footer.subscription), que manda el enlace al correo del titular. Invitar: no con esta conexión rápida.
const TITULAR_027 = {
  "en": {
    "tit_pagar": "For security, only the account holder can pay, not me. If that is you, open “{enlace}” at the bottom of the Nonimo website and a link will reach your email; otherwise, ask the account holder.",
    "tit_gestionar": "For security, only the account holder can manage the subscription (plan, card and invoices), not me. If that is you, open “{enlace}” at the bottom of the Nonimo website and a link will reach your email; otherwise, ask the account holder.",
    "tit_pedir_baja": "For security, only the account holder can cancel, not me, so nothing has changed. If that is you, open “{enlace}” at the bottom of the Nonimo website and a link will reach your email; otherwise, ask the account holder.",
    "tit_invitar": "For security, inviting your team is not possible with this quick connection. I have not sent any invitation."
  },
  "es": {
    "tit_pagar": "Por seguridad, el pago solo lo puede hacer el titular de la cuenta, no yo. Si eres tú, entra en «{enlace}», al pie de la web de Nonimo, y te llegará un enlace a tu correo; si no, pídeselo al titular.",
    "tit_gestionar": "Por seguridad, la suscripción (plan, tarjeta y facturas) solo la puede gestionar el titular de la cuenta, no yo. Si eres tú, entra en «{enlace}», al pie de la web de Nonimo, y te llegará un enlace a tu correo; si no, pídeselo al titular.",
    "tit_pedir_baja": "Por seguridad, la baja solo la puede pedir el titular de la cuenta, no yo, así que no ha cambiado nada. Si eres tú, entra en «{enlace}», al pie de la web de Nonimo, y te llegará un enlace a tu correo; si no, pídeselo al titular.",
    "tit_invitar": "Invitar a tu equipo no se puede con esta conexión rápida, por seguridad. No he enviado ninguna invitación."
  },
  "es-vos": {
    "tit_pagar": "Por seguridad, el pago solo lo puede hacer el titular de la cuenta, no yo. Si sos vos, entrá en «{enlace}», al pie de la web de Nonimo, y te va a llegar un enlace a tu correo; si no, pedíselo al titular.",
    "tit_gestionar": "Por seguridad, la suscripción (plan, tarjeta y facturas) solo la puede gestionar el titular de la cuenta, no yo. Si sos vos, entrá en «{enlace}», al pie de la web de Nonimo, y te va a llegar un enlace a tu correo; si no, pedíselo al titular.",
    "tit_pedir_baja": "Por seguridad, la baja solo la puede pedir el titular de la cuenta, no yo, así que no cambió nada. Si sos vos, entrá en «{enlace}», al pie de la web de Nonimo, y te va a llegar un enlace a tu correo; si no, pedíselo al titular.",
    "tit_invitar": "Invitar a tu equipo no se puede con esta conexión rápida, por seguridad. No envié ninguna invitación."
  },
  "de": {
    "tit_pagar": "Aus Sicherheitsgründen kann nur der Kontoinhaber bezahlen, nicht ich. Wenn Sie das sind, öffnen Sie unten auf der Nonimo-Website „{enlace}“, dann erhalten Sie einen Link per E-Mail; andernfalls bitten Sie den Kontoinhaber darum.",
    "tit_gestionar": "Aus Sicherheitsgründen kann nur der Kontoinhaber das Abo verwalten (Tarif, Karte und Rechnungen), nicht ich. Wenn Sie das sind, öffnen Sie unten auf der Nonimo-Website „{enlace}“, dann erhalten Sie einen Link per E-Mail; andernfalls bitten Sie den Kontoinhaber darum.",
    "tit_pedir_baja": "Aus Sicherheitsgründen kann nur der Kontoinhaber kündigen, nicht ich, daher wurde nichts geändert. Wenn Sie das sind, öffnen Sie unten auf der Nonimo-Website „{enlace}“, dann erhalten Sie einen Link per E-Mail; andernfalls bitten Sie den Kontoinhaber darum.",
    "tit_invitar": "Aus Sicherheitsgründen ist es mit dieser Schnellverbindung nicht möglich, Ihr Team einzuladen. Ich habe keine Einladung verschickt."
  },
  "fr": {
    "tit_pagar": "Pour des raisons de sécurité, seul le titulaire du compte peut payer, pas moi. Si c’est vous, ouvrez « {enlace} » en bas du site de Nonimo : vous recevrez un lien par e-mail. Sinon, demandez-le au titulaire.",
    "tit_gestionar": "Pour des raisons de sécurité, seul le titulaire du compte peut gérer l’abonnement (formule, carte et factures), pas moi. Si c’est vous, ouvrez « {enlace} » en bas du site de Nonimo : vous recevrez un lien par e-mail. Sinon, demandez-le au titulaire.",
    "tit_pedir_baja": "Pour des raisons de sécurité, seul le titulaire du compte peut résilier, pas moi : rien n’a donc changé. Si c’est vous, ouvrez « {enlace} » en bas du site de Nonimo : vous recevrez un lien par e-mail. Sinon, demandez-le au titulaire.",
    "tit_invitar": "Pour des raisons de sécurité, il n’est pas possible d’inviter votre équipe avec cette connexion rapide. Je n’ai envoyé aucune invitation."
  },
  "it": {
    "tit_pagar": "Per sicurezza, solo il titolare dell’account può pagare, non io. Se sei tu, apri «{enlace}» in fondo al sito di Nonimo e ti arriverà un link via email; altrimenti chiedilo al titolare.",
    "tit_gestionar": "Per sicurezza, solo il titolare dell’account può gestire l’abbonamento (piano, carta e fatture), non io. Se sei tu, apri «{enlace}» in fondo al sito di Nonimo e ti arriverà un link via email; altrimenti chiedilo al titolare.",
    "tit_pedir_baja": "Per sicurezza, solo il titolare dell’account può disdire, non io, quindi non è cambiato niente. Se sei tu, apri «{enlace}» in fondo al sito di Nonimo e ti arriverà un link via email; altrimenti chiedilo al titolare.",
    "tit_invitar": "Per sicurezza, con questa connessione rapida non è possibile invitare il tuo team. Non ho inviato nessun invito."
  },
  "pt": {
    "tit_pagar": "Por segurança, só o titular da conta pode pagar, não eu. Se for você, abra «{enlace}», no rodapé do site do Nonimo, e recebe um link no seu e-mail; caso contrário, peça ao titular.",
    "tit_gestionar": "Por segurança, só o titular da conta pode gerir a subscrição (plano, cartão e faturas), não eu. Se for você, abra «{enlace}», no rodapé do site do Nonimo, e recebe um link no seu e-mail; caso contrário, peça ao titular.",
    "tit_pedir_baja": "Por segurança, só o titular da conta pode cancelar, não eu, por isso nada mudou. Se for você, abra «{enlace}», no rodapé do site do Nonimo, e recebe um link no seu e-mail; caso contrário, peça ao titular.",
    "tit_invitar": "Por segurança, não é possível convidar a sua equipa com esta ligação rápida. Não enviei nenhum convite."
  },
  "pt-br": {
    "tit_pagar": "Por segurança, só o titular da conta pode pagar, não eu. Se for você, abra “{enlace}”, no rodapé do site do Nonimo, e você vai receber um link no seu e-mail; se não, peça ao titular.",
    "tit_gestionar": "Por segurança, só o titular da conta pode gerenciar a assinatura (plano, cartão e faturas), não eu. Se for você, abra “{enlace}”, no rodapé do site do Nonimo, e você vai receber um link no seu e-mail; se não, peça ao titular.",
    "tit_pedir_baja": "Por segurança, só o titular da conta pode cancelar, não eu, então nada mudou. Se for você, abra “{enlace}”, no rodapé do site do Nonimo, e você vai receber um link no seu e-mail; se não, peça ao titular.",
    "tit_invitar": "Por segurança, não dá para convidar sua equipe com esta conexão rápida. Não enviei nenhum convite."
  }
};
for (const [l, t] of Object.entries(TITULAR_027)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

// (0.2.7, ensayo en los gemelos) Every failed test and the keys already handed over, in plain words with the real next step: a provider
// key that the provider refuses (where to paste a good one: the card, or the dashboard as plan B), a provider that does not answer, a
// Gateway out of reach, an ended plan, anything else; and `claves_ya_vistas` (the keys file, or the real «regenerar» button of «Tu Gateway»).
const ENSAYO_027 = {
  "en": {
    "cm_proyecto": "{prov} did not accept the key that was in your project, so I have not changed anything in your app.",
    "cm_gateway": "{prov} did not accept the key saved in your Gateway, so I have not changed anything in your app.",
    "cm_falta": "Your Gateway does not have a {prov} key yet, so I have not changed anything in your app.",
    "cm_tarjeta": "Paste a working key into the Nonimo card, where you clicked “{boton}” (never into this chat); if you do not have one, create it here: {enlace}. As soon as it is saved, I will test it and carry on by myself.",
    "cm_panel": "Save a working {prov} key in your Nonimo dashboard (never in this chat); if you do not have one, create it here: {enlace}. As soon as it is saved, I will test it and carry on by myself.",
    "cm_tope": "After 30 minutes {prov} still does not accept the key in your Gateway, so I have stopped waiting; your app is unchanged. Once you have saved a working key, tell me and I will test it.",
    "cm_ok": "✓ {prov} accepted the new key.",
    "cf_caido": "{prov} is not responding right now, so I have not changed anything in your app. It usually sorts itself out in a few minutes: tell me whenever you like and I will test again.",
    "cf_gateway": "I cannot reach your Gateway right now, so I have not changed anything in your app. Tell me in a few minutes and I will test again.",
    "cf_plan": "Your trial has ended, so I have not changed anything in your app. To keep going, add a payment method on the “{pagina}” page, then tell me and I will test again.",
    "cf_otro": "The test through your Gateway did not pass, so I have not changed anything in your app. Tell me in a few minutes and I will test again.",
    "kv_ya_vistas": "Your Gateway’s keys were already handed over (on another computer or for another connection), so Nonimo cannot show them here again. Wherever it is already connected, everything keeps working. To connect here: if you have the keys file that was downloaded back then, tell me where it is and I will use it; if not, the account holder can click “{regenerar}” on “{pagina}”, and once that is done, tell me and I will carry on. Note: with new keys, the old ones stop working within a few minutes, including where it was already connected.",
    "cf_licencia": "Your Gateway’s subscription is cancelled or has expired, so I have not changed anything in your app. To reactivate it, go to “{pagina}” (or ask the account holder), then tell me and I will test again.",
    "cm_aplicando": "Your {prov} key is saved and your Gateway is still putting it in place, so I have not changed anything in your app yet. I will test it again by myself in a moment; you do not need to do anything."
  },
  "es": {
    "cm_proyecto": "{prov} no ha aceptado la clave que había en tu proyecto, así que no he cambiado nada en tu app.",
    "cm_gateway": "{prov} no ha aceptado la clave guardada en tu Gateway, así que no he cambiado nada en tu app.",
    "cm_falta": "Tu Gateway todavía no tiene una clave de {prov}, así que no he cambiado nada en tu app.",
    "cm_tarjeta": "Pega una clave buena en la tarjeta de Nonimo, donde hiciste clic en «{boton}» (nunca en este chat); si no tienes una, créala aquí: {enlace}. En cuanto la guardes, la pruebo y sigo yo solo.",
    "cm_panel": "Guarda una clave buena de {prov} en tu panel de Nonimo (nunca en este chat); si no tienes una, créala aquí: {enlace}. En cuanto la guardes, la pruebo y sigo yo solo.",
    "cm_tope": "Han pasado 30 minutos y {prov} sigue sin aceptar la clave de tu Gateway, así que he dejado de esperar; tu app sigue sin cambios. Cuando hayas guardado una clave buena, dímelo y la pruebo.",
    "cm_ok": "✓ {prov} ha aceptado la clave nueva.",
    "cf_caido": "{prov} no responde ahora mismo, así que no he cambiado nada en tu app. Suele arreglarse solo en unos minutos: cuando quieras, dímelo y lo vuelvo a probar.",
    "cf_gateway": "Ahora mismo no consigo hablar con tu Gateway, así que no he cambiado nada en tu app. Dímelo dentro de unos minutos y lo vuelvo a probar.",
    "cf_plan": "Tu periodo de prueba ha terminado, así que no he cambiado nada en tu app. Para seguir, añade una forma de pago en la página «{pagina}» y luego dímelo y lo vuelvo a probar.",
    "cf_otro": "La prueba a través de tu Gateway no ha salido bien, así que no he cambiado nada en tu app. Dímelo dentro de unos minutos y lo vuelvo a probar.",
    "kv_ya_vistas": "Las claves de tu Gateway ya se entregaron (en otro equipo o para otra conexión), así que Nonimo no puede volver a mostrarlas aquí. Donde ya está conectado, todo sigue funcionando. Para conectar aquí: si tienes el archivo de claves que se descargó entonces, dime dónde está y lo uso; si no, el titular de la cuenta puede hacer clic en «{regenerar}» en «{pagina}» y, cuando esté hecho, dímelo y sigo. Ojo: con claves nuevas, las de antes dejan de funcionar en unos minutos, también donde ya estaba conectado.",
    "cf_licencia": "La suscripción de tu Gateway está cancelada o ha caducado, así que no he cambiado nada en tu app. Para reactivarla, entra en «{pagina}» (o pídeselo al titular de la cuenta) y luego dímelo y lo vuelvo a probar.",
    "cm_aplicando": "Tu clave de {prov} ya está guardada y tu Gateway la está terminando de aplicar, así que todavía no he cambiado nada en tu app. La vuelvo a probar yo solo en un momento; no tienes que hacer nada."
  },
  "es-vos": {
    "cm_proyecto": "{prov} no aceptó la clave que había en tu proyecto, así que no cambié nada en tu app.",
    "cm_gateway": "{prov} no aceptó la clave guardada en tu Gateway, así que no cambié nada en tu app.",
    "cm_falta": "Tu Gateway todavía no tiene una clave de {prov}, así que no cambié nada en tu app.",
    "cm_tarjeta": "Pegá una clave que funcione en la tarjeta de Nonimo, donde hiciste clic en «{boton}» (nunca en este chat); si no tenés una, creala acá: {enlace}. Apenas la guardes, la pruebo y sigo solo.",
    "cm_panel": "Guardá una clave de {prov} que funcione en tu panel de Nonimo (nunca en este chat); si no tenés una, creala acá: {enlace}. Apenas la guardes, la pruebo y sigo solo.",
    "cm_tope": "Pasaron 30 minutos y {prov} sigue sin aceptar la clave de tu Gateway, así que dejé de esperar; tu app sigue sin cambios. Cuando hayas guardado una clave que funcione, decímelo y la pruebo.",
    "cm_ok": "✓ {prov} aceptó la clave nueva.",
    "cf_caido": "{prov} no responde en este momento, así que no cambié nada en tu app. Suele arreglarse solo en unos minutos: cuando quieras, decímelo y lo pruebo de nuevo.",
    "cf_gateway": "En este momento no logro comunicarme con tu Gateway, así que no cambié nada en tu app. Decímelo en unos minutos y lo pruebo de nuevo.",
    "cf_plan": "Tu período de prueba terminó, así que no cambié nada en tu app. Para seguir, agregá una forma de pago en la página «{pagina}» y después decímelo y lo pruebo de nuevo.",
    "cf_otro": "La prueba a través de tu Gateway no salió bien, así que no cambié nada en tu app. Decímelo en unos minutos y lo pruebo de nuevo.",
    "kv_ya_vistas": "Las claves de tu Gateway ya se entregaron (en otra computadora o para otra conexión), así que Nonimo no puede volver a mostrarlas acá. Donde ya está conectado, todo sigue funcionando. Para conectar acá: si tenés el archivo de claves que se descargó en ese momento, decime dónde está y lo uso; si no, el titular de la cuenta puede hacer clic en «{regenerar}» en «{pagina}» y, cuando esté hecho, decímelo y sigo. Ojo: con claves nuevas, las anteriores dejan de funcionar en unos minutos, también donde ya estaba conectado.",
    "cf_licencia": "La suscripción de tu Gateway está cancelada o venció, así que no cambié nada en tu app. Para reactivarla, entrá en «{pagina}» (o pedíselo al titular de la cuenta) y después decímelo y lo pruebo de nuevo.",
    "cm_aplicando": "Tu clave de {prov} ya está guardada y tu Gateway la está terminando de aplicar, así que todavía no cambié nada en tu app. La vuelvo a probar yo solo en un momento; no tenés que hacer nada."
  },
  "de": {
    "cm_proyecto": "{prov} hat den Schlüssel aus Ihrem Projekt nicht akzeptiert, deshalb habe ich an Ihrer App nichts geändert.",
    "cm_gateway": "{prov} hat den in Ihrem Gateway gespeicherten Schlüssel nicht akzeptiert, deshalb habe ich an Ihrer App nichts geändert.",
    "cm_falta": "Ihr Gateway hat noch keinen {prov}-Schlüssel, deshalb habe ich an Ihrer App nichts geändert.",
    "cm_tarjeta": "Fügen Sie einen gültigen Schlüssel in die Nonimo-Karte ein, dort, wo Sie auf „{boton}“ geklickt haben (niemals in diesen Chat); falls Sie keinen haben, erstellen Sie ihn hier: {enlace}. Sobald er gespeichert ist, teste ich ihn und mache selbstständig weiter.",
    "cm_panel": "Speichern Sie einen gültigen {prov}-Schlüssel in Ihrem Nonimo-Dashboard (niemals in diesem Chat); falls Sie keinen haben, erstellen Sie ihn hier: {enlace}. Sobald er gespeichert ist, teste ich ihn und mache selbstständig weiter.",
    "cm_tope": "Nach 30 Minuten akzeptiert {prov} den Schlüssel in Ihrem Gateway immer noch nicht, daher warte ich nicht weiter; Ihre App bleibt unverändert. Sobald Sie einen gültigen Schlüssel gespeichert haben, sagen Sie mir Bescheid, dann teste ich ihn.",
    "cm_ok": "✓ {prov} hat den neuen Schlüssel akzeptiert.",
    "cf_caido": "{prov} antwortet gerade nicht, deshalb habe ich an Ihrer App nichts geändert. Das legt sich meist in ein paar Minuten von selbst: Sagen Sie mir Bescheid, wann Sie möchten, dann teste ich erneut.",
    "cf_gateway": "Ich erreiche Ihr Gateway gerade nicht, deshalb habe ich an Ihrer App nichts geändert. Sagen Sie mir in ein paar Minuten Bescheid, dann teste ich erneut.",
    "cf_plan": "Ihr Testzeitraum ist abgelaufen, deshalb habe ich an Ihrer App nichts geändert. Um weiterzumachen, hinterlegen Sie auf der Seite „{pagina}“ eine Zahlungsmethode und sagen Sie mir dann Bescheid, dann teste ich erneut.",
    "cf_otro": "Der Test über Ihr Gateway hat nicht geklappt, deshalb habe ich an Ihrer App nichts geändert. Sagen Sie mir in ein paar Minuten Bescheid, dann teste ich erneut.",
    "kv_ya_vistas": "Die Schlüssel Ihres Gateways wurden bereits ausgegeben (auf einem anderen Computer oder für eine andere Verbindung), deshalb kann Nonimo sie hier nicht noch einmal anzeigen. Wo schon verbunden ist, funktioniert alles weiter. Um hier zu verbinden: Wenn Sie die Schlüsseldatei von damals haben, sagen Sie mir, wo sie liegt, dann verwende ich sie; andernfalls kann der Kontoinhaber auf der Seite „{pagina}“ auf „{regenerar}“ klicken, und sobald das erledigt ist, sagen Sie mir Bescheid und ich mache weiter. Hinweis: Mit neuen Schlüsseln funktionieren die alten nach wenigen Minuten nicht mehr, auch dort, wo schon verbunden war.",
    "cf_licencia": "Das Abo Ihres Gateways ist gekündigt oder abgelaufen, deshalb habe ich an Ihrer App nichts geändert. Um es wieder zu aktivieren, öffnen Sie die Seite „{pagina}“ (oder bitten Sie den Kontoinhaber darum) und sagen Sie mir dann Bescheid, dann teste ich erneut.",
    "cm_aplicando": "Ihr {prov}-Schlüssel ist gespeichert, und Ihr Gateway übernimmt ihn gerade, deshalb habe ich an Ihrer App noch nichts geändert. Ich teste ihn gleich selbst noch einmal; Sie müssen nichts tun."
  },
  "fr": {
    "cm_proyecto": "{prov} n’a pas accepté la clé qui se trouvait dans votre projet, donc je n’ai rien modifié dans votre app.",
    "cm_gateway": "{prov} n’a pas accepté la clé enregistrée dans votre Gateway, donc je n’ai rien modifié dans votre app.",
    "cm_falta": "Votre Gateway n’a pas encore de clé {prov}, donc je n’ai rien modifié dans votre app.",
    "cm_tarjeta": "Collez une clé valide dans la carte Nonimo, là où vous avez cliqué sur « {boton} » (jamais dans ce chat) ; si vous n’en avez pas, créez-la ici : {enlace}. Dès qu’elle sera enregistrée, je la testerai et je continuerai tout seul.",
    "cm_panel": "Enregistrez une clé {prov} valide dans votre tableau de bord Nonimo (jamais dans ce chat) ; si vous n’en avez pas, créez-la ici : {enlace}. Dès qu’elle sera enregistrée, je la testerai et je continuerai tout seul.",
    "cm_tope": "Au bout de 30 minutes, {prov} n’accepte toujours pas la clé de votre Gateway : j’arrête d’attendre, et votre app reste inchangée. Quand vous aurez enregistré une clé valide, dites-le-moi et je la testerai.",
    "cm_ok": "✓ {prov} a accepté la nouvelle clé.",
    "cf_caido": "{prov} ne répond pas pour le moment, donc je n’ai rien modifié dans votre app. Cela se règle souvent tout seul en quelques minutes : dites-le-moi quand vous voulez et je referai le test.",
    "cf_gateway": "Je n’arrive pas à joindre votre Gateway pour le moment, donc je n’ai rien modifié dans votre app. Dites-le-moi dans quelques minutes et je referai le test.",
    "cf_plan": "Votre période d’essai est terminée, donc je n’ai rien modifié dans votre app. Pour continuer, ajoutez un moyen de paiement sur la page « {pagina} », puis dites-le-moi et je referai le test.",
    "cf_otro": "Le test via votre Gateway n’a pas abouti, donc je n’ai rien modifié dans votre app. Dites-le-moi dans quelques minutes et je referai le test.",
    "kv_ya_vistas": "Les clés de votre Gateway ont déjà été remises (sur un autre ordinateur ou pour une autre connexion), donc Nonimo ne peut pas les afficher à nouveau ici. Là où c’est déjà connecté, tout continue de fonctionner. Pour connecter ici : si vous avez le fichier de clés téléchargé à ce moment-là, dites-moi où il se trouve et je l’utiliserai ; sinon, le titulaire du compte peut cliquer sur « {regenerar} » dans « {pagina} », puis dites-le-moi et je continuerai. Attention : avec de nouvelles clés, les anciennes cessent de fonctionner au bout de quelques minutes, y compris là où c’était déjà connecté.",
    "cf_licencia": "L’abonnement de votre Gateway est résilié ou a expiré, donc je n’ai rien modifié dans votre app. Pour le réactiver, allez sur « {pagina} » (ou demandez-le au titulaire du compte), puis dites-le-moi et je referai le test.",
    "cm_aplicando": "Votre clé {prov} est enregistrée et votre Gateway est en train de la prendre en compte, donc je n’ai encore rien modifié dans votre app. Je la reteste moi-même dans un instant ; vous n’avez rien à faire."
  },
  "it": {
    "cm_proyecto": "{prov} non ha accettato la chiave che c’era nel tuo progetto, quindi non ho cambiato nulla nella tua app.",
    "cm_gateway": "{prov} non ha accettato la chiave salvata nel tuo Gateway, quindi non ho cambiato nulla nella tua app.",
    "cm_falta": "Il tuo Gateway non ha ancora una chiave di {prov}, quindi non ho cambiato nulla nella tua app.",
    "cm_tarjeta": "Incolla una chiave valida nel riquadro di Nonimo, dove hai premuto «{boton}» (mai in questa chat); se non ne hai una, creala qui: {enlace}. Appena è salvata, la provo e vado avanti da solo.",
    "cm_panel": "Salva una chiave valida di {prov} nel tuo pannello di Nonimo (mai in questa chat); se non ne hai una, creala qui: {enlace}. Appena è salvata, la provo e vado avanti da solo.",
    "cm_tope": "Dopo 30 minuti {prov} non accetta ancora la chiave del tuo Gateway, quindi ho smesso di aspettare; la tua app resta com’era. Quando avrai salvato una chiave valida, dimmelo e la provo.",
    "cm_ok": "✓ {prov} ha accettato la nuova chiave.",
    "cf_caido": "{prov} al momento non risponde, quindi non ho cambiato nulla nella tua app. Di solito si risolve da solo in pochi minuti: quando vuoi, dimmelo e riprovo.",
    "cf_gateway": "Al momento non riesco a raggiungere il tuo Gateway, quindi non ho cambiato nulla nella tua app. Dimmelo tra qualche minuto e riprovo.",
    "cf_plan": "Il tuo periodo di prova è terminato, quindi non ho cambiato nulla nella tua app. Per continuare, aggiungi un metodo di pagamento nella pagina «{pagina}», poi dimmelo e riprovo.",
    "cf_otro": "La prova attraverso il tuo Gateway non è andata a buon fine, quindi non ho cambiato nulla nella tua app. Dimmelo tra qualche minuto e riprovo.",
    "kv_ya_vistas": "Le chiavi del tuo Gateway sono già state consegnate (su un altro computer o per un altro collegamento), quindi Nonimo non può mostrarle di nuovo qui. Dove è già collegato, tutto continua a funzionare. Per collegarlo qui: se hai il file delle chiavi scaricato allora, dimmi dov’è e lo uso; altrimenti il titolare dell’account può premere «{regenerar}» in «{pagina}» e, quando l’ha fatto, dimmelo e vado avanti. Attenzione: con le chiavi nuove, quelle vecchie smettono di funzionare dopo pochi minuti, anche dove era già collegato.",
    "cf_licencia": "L’abbonamento del tuo Gateway è stato disdetto o è scaduto, quindi non ho cambiato nulla nella tua app. Per riattivarlo, vai su «{pagina}» (o chiedilo al titolare dell’account), poi dimmelo e riprovo.",
    "cm_aplicando": "La tua chiave di {prov} è salvata e il tuo Gateway la sta ancora applicando, quindi non ho ancora cambiato nulla nella tua app. La riprovo da solo tra un momento; non devi fare nulla."
  },
  "pt": {
    "cm_proyecto": "{prov} não aceitou a chave que estava no seu projeto, por isso não alterei nada na sua aplicação.",
    "cm_gateway": "{prov} não aceitou a chave guardada no seu Gateway, por isso não alterei nada na sua aplicação.",
    "cm_falta": "O seu Gateway ainda não tem uma chave de {prov}, por isso não alterei nada na sua aplicação.",
    "cm_tarjeta": "Cole uma chave válida no cartão do Nonimo, onde clicou em «{boton}» (nunca neste chat); se não tem uma, crie-a aqui: {enlace}. Assim que a guardar, testo-a e continuo sozinho.",
    "cm_panel": "Guarde uma chave válida de {prov} no seu painel do Nonimo (nunca neste chat); se não tem uma, crie-a aqui: {enlace}. Assim que a guardar, testo-a e continuo sozinho.",
    "cm_tope": "Passaram 30 minutos e {prov} continua a não aceitar a chave do seu Gateway, por isso deixei de esperar; a sua aplicação continua igual. Quando tiver guardado uma chave válida, diga-me e eu testo-a.",
    "cm_ok": "✓ {prov} aceitou a nova chave.",
    "cf_caido": "{prov} não está a responder neste momento, por isso não alterei nada na sua aplicação. Costuma resolver-se sozinho em poucos minutos: quando quiser, diga-me e volto a testar.",
    "cf_gateway": "Neste momento não consigo comunicar com o seu Gateway, por isso não alterei nada na sua aplicação. Diga-me daqui a uns minutos e volto a testar.",
    "cf_plan": "O seu período de teste terminou, por isso não alterei nada na sua aplicação. Para continuar, adicione um método de pagamento na página «{pagina}» e depois diga-me e volto a testar.",
    "cf_otro": "O teste através do seu Gateway não correu bem, por isso não alterei nada na sua aplicação. Diga-me daqui a uns minutos e volto a testar.",
    "kv_ya_vistas": "As chaves do seu Gateway já foram entregues (noutro computador ou para outra ligação), por isso o Nonimo não as pode mostrar outra vez aqui. Onde já está ligado, tudo continua a funcionar. Para ligar aqui: se tem o ficheiro de chaves que foi descarregado na altura, diga-me onde está e eu uso-o; se não, o titular da conta pode clicar em «{regenerar}» em «{pagina}» e, quando o tiver feito, diga-me e eu continuo. Atenção: com chaves novas, as antigas deixam de funcionar em poucos minutos, também onde já estava ligado.",
    "cf_licencia": "A subscrição do seu Gateway foi cancelada ou expirou, por isso não alterei nada na sua aplicação. Para a reativar, entre em «{pagina}» (ou peça ao titular da conta) e depois diga-me e volto a testar.",
    "cm_aplicando": "A sua chave de {prov} está guardada e o seu Gateway ainda a está a aplicar, por isso ainda não alterei nada na sua aplicação. Volto a testá-la sozinho daqui a pouco; não precisa de fazer nada."
  },
  "pt-br": {
    "cm_proyecto": "{prov} não aceitou a chave que estava no seu projeto, então não mudei nada no seu aplicativo.",
    "cm_gateway": "{prov} não aceitou a chave salva no seu Gateway, então não mudei nada no seu aplicativo.",
    "cm_falta": "Seu Gateway ainda não tem uma chave de {prov}, então não mudei nada no seu aplicativo.",
    "cm_tarjeta": "Cole uma chave válida no cartão do Nonimo, onde você clicou em “{boton}” (nunca neste chat); se não tiver uma, crie aqui: {enlace}. Assim que ela for salva, eu testo e sigo sozinho.",
    "cm_panel": "Salve uma chave válida de {prov} no seu painel do Nonimo (nunca neste chat); se não tiver uma, crie aqui: {enlace}. Assim que ela for salva, eu testo e sigo sozinho.",
    "cm_tope": "Já se passaram 30 minutos e {prov} ainda não aceita a chave do seu Gateway, então parei de esperar; seu aplicativo continua igual. Quando tiver salvo uma chave válida, me avise que eu testo.",
    "cm_ok": "✓ {prov} aceitou a nova chave.",
    "cf_caido": "{prov} não está respondendo agora, então não mudei nada no seu aplicativo. Isso costuma se resolver sozinho em poucos minutos: quando quiser, me avise que eu testo de novo.",
    "cf_gateway": "Não estou conseguindo falar com o seu Gateway agora, então não mudei nada no seu aplicativo. Me avise daqui a alguns minutos que eu testo de novo.",
    "cf_plan": "Seu período de teste terminou, então não mudei nada no seu aplicativo. Para continuar, adicione uma forma de pagamento na página “{pagina}” e depois me avise que eu testo de novo.",
    "cf_otro": "O teste pelo seu Gateway não deu certo, então não mudei nada no seu aplicativo. Me avise daqui a alguns minutos que eu testo de novo.",
    "kv_ya_vistas": "As chaves do seu Gateway já foram entregues (em outro computador ou para outra conexão), então o Nonimo não pode mostrá-las de novo aqui. Onde já está conectado, tudo continua funcionando. Para conectar aqui: se você tem o arquivo de chaves que foi baixado na época, me diga onde ele está que eu uso; se não, o titular da conta pode clicar em “{regenerar}” em “{pagina}” e, depois disso, me avise que eu sigo. Atenção: com chaves novas, as antigas param de funcionar em poucos minutos, inclusive onde já estava conectado.",
    "cf_licencia": "A assinatura do seu Gateway foi cancelada ou expirou, então não mudei nada no seu aplicativo. Para reativar, entre em “{pagina}” (ou peça ao titular da conta) e depois me avise que eu testo de novo.",
    "cm_aplicando": "Sua chave de {prov} já está salva e o seu Gateway ainda está aplicando, então ainda não mudei nada no seu aplicativo. Eu testo de novo sozinho daqui a pouco; você não precisa fazer nada."
  }
};
for (const [l, t] of Object.entries(ENSAYO_027)) Object.assign({ en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR }[l], t);

/** (0.2.7, tercera revisión I-B) The link to the website's subscription page as each market's footer names it (nonimo-web
 *  src/textos/<idioma>.ts footer.subscription and the market exceptions in src/textos/index.ts: pt-br, de-ch, de-lu). Germany (and
 *  Austria, and an unknown German market) «Verträge hier kündigen» (§312k BGB); Switzerland and Luxembourg the neutral label. */
const ENLACE_DE_SUSCRIPCION = Object.freeze({ en: 'Manage or cancel subscription', es: 'Gestionar o cancelar la suscripción', de: 'Verträge hier kündigen',
  'de-ch': 'Abo verwalten oder kündigen', 'de-lu': 'Abo verwalten oder kündigen', fr: 'Gérer ou résilier l’abonnement', it: 'Gestisci o disdici l’abbonamento',
  pt: 'Gerir ou cancelar a subscrição', 'pt-br': 'Gerenciar ou cancelar a assinatura' });
/** The name for a sentence in `idioma` (the catalogue's: en, es, es-vos, de…): the account holder's market when it speaks that language. */
export function enlaceDeSuscripcion(idioma, mercado = null) {
  const base = String(idioma ?? 'en').slice(0, 2);
  const m = typeof mercado === 'string' ? mercado.toLowerCase() : '';
  if (m.slice(0, 2) === base && Object.hasOwn(ENLACE_DE_SUSCRIPCION, m)) return ENLACE_DE_SUSCRIPCION[m];
  if (idioma === 'pt-br') return ENLACE_DE_SUSCRIPCION['pt-br'];
  return ENLACE_DE_SUSCRIPCION[base] ?? ENLACE_DE_SUSCRIPCION.en;
}

/** The REAL names the person sees, by market (as `lenguaDelServidor` gives it), from the deployed Worker (nonimo-web orq53-salida 888113a):
 *  [«Tu Gateway» page title, its confirm button, the subject of the email «Conecta tu asistente»]. The email goes in the ACCOUNT's market. */
export const NOMBRES_DEL_MERCADO = Object.freeze({
  "en": [
    "Your Gateway",
    "Yes, connect",
    "Your Gateway: link your AI assistant"
  ],
  "en-gb": [
    "Your Gateway",
    "Yes, link it up",
    "Link your AI assistant with your Gateway"
  ],
  "en-us": [
    "My Gateway",
    "Yes, hook it up",
    "Link your AI assistant to your Gateway"
  ],
  "en-au": [
    "Your Nonimo Gateway",
    "Yep, connect it",
    "Connect your AI assistant to your Gateway"
  ],
  "en-ie": [
    "Your Gateway here",
    "Yes, link it",
    "Link your AI assistant up with your Gateway"
  ],
  "es": [
    "Tu Gateway",
    "Sí, conectar",
    "Conecta tu asistente de IA a tu Gateway"
  ],
  "es-mx": [
    "Tu Gateway",
    "Sí, conéctalo",
    "Vincula tu asistente de IA con tu Gateway"
  ],
  "es-ar": [
    "Tu Gateway",
    "Sí, conectar",
    "Sumá tu asistente de IA a tu Gateway"
  ],
  "es-co": [
    "Tu Gateway",
    "Sí, conectarlo",
    "Conecta tu asistente de IA a tu Gateway"
  ],
  "es-cl": [
    "Tu Gateway",
    "Sí, conectar",
    "Conecta un asistente de IA a tu Gateway"
  ],
  "es-pe": [
    "Tu Gateway",
    "Sí, conectar",
    "Vincula tu asistente de IA a tu Gateway"
  ],
  "es-uy": [
    "Tu Gateway",
    "Sí, conectalo",
    "Vinculá tu asistente de IA con tu Gateway"
  ],
  "es-pa": [
    "Tu Gateway",
    "Sí, conéctalo",
    "Tu Gateway: vincula tu asistente de IA"
  ],
  "de": [
    "Ihr Gateway",
    "Ja, verbinden",
    "Verbinden Sie Ihren KI-Assistenten mit Ihrem Gateway"
  ],
  "de-ch": [
    "Mein Gateway",
    "Ja, anschliessen",
    "KI-Assistent an Ihr Gateway anbinden"
  ],
  "de-lu": [
    "Gateway-Übersicht",
    "Ja, anbinden",
    "KI-Assistent an Ihr Gateway anbinden"
  ],
  "fr": [
    "Votre Gateway",
    "Oui, connecter",
    "Connectez votre assistant IA à votre Gateway"
  ],
  "fr-ch": [
    "Votre Gateway Nonimo",
    "Oui, brancher",
    "Reliez votre assistant IA à votre Gateway"
  ],
  "fr-lu": [
    "Gateway Nonimo",
    "Oui, relier",
    "Reliez votre assistant IA à votre Gateway"
  ],
  "it": [
    "Il tuo Gateway",
    "Sì, collega",
    "Collega il tuo assistente di IA al tuo Gateway"
  ],
  "pt": [
    "O seu Gateway",
    "Sim, ligar",
    "Ligue o seu assistente de IA ao seu Gateway"
  ],
  "pt-br": [
    "Seu Gateway",
    "Sim, pode conectar",
    "Conecte seu assistente de IA ao seu Gateway"
  ]
});


const TODOS = { en: EN, es: ES, 'es-vos': ES_VOS, de: DE, fr: FR, it: IT, pt: PT, 'pt-br': PT_BR };

/** A text for the person, in their language, with its {holes} filled. Unknown key → English; missing hole → left empty. */
export function texto(ctxOEnv, clave, vars = {}) {
  const l = ctxOEnv?.lang ?? idiomaDe(ctxOEnv?.env ?? ctxOEnv ?? process.env);
  const t = (TODOS[l] ?? EN)[clave] ?? EN[clave] ?? clave;
  return t.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
}
export const claves = () => Object.keys(EN);
export const catalogo = (l) => TODOS[l];

/** (0.2.5) The language object for `texto`: `conectar --idioma` (ctx.idioma) wins over the system's, as it already does for the Worker. */
export const lenguaDe = (ctx) => (ctx?.idioma ? { NONIMO_LANG: String(ctx.idioma) } : (ctx?.env ?? process.env));
/** (0.2.5) {pagina, boton, asunto} as the person sees them in their market (falls back to the base language, then English). */
/** The «update» button of «Tu Gateway» (nonimo-web alojado-textos-gestionar.js `actualizar`, fc037a170): the same in every market of a
 *  language except en-gb. */
export const BOTON_ACTUALIZAR = Object.freeze({ en: 'Update', 'en-gb': 'Update now', es: 'Actualizar', de: 'Aktualisieren', fr: 'Mettre à jour', it: 'Aggiorna', pt: 'Atualizar' });
/** (0.2.7, ensayo) The «regenerar» button of «Tu Gateway» as each market reads it (nonimo-web reportes/src/alojado-textos-mercados.js,
 *  key `regenerar`, 22 markets, checked 13-dic). */
export const BOTON_REGENERAR = Object.freeze({"de-ch": "Neue Schlüssel anlegen", "de-lu": "Schlüssel neu erzeugen", "de": "Neue Schlüssel erstellen", "en-au": "Generate new keys", "en-gb": "Generate new keys", "en-ie": "Get new keys", "en-us": "Generate new keys", "en": "Generate new keys", "es-ar": "Generar claves nuevas", "es-cl": "Generar nuevas claves", "es-co": "Generar claves nuevas", "es-mx": "Generar claves nuevas", "es-pa": "Generar claves nuevas", "es-pe": "Generar claves nuevas", "es-uy": "Generar claves nuevas", "es": "Generar claves nuevas", "fr-ch": "Créer de nouvelles clés", "fr-lu": "Renouveler les clés", "fr": "Générer de nouvelles clés", "it": "Genera nuove chiavi", "pt-br": "Gerar novas chaves", "pt": "Gerar chaves novas"});
export function nombresDelMercado(env = process.env, explicita = null) {
  const m = lenguaDelServidor(env, explicita);
  const [pagina, boton, asunto] = NOMBRES_DEL_MERCADO[m] ?? NOMBRES_DEL_MERCADO[m.slice(0, 2)] ?? NOMBRES_DEL_MERCADO.en;
  return { pagina, boton, asunto, actualizar: BOTON_ACTUALIZAR[m] ?? BOTON_ACTUALIZAR[m.slice(0, 2)] ?? BOTON_ACTUALIZAR.en,
    regenerar: BOTON_REGENERAR[m] ?? BOTON_REGENERAR[m.slice(0, 2)] ?? BOTON_REGENERAR.en };
}

/** (0.2.5) What the PERSON reads, from any tool: the catalogue, in their language (`--idioma` or the environment), with the real name of
 *  «Tu Gateway» of that language as {pagina}. Everything for the person goes through here or `texto`; lines for the assistant stay English. */
export function paraLaPersona(ctx, clave, vars = {}) {
  const env = lenguaDe(ctx);
  return texto(env, clave, { ...nombresDelMercado(env), ...vars });
}

/** (0.2.5) The language of the «connect your assistant» email, as the Worker gives it (nonimo-web orq53-gw-workers 050ca56,
 *  `lenguaDelCorreoDeConectar`): `lengua` in the answer to `iniciar` when the linking starts by Gateway id (never when it starts by email,
 *  so as not to tell whether that email is a customer). A market of NOMBRES_DEL_MERCADO, or null: then the code sentence does not quote
 *  the subject. (Subjects checked against that commit's `correoDeConectar`, 22 markets, 10-dic.) */
export const CAMPOS_DEL_MERCADO_DEL_TITULAR = Object.freeze(['lengua']);
export function mercadoDelTitular(json) {
  for (const c of CAMPOS_DEL_MERCADO_DEL_TITULAR) {
    const v = String(json?.[c] ?? '').toLowerCase().replace('_', '-');
    if (Object.hasOwn(NOMBRES_DEL_MERCADO, v)) return v;
  }
  return null;
}
