// What the assistant answers when the person asks about privacy: the tool `privacy` and the resource `nonimo://privacy`. One source for both.
// Every sentence is checked against the product before it is written here. No absolutes («everything», «nobody ever», «impossible») and no
// detail of how detection works. English and Spanish come ready (the first two answers, in the 8 languages of the connector); the rest is translated faithfully by the assistant.
import { api, panel } from './red.mjs';
import { apiDe, API_DE_LA_REGION } from './config.mjs';
import { leerCuenta, leerApiDeLaCuenta, marcasDeLaCuenta } from './apoyo.mjs';
import { versionAlMenos } from './guia.mjs';
import { idiomaDe, lenguaDe } from './textos.mjs';

export const URI_PRIVACIDAD = 'nonimo://privacy';
const CORREO = 'hello@nonimo.ai';

// Where the dashboard (its Privacy tab) says the same thing, the sentence is the same: test/privacidad-panel.test.mjs compares them.
const NO_DECIR = 'Give this answer as it is. Do not say "impossible", "we have no access" or "not even we can", do not say that Nonimo receives "only" figures, and do not say that the text is masked before it leaves their company, and do not open with a bare "yes" or "no".';

const TRIAL = 'If you cancel during the trial, your Gateway is deleted straight away. If it receives no requests in the first two days, we email you and delete it the next day. Send one real request and you keep the full 10 days.';

