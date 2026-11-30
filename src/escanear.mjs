// connect_project: find where the project talks to an AI provider. Read-only: it PROPOSES, the assistant edits (in
// the open, where the person sees the diff). File contents are never returned: only path, line and the kind of hit.
import fs from 'node:fs';
import path from 'node:path';

const SALTAR = new Set(['node_modules', 'node_modules.nosync', '.git', 'dist', 'build', 'target', '.next', '.venv', 'venv', '__pycache__', '.mypy_cache', 'vendor', '.terraform', 'coverage', 'nonimo-reports']);
const EXT = /\.(py|js|mjs|cjs|ts|tsx|jsx|go|rb|java|kt|cs|php|rs|swift|ya?ml|toml|json|ini|cfg|env|sh|ipynb)$|(^|\/)(\.env[^/]*|Dockerfile|docker-compose[^/]*)$/i;

const REGLAS = [
  { tipo: 'client', proveedor: 'azure-openai', re: /\bAzureOpenAI\s*\(|new\s+AzureOpenAI\s*\(|AzureChatOpenAI\s*\(/ },
  { tipo: 'url', proveedor: 'azure-openai', re: /\.openai\.azure\.com|\.services\.ai\.azure\.com/ },
  { tipo: 'env', proveedor: 'azure-openai', re: /\bAZURE_OPENAI_(?:API_KEY|ENDPOINT|KEY)\b/ },
  { tipo: 'client', proveedor: 'openai', re: /(?<!Azure)\b(?:OpenAI|AsyncOpenAI)\s*\(|new\s+OpenAI\s*\(|openai\.NewClient|OpenAIClient\s*\(|(?<!Azure)ChatOpenAI\s*\(/ },
  { tipo: 'url', proveedor: 'openai', re: /api\.openai\.com/ },
  { tipo: 'env', proveedor: 'openai', re: /\bOPENAI_(?:API_KEY|BASE_URL|API_BASE)\b/ },
  { tipo: 'client', proveedor: 'anthropic', re: /\b(?:Anthropic|AsyncAnthropic)\s*\(|new\s+Anthropic\s*\(|anthropic\.NewClient|ChatAnthropic\s*\(/ },
  { tipo: 'url', proveedor: 'anthropic', re: /api\.anthropic\.com/ },
  { tipo: 'env', proveedor: 'anthropic', re: /\bANTHROPIC_(?:API_KEY|BASE_URL)\b/ },
  { tipo: 'native_sdk', proveedor: 'gemini', re: /google\.generativeai|from\s+google\s+import\s+genai|genai\.Client\s*\(|GoogleGenerativeAI\s*\(|@google\/genai|@google\/generative-ai|ChatGoogleGenerativeAI\s*\(/ },
  { tipo: 'url', proveedor: 'gemini', re: /generativelanguage\.googleapis\.com/ },
  { tipo: 'env', proveedor: 'gemini', re: /\b(?:GEMINI_API_KEY|GOOGLE_API_KEY|GOOGLE_GENAI_API_KEY)\b/ },
  { tipo: 'native_sdk', proveedor: 'mistral', re: /\bMistral\s*\(|MistralClient\s*\(|@mistralai\/mistralai|from\s+mistralai\b|ChatMistralAI\s*\(/ },
  { tipo: 'url', proveedor: 'mistral', re: /api(?:\.eu)?\.mistral\.ai/ },
  { tipo: 'env', proveedor: 'mistral', re: /\bMISTRAL_API_KEY\b/ },
  { tipo: 'router', proveedor: 'openai', re: /\blitellm\.(?:completion|acompletion)\b/ },
];

export function escanear(raiz, solo = undefined, { maxFicheros = 5000, maxBytes = 512 * 1024 } = {}) {
  const hallazgos = [];
  let vistos = 0;
  const pila = [raiz];
  while (pila.length && vistos < maxFicheros) {
    const d = pila.pop();
    let entradas = [];
    try { entradas = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of entradas) {
      const p = path.join(d, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) { if (!SALTAR.has(e.name)) pila.push(p); continue; }
      const rel = path.relative(raiz, p);
      if (!EXT.test(rel)) continue;
      vistos++;
      let t;
      try { if (fs.statSync(p).size > maxBytes) continue; t = fs.readFileSync(p, 'utf8'); } catch { continue; }
      t.split(/\r?\n/).forEach((l, i) => {
        const linea = l.slice(0, 2000);
        const vistas = new Set();
        for (const r of REGLAS) {
          if (solo && r.proveedor !== solo) continue;
          const clave = `${r.proveedor}:${r.tipo}`;
          if (!vistas.has(clave) && r.re.test(linea)) { vistas.add(clave); hallazgos.push({ file: rel, line: i + 1, kind: r.tipo, provider: r.proveedor }); }
        }
      });
    }
  }
  return { files_scanned: vistos, hits: hallazgos.slice(0, 200), truncated: hallazgos.length > 200 };
}

/**
 * What to change, by provider. The Gateway has two doors: the OpenAI-compatible one (`<gateway>/v1`), which serves
 * OpenAI and, once the Gateway is set to them, Gemini, Azure OpenAI and Mistral; and the Anthropic one (`<gateway>`,
 * WITHOUT /v1, the SDK adds it).
 */
export function propuesta(gw, proveedores, sirve) {
  const disponible = (p) => (sirve ? sirve.includes(p) : null);
  const compatible = (extra) => ({
    base_url: `${gw.base}/v1`,
    python: 'client = OpenAI(base_url=os.environ["NONIMO_GATEWAY_URL"] + "/v1", api_key=os.environ["NONIMO_GATEWAY_KEY"])',
    node: 'const client = new OpenAI({ baseURL: process.env.NONIMO_GATEWAY_URL + "/v1", apiKey: process.env.NONIMO_GATEWAY_KEY })',
    ...extra,
  });
  const p = {
    env_vars: { NONIMO_GATEWAY_URL: gw.base, NONIMO_GATEWAY_KEY: '(already in .env, written by save_keys)' },
    rules: [
      'Change ONLY the base URL and the API key the client uses. Do not change models, prompts or any other logic.',
      'Read both from environment variables; never paste a key into source code.',
      'The provider key itself now lives in the Gateway (set_provider_key); the app no longer needs it.',
      'Look at every place listed in hits, including tests, Docker and CI config.',
      'Only change a provider whose available_in_your_gateway is true (or null if unknown: then check status first).',
    ],
    by_provider: {},
  };
  for (const pr of proveedores) {
    if (pr === 'openai') p.by_provider.openai = compatible({ available_in_your_gateway: disponible('openai'), env_only: 'Or, if the code only reads env vars: OPENAI_BASE_URL=${NONIMO_GATEWAY_URL}/v1 and OPENAI_API_KEY=${NONIMO_GATEWAY_KEY}' });
    if (pr === 'anthropic') p.by_provider.anthropic = {
      available_in_your_gateway: disponible('anthropic'), base_url: gw.base, note: 'No /v1 at the end: the Anthropic SDK adds it. With /v1 the request would 404.',
      python: 'client = Anthropic(base_url=os.environ["NONIMO_GATEWAY_URL"], api_key=os.environ["NONIMO_GATEWAY_KEY"])',
      node: 'const client = new Anthropic({ baseURL: process.env.NONIMO_GATEWAY_URL, apiKey: process.env.NONIMO_GATEWAY_KEY })',
      env_only: 'Or, if the code only reads env vars: ANTHROPIC_BASE_URL=${NONIMO_GATEWAY_URL} and ANTHROPIC_API_KEY=${NONIMO_GATEWAY_KEY}',
    };
    if (pr === 'gemini') p.by_provider.gemini = compatible({ available_in_your_gateway: disponible('gemini'),
      note: 'Gemini goes through the Gateway\'s OpenAI-compatible door: use the OpenAI client with the Gemini model ids (e.g. gemini-2.5-flash). Code on the native Google SDK (google-genai / @google/genai) has to move to the OpenAI client; the native generateContent API does not go through the Gateway.' });
    if (pr === 'azure-openai') p.by_provider['azure-openai'] = compatible({ available_in_your_gateway: disponible('azure-openai'),
      note: 'Azure OpenAI v1 API through the OpenAI-compatible door: use the plain OpenAI client (not AzureOpenAI, whose /deployments/…?api-version= routes are not served) and pass the DEPLOYMENT name as model.' });
    if (pr === 'mistral') p.by_provider.mistral = compatible({ available_in_your_gateway: disponible('mistral'),
      note: 'Mistral through the OpenAI-compatible door: use the OpenAI client with Mistral model ids (e.g. mistral-small-latest). The native mistralai SDK and its document_url parts do not go through the Gateway.' });
  }
  return p;
}
