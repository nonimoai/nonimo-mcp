// What the assistant answers when the person asks about privacy: the tool `privacy` and the resource `nonimo://privacy`. One source for both.
// Every sentence is checked against the product before it is written here. No absolutes («everything», «nobody ever», «impossible») and no
// detail of how detection works. English and Spanish come ready (the first two answers, in the 8 languages of the connector); the rest is translated faithfully by the assistant.
import { api } from './red.mjs';
import { apiDe } from './config.mjs';
import { leerCuenta, leerApiDeLaCuenta } from './apoyo.mjs';
import { idiomaDe, lenguaDe } from './textos.mjs';

export const URI_PRIVACIDAD = 'nonimo://privacy';
const CORREO = 'hello@nonimo.ai';

// The two that people ask first, written in the 8 languages of the connector, so nobody translates them on the fly.
const NOMBRES = Object.freeze({
  es: ['¿Puede Nonimo ver mis nombres?', 'A Nonimo no le llegan ni tus textos ni tus términos. Lo que envías a tu IA va de tu Gateway a tu proveedor, con tu propia clave. Tus términos se guardan cifrados en una máquina dedicada a tu empresa, sin consola ni acceso remoto, y nuestro equipo no los consulta ni trabaja con ellos. Se ven en tu panel, al que se entra desde tu cuenta de Nonimo: cuida ese acceso.'],
  'es-vos': ['¿Nonimo puede ver mis nombres?', 'A Nonimo no le llegan ni tus textos ni tus términos. Lo que le enviás a tu IA va de tu Gateway a tu proveedor, con tu propia clave. Tus términos se guardan cifrados en una máquina dedicada a tu empresa, sin consola ni acceso remoto, y nuestro equipo no los consulta ni trabaja con ellos. Se ven en tu panel, al que se entra desde tu cuenta de Nonimo: cuidá ese acceso.'],
  en: ['Can Nonimo see my names?', 'Neither your text nor your terms reach Nonimo. What you send to your AI goes from your Gateway to your provider, with your own key. Your terms are stored encrypted on a machine dedicated to your company, with no console and no remote access, and our team does not look at them or work with them. They can be seen in your dashboard, which opens from your Nonimo account: keep that access safe.'],
  de: ['Kann Nonimo meine Namen sehen?', 'Weder Ihre Texte noch Ihre Begriffe gelangen zu Nonimo. Was Sie an Ihre KI senden, geht von Ihrem Gateway an Ihren Anbieter, mit Ihrem eigenen Schlüssel. Ihre Begriffe werden verschlüsselt auf einer Maschine nur für Ihr Unternehmen gespeichert, ohne Konsole und ohne Fernzugriff, und unser Team schaut sie sich nicht an und arbeitet nicht mit ihnen. Sichtbar sind sie in Ihrem Dashboard, das Sie über Ihr Nonimo-Konto öffnen: Schützen Sie diesen Zugang.'],
  fr: ['Nonimo peut-il voir mes noms ?', 'Ni vos textes ni vos termes ne parviennent à Nonimo. Ce que vous envoyez à votre IA va de votre Gateway à votre fournisseur, avec votre propre clé. Vos termes sont conservés chiffrés sur une machine dédiée à votre entreprise, sans console ni accès à distance, et notre équipe ne les consulte pas et ne s’en sert pas dans son travail. Ils sont visibles dans votre tableau de bord, accessible depuis votre compte Nonimo : protégez bien cet accès.'],
  it: ['Nonimo può vedere i miei nomi?', 'A Nonimo non arrivano né i tuoi testi né i tuoi termini. Ciò che invii alla tua IA va dal tuo Gateway al tuo fornitore, con la tua chiave. I tuoi termini sono conservati cifrati su una macchina dedicata alla tua azienda, senza console né accesso remoto, e il nostro team non li consulta né lavora con essi. Sono visibili nel tuo pannello, a cui si accede dal tuo account Nonimo: proteggi bene quell’accesso.'],
  pt: ['O Nonimo pode ver os meus nomes?', 'Nem os seus textos nem os seus termos chegam ao Nonimo. O que envia à sua IA vai do seu Gateway para o seu fornecedor, com a sua própria chave. Os seus termos ficam guardados cifrados numa máquina dedicada à sua empresa, sem consola nem acesso remoto, e a nossa equipa não os consulta nem trabalha com eles. Podem ver-se no seu painel, a que se acede a partir da sua conta Nonimo: proteja bem esse acesso.'],
  'pt-br': ['O Nonimo pode ver os meus nomes?', 'Nem seus textos nem seus termos chegam ao Nonimo. O que você envia à sua IA vai do seu Gateway para o seu provedor, com a sua própria chave. Seus termos ficam guardados criptografados em uma máquina dedicada à sua empresa, sem console nem acesso remoto, e nossa equipe não os consulta nem trabalha com eles. Eles aparecem no seu painel, que você abre pela sua conta Nonimo: proteja bem esse acesso.'],
});
// If the connector or the Gateway sends Nonimo anything new, it is added here.
const QUE_RECIBE = Object.freeze({
  es: ['¿Qué recibe Nonimo?', 'Cifras de uso; los datos de tu cuenta y tu licencia; el nombre del proveedor de IA que usas; el mensaje, si nos escribes; los datos que pones al invitar a alguien o enviarle instrucciones; y, cuando tu asistente te pide permiso para conectar o cambiar algo, el nombre del asistente y los nombres de la carpeta y de los archivos que el asistente va a cambiar, pero no el contenido de la carpeta ni el de los archivos.'],
  'es-vos': ['¿Qué recibe Nonimo?', 'Cifras de uso; los datos de tu cuenta y tu licencia; el nombre del proveedor de IA que usás; el mensaje, si nos escribís; los datos que ponés al invitar a alguien o enviarle instrucciones; y, cuando tu asistente te pide permiso para conectar o cambiar algo, el nombre del asistente y los nombres de la carpeta y de los archivos que el asistente va a cambiar, pero no el contenido de la carpeta ni el de los archivos.'],
  en: ['What does Nonimo receive?', 'Usage figures; your account and licence details; the name of the AI provider you use; your message, if you write to us; the details you enter when you invite someone or send them instructions; and, when your assistant asks for your permission to connect or change something, the name of the assistant and the names of the folder and the files the assistant is going to change, but not the contents of the folder or the files.'],
  de: ['Was erhält Nonimo?', 'Nutzungszahlen; Ihre Konto- und Lizenzdaten; den Namen des KI-Anbieters, den Sie nutzen; Ihre Nachricht, wenn Sie uns schreiben; die Angaben, die Sie eintragen, wenn Sie jemanden einladen oder ihm eine Anleitung schicken; und, wenn Ihr Assistent Sie um Erlaubnis bittet, etwas zu verbinden oder zu ändern, den Namen des Assistenten sowie die Namen des Ordners und der Dateien, die der Assistent ändern wird, aber nicht den Inhalt des Ordners oder der Dateien.'],
  fr: ['Que reçoit Nonimo ?', 'Des chiffres d’utilisation ; les données de votre compte et de votre licence ; le nom du fournisseur d’IA que vous utilisez ; votre message, si vous nous écrivez ; les données que vous saisissez pour inviter quelqu’un ou lui envoyer des instructions ; et, quand votre assistant vous demande l’autorisation de connecter ou de modifier quelque chose, le nom de l’assistant ainsi que ceux du dossier et des fichiers que l’assistant va modifier, mais pas le contenu du dossier ni celui des fichiers.'],
  it: ['Che cosa riceve Nonimo?', 'Dati numerici sull’utilizzo; i dati del tuo account e della tua licenza; il nome del fornitore di IA che usi; il tuo messaggio, se ci scrivi; i dati che inserisci per invitare qualcuno o inviargli istruzioni; e, quando il tuo assistente ti chiede il permesso di collegare o modificare qualcosa, il nome dell’assistente e i nomi della cartella e dei file che l’assistente modificherà, ma non il contenuto della cartella né quello dei file.'],
  pt: ['O que recebe o Nonimo?', 'Números de utilização; os dados da sua conta e da sua licença; o nome do fornecedor de IA que utiliza; a sua mensagem, se nos escrever; os dados que indicar ao convidar alguém ou ao enviar-lhe instruções; e, quando o seu assistente lhe pede autorização para ligar ou alterar algo, o nome do assistente e os nomes da pasta e dos ficheiros que o assistente vai alterar, mas não o conteúdo da pasta nem o dos ficheiros.'],
  'pt-br': ['O que o Nonimo recebe?', 'Números de uso; os dados da sua conta e da sua licença; o nome do provedor de IA que você usa; a sua mensagem, se você nos escrever; os dados que você informa ao convidar alguém ou enviar instruções a essa pessoa; e, quando seu assistente pede sua permissão para conectar ou alterar algo, o nome do assistente e os nomes da pasta e dos arquivos que o assistente vai alterar, mas não o conteúdo da pasta nem o dos arquivos.'],
});
const NO_DECIR = 'Give this answer as it is, then offer the list in `received`. Do not say "impossible", "we have no access" or "not even we can", and do not say that Nonimo receives "only" figures.';

