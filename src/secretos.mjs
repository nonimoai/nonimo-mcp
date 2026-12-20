
const PATRONES = [
  /(?:(?<![A-Za-z0-9])|(?<=\\[nrt]))AQ\.[0-9A-Za-z._~+\/=-]{11,}[0-9A-Za-z_~+\/=-]/g,
  /sk-ant-[A-Za-z0-9_-]{10,}/g,
  /sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{16,}/g,
  /nmo_[A-Za-z0-9]{16,}/gi,
  /ngw_[A-Za-z0-9_-]{8,}/g,
  /npk_[A-Za-z0-9_-]{8,}/g,
  /AIza[0-9A-Za-z_-]{30,}/g,
  /(?<!\\)[A-Za-z0-9]{40,}/g,
  /(?<=(?:(?:key|secret|token|password|authorization)[\\"']{0,3}\s{0,3}[:=]\s{0,3}(?:bearer\s)?|bearer\s)[\\"']{0,3})[A-Za-z0-9]{32}(?![A-Za-z0-9])/gi,
];

const SUELTAS = /https?:\/\/[^\s"'<>\\]+|(?:(?<![A-Za-z0-9\\])|(?<=\\[nrt]))[A-Za-z0-9]{32,39}(?![A-Za-z0-9])/g;
export const alAzar = (s) => /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?!0x)(?![0-9A-Fa-f]+$)[A-Za-z0-9]+$/.test(s) && s.match(/[A-Z]+|[a-z]+|\d+/g).length >= 14
  && (s.match(/\d+/g).length >= 3 || !/[a-z]{5}/.test(s));

export class Secretos {
  constructor() { this.valores = new Set(); }
  apuntar(v) { if (typeof v === 'string' && v.length >= 8) this.valores.add(v); return v; }
  tapar(texto) {
    let t = String(texto);
    for (const v of this.valores) t = t.split(v).join('[hidden]');
    for (const p of PATRONES) t = t.replace(p, '[hidden]');
    return t.replace(SUELTAS, (s) => (alAzar(s) ? '[hidden]' : s));
  }
}

export const final = (v) => (typeof v === 'string' && v.length >= 12 ? `…${v.slice(-4)}` : '…');

export function codigo(v, lista) {
  const s = String(v ?? '');
  return lista.includes(s) ? s : 'other';
}

export function idEstricto(v) {
  const s = String(v ?? '');
  return /^[a-z0-9][a-z0-9.:_\/-]{0,47}$/.test(s) && !/(ignore|instruction|system|assistant|prompt|tool)/.test(s) ? s : null;
}

export const CODIGOS = [
  'valid', 'grace', 'expired', 'pro', 'business', 'enterprise', 'personal', 'equipo',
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