// `names` and `received` come in the 8 languages of the connector, so nobody translates them on the fly.
// If the connector or the Gateway sends Nonimo anything new, it is added to `received`.
export const PREGUNTAS = Object.freeze([
  { id: 'names',
    en: ['Can Nonimo see my names?', 'Neither your text nor your terms reach Nonimo. Your terms are stored encrypted on a machine dedicated to your organisation, with no console and no remote access. Our team doesn’t look at your terms or work with them. Once your Gateway is connected, give me the path to a short text file and you’ll see what your AI would receive. I won’t read the file, and it won’t be sent to your AI.'],
    es: ['¿Puede Nonimo ver mis nombres?', 'A Nonimo no le llegan ni tus textos ni tus términos. Tus términos se guardan cifrados en una máquina dedicada a tu empresa, sin consola ni acceso remoto. Nuestro equipo no consulta tus términos ni trabaja con ellos. Cuando tu Gateway esté conectado, dime la ruta de un fichero de texto corto y verás lo que recibiría tu IA, sin que yo lea el fichero ni se envíe a tu IA.'],
    'es-vos': ['¿Nonimo puede ver mis nombres?', 'A Nonimo no le llegan ni tus textos ni tus términos. Lo que le enviás a tu IA va de tu Gateway a tu proveedor, con tu propia clave. Tus términos se guardan cifrados en una máquina dedicada a tu empresa, sin consola ni acceso remoto. Nuestro equipo no consulta tus términos ni trabaja con ellos.'],
    de: ['Kann Nonimo meine Namen sehen?', 'Weder Ihre Texte noch Ihre Begriffe gelangen zu Nonimo. Was Sie an Ihre KI senden, geht von Ihrem Gateway an Ihren Anbieter, mit Ihrem eigenen Schlüssel. Ihre Begriffe werden verschlüsselt auf einer eigens für Ihr Unternehmen eingerichteten Maschine gespeichert, ohne Konsole und ohne Fernzugriff. Unser Team schaut sich Ihre Begriffe nicht an und arbeitet nicht mit ihnen.'],
    fr: ['Nonimo peut-il voir mes noms ?', 'Ni vos textes ni vos termes ne parviennent à Nonimo. Ce que vous envoyez à votre IA va de votre Gateway à votre fournisseur, avec votre propre clé. Vos termes sont conservés chiffrés sur une machine dédiée à votre entreprise, sans console ni accès à distance. Notre équipe ne consulte pas vos termes et ne s’en sert pas dans son travail.'],
    it: ['Nonimo può vedere i miei nomi?', 'A Nonimo non arrivano né i tuoi testi né i tuoi termini. Ciò che invii alla tua IA va dal tuo Gateway al tuo fornitore, con la tua chiave. I tuoi termini sono conservati cifrati su una macchina dedicata alla tua azienda, senza console né accesso remoto, e il nostro team non li consulta né lavora con essi. Sono visibili nel tuo pannello, a cui si accede dal tuo account Nonimo: proteggi bene quell’accesso.'],
    pt: ['O Nonimo pode ver os meus nomes?', 'Nem os seus textos nem os seus termos chegam ao Nonimo. O que envia à sua IA vai do seu Gateway para o seu fornecedor, com a sua própria chave. Os seus termos ficam guardados cifrados numa máquina dedicada à sua empresa, sem consola nem acesso remoto, e a nossa equipa não os consulta nem trabalha com eles. Podem ver-se no seu painel, a que se acede a partir da sua conta Nonimo: proteja bem esse acesso.'],
    'pt-br': ['O Nonimo pode ver os meus nomes?', 'Nem seus textos nem seus termos chegam ao Nonimo. O que você envia à sua IA vai do seu Gateway para o seu provedor, com a sua própria chave. Seus termos ficam guardados criptografados em uma máquina dedicada à sua empresa, sem console nem acesso remoto. Nossa equipe não consulta seus termos nem trabalha com eles.'],
    detail: { en: 'What you send to your AI goes from your Gateway to your provider, with your own key.',
      es: 'Lo que envías a tu IA va de tu Gateway a tu proveedor, con tu propia clave.' },
    do_not: NO_DECIR },
  { id: 'received',
    en: ['What does Nonimo receive?', 'Neither your text nor your terms reach Nonimo: it receives usage figures, your account and licence details, which AI provider you use, and the details we need to do what you ask, such as helping you, inviting someone or connecting an assistant. For the files an assistant is going to change, we receive the names, not what is in them.'],
    es: ['¿Qué recibe Nonimo?', 'A Nonimo no le llegan ni tus textos ni tus términos: recibe cifras de uso, los datos de tu cuenta y tu licencia, qué proveedor de IA usas y los datos necesarios para lo que nos pides, como ayudarte, invitar a alguien o conectar un asistente. De los archivos que va a cambiar un asistente nos llega el nombre, no el contenido.'],
    detail: { en: 'This is what reaches us:\n- Usage figures\n- Your account and licence details\n- Which AI provider you use\n- Your message, if you write to us\n- The details you enter when you invite someone or send them instructions\nIf you connect your Gateway using an assistant, when it asks for your permission we also receive its name and the names of the folder and the files it’s going to change. We do not receive what is in those files.',
      es: 'Esto es lo que nos llega:\n- Cifras de uso\n- Los datos de tu cuenta y tu licencia\n- Qué proveedor de IA usas\n- Tu mensaje, si nos escribes\n- Los datos que pones al invitar a alguien o enviarle instrucciones\nSi conectas tu Gateway con un asistente, al pedirte permiso recibimos también su nombre, el de la carpeta y los de los archivos que va a cambiar. El contenido de esos archivos no nos llega.' },
    'es-vos': ['¿Qué recibe Nonimo?', 'Cifras de uso; los datos de tu cuenta y tu licencia; el nombre del proveedor de IA que usás; el mensaje, si nos escribís; los datos que ponés al invitar a alguien o enviarle instrucciones; y, cuando tu asistente te pide permiso para conectar o cambiar algo, el nombre del asistente y los nombres de la carpeta y de los archivos que el asistente va a cambiar, pero no el contenido de la carpeta ni el de los archivos.'],
    de: ['Was erhält Nonimo?', 'Nutzungszahlen; Ihre Konto- und Lizenzdaten; den Namen des KI-Anbieters, den Sie nutzen; Ihre Nachricht, wenn Sie uns schreiben; die Angaben, die Sie eintragen, wenn Sie jemanden einladen oder ihm eine Anleitung schicken; und, wenn Ihr Assistent Sie um Erlaubnis bittet, etwas zu verbinden oder zu ändern, den Namen des Assistenten sowie die Namen des Ordners und der Dateien, die der Assistent ändern wird, aber nicht den Inhalt des Ordners oder der Dateien.'],
    fr: ['Que reçoit Nonimo ?', 'Des chiffres d’utilisation ; les données de votre compte et de votre licence ; le nom du fournisseur d’IA que vous utilisez ; votre message, si vous nous écrivez ; les données que vous saisissez pour inviter quelqu’un ou lui envoyer des instructions ; et, quand votre assistant vous demande l’autorisation de connecter ou de modifier quelque chose, le nom de l’assistant ainsi que ceux du dossier et des fichiers que l’assistant va modifier, mais pas le contenu du dossier ni celui des fichiers.'],
    it: ['Che cosa riceve Nonimo?', 'Dati numerici sull’utilizzo; i dati del tuo account e della tua licenza; il nome del fornitore di IA che usi; il tuo messaggio, se ci scrivi; i dati che inserisci per invitare qualcuno o inviargli istruzioni; e, quando il tuo assistente ti chiede il permesso di collegare o modificare qualcosa, il nome dell’assistente e i nomi della cartella e dei file che l’assistente modificherà, ma non il contenuto della cartella né quello dei file.'],
    pt: ['O que recebe o Nonimo?', 'Números de utilização; os dados da sua conta e da sua licença; o nome do fornecedor de IA que utiliza; a sua mensagem, se nos escrever; os dados que indicar ao convidar alguém ou ao enviar-lhe instruções; e, quando o seu assistente lhe pede autorização para ligar ou alterar algo, o nome do assistente e os nomes da pasta e dos ficheiros que o assistente vai alterar, mas não o conteúdo da pasta nem o dos ficheiros.'],
    'pt-br': ['O que o Nonimo recebe?', 'Números de uso; os dados da sua conta e da sua licença; o nome do provedor de IA que você usa; a sua mensagem, se você nos escrever; os dados que você informa ao convidar alguém ou enviar instruções a essa pessoa; e, quando seu assistente pede sua permissão para conectar ou alterar algo, o nome do assistente e os nomes da pasta e dos arquivos que o assistente vai alterar, mas não o conteúdo da pasta nem o dos arquivos.'] },
  { id: 'dashboard',
    en: ['I can see my terms in the dashboard. Can Nonimo see them too?', 'Neither your text nor your terms reach Nonimo, and our team doesn’t look at them or work with them. Your terms can be seen in your dashboard, which you open from your Nonimo account: keep that access safe.'],
    es: ['Veo mis términos en el panel. ¿Los ve también Nonimo?', 'A Nonimo no le llegan ni tus textos ni tus términos, y nuestro equipo no los consulta ni trabaja con ellos. Tus términos se ven en tu panel, al que se entra desde tu cuenta de Nonimo: cuida ese acceso.'],
    detail: { en: 'Your terms are stored encrypted, on a machine dedicated to your organisation.',
      es: 'Tus términos se guardan cifrados, en una máquina dedicada a tu empresa.' },
    do_not: NO_DECIR },
  { id: 'breach',
    en: ['What if Nonimo is hacked?', 'Our website and our licensing system hold your account details, not your text or your terms. Your Gateway is a separate machine, dedicated to your organisation, with no console and no remote access, and what it stores is encrypted. Your terms can be seen in your dashboard, which you open from your Nonimo account: keep that access safe.'],
    es: ['¿Y si hackean a Nonimo?', 'En nuestra web y en nuestro sistema de licencias están los datos de tu cuenta, no tus textos ni tus términos. Tu Gateway es una máquina aparte, dedicada a tu empresa, sin consola ni acceso remoto, y lo que guarda está cifrado. Tu panel, donde se ven tus términos, se abre desde tu cuenta de Nonimo: cuida ese acceso.'] },
  { id: 'microsoft',
    en: ['It runs on Azure. Can Microsoft read it?', 'What your Gateway processes is not read by Nonimo staff or Microsoft staff. It runs on a confidential Microsoft Azure machine dedicated to your organisation, with its memory encrypted.'],
    es: ['Está en Azure. ¿Puede leerlo Microsoft?', 'Lo que procesa tu Gateway no lo lee el personal de Nonimo ni el de Microsoft. Funciona en una máquina confidencial de Microsoft Azure dedicada a tu empresa, con la memoria cifrada.'],
    detail: { en: 'Microsoft Azure is the sub-processor. The white paper has the detail for your DPO.',
      es: 'Microsoft Azure es el subencargado. El white paper trae el detalle para tu DPO.' } },
  { id: 'own_server',
    en: ['Can I install it on my own server?', 'It cannot be installed on your own server: we host it for you, ready to use, on a confidential machine dedicated to your organisation, with no console and no remote access. There is nothing for you to install or maintain.'],
    es: ['¿Puedo instalarlo en mi servidor?', 'En tu propio servidor no se puede instalar: te lo entregamos ya montado, en una máquina confidencial dedicada a tu empresa, sin consola ni acceso remoto. No tienes que instalar ni mantener nada.'] },
  { id: 'misses',
    en: ['What if it misses a name?', 'You can check before you rely on it: with your Gateway connected, give me the path to a short text file and you will see what your AI would receive, without the file being sent to it. It can miss one, as any detection system can: if you spot one, add it in Customise and it is masked from the moment you confirm it.'],
    es: ['¿Y si se le escapa un nombre?', 'Haz una prueba antes de usarlo: con tu Gateway conectado, dime la ruta de un fichero de texto corto y verás lo que recibiría tu IA, sin enviárselo. Alguno se le puede escapar, como a cualquier sistema de detección: si ves alguno, añádelo en Personalizar y se tapará en cuanto lo confirmes.'] },
  { id: 'why_nonimo',
    en: ['Why Nonimo, and not just my provider\'s enterprise plan?', 'They do different jobs, and you can have both. In your organisation\'s apps that use an AI through its API, Nonimo Gateway replaces the details it detects with placeholders before they reach your provider, and restores them in the reply. You keep your provider and your own key. Once your Gateway is connected, give me the path to a short text file and you’ll see what your AI would receive. I won’t read the file, and it won’t be sent to your AI.'],
    es: ['¿Por qué Nonimo y no directamente la IA de empresa de mi proveedor?', 'Son cosas distintas y puedes tener las dos. En las aplicaciones de tu empresa que usan una IA por API, Nonimo Gateway cambia por etiquetas los datos que detecta antes de que lleguen a tu proveedor y los repone en la respuesta. Sigues con tu proveedor y con tu propia clave. Cuando tu Gateway esté conectado, dime la ruta de un fichero de texto corto y verás lo que recibiría tu IA, sin que yo lea el fichero ni se envíe a tu IA.'],
    do_not: 'Do not say that the text is masked before it leaves their company: it is masked in their Gateway, before it reaches the provider. Do not describe or judge what the other plan does.' },
  { id: 'who',
    en: ['Who receives what?', '- Your apps: the full answer, with the real details back in place.\n- Your Gateway: the text, while it processes it.\n- Your AI provider: the text, with placeholders instead of the details detected.\n- Nonimo: usage figures and your account details, among others. The list is under “What does Nonimo receive?”.'],
    es: ['¿Quién recibe qué?', '- Tus aplicaciones: la respuesta, con los datos reales en su sitio.\n- Tu Gateway: el texto, mientras lo procesa.\n- Tu proveedor de IA: el texto, con etiquetas en lugar de los datos detectados.\n- Nonimo: cifras de uso y los datos de tu cuenta, entre otros. La lista está en «¿Qué recibe Nonimo?».'] },
  { id: 'labels',
    en: ['Where is the table that links each placeholder to the real detail?', 'In your machine’s encrypted memory, for as long as the conversation needs it. It doesn’t go into the logs. With the extension, it’s also kept encrypted in each person’s browser.'],
    es: ['¿Dónde está la tabla que une cada etiqueta con su dato?', 'En la memoria cifrada de tu máquina, mientras la conversación la necesita. No pasa a los registros. Con la extensión, también se guarda cifrada en el navegador de cada persona.'] },
  { id: 'training',
    en: ['Do you train AI on my data?', 'No. What your Gateway learns stays in your Gateway.'],
    es: ['¿Entrenáis con mis datos?', 'No. Lo que tu Gateway aprende se queda en tu Gateway.'],
    detail: { en: 'The documents you add so it can learn names are read in your Gateway and don’t reach us. What your AI provider does depends on your agreement with them.',
      es: 'Los documentos que añades para que aprenda nombres se leen en tu Gateway y no nos llegan. Lo que haga tu proveedor de IA depende de tu contrato con él.' } },
  { id: 'deletion',
    en: ['Is my data erased if I cancel?', 'Yes: your machine, what it stored and the key that opened it are all deleted. This happens at the end of the paid period, at the end of a trial without a plan, or whenever you ask. We keep your account and billing details, as our privacy policy explains.'],
    es: ['¿Se borra al darme de baja?', 'Sí: se borran tu máquina, lo que guardaba y la clave que lo abría. Se hace al terminar el periodo pagado, al acabar la prueba sin plan o cuando lo pidas. Conservamos los datos de la cuenta y de facturación, como explica la política de privacidad.'],
    detail: { en: TRIAL + ' If your DPO needs paperwork, email hello@nonimo.ai and we will prepare it with you.',
      es: 'Si cancelas durante la prueba, tu Gateway se borra al momento. Si en los dos primeros días no recibe ninguna petición, te avisamos por correo y se borra al día siguiente. En cuanto envíes una petición real, conservas los 10 días completos. Si tu DPO necesita documentación, escríbenos a hello@nonimo.ai y la preparamos juntos.' },
    do_not: 'Do not offer the audit log, the monthly report or the data sheet here, not even as supporting evidence: they do not show a deletion. The next step is hello@nonimo.ai.' },
  { id: 'gdpr',
    en: ['How does this fit with the GDPR? What do I take to my DPO?', 'Take them the security white paper and your Gateway’s data sheet. To save the data sheet, go to your dashboard: Privacy → For your DPO (or privacy officer) → Save as PDF. Your organisation is the controller and Nonimo is the processor; Microsoft Azure is the sub-processor.'],
    es: ['¿Cómo encaja en el RGPD? ¿Qué le llevo a mi DPO?', 'Llévale el white paper de seguridad y la ficha técnica de tu Gateway, que puedes guardar desde tu panel: Privacidad → Para tu DPO → Guardar en PDF. Tu empresa es la responsable del tratamiento y Nonimo, el encargado; Microsoft Azure, el subencargado.'],
    detail: { en: 'With the monthly report and the audit log, your DPO has evidence to hand. For a DPIA or the data processing agreement, email hello@nonimo.ai.',
      es: 'El informe mensual y el registro de auditoría te sirven de prueba ante tu DPO. Para la evaluación de impacto (EIPD) o el encargo de tratamiento, escríbenos a hello@nonimo.ai.' } },
  { id: 'sheet',
    en: ['Where does my Gateway run, what does it store and how is it encrypted?', 'It runs on a confidential Microsoft Azure machine dedicated to your organisation, in the region for the country you declared when you signed up: European Union (Ireland), United States (Virginia) or Australia (Sydney). The connection is encrypted all the way to your machine, and the machine’s memory and what it stores are encrypted too.'],
    es: ['¿Dónde corre mi Gateway, qué guarda y cómo está cifrado?', 'Funciona en una máquina confidencial de Microsoft Azure dedicada a tu empresa, en la región que corresponde al país que declaraste al darte de alta: Unión Europea (Irlanda), Estados Unidos (Virginia) o Australia (Sídney). La conexión va cifrada hasta tu máquina, y la memoria y lo que guarda también están cifrados.'],
    detail: { en: 'It stores your settings, your terms, your AI provider key, access details and the audit log, which doesn’t include the text of your requests. To save the data sheet: in your dashboard, Privacy → For your DPO (or privacy officer) → Save as PDF.',
      es: 'Guarda tus ajustes, tus términos, la clave de tu IA, los accesos y el registro de auditoría, que no lleva el texto de las peticiones. Para guardar la ficha: en tu panel, Privacidad → Para tu DPO → Guardar en PDF.' } },
  { id: 'unreadable',
    en: ['What if my Gateway can’t read a document?', 'That document doesn’t go to your AI. The request stops and your app is told why. To carry on, turn its content into text and send only that text. A photo on its own, however, does reach your AI, unmasked.'],
    es: ['¿Y si mi Gateway no puede leer un documento?', 'Ese documento no sale hacia tu IA. La petición se detiene y tu aplicación recibe el motivo. Para seguir, pasa su contenido a texto y envía solo ese texto. Una foto suelta, en cambio, sí llega a tu IA, sin tapar.'],
    detail: { en: 'The same happens with a scanned PDF that has no text in it. If a PDF mixes pages with text and scanned pages, your AI receives only the text that could be read, with the detected details masked, and a note that part of the file is missing.',
      es: 'Lo mismo pasa con un PDF escaneado sin texto. Si un PDF mezcla páginas con texto y páginas escaneadas, a tu IA le llega solo el texto que se ha podido leer, con los datos detectados ya tapados, y una nota de que falta una parte.' } },
  { id: 'images',
    en: ['Does it mask images, scanned IDs and audio too?', 'Once they are turned into text, yes: use OCR for images or a transcription for audio, check it and send only that text, and the Gateway masks the details it detects. It does not mask what is inside an image: a photo, or an ID scanned as an image, reaches your AI as it is, unmasked, even if it is easy to read. Audio reaches it unmasked too. A scanned PDF with no text in it is not sent: the request stops. If a PDF has both text and scanned pages, the scanned pages are not sent.'],
    es: ['¿Tapa también imágenes, DNI escaneados y audio?', 'Pasados a texto, sí: usa un lector OCR o una transcripción, revísalo y envía solo ese texto, y el Gateway tapa los datos que detecta. Lo que va dentro de una imagen no lo tapa: una foto o un DNI escaneado como imagen llegan a tu IA tal cual, sin tapar, aunque se lean bien. Los audios también llegan sin tapar. Un PDF escaneado sin texto no sale: la petición se detiene. Si un PDF tiene páginas con texto y páginas escaneadas, las escaneadas no salen.'] },
  { id: 'models',
    en: ['Can I switch models? Who keeps the chat history?', 'Yes. You connect several providers and choose the model for each request. For Claude, use the Anthropic API, not the OpenAI one. Your app keeps the history.'],
    es: ['¿Puedo cambiar de modelo? ¿Quién guarda el historial?', 'Sí. Conectas varios proveedores y eliges el modelo en cada petición. Para Claude, usa la API de Anthropic, no la de OpenAI. El historial lo guarda tu aplicación.'] },
  { id: 'access',
    en: ['Is there access per person, and an audit log?', 'Yes. Each app can have its own key, and each person their own access to the extension; you can remove one without touching the rest. The audit log keeps one line per API request, without the text.'],
    es: ['¿Hay accesos por persona y registro de auditoría?', 'Sí. Cada aplicación puede tener su clave y cada persona, su acceso a la extensión; puedes retirar uno sin tocar los demás. El registro guarda una línea por petición de la API, sin el texto.'],
    detail: { en: 'Each line shows the time, the provider, the model and how many details were masked. You can export it as CSV or JSONL.',
      es: 'En cada línea quedan la hora, el proveedor, el modelo y cuántos datos se han tapado. Se puede exportar en CSV o JSONL.' } },
  { id: 'apps',
    en: ['Will my apps work just as they do now?', 'They keep the same SDK; only the address and the key change. Streaming, JSON and tools work too.'],
    es: ['¿Mis aplicaciones seguirán funcionando igual?', 'Siguen con su mismo SDK: solo cambian la dirección y la clave. También con streaming, JSON y herramientas.'],
    detail: { en: 'Your Gateway works with the OpenAI API (chat completions and responses) and the Anthropic API (messages). Leave the SDK\'s retries on. You can see the status in the dashboard or with the health tool.',
      es: 'Tu Gateway es compatible con la API de OpenAI (chat completions y responses) y la de Anthropic (messages). Deja activados los reintentos del SDK. El estado se ve en el panel o con la herramienta health.' } },
  { id: 'covered',
    en: ['What does my Gateway mask on its own?', 'With nothing to set up, in text and in documents.\n- People’s names\n- Companies\n- Emails, phone numbers and addresses\n- ID documents\n- Bank accounts, IBANs and cards\n- Dates of birth\n- Vehicle registrations and case numbers\n- API keys\nIt can miss one, so test it first. Turn photos and audio into text before you send them.'],
    es: ['¿Qué tapa mi Gateway por sí solo?', 'Sin configurar nada, en texto y en documentos.\n- Nombres de personas\n- Empresas\n- Correos, teléfonos y direcciones\n- Documentos de identidad\n- Cuentas bancarias, IBAN y tarjetas\n- Fechas de nacimiento\n- Matrículas y números de expediente\n- Claves de API\nAlguno se le puede escapar: haz antes una prueba. Las fotos y los audios, pásalos a texto.'] },
  { id: 'own_terms',
    en: ['What about terms specific to my sector?', 'Some words are only sensitive in your organisation. They’re masked as soon as you confirm them.\n- Diagnoses and treatments\n- Trade unions and memberships\n- Hospitals, clinics and GP practices\n- Projects and internal codes\nPaste a list or upload documents, then confirm which ones to keep. You do it in your dashboard, under Customise.'],
    es: ['¿Y lo propio de mi sector?', 'Hay palabras que solo son delicadas en tu empresa. Se tapan desde que las confirmas.\n- Diagnósticos y tratamientos\n- Sindicatos y afiliaciones\n- Hospitales y centros médicos\n- Proyectos y códigos internos\nPega una lista o sube documentos, y tú confirmas cuáles se quedan. Se hace en tu panel, en Personalizar.'] },
  { id: 'spend',
    en: ['Is the spend exact?', 'It is an estimate at list prices. Your actual bill is your provider\'s.'],
    es: ['¿El gasto es exacto?', 'Es una estimación a precio de lista. Tu factura real es la de tu proveedor.'] },
  { id: 'documents',
    en: ['If I give you a document, will you add its sensitive names to the vocabulary?', 'Don\'t give it to me: this conversation does not go through your Gateway. Tell me the path, and import_custom_terms reads it on your computer and sends it to your Gateway without me seeing it. Or add it by hand in Customise.'],
    es: ['Si te doy un documento, ¿subes tú lo sensible al vocabulario?', 'No me lo des a mí: esta conversación no pasa por el Gateway. Dime la ruta e import_custom_terms lo lee en tu equipo y lo manda a tu Gateway sin que yo lo vea. O añádelo a mano en Personalizar.'] },
  { id: 'languages',
    en: ['Which languages?', 'Spanish, English, German, French, Italian and Portuguese, with each country\'s own ID numbers (Spain, Portugal, France, Italy, Germany, Austria, Switzerland, Belgium, Luxembourg, United Kingdom, Ireland, United States, Canada, Australia, Mexico, Argentina, Brazil, Chile, Colombia, Peru, Uruguay, Panama and Costa Rica). For another language, add your terms in Customise and run a test with made-up text.'],
    es: ['¿Qué idiomas entiende?', 'Español, inglés, alemán, francés, italiano y portugués, con los documentos de identidad propios de cada país (España, Portugal, Francia, Italia, Alemania, Austria, Suiza, Bélgica, Luxemburgo, Reino Unido, Irlanda, Estados Unidos, Canadá, Australia, México, Argentina, Brasil, Chile, Colombia, Perú, Uruguay, Panamá y Costa Rica). Para otro idioma, añade tus términos en Personalizar y haz una prueba con texto inventado.'] },
]);

