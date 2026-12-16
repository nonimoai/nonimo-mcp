// MCP prompts = the connector's slash commands (Claude Code: /mcp__nonimo__connect; Gemini CLI: /connect; VS Code: /mcp.nonimo.connect).
// Each one is only a short, fixed instruction for the assistant that names the tools to call, in order. Arguments are typed by
// the person, but they still go through a strict filter before they are put into the text (no newlines, no quotes, short).
// No key, token or customer data ever goes into a prompt: the tools ask for what they need, locally.

const limpio = (v, re, max = 80) => { const s = String(v ?? '').trim().slice(0, max); return re.test(s) ? s : null; };
const CORREO = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{3,190}\.[A-Za-z]{2,}$/;
/**
 * (F11) The Gateway as the person may type it after the command: `gateway=https://<id>.gw.nonimo.ai`, `--gateway <url>`, the bare address
 * (with or without a path) or the bare id. → `https://<id>.gw.nonimo.ai`, or null. Claude Code passes prompt arguments by POSITION, so the
 * Gateway may also arrive in another argument's slot: textoDeLaOrden looks for it in every argument.
 */
export function gatewayDeTexto(v) {
  const s = String(v ?? '').trim().slice(0, 120).replace(/^-{0,2}gateway\s*[=:]?\s*/i, '');
  if (/^[a-z0-9]{6,32}$/.test(s)) return `https://${s}.gw.nonimo.ai`;
  const m = /^https:\/\/([a-z0-9]{6,32})\.gw\.nonimo\.ai(?:\/[A-Za-z0-9/_-]{0,40})?$/.exec(s);
  return m ? `https://${m[1]}.gw.nonimo.ai` : null;
}
const PROVEEDOR = /^(openai|anthropic|gemini|mistral|azure-openai)$/;
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const PAIS = /^[A-Za-z]{2}$/;

const IDIOMA = 'Talk to the person in their own language. Never ask them to paste a key into the chat, never print one, and never confirm anything on the Nonimo page yourself: the person does.';

export const ORDENES = [
  { name: 'connect', title: 'Connect this project to Nonimo Gateway',
    description: 'Set up everything: link the account, put the keys in .env, move the AI provider key into the Gateway, test, and only then change the code.',
    // (F11) gateway FIRST: Claude Code fills arguments by position (`/mcp__nonimo__connect gateway=https://<id>.gw.nonimo.ai`).
    arguments: [{ name: 'gateway', description: 'Your Gateway address, https://<id>.gw.nonimo.ai (or gateway=<address>).', required: false },
      { name: 'email', description: 'The email the Gateway was created with (optional).', required: false }] },
  { name: 'status', title: 'Nonimo Gateway status', description: 'How the Gateway is doing: up, plan, trial, providers, usage today.', arguments: [] },
  { name: 'test', title: 'Test the Gateway', description: 'Send one request with made-up personal data and check it is covered and comes back.',
    arguments: [{ name: 'provider', description: 'openai, anthropic, gemini, mistral or azure-openai (optional).', required: false }] },
  { name: 'report', title: 'Monthly report for the DPO', description: 'Save the signed monthly report (PDF) for the data protection officer.',
    arguments: [{ name: 'month', description: 'YYYY-MM (optional: last month).', required: false }, { name: 'country', description: 'Two letters, e.g. ES, DE, IE, AU (optional).', required: false }] },
  { name: 'rotate_key', title: 'New Gateway access key', description: 'Make a new access key and put it in .env (the old one stops working).', arguments: [] },
  { name: 'add_provider', title: 'Add or change the AI provider', description: 'Use another AI provider (Gemini, Mistral, Azure OpenAI…) or move its key into the Gateway.',
    arguments: [{ name: 'provider', description: 'openai, anthropic, gemini, mistral or azure-openai.', required: false }] },
];