export const PREGUNTAS = Object.freeze([
  { id: 'names', ...NOMBRES, do_not: NO_DECIR },
  { id: 'received', ...QUE_RECIBE },
  { id: 'breach',
    en: ['What if Nonimo is hacked?', 'Our website and licensing system do not receive your texts. Each customer has their own machine, and what it stores is encrypted.'],
    es: ['¿Y si hackean a Nonimo?', 'Nuestra web y nuestro sistema de licencias no reciben tus textos. Cada cliente tiene su propia máquina y lo que guarda está cifrado.'] },
  { id: 'labels',
    en: ['Where is the table that links each label to its detail?', 'In your machine\'s encrypted memory, while the conversation needs it. It does not go into the logs. With the extension, it is also kept, encrypted, in each person\'s browser.'],
    es: ['¿Dónde está la tabla que une cada etiqueta con su dato?', 'En la memoria cifrada de tu máquina, mientras la conversación la necesita. No pasa a los registros. Con la extensión, también cifrada en el navegador de cada persona.'] },
  { id: 'training',
    en: ['Do you train on my data?', 'No. What your Gateway learns stays in your Gateway. What your AI provider does is set by your own agreement with them.'],
    es: ['¿Usa Nonimo mis datos para entrenar?', 'No. Lo que tu Gateway aprende se queda en tu Gateway. Lo que haga tu proveedor de IA depende de tu contrato con él.'] },
  { id: 'deletion',
    en: ['Is it deleted when I cancel?', 'Yes. When the paid period ends, or earlier if you ask, your machine and what it stored are deleted and the key that opened it is destroyed. We keep account and billing records.'],
    es: ['¿Se borra al darme de baja?', 'Sí: al terminar el periodo pagado, o antes si lo pides, se borran tu máquina y lo que guardaba, y se destruye la clave que lo abría. Conservamos los datos de la cuenta y la facturación.'] },
  { id: 'gdpr',
    en: ['GDPR? What do I take to my DPO?', `Your company is the controller and Nonimo the processor. Take your DPO the white paper, the monthly report and the audit log. For the DPIA, write to ${CORREO}.`],
    es: ['¿RGPD? ¿Qué le llevo a mi DPO?', `Tu empresa es la responsable y Nonimo, el encargado. Llévale el white paper, el informe mensual y el registro de auditoría. Para la EIPD, escríbenos a ${CORREO}.`] },
  { id: 'models',
    en: ['Can I change the model? Who keeps the history?', 'Yes. You connect several providers and choose the model in each request. Your application keeps the history.'],
    es: ['¿Puedo cambiar de modelo? ¿Quién guarda el historial?', 'Sí, conectas varios proveedores y eliges el modelo en cada petición. El historial lo guarda tu aplicación.'] },
  { id: 'access',
    en: ['Access per person, and an audit trail?', 'Each application can have its own key and each person their own seat in the extension. The log keeps one line per API request, without the text.'],
    es: ['¿Accesos por persona y auditoría?', 'Cada aplicación puede tener su clave y cada persona, su acceso a la extensión. El registro guarda una línea por petición de la API, sin el texto.'] },
  { id: 'apps',
    en: ['Will my applications work the same?', 'They keep the same SDK: only the base URL and the key change. Streaming, JSON and tool calls work too. Leave the SDK\'s retries on. You can see the status in the dashboard or with health.'],
    es: ['¿Funcionarán igual mis aplicaciones?', 'Siguen con su mismo SDK: solo cambian la URL base y la clave. También con streaming, JSON y herramientas. Deja activados los reintentos del SDK. El estado se ve en el panel o con health.'] },
  { id: 'spend',
    en: ['Is the spend exact?', 'It is an estimate at list prices. Your actual bill is your provider\'s.'],
    es: ['¿El gasto es exacto?', 'Es una estimación a precio de lista. Tu factura real es la de tu proveedor.'] },
  { id: 'covered',
    en: ['What does my Gateway mask by itself?', 'Names of people and companies, emails, phone numbers, addresses, ID numbers, bank accounts and IBANs, payment cards, dates of birth, vehicle registration numbers, case numbers and API keys.'],
    es: ['¿Qué tapa mi Gateway por sí solo?', 'Nombres de personas y empresas, correos, teléfonos, direcciones, documentos de identidad, cuentas e IBAN, tarjetas, fechas de nacimiento, matrículas o placas de vehículos, números de expediente y claves de API.'] },
  { id: 'own_terms',
    en: ['And what is specific to my sector?', 'Add what only your company knows in Customise: diagnoses or treatments, trade unions, hospitals and clinics, project names and internal codes. Once you confirm them, they are masked too.'],
    es: ['¿Y lo propio de mi sector?', 'Añade en Personalizar lo que solo conoce tu empresa: diagnósticos o tratamientos, sindicatos, hospitales y centros médicos, nombres de proyectos y códigos internos. Desde que lo confirmas, se tapa también.'] },
  { id: 'documents',
    en: ['If I give you a document, will you add its sensitive names to the vocabulary?', 'Don\'t give it to me: this conversation does not go through your Gateway. Tell me the path, and import_custom_terms reads it on your computer and sends it to your Gateway without me seeing it. Or add it by hand in Customise.'],
    es: ['Si te doy un documento, ¿subes tú lo sensible al vocabulario?', 'No me lo des a mí: esta conversación no pasa por el Gateway. Dime la ruta e import_custom_terms lo lee en tu equipo y lo manda a tu Gateway sin que yo lo vea. O añádelo a mano en Personalizar.'] },
  { id: 'languages',
    en: ['Which languages?', 'Spanish, English, German, French, Italian and Portuguese, with each country\'s own ID numbers (Spain, Portugal, France, Italy, Germany, Austria, Switzerland, Belgium, Luxembourg, United Kingdom, Ireland, United States, Canada, Australia, Mexico, Argentina, Brazil, Chile, Colombia, Peru, Uruguay, Panama and Costa Rica). For another language, add your terms in Customise and run a test with made-up text.'],
    es: ['¿Qué idiomas entiende?', 'Español, inglés, alemán, francés, italiano y portugués, con los documentos de identidad propios de cada país (España, Portugal, Francia, Italia, Alemania, Austria, Suiza, Bélgica, Luxemburgo, Reino Unido, Irlanda, Estados Unidos, Canadá, Australia, México, Argentina, Brasil, Chile, Colombia, Perú, Uruguay, Panamá y Costa Rica). Para otro idioma, añade tus términos en Personalizar y haz una prueba con texto inventado.'] },
  { id: 'images',
    en: ['Images or audio?', 'The Gateway checks text and documents. For an image or audio, turn the content into text first and send that.'],
    es: ['¿Imágenes o audio?', 'El Gateway revisa el texto y los documentos. Para una imagen o un audio, pasa antes el contenido a texto y envíalo así.'] },
]);