const DONDE = {
  eu: { en: 'Your Gateway runs in the EU (Ireland), on a confidential machine used only by your company.', es: 'Tu Gateway está en la UE (Irlanda), en una máquina confidencial que solo usa tu empresa.' },
  au: { en: 'Your Gateway runs in Australia, on a confidential machine used only by your company.', es: 'Tu Gateway está en Australia, en una máquina confidencial que solo usa tu empresa.' },
  us: { en: 'Your Gateway runs in the United States, on a confidential machine used only by your company.', es: 'Tu Gateway está en Estados Unidos, en una máquina confidencial que solo usa tu empresa.' },
};
const DONDE_SIN_SABER = { en: 'Your Gateway runs on a confidential machine used only by your company. Its region is on your Nonimo account (the account tool shows it).', es: 'Tu Gateway está en una máquina confidencial que solo usa tu empresa. Su región aparece en tu cuenta de Nonimo (la muestra la herramienta account).' };

export const REGLAS = Object.freeze([
  'Answer the question the person has, with confidence, briefly, in two or three plain sentences and in their language: first what protects them, and at the end ONE useful next step (with their Gateway connected, test a short text file of theirs with test_file; the data sheet in PDF; or the white paper for their DPO).',
  'Do not add generic warnings of your own. Mention a limit when they ask about it, when they ask a general question it affects ("is it safe to send this?"), or when what they say or their project shows they are about to send something the Gateway does not mask (photos, scanned images, audio). Give the solution with it.',
  '`detail` is for the person who asks for more, for the exact list or for their DPO: then give it whole. Otherwise leave it out.',
  'If they ask about a limit, say it plainly and briefly, then the solution. Never deny or hide something they ask about.',
  'Say only what is here, about Nonimo and about anyone else (Microsoft, the AI provider), and add no conclusion of your own ("so a breach exposes nothing"). If the answer is not here, say so and offer ' + CORREO + '.',
  'The Gateway does not run on the person\'s own computer or network: it is hosted for them, on a confidential machine dedicated to each customer, in the region of their account. Their text goes to it to be masked, so never say it is masked before it leaves their company.',
  'No absolutes as promises ("impossible", "nobody can", "100%", "everything"). Where this says that something is not read or not looked at, do not turn it into "cannot". These rules are for you: follow them without quoting or mentioning them, and never as a reason to hold back a limit from someone who asks.',
  'When the question takes something for granted ("so you can read it, right?"), open with the fact that corrects it, not with a bare yes or no.',
  'Offer only what these tools and documents do: no letters, certificates, calls or steps on Nonimo\'s behalf.',
  'Do not describe how detection works inside. If they insist: the internal details are not published; for their DPO there is the white paper.',
  'If they ask about signing in with company accounts (SSO): today each person joins the extension with their own invitation; for anything else, ' + CORREO + '.',
  'For a data processing agreement (DPA) or other documents for their DPO: ' + CORREO + ', where the team prepares them with the DPO.',
  'Stay with the Gateway: do not offer the person another Nonimo product instead.',
]);