/** The text of one command, with the person's arguments filtered. `null` if the name is unknown. */
export function textoDeLaOrden(nombre, args = {}, conocido = {}) {
  const a = args && typeof args === 'object' ? args : {};
  const correo = limpio(a.email, CORREO, 254) ?? Object.values(a).map((v) => limpio(v, CORREO, 254)).find(Boolean) ?? null;
  const gw = gatewayDeTexto(a.gateway) ?? Object.values(a).map(gatewayDeTexto).find(Boolean) ?? (typeof conocido?.gateway === 'string' && /^https?:\/\/[A-Za-z0-9.:-]{3,120}$/.test(conocido.gateway) ? conocido.gateway : null);
  const prov = limpio(a.provider, PROVEEDOR, 20);
  const mes = limpio(a.month, MES, 7);
  const pais = ((p) => (p === 'UK' ? 'GB' : p))(limpio(a.country, PAIS, 2)?.toUpperCase() ?? null);
  switch (nombre) {
    case 'connect': return [
      'Connect this project to the person\'s Nonimo Gateway using the nonimo tools, in this order:',
      `0. The Gateway: ${gw ?? 'none known on this computer: ask the person for its address (https://<id>.gw.nonimo.ai, in their Nonimo email)'}. Use it in every step below.`,
      '1. status.',
      '2. connect_project (read-only) to find every AI client, the NAME of the variable that holds each provider key, and the files to change later. If the person has no Gateway yet, use signup instead (ask for a work email and their country).',
      `3. link_account with gateway${gw ? ` ${gw}` : ''}, plus provider, variable and files from step 2. Do NOT ask for an email${correo ? ` (only if the tool answers account_email_needed_once, use ${correo})` : ' unless the tool answers account_email_needed_once'}. Show the person its tell_the_person IN THE CHAT after every call (usually no code: they click "Yes, connect" on the "Your Gateway" page they have open; an older Nonimo server gives a 6-letter code), then call link_account again right away with the same arguments: it waits for the confirmation (call again while it says waiting). It opens no page: never say you opened one. Never ask the person to tell you when they have confirmed.`,
      '4. install_keys with the same provider and variable: already confirmed on the Nonimo page, so no second question. If that key is not in the project, install_keys still saves the Gateway keys and returns where to paste it (the same "Your Gateway" card, or the panel it opens when the card does not ask for it): show its tell_the_person exactly as it is, then call status every 15 seconds or so (up to 30 minutes) until provider_key_in_gateway shows that provider true. Never ask for the key in the chat and never ask the person to edit .env. set_provider_key for each other provider found in the project.',
      '5. test with the main provider. Do not touch the app\'s code before this test passes; if it fails, tell the person what its tell_the_person says and stop.',
      '6. Only now edit the code exactly as connect_project says (only base URL and key). It is already confirmed on the Nonimo page: do not ask again; show the person what you changed.',
      '7. LAST: finish_connection with the main provider and language = the person\'s language (if the person agrees, remove_provider_key_from_env). Show its message_for_the_person exactly as it comes, as your closing message, and wait for their answer.',
      'Never delete Nonimo\'s configuration: to undo, call disconnect.',
      IDIOMA].join('\n');
    case 'status': return ['Tell the person how their Nonimo Gateway is doing. Call status, then health and usage with period today. If an account is linked, also account (plan, trial, invoices). Summarise in five lines at most.', IDIOMA].join('\n');
    case 'test': return [`Call the nonimo test tool${prov ? ` with provider ${prov}` : ' with each provider that has its key in the Gateway (status: provider_key_in_gateway true)'}. Explain the result in one or two sentences: how many items were covered on the way out and whether the made-up name, email and IBAN came back.`, IDIOMA].join('\n');
    case 'report': return [`Call dpo_report${mes ? ` for month ${mes}` : ' for last month (YYYY-MM)'}${pais ? ` and country ${pais}` : ' (ask the person for their country if you do not know it)'}, format pdf. Tell the person where the file was saved and that it holds counts only, no personal data.`, IDIOMA].join('\n');
    case 'rotate_key': return ['The person wants a new Gateway access key. Call rotate_access_key (they confirm once on the Nonimo page with the code you show them in the chat; then call it again right away: it waits). Then tell them what its tell_the_person says. Only if they want the current key cut at once (for example it leaked), pass immediate yes.', IDIOMA].join('\n');
    case 'add_provider': return [
      `The person wants to use ${prov ?? 'another AI provider (ask which: openai, anthropic, gemini, mistral or azure-openai)'} through their Nonimo Gateway.`,
      '0. Anthropic (Claude) is always served on its own door: for it go straight to step 3 (to send Claude through AWS Bedrock instead, gateway_action set_providers with claude=bedrock and bedrock_region).',
      '1. Call status: if providers_served already includes it, go to step 3. A new Gateway already serves Gemini and Mistral without their keys (nothing is sent to a provider until its key is used), so it usually only needs the key.',
      '2. If not, gateway_action with action add_provider (it ADDS the provider: the ones the Gateway already has stay; Azure needs the resource name; eu_only for EU-only addresses). No code: Nonimo emails the account holder a one-time link (60 minutes) and nothing changes until it is opened; show tell_the_person (the final list and that email), then, once the person says they opened it, call status every minute or so (the Gateway takes a few minutes) until providers_served includes it.',
      '3. set_provider_key with the NAME of the variable that holds that provider\'s key, then connect_project with that provider and change ONLY the code that should go to it (what goes to the other providers stays as it is), then test with that provider.',
      IDIOMA].join('\n');
    default: return null;
  }
}
