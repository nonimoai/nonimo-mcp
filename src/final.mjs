// ORQ-52 (Joaquín, 9-dic: «al final el asistente de IA le tiene que decir todas las opciones que tiene al usuario») · THE message the
// person reads when the connection is done. ONE list, the same everywhere: finish_connection returns it, `conectar --terminar` prints
// it, and the server's instructions, the `connect` command and llms.txt all end by showing it as it comes. Each option is backed by a
// real tool of this connector (test/final.test.mjs checks it). No mechanics: no tool names, no keys, no restarts.
// Languages: en, es, es-vos, de, fr, it, pt (Portugal), pt-br, each by a native writer and an independent native reviewer; any other gets
// English and the assistant translates it faithfully.
import { idiomaDe } from './textos.mjs';

/** (0.2.7, decisión 27) The question before the list OFFERS, in plain words, the two things worth doing next: the company's own names
 *  and the browser extension. A «yes» = these two options, in this order. */
export const SI_A_LA_OFERTA = Object.freeze(['own_names', 'extension']);
/** The options, in order, with the tool that does each one (for the assistant, never shown to the person). */
export const OPCIONES_FINALES = Object.freeze([
  { id: 'own_names', tool: 'import_custom_terms' },
  { id: 'extension', tool: 'install_extension' },
  { id: 'team', tool: 'team', action: 'invite' },
  { id: 'another_ai', tool: 'add_provider' },
  { id: 'usage', tool: 'usage' },
  { id: 'panel', tool: 'open_panel' },
  { id: 'undo', tool: 'disconnect' },
]);