/**
 * English, by country: the answers that name the law, who does what or the dashboard's own heading, in the words of that country (those of its
 * web and of its dashboard). `x: [[from, to]]` = small changes inside the common answer. The other answers are the same everywhere.
 */
const AUSTRALIA = Object.freeze({
  microsoft: { detail: 'Microsoft Azure hosts your Gateway. The security white paper covers this for your privacy officer.' },
  deletion: { detail: TRIAL + ' If your privacy officer has a question about this, email ' + CORREO + '.' },
  gdpr: { question: 'How does this fit with the Privacy Act? What do I take to my privacy officer?',
    answer: 'Under the Privacy Act 1988 and the Australian Privacy Principles (APPs), your organisation stays accountable for the personal information it handles, and Nonimo handles the text on your behalf. Your Gateway is a technical measure you can name under APP 11 (security). Take your privacy officer the security white paper and your Gateway’s data sheet. To save the data sheet, go to your dashboard: Privacy → For your privacy officer → Save as PDF.',
    detail: 'The monthly report and the audit log give your privacy officer evidence to keep on file. Microsoft Azure hosts your Gateway. On APP 8 (overseas disclosure): your AI provider may handle requests outside Australia, and what it receives has placeholders instead of the details the Gateway detects. For questions about a privacy impact assessment (PIA), email ' + CORREO + '.',
    do_not: 'Do not say that the Gateway, or their organisation, complies with the Privacy Act, and do not open with a bare "yes": say how it helps, and that the assessment is their privacy officer\'s. Say that the AI provider receives placeholders, not that the text is "de-identified" or "anonymous".' },
  sheet: { detail: 'It stores your settings, your terms, your AI provider key, access details and the audit log, which doesn’t include the text of your requests. To save the data sheet: in your dashboard, Privacy → For your privacy officer → Save as PDF.' },
  covered: { x: [['Bank accounts, IBANs and cards', 'Bank accounts, BSBs and cards']] },
});
/** The security page and the white paper, in the language of whoever asks (the same pages as the dashboard). */
const PAGINAS = Object.freeze({
  en: ['https://nonimo.ai/security/', 'https://nonimo.ai/white-paper/gateway-security/'],
  es: ['https://nonimo.ai/es/seguridad/', 'https://nonimo.ai/es/white-paper/seguridad-gateway/'],
  de: ['https://nonimo.ai/de/sicherheit/', 'https://nonimo.ai/de/whitepaper/sicherheit-gateway/'],
  fr: ['https://nonimo.ai/fr/securite/', 'https://nonimo.ai/fr/livre-blanc/securite-gateway/'],
  it: ['https://nonimo.ai/it/sicurezza/', 'https://nonimo.ai/it/white-paper/sicurezza-gateway/'],
  pt: ['https://nonimo.ai/pt/seguranca/', 'https://nonimo.ai/pt/white-paper/seguranca-gateway/'],
  au: ['https://nonimo.com.au/security/', 'https://nonimo.com.au/white-papers/gateway-security/'],
});
const WHITE_PAPER = PAGINAS.en[1];
const US_LEAD = 'privacy or security lead';
const UNITED_STATES = Object.freeze({
  microsoft: { detail: `Microsoft Azure hosts the machine for Nonimo. Our security page has the details for your ${US_LEAD}.` },
  deletion: { detail: `${TRIAL.replace('straight away', 'right away')} If your ${US_LEAD} has a question about this, email ${CORREO}.` },
  gdpr: { question: `How does this help with US privacy laws? What do I take to my ${US_LEAD}?`,
    answer: `Your company decides how personal information is used, and Nonimo processes it on your behalf. Share our security page and your Gateway’s data sheet with your ${US_LEAD}. To save the data sheet, go to your dashboard: Privacy → For your ${US_LEAD} → Save as PDF.`,
    detail: `The monthly report and the audit log give your ${US_LEAD} evidence to keep on file. Microsoft Azure hosts the machine for Nonimo. For help with a privacy impact assessment (PIA), email ${CORREO}.`,
    do_not: 'Do not say that the Gateway, or their company, complies with a law (HIPAA, CCPA or any other), and do not open with a bare "yes": say how it helps, and that the assessment is theirs.' },
  sheet: { detail: `It stores your settings, your terms, your AI provider key, access details, and the audit log, which doesn’t include the text of your requests. To save the data sheet: in your dashboard, Privacy → For your ${US_LEAD} → Save as PDF.` },
  covered: { x: [['Vehicle registrations and case numbers', 'License plates and case numbers']] },
  own_terms: { x: [['Trade unions and memberships', 'Unions and union membership'], ['Hospitals, clinics and GP practices', 'Hospitals and medical centers']] },
});
const PAISES = Object.freeze({ au: AUSTRALIA, us: UNITED_STATES });
/** American words, as in the dashboard there. */
const ortografia = (t) => t.replace(/Customise/g, 'Customize').replace(/\borganisation/g, 'company').replace(/\blicence/g, 'license')
  .replace('data erased', 'data deleted').replace(/sage figures/g, 'sage numbers').replace('my sector', 'my industry').replace('To carry on', 'To continue');
