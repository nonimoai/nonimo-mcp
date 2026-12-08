// Every key this process touches is registered here, and EVERY tool result goes through `tapar()` before it reaches
// the assistant. Belt and braces: the tools never put a key in a result on purpose; this catches the accidents.

const PATRONES = [
  /sk-ant-[A-Za-z0-9_-]{10,}/g,          // Anthropic
  /sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{16,}/g, // OpenAI
  /\bngw_[A-Za-z0-9_-]{8,}/g,             // Nonimo Gateway keys (current and future prefixes)
  /\bnpk_[A-Za-z0-9_-]{8,}/g,
  /\b[A-Za-z0-9]{40,}\b/g,                 // Gateway keys today: 64 letters/digits, no prefix
  /\bAIza[0-9A-Za-z_-]{30,}/g,             // Google (Gemini)
];

export class Secretos {
  constructor() { this.valores = new Set(); }
  apuntar(v) { if (typeof v === 'string' && v.length >= 8) this.valores.add(v); return v; }
  tapar(texto) {
    let t = String(texto);
    for (const v of this.valores) t = t.split(v).join('[hidden]');
    for (const p of PATRONES) t = t.replace(p, '[hidden]');
    return t;
  }
}

/** Last 4 characters only, to tell the person which key it is. */
export const final = (v) => (typeof v === 'string' && v.length >= 12 ? `…${v.slice(-4)}` : '…');

/** A code from a remote service, only if it is in the list we know; anything else is `other`. Never free text. */
export function codigo(v, lista) {
  const s = String(v ?? '');
  return lista.includes(s) ? s : 'other';
}

/** A model or provider name as a strict id (lowercase, short), or null. Used for map keys that come from traffic. */
export function idEstricto(v) {
  const s = String(v ?? '');
  return /^[a-z0-9][a-z0-9.:_\/-]{0,47}$/.test(s) && !/(ignore|instruction|system|assistant|prompt|tool)/.test(s) ? s : null;
}

/** Known codes the Gateway and the Worker answer with (from gateway-v0.1.7 and nonimo-web b046c5d2). */
export const CODIGOS = [
  'valid', 'grace', 'expired', 'despacho', 'empresa', 'medida', 'pro', 'business', 'enterprise', 'personal', 'equipo',
  'ok', 'key_rejected', 'reachable', 'timeout', 'unreachable',
  'not_signed_in', 'trial_ended', 'audit_off', 'bad_period', 'bad_country', 'bad_format', 'bad_provider', 'bad_key', 'env_key', 'json_only', 'not_found',
  'wrong_key', 'licence', 'provider_key', 'provider_down', 'blocked', 'engine', 'model', 'provider_rate_limit', 'provider_error', 'provider_rejected', 'gateway_unreachable',
  'nonimo_unauthorized', 'nonimo_provider_rejected_key', 'nonimo_license_cancelled', 'nonimo_license_expired', 'nonimo_license_not_renewed', 'nonimo_trial_ended',
  'nonimo_invalid_user_header', 'nonimo_unsupported_content_type', 'nonimo_invalid_request', 'nonimo_unavailable', 'nonimo_blocked', 'nonimo_blocked_response', 'nonimo_provider_unavailable', 'nonimo_route_not_covered', 'nonimo_ruta_no_vigilada',
  'nonimo_no_autorizado', 'authentication_error', 'invalid_request_error', 'not_found_error', 'permission_error', 'rate_limit_error', 'api_error', 'overloaded_error',
  'ya_probado', 'mercado_invalido', 'idioma_invalido', 'correo_personal', 'desechable', 'tope', 'correo_no_valido', 'plan_invalido', 'via_invalida', 'json_invalido', 'campo_desconocido', 'fuera_de_la_lista_de_pruebas', 'sin_configurar', 'fallo_del_servidor',
  'destino_invalido', 'proveedor_desconocido', 'destino_de_otro_proveedor', 'destino_fuera_de_la_ue', 'destino_claude_no_disponible',
];
export const FAMILIAS = ['names', 'contact', 'financial', 'identifiers', 'health', 'location', 'dates', 'other', 'credentials', 'organisations', 'organizations'];