const TEXTOS = {
  en: {
    equipoTitular: 'Invite your team: the account holder does that, or I can with the classic link if you ask.',
    listo: (n) => `Done: your app now goes through your Gateway. In the test, ${n === 1 ? '1 personal detail was' : `${n} personal details were`} covered and came back correctly.`,
    alcance: "Your Gateway protects what your app sends; this conversation with me does not go through it.",
    pregunta: 'Shall I also protect your company\'s own names (clients, projects, products) and install the Nonimo extension in your browser? Just say yes. Or tell me the number of anything else:',
    opciones: [
      'Protect your company\'s own names too (clients, projects, products): I look for the lists in a folder you choose, and you decide which ones to add.',
      'Install the Nonimo extension in your browser, for ChatGPT, Claude and Gemini.',
      'Invite your team to the extension.',
      'Connect another AI (Gemini, Mistral, Azure OpenAI or Claude).',
      'See your usage and what has been covered.',
      'Open your panel.',
      'Undo everything: just ask me to disconnect Nonimo.',
    ],
    cierre: 'If that\'s all, you\'re all set.',
  },
  es: {
    equipoTitular: 'Invitar a tu equipo: lo hace el titular de la cuenta, o yo con el enlace clásico si me lo pides.',
    listo: (n) => `Listo: tu aplicación ya pasa por tu Gateway. En la prueba ${n === 1 ? 'se tapó 1 dato personal y volvió' : `se taparon ${n} datos personales y volvieron`} bien.`,
    alcance: "Tu Gateway protege lo que manda tu aplicación; esta conversación conmigo no pasa por él.",
    pregunta: '¿Quieres que también tape los nombres propios de tu empresa (clientes, proyectos, productos) y te instale la extensión de Nonimo en el navegador? Dime «sí» y me pongo. O dime el número de lo que prefieras:',
    opciones: [
      'Tapar también los nombres propios de tu empresa (clientes, proyectos, productos): busco las listas en la carpeta que me digas y tú decides cuáles se añaden.',
      'Instalar la extensión de Nonimo en tu navegador, para ChatGPT, Claude y Gemini.',
      'Invitar a tu equipo a la extensión.',
      'Conectar otra IA (Gemini, Mistral, Azure OpenAI o Claude).',
      'Ver cuánto se ha usado y qué se ha tapado.',
      'Abrir tu panel.',
      'Deshacerlo todo: dime «desconecta Nonimo».',
    ],
    cierre: 'Si no quieres nada más, ya está.',
  },
  'es-vos': {
    equipoTitular: 'Invitar a tu equipo: lo hace el titular de la cuenta, o yo con el enlace clásico si me lo pedís.',
    listo: (n) => `Listo: tu aplicación ya pasa por tu Gateway. En la prueba ${n === 1 ? 'se tapó 1 dato personal y volvió' : `se taparon ${n} datos personales y volvieron`} bien.`,
    alcance: "Tu Gateway protege lo que manda tu aplicación; esta conversación conmigo no pasa por él.",
    pregunta: '¿Querés que también tape los nombres propios de tu empresa (clientes, proyectos, productos) y te instale la extensión de Nonimo en el navegador? Decime «sí» y me pongo. O decime el número de lo que prefieras:',
    opciones: [
      'Tapar también los nombres propios de tu empresa (clientes, proyectos, productos): busco las listas en la carpeta que me digas y vos decidís cuáles se agregan.',
      'Instalar la extensión de Nonimo en tu navegador, para ChatGPT, Claude y Gemini.',
      'Invitar a tu equipo a la extensión.',
      'Conectar otra IA (Gemini, Mistral, Azure OpenAI o Claude).',
      'Ver cuánto se usó y qué se tapó.',
      'Abrir tu panel.',
      'Deshacer todo: decime «desconectá Nonimo».',
    ],
    cierre: 'Si no querés nada más, ya está.',
  },
  de: {
    equipoTitular: 'Ihr Team einladen: Das macht der Kontoinhaber, oder ich mit der klassischen Verbindung, wenn Sie es wünschen.',
    listo: (n) => `Fertig: Ihre Anwendung läuft jetzt über Ihr Gateway. Im Test ${n === 1 ? 'wurde 1 personenbezogene Angabe' : `wurden ${n} personenbezogene Angaben`} geschützt und korrekt zurückgegeben.`,
    alcance: "Ihr Gateway schützt, was Ihre Anwendung sendet; dieses Gespräch mit mir läuft nicht darüber.",
    pregunta: 'Soll ich auch die Namen Ihres Unternehmens (Kunden, Projekte, Produkte) schützen und die Nonimo-Erweiterung im Browser installieren? Sagen Sie einfach „Ja“, oder nennen Sie eine Nummer:',
    opciones: [
      'Auch die internen Namen Ihres Unternehmens schützen: Ich suche in einem Ordner Ihrer Wahl nach Listen, und Sie entscheiden, welche aufgenommen werden.',
      'Die Nonimo-Erweiterung in Ihrem Browser installieren, für ChatGPT, Claude und Gemini.',
      'Ihr Team zur Erweiterung einladen.',
      'Eine weitere KI verbinden (Gemini, Mistral, Azure OpenAI oder Claude).',
      'Ansehen, wie viel genutzt und was geschützt wurde.',
      'Ihr Dashboard öffnen.',
      'Alles rückgängig machen: Sagen Sie einfach „Nonimo trennen“.',
    ],
    cierre: 'Wenn Sie nichts weiter brauchen, ist alles erledigt.',
  },
  'fr': {
    equipoTitular: 'Inviter votre équipe : c\'est le titulaire qui s\'en charge, ou moi avec le lien classique si vous le demandez.',
    listo: (n) => (n === 1 ? 'C\'est fait : votre application passe désormais par votre Gateway. Pendant le test, 1 donnée personnelle a été masquée, puis restituée correctement.' : 'C\'est fait : votre application passe désormais par votre Gateway. Pendant le test, {n} données personnelles ont été masquées, puis restituées correctement.'.replace('{n}', String(n))),
    alcance: "Votre Gateway protège ce qu’envoie votre application ; cette conversation avec moi n’y passe pas.",
    pregunta: 'Voulez-vous que je protège aussi les noms de votre entreprise (clients, projets, produits) et que j\'installe l\'extension Nonimo dans votre navigateur ? Dites « oui », ou dites-moi un numéro :',
    opciones: [
      'Protéger aussi les noms propres à votre entreprise : je cherche les listes dans un dossier de votre choix, et vous décidez lesquelles ajouter.',
      'Installer l\'extension Nonimo dans votre navigateur, pour ChatGPT, Claude et Gemini.',
      'Inviter votre équipe à utiliser l\'extension.',
      'Connecter une autre IA (Gemini, Mistral, Azure OpenAI ou Claude).',
      'Voir votre utilisation et ce qui a été masqué.',
      'Ouvrir votre tableau de bord.',
      'Tout annuler : demandez-moi simplement de déconnecter Nonimo.',
    ],
    cierre: 'Si vous n\'avez besoin de rien d\'autre, tout est prêt.',
  },
  'it': {
    equipoTitular: 'Invitare il tuo team: lo fa il titolare dell\'account, oppure io con il collegamento classico se me lo chiedi.',
    listo: (n) => (n === 1 ? 'Fatto: la tua app ora passa dal tuo Gateway. Nella prova è stato coperto 1 dato personale, ed è tornato al suo posto senza errori.' : 'Fatto: la tua app ora passa dal tuo Gateway. Nella prova sono stati coperti {n} dati personali, e sono tornati al loro posto senza errori.'.replace('{n}', String(n))),
    alcance: "Il tuo Gateway protegge ciò che manda la tua app; questa conversazione con me non ci passa.",
    pregunta: 'Vuoi che protegga anche i nomi della tua azienda (clienti, progetti, prodotti) e che installi l\'estensione Nonimo nel browser? Dimmi solo «sì». Oppure dimmi il numero di un\'altra opzione:',
    opciones: [
      'Proteggere anche i nomi della tua azienda (clienti, progetti, prodotti): cerco gli elenchi in una cartella che scegli tu, e decidi tu quali aggiungere.',
      'Installare l\'estensione Nonimo nel browser, per ChatGPT, Claude e Gemini.',
      'Invitare il tuo team a usare l\'estensione.',
      'Collegare un\'altra IA (Gemini, Mistral, Azure OpenAI o Claude).',
      'Vedere l\'utilizzo e cosa è stato coperto.',
      'Aprire il tuo pannello.',
      'Annullare tutto: basta chiedermi di disconnettere Nonimo.',
    ],
    cierre: 'Se è tutto, sei a posto.',
  },
  'pt': {
    equipoTitular: 'Convidar a sua equipa: é o titular da conta que o faz, ou eu com a ligação clássica, se me pedir.',
    listo: (n) => (n === 1 ? 'Feito: a sua aplicação já passa pelo seu Gateway. No teste, 1 dado pessoal foi ocultado e voltou corretamente.' : 'Feito: a sua aplicação já passa pelo seu Gateway. No teste, {n} dados pessoais foram ocultados e voltaram corretamente.'.replace('{n}', String(n))),
    alcance: "O seu Gateway protege o que a sua aplicação envia; esta conversa comigo não passa por ele.",
    pregunta: 'Quer que proteja também os nomes da sua empresa (clientes, projetos, produtos) e instale a extensão Nonimo no seu navegador? Basta dizer «sim». Ou diga-me o número de outra opção:',
    opciones: [
      'Proteger também os nomes da sua empresa (clientes, projetos, produtos): procuro as listas numa pasta à sua escolha e decide quais acrescentar.',
      'Instalar a extensão Nonimo no seu navegador, para ChatGPT, Claude e Gemini.',
      'Convidar a sua equipa para a extensão.',
      'Ligar outra IA (Gemini, Mistral, Azure OpenAI ou Claude).',
      'Ver a sua utilização e o que foi ocultado.',
      'Abrir o seu painel.',
      'Desfazer tudo: basta pedir-me que desligue o Nonimo.',
    ],
    cierre: 'Se for tudo, já está tudo pronto.',
  },
  'pt-br': {
    equipoTitular: 'Convidar sua equipe: quem faz isso é o titular da conta, ou eu com o link clássico, se você pedir.',
    listo: (n) => (n === 1 ? 'Pronto: seu app agora passa pelo seu Gateway. No teste, 1 dado pessoal foi coberto e voltou certinho.' : 'Pronto: seu app agora passa pelo seu Gateway. No teste, {n} dados pessoais foram cobertos e voltaram certinho.'.replace('{n}', String(n))),
    alcance: "Seu Gateway protege o que seu app envia; esta conversa comigo não passa por ele.",
    pregunta: 'Quer que eu proteja também os nomes da sua empresa (clientes, projetos, produtos) e instale a extensão do Nonimo no seu navegador? É só dizer “sim”. Ou me diga o número de outra opção:',
    opciones: [
      'Proteger também os nomes da sua empresa (clientes, projetos, produtos): eu procuro as listas numa pasta que você escolher, e você decide quais entram.',
      'Instalar a extensão do Nonimo no seu navegador, para ChatGPT, Claude e Gemini.',
      'Convidar sua equipe para usar a extensão.',
      'Conectar outra IA (Gemini, Mistral, Azure OpenAI ou Claude).',
      'Ver seu uso e o que foi coberto.',
      'Abrir seu painel.',
      'Desfazer tudo: é só me dizer “desconecte o Nonimo”.',
    ],
    cierre: 'Se era só isso, está tudo pronto.',
  },
};
export const IDIOMAS_FINALES = Object.freeze(Object.keys(TEXTOS));