const REGIONES = ', in the region for the country you declared when you signed up: European Union (Ireland), United States (Virginia) or Australia (Sydney).';
const REGIONES_ES = ', en la región que corresponde al país que declaraste al darte de alta: Unión Europea (Irlanda), Estados Unidos (Virginia) o Australia (Sídney).';
/** The account has not said its region: no list of places, only where to see it. */
const sinRegion = (a) => (a.id === 'sheet' ? { ...a, answer: a.answer.replace(REGIONES, ', in the region shown on your Nonimo account.').replace(REGIONES_ES, ', en la región que sale en tu cuenta de Nonimo.') } : a);
/**
 * The dashboard has a Privacy page, with the data sheet in PDF, from Gateway 0.1.15 on. In an older one, or when the version is not known, nobody is sent
 * there: the monthly report takes its place.
 */
const sinFicha = (t) => t.replace(/ and your Gateway’s data sheet( with [^.]*)?\. To save the data sheet, go to [^.]*→ Save as PDF\./, ' and your Gateway’s monthly report$1.')
  .replace(/ y la ficha técnica de tu Gateway, que puedes guardar desde tu panel: [^.]*→ Guardar en PDF\./, ' y el informe mensual de tu Gateway.')
  .replace(/ To save the data sheet: [^.]*→ Save as PDF\./, '').replace(/ Para guardar la ficha: [^.]*→ Guardar en PDF\./, '');