const DONDE = {
  eu: { en: 'Your Gateway runs in the EU (Ireland), on a confidential machine used only by your company.', es: 'Tu Gateway está en la UE (Irlanda), en una máquina confidencial que solo usa tu empresa.' },
  au: { en: 'Your Gateway runs in Australia, on a confidential machine used only by your company.', es: 'Tu Gateway está en Australia, en una máquina confidencial que solo usa tu empresa.' },
  us: { en: 'Your Gateway runs in the United States, on a confidential machine used only by your company.', es: 'Tu Gateway está en Estados Unidos, en una máquina confidencial que solo usa tu empresa.' },
};
const DONDE_SIN_SABER = { en: 'Your Gateway runs on a confidential machine used only by your company. Its region is on your Nonimo account (the account tool shows it).', es: 'Tu Gateway está en una máquina confidencial que solo usa tu empresa. Su región aparece en tu cuenta de Nonimo (la muestra la herramienta account).' };

export const REGLAS = Object.freeze([
  'Answer what the person asked first, in two or three sentences and in their language, then offer the next step.',
  'Say only what is here. If the answer is not here, say so and offer ' + CORREO + '; never guess and never add absolutes ("everything", "nobody can ever", "impossible", "tamper-proof").',
  'Do not describe how detection works inside. If they insist: the internal details are not published; for their DPO there is the white paper.',
  'If they ask to install it on their own server: the Gateway is hosted, on a confidential machine dedicated to each customer, in the region of their account.',
  'If they ask about signing in with company accounts (SSO): today each person joins the extension with their own invitation; for anything else, ' + CORREO + '.',
  'For a data processing agreement (DPA) or other documents for their DPO: ' + CORREO + ', where the team prepares them with the DPO.',
  'Stay with the Gateway: do not offer the person another Nonimo product instead.',
  'Bring up images and audio only if they ask.',
]);