/** The language for the list: the one the assistant names (the person's), else the connector's. Unknown → en (and `translate`). */
export function idiomaFinal(pedido, env) {
  const p = String(pedido ?? '').trim().toLowerCase().replace('_', '-');
  if (p) {
    if (/^es-(ar|uy)/.test(p) || p === 'es-vos') return { l: 'es-vos', traducir: false };
    if (p.startsWith('es')) return { l: 'es', traducir: false };
    if (p.startsWith('de')) return { l: 'de', traducir: false };
    if (p.startsWith('en')) return { l: 'en', traducir: false };
    if (p.startsWith('fr')) return { l: 'fr', traducir: false };
    if (p.startsWith('it')) return { l: 'it', traducir: false };
    if (p.startsWith('pt-br')) return { l: 'pt-br', traducir: false };
    if (p.startsWith('pt')) return { l: 'pt', traducir: false };
    return { l: 'en', traducir: true };
  }
  return { l: idiomaDe(env), traducir: false };
}

/** The whole message, as the person reads it. `n` = items covered in the test. Pure (tested). */
/** (0.2.7, cuarta revisión M-2) Linked with ONE click (no code): inviting the team is not possible with that link, so option 3 says who
 *  does it (the account holder, or this assistant with the classic link if the person asks) instead of promising it. Same 7 options. */
export function mensajeFinal(l, n, { sinCodigo = false } = {}) {
  const t = TEXTOS[l] ?? TEXTOS.en;
  const cubiertos = Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  // (EXTENSION-CLIENTE-NUEVO-14DIC) Linked with one click, team invite now gives a ready-to-forward message per colleague: option 3 is the same
  // for everyone, no «the account holder does that». `equipoTitular` stays for an older Worker, unused here.
  void sinCodigo;
  const opciones = t.opciones;
  // (0.2.9, D40) What is protected and what is not: this chat itself never goes through the Gateway.
  return [t.listo(cubiertos), t.alcance, '', t.pregunta, ...opciones.map((o, i) => `${i + 1}. ${o}`), '', t.cierre].join('\n');
}
export const opcionesDe = (l) => (TEXTOS[l] ?? TEXTOS.en).opciones;