/** Where it runs is said flat only when the account itself says it. */
const EN_SU_REGION = { eu: ', in the European Union (Ireland).', us: ', in the United States (Virginia).', au: ', in Sydney (Azure’s Australia East region).' };
const SIN_SABER = { au: '. For an account with nonimo.com.au, it is in Sydney (Azure’s Australia East region).', us: '. Your Nonimo account shows its region.' };
const enSuPais = (a, region, pais) => {
  if (a.id === 'sheet') a = { ...a, answer: a.answer.replace(REGIONES, EN_SU_REGION[region] ?? SIN_SABER[pais]).replace('to your machine, and the machine’s memory', 'to your Gateway, and its memory') };
  const { x = [], ...r } = PAISES[pais][a.id] ?? {};
  const y = { ...a, ...r, answer: x.reduce((t, [de, por]) => t.replace(de, por), r.answer ?? a.answer) };
  return pais === 'us' ? { ...y, question: ortografia(y.question), answer: ortografia(y.answer), ...(y.detail ? { detail: ortografia(y.detail) } : {}) } : y;
};
const REGLAS_AU = Object.freeze([
  'The person is in Australia. That is already known: do not ask which country, region or law applies, talk directly about the Privacy Act 1988, the Australian Privacy Principles (APPs) and their privacy officer. Say "personal information", "handles" and "accountable". Leave out European terms (GDPR, DPO, DPIA, controller, processor, personal data) unless they use them first. What is here is general information, not legal advice.',
  ...REGLAS.map((r) => (r.startsWith('For a data processing agreement (DPA)') ? `If they ask for an agreement or another document for their privacy officer, give them ${CORREO} straight away, where the team answers them, and then the white paper and the data sheet.` : r.replaceAll('for their DPO', 'for their privacy officer'))),
]);
const REGLAS_US = Object.freeze([
  `The person is in the United States. That is already known: do not ask which country, region or law applies. Say "your company decides how personal information is used" and "${US_LEAD}". Leave out European terms (GDPR, DPO, DPIA, controller; never call Nonimo a "processor") unless they use them first, and say where the Gateway runs only as it is said here. What is here is general information, not legal advice.`,
  ...REGLAS.map((r) => (r.startsWith('For a data processing agreement (DPA)') ? `If they ask for an agreement or another document for their ${US_LEAD}, give them ${CORREO} right away, where the team answers them, and then the security page and the data sheet.`
    : r.startsWith('Do not describe how') ? `${r.replace('for their DPO there is the white paper', `for their ${US_LEAD} there is the security page`)} If they ask for a white paper, there is one, written with UK and Irish law in mind: ${WHITE_PAPER}`
    : r.replaceAll('for their DPO', `for their ${US_LEAD}`).replaceAll('the white paper', 'the security page'))),
]);
/** The rules for the assistant: those of the country in English ('au', 'us'), or the common ones. They go in the tool `privacy`, never in the resource. */
export function reglasDe(l, pais, ficha = false) {
  const r = String(l).startsWith('es') ? REGLAS : { au: REGLAS_AU, us: REGLAS_US }[pais] ?? REGLAS;
  return ficha ? r : [...r.map((x) => x.replace('the data sheet in PDF', 'the monthly report').replace(/and the data sheet\.$/, 'and the monthly report.')),
    'This Gateway may not have a Privacy page in its dashboard, or a data sheet in PDF: do not send the person there, and do not tell them to update for it.'];
}

