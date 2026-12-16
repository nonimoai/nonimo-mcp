// HTTP to the customer's Gateway and to Nonimo's API. Redirects are NOT followed (a key must never be carried to
// another host), bodies are size-capped, and only JSON we expect is parsed.

const TOPE = 2 * 1024 * 1024;

async function pedir(url, { metodo = 'GET', cabeceras = {}, cuerpo, crudo, segundos = 20, binario = false } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), segundos * 1000);
  try {
    const r = await fetch(url, {
      method: metodo,
      headers: { 'user-agent': 'nonimo-mcp/0.2.12', ...(cuerpo !== undefined ? { 'content-type': 'application/json' } : {}), ...(crudo !== undefined ? { 'content-type': 'application/octet-stream' } : {}), ...cabeceras },
      body: crudo !== undefined ? crudo : (cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined),
      redirect: 'manual',
      signal: ctl.signal,
    });
    // Read the stream and stop at the cap: a hostile server cannot make us buffer gigabytes.
    const tope = binario ? 20 * TOPE : TOPE;
    const trozos = [];
    let total = 0;
    if (r.body) {
      for await (const t of r.body) {
        total += t.length;
        if (total > tope) { ctl.abort(); return { codigo: r.status, cabeceras: r.headers, json: null, demasiado: true }; }
        trozos.push(Buffer.from(t));
      }
    }
    const bytes = Buffer.concat(trozos);
    if (binario) return { codigo: r.status, cabeceras: r.headers, bytes };
    let json = null;
    try { json = JSON.parse(bytes.toString('utf8')); } catch { /* not JSON */ }
    return { codigo: r.status, cabeceras: r.headers, json };
  } catch (e) {
    return { codigo: 0, error: e?.name === 'AbortError' ? 'timeout' : 'unreachable', json: null };
  } finally { clearTimeout(t); }
}

export const panel = (gw, clave) => ({
  get: (ruta, o = {}) => pedir(`${gw.base}${ruta}`, { ...o, cabeceras: { authorization: `Bearer ${clave}` } }),
  post: (ruta, cuerpo, o = {}) => pedir(`${gw.base}${ruta}`, { ...o, metodo: 'POST', cuerpo, cabeceras: { authorization: `Bearer ${clave}` } }),
  // (0.2.3, import_custom_terms) A document's bytes, read by the connector on this computer, straight to the person's own Gateway.
  subir: (ruta, bytes, o = {}) => pedir(`${gw.base}${ruta}`, { segundos: 120, ...o, metodo: 'POST', crudo: bytes, cabeceras: { ...(o.mas ?? {}), authorization: `Bearer ${clave}` } }),
});

export const salud = (gw) => pedir(`${gw.base}/health`, { segundos: 10 });

/** One request through the Gateway exactly as the customer's app would make it. */
export function porElGateway(gw, claveDeAcceso, proveedor, cuerpo, proveedorNombrado = null) {
  const anthropic = proveedor === 'anthropic';
  // Gateway 0.1.9 with several providers: `x-nonimo-provider` names which one (GW-MULTI-1 §1).
  const extra = proveedorNombrado && /^[a-z-]{3,20}$/.test(proveedorNombrado) ? { 'x-nonimo-provider': proveedorNombrado } : {};
  return pedir(anthropic ? `${gw.anthropic}/v1/messages` : `${gw.openai}/chat/completions`, {
    metodo: 'POST', cuerpo, segundos: 60,
    cabeceras: anthropic ? { 'x-api-key': claveDeAcceso, 'anthropic-version': '2023-06-01', ...extra } : { authorization: `Bearer ${claveDeAcceso}`, ...extra },
  });
}

/** GET /v1/models with the access key: tells a wrong ACCESS key (Gateway's own 401) apart without spending anything. */
export const modelosDelGateway = (gw, claveDeAcceso) => pedir(`${gw.openai}/models`, { cabeceras: { authorization: `Bearer ${claveDeAcceso}` }, segundos: 15 });

// (0.2.8) nonimo.eu is part of nonimo.ai: every API but Australia's (api.nonimo.eu and api-us.nonimo.ai included) speaks for nonimo.ai.
const origenDe = (base) => (base === 'https://api.nonimo.com.au' ? 'https://nonimo.com.au' : 'https://nonimo.ai');
export const api = (base) => ({ post: (ruta, cuerpo, o = {}) => pedir(`${base}${ruta}`, { ...o, metodo: 'POST', cuerpo, cabeceras: { origin: origenDe(base) } }) });
