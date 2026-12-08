// MCP prompts = the connector's slash commands (Claude Code: /mcp__nonimo__connect; Gemini CLI: /connect; VS Code: /mcp.nonimo.connect).
// Each one is only a short, fixed instruction for the assistant that names the tools to call, in order. Arguments are typed by
// the person, but they still go through a strict filter before they are put into the text (no newlines, no quotes, short).
// No key, token or customer data ever goes into a prompt: the tools ask for what they need, locally.

const limpio = (v, re, max = 80) => { const s = String(v ?? '').trim().slice(0, max); return re.test(s) ? s : null; };
const CORREO = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{3,190}\.[A-Za-z]{2,}$/;
const GATEWAY = /^https:\/\/[a-z0-9]{6,32}\.gw\.nonimo\.ai\/?$/;
const PROVEEDOR = /^(openai|anthropic|gemini|mistral|azure-openai)$/;
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const PAIS = /^[A-Za-z]{2}$/;

const IDIOMA = 'Talk to the person in their own language. Never ask them to paste a key into the chat, never print one, and never confirm anything on the Nonimo page yourself: the person does.';

export const ORDENES = [
  { name: 'connect', title: 'Connect this project to Nonimo Gateway',
    description: 'Set up everything: link the account, put the keys in .env, move the AI provider key into the Gateway, change the code and test.',
    arguments: [{ name: 'email', description: 'The email the Gateway was created with (optional).', required: false },
      { name: 'gateway', description: 'Your Gateway address, https://<id>.gw.nonimo.ai (optional).', required: false }] },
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
export function textoDeLaOrden(nombre, args = {}) {
  const a = args && typeof args === 'object' ? args : {};
  const correo = limpio(a.email, CORREO, 254);
  const gw = limpio(a.gateway, GATEWAY);
  const prov = limpio(a.provider, PROVEEDOR, 20);
  const mes = limpio(a.month, MES, 7);
  const pais = limpio(a.country, PAIS, 2)?.toUpperCase() ?? null;
  switch (nombre) {
    case 'connect': return [
      'Connect this project to the person\'s Nonimo Gateway using the nonimo tools, in this order:',
      '1. status.',
      '2. connect_project to find every AI client, the NAME of the variable that holds each provider key, and the files to change. If the person has no Gateway yet, use signup instead (ask for a work email and their country).',
      `3. link_account with gateway${gw ? ` ${gw}` : ' (the Gateway address from the text the person pasted)'}, plus provider, variable and files from step 2. Do NOT ask for an email${correo ? ` (only if the tool answers account_email_needed_once, use ${correo})` : ' unless the tool answers account_email_needed_once'}. Show the person the 6-letter code IN THE CHAT and tell them to type it on the Nonimo page and confirm there; when they say they did, call link_account again with the same arguments.`,
      '4. install_keys with the same provider and variable: already confirmed on the Nonimo page, so no second question. set_provider_key for each other provider found.',
      '5. Edit the code exactly as connect_project says (only base URL and key), show the diff, then finish_connection with the main provider: it tests through the Gateway and, only if it passes and the person agrees, removes the old provider key from the .env (remove_provider_key_from_env).',
      '6. Finish with a short summary in plain words, then OFFER (do not do) the next steps finish_connection lists: their own confidential names (import_custom_terms: you never read the file), a test with their real app, another provider, their team, usage. If they need the Gateway panel, open_panel (never mention a panel key).',
      IDIOMA].join('\n');
    case 'status': return ['Tell the person how their Nonimo Gateway is doing. Call status, then health and usage with period today. If an account is linked, also account (plan, trial, invoices). Summarise in five lines at most.', IDIOMA].join('\n');
    case 'test': return [`Call the nonimo test tool${prov ? ` with provider ${prov}` : ' with each provider status says this Gateway serves'}. Explain the result in one or two sentences: how many items were covered on the way out and whether the made-up name, email and IBAN came back.`, IDIOMA].join('\n');
    case 'report': return [`Call dpo_report${mes ? ` for month ${mes}` : ' for last month (YYYY-MM)'}${pais ? ` and country ${pais}` : ' (ask the person for their country if you do not know it)'}, format pdf. Tell the person where the file was saved and that it holds counts only, no personal data.`, IDIOMA].join('\n');
    case 'rotate_key': return ['The person wants a new Gateway access key. Explain first that the current key stops working at once in every app that uses it, then call rotate_access_key (they confirm once on the Nonimo page, with the code you show them in the chat). Afterwards remind them to update other apps or servers that use the Gateway.', IDIOMA].join('\n');
    case 'add_provider': return [
      `The person wants to use ${prov ?? 'another AI provider (ask which: openai, anthropic, gemini, mistral or azure-openai)'} through their Nonimo Gateway.`,
      '0. Anthropic (Claude) is always served on its own door: for it go straight to step 3 (to send Claude through AWS Bedrock instead, gateway_action set_providers with claude=bedrock and bedrock_region).',
      '1. Call status: if providers_served already includes it, go to step 3.',
      '2. If not, gateway_action with action add_provider (it ADDS the provider: the ones the Gateway already has stay; Azure needs the resource name; eu_only for EU-only addresses). The account holder confirms the final list on the Nonimo page (you show them the code in the chat); then status again.',
      '3. set_provider_key with the NAME of the variable that holds that provider\'s key, then connect_project with that provider and change ONLY the code that should go to it (what goes to the other providers stays as it is), then test with that provider.',
      IDIOMA].join('\n');
    default: return null;
  }
}