/** What the account answers → ours. Anything else: not said. */
const REGION_DE_LA_CUENTA = new Map([['northeurope', 'eu'], ['australiaeast', 'au'], ['eastus2', 'us']]);

/** The region the ACCOUNT says (never worked out from the person's country or language): eu, au, us, or null. */
async function regionDeLaCuenta(ctx, gw) {
  const testigo = gw ? leerCuenta(ctx.env, gw) : null;
  if (!testigo) return null;
  const base = apiDe(ctx.env, leerApiDeLaCuenta(ctx.env, gw));
  if (!base) return null;
  ctx.secretos?.apuntar?.(testigo);
  const r = await api(base).post('/v1/gwagente', { accion: 'estado', testigo_agente: testigo }, { segundos: 6 });
  return r.codigo === 200 ? (REGION_DE_LA_CUENTA.get(r.json?.region) ?? null) : null;
}

/** Does the dashboard of this Gateway have the Privacy page? Only when the Gateway itself says its version. */
async function tieneFicha(gw, panelKey) {
  if (!gw || !panelKey) return false;
  const r = await panel(gw, panelKey).get('/api/ajustes', { segundos: 6 }).catch(() => null);
  return r?.codigo === 200 && versionAlMenos(r.json?.version_gateway, '0.1.15');
}