const ENLACES = { en: 'https://nonimo.ai/security/', es: 'https://nonimo.ai/es/seguridad/', au: 'https://nonimo.com.au/security/' };
const WHITE_PAPER = 'https://nonimo.ai/white-paper/gateway-security/';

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

/** Everything the assistant needs: in Spanish or English, and each answer that is written in the person's language (`l`), in that one. */
export function privacidad(l, region = null) {
  const i = String(l).startsWith('es') ? 'es' : 'en';
  return {
    where: (region && Object.hasOwn(DONDE, region) ? DONDE[region] : DONDE_SIN_SABER)[i],
    answers: PREGUNTAS.map((p) => { const suya = Object.hasOwn(p, l) ? l : i; return { id: p.id, question: p[suya][0], answer: p[suya][1], ...(suya !== i ? { language: suya } : {}), ...(p.do_not ? { do_not: p.do_not } : {}) }; }),
    links: { security: region === 'au' && i === 'en' ? ENLACES.au : ENLACES[i], white_paper: WHITE_PAPER },
  };
}

/** The same, as the text of the resource. */
export function privacidadEnMarkdown(l) {
  const p = privacidad(l);
  return ['# Nonimo Gateway: privacy', '', p.where, '', ...p.answers.flatMap((a) => [`## ${a.question}`, a.answer, ...(a.do_not ? [`(For the assistant: ${a.do_not})`] : []), '']),
    '## For the assistant', ...REGLAS.map((r) => `- ${r}`), '', `${p.links.security} · ${p.links.white_paper}`].join('\n');
}

export const RECURSOS = Object.freeze([{ uri: URI_PRIVACIDAD, name: 'privacy', title: 'Nonimo Gateway: privacy questions and answers', mimeType: 'text/markdown',
  description: 'Checked answers for the person: who sees their names, where they are kept, deletion, GDPR, training, audit, languages.' }]);
export const leerRecurso = (uri, env) => (uri === URI_PRIVACIDAD ? { uri, mimeType: 'text/markdown', text: privacidadEnMarkdown(idiomaDe(env)) } : null);

export const DEF_PRIVACIDAD = { name: 'privacy', title: 'Nonimo Gateway: answers to privacy questions', annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
  description: 'Checked answers for when the person asks who can see their names, what Nonimo receives, where the names are stored, what happens if Nonimo is hacked, deletion, GDPR and their DPO, training, audit, changing model, languages or what is masked. Call it BEFORE answering any of those questions, and answer only with what it says. Changes nothing.',
  inputSchema: { type: 'object', properties: { language: { type: 'string', description: 'The language you are talking to the person in, e.g. es, en, de.' } }, additionalProperties: false } };

export async function herramientaPrivacidad(ctx, args, h) {
  const pedido = args.language ? idiomaDe({ NONIMO_LANG: args.language }) : idiomaDe(lenguaDe(ctx));
  const l = pedido.startsWith('es') ? 'es' : 'en';
  const region = await regionDeLaCuenta(ctx, h.proyecto(ctx).gw);
  return h.res(ctx, { ok: true, language: l, ...privacidad(pedido, region), rules: REGLAS,
    ...(/^(es|en)/i.test(String(args.language ?? pedido)) ? {} : { translate: 'Translate the answer faithfully into the person\'s language, adding nothing. An answer that carries its own `language` is already written in it: give it as it is.' }) });
}