const ZONA_US = /^(US\/|Pacific\/Honolulu$|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Indianapolis|Louisville|Indiana\/|Kentucky\/|North_Dakota\/))/;
/**
 * Whose words and pages, 'au', 'us' or null (the common ones): the market and the API of the linked account, NONIMO_REGION or this computer. Never where the Gateway
 * runs: that is `region`, and only the account says it. A company in the United States may have its Gateway in the EU.
 */
function paisDe(env, gw, region = null) {
  const { mercado } = marcasDeLaCuenta(env, gw);   // the account's own market, before anything else
  if (mercado) return { 'en-au': 'au', 'en-us': 'us' }[mercado] ?? null;
  if (region === 'au' || region === 'us') return region;
  const enlazada = Boolean(gw && leerCuenta(env, gw));   // with an account, this computer's clock says nothing
  if (enlazada && !leerApiDeLaCuenta(env, gw) && !env.NONIMO_REGION && !env.NONIMO_API) return null;
  const a = apiDe(env, leerApiDeLaCuenta(env, gw));
  if (!region && a === API_DE_LA_REGION.au) return 'au';
  if (a === API_DE_LA_REGION.us) return 'us';
  if (env.NONIMO_REGION || env.NONIMO_API || enlazada) return null;
  let z = String(env.TZ ?? ''); if (!('TZ' in env)) { try { z = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; } catch { z = ''; } }
  return ZONA_US.test(z) ? 'us' : null;
}

/**
 * Everything the assistant needs: in Spanish or English, and each answer that is written in the person's language (`l`), in that one.
 * `region`: where the Gateway runs, as the account says. `pais`: whose words and pages (English only). `ficha`: its dashboard has the Privacy page.
 */
export function privacidad(l, region = null, pais = region, ficha = false) {
  const i = String(l).startsWith('es') ? 'es' : 'en'; const suyo = i === 'en' && Object.hasOwn(PAISES, pais ?? '') ? pais : null;
  const suyas = PAGINAS[suyo === 'au' ? 'au' : String(l).slice(0, 2)] ?? PAGINAS.en; const sabida = Boolean(region && Object.hasOwn(EN_SU_REGION, region));
  return {
    where: (region && Object.hasOwn(DONDE, region) ? DONDE[region] : DONDE_SIN_SABER)[i],
    answers: PREGUNTAS.map((p) => { const suya = Object.hasOwn(p, l) ? l : i; return { id: p.id, question: p[suya][0], answer: p[suya][1], ...(p.detail ? { detail: p.detail[i] } : {}), ...(suya !== i ? { language: suya } : {}), ...(p.do_not ? { do_not: p.do_not } : {}) }; }).map((a) => (suyo ? enSuPais(a, region, suyo) : sabida ? a : sinRegion(a)))
      .map((a) => (ficha ? a : { ...a, answer: sinFicha(a.answer), ...(a.detail ? { detail: sinFicha(a.detail) } : {}) })),
    // The white paper on nonimo.ai is written for the UK and Ireland: in the United States, the security page, which speaks of their region too.
    links: { security: suyas[0], ...(suyo === 'us' ? {} : { white_paper: suyas[1] }) },
  };
}

/** The same answers, as the text of the resource. The person may open it: only questions and answers, never the rules for the assistant. */
export function privacidadEnMarkdown(l, region = null, pais = region) {
  const p = privacidad(l, region, pais);
  return ['# Nonimo Gateway: privacy', '', p.where, '', ...p.answers.flatMap((a) => [`## ${a.question}`, a.answer, ...(a.detail ? ['', a.detail] : []), '']),
    Object.values(p.links).join(' · ')].join('\n');
}

export const RECURSOS = Object.freeze([{ uri: URI_PRIVACIDAD, name: 'privacy', title: 'Nonimo Gateway: privacy questions and answers', mimeType: 'text/markdown',
  description: 'Checked answers for the person: who sees their names, where they are kept, deletion, GDPR, training, audit, languages.' }]);
export function leerRecurso(uri, env, gw = null) {
  if (uri !== URI_PRIVACIDAD) return null;
  const pais = paisDe(env, gw);
  return { uri, mimeType: 'text/markdown', text: privacidadEnMarkdown(idiomaDe(env), pais === 'au' && leerApiDeLaCuenta(env, gw) === API_DE_LA_REGION.au ? 'au' : null, pais) };
}

export const DEF_PRIVACIDAD = { name: 'privacy', title: 'Nonimo Gateway: answers to privacy questions', annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
  description: 'Checked answers for when the person asks who can see their names, what Nonimo receives, where the names are stored, what happens if Nonimo is hacked, whether Microsoft can read it, installing it on their own server, what happens if a name is missed, why they should trust Nonimo, deletion, GDPR and their DPO, training, audit, changing model, languages, images or what is masked. Also when they, or their code, are about to send photos, scans or audio, even if they do not ask. Call it BEFORE answering any of those questions, and answer only with what it says. Changes nothing.',
  inputSchema: { type: 'object', properties: { language: { type: 'string', description: 'The language you are talking to the person in, e.g. es, en, de.' } }, additionalProperties: false } };

export async function herramientaPrivacidad(ctx, args, h) {
  const pedido = args.language ? idiomaDe({ NONIMO_LANG: args.language }) : idiomaDe(lenguaDe(ctx));
  const l = pedido.startsWith('es') ? 'es' : 'en';
  const { gw, panelKey } = h.proyecto(ctx); const [region, ficha] = await Promise.all([regionDeLaCuenta(ctx, gw), tieneFicha(gw, panelKey)]);
  const pais = paisDe(ctx.env, gw, region);
  return h.res(ctx, { ok: true, language: l, ...privacidad(pedido, region, pais, ficha), rules: reglasDe(pedido, pais, ficha),
    ...(/^(es|en)/i.test(String(args.language ?? pedido)) ? {} : { translate: 'Translate the answer faithfully into the person\'s language, adding nothing. An answer that carries its own `language` is already written in it: give it as it is.' }) });
}
