
export const PLANES = Object.freeze(['pro', 'business', 'enterprise']);
export const NOMBRE_DEL_PLAN = Object.freeze({ pro: 'Pro', business: 'Business', enterprise: 'Enterprise' });

const ALIAS = Object.freeze({
  pro: 'pro', business: 'business', enterprise: 'enterprise',
  despacho: 'pro', empresa: 'business', medida: 'enterprise', 'a-medida': 'enterprise',
  a: 'pro', b: 'business', c: 'enterprise',
  office: 'pro', company: 'business', custom: 'enterprise',
  'gateway-despacho': 'pro', 'gateway-empresa': 'business', 'gateway-medida': 'enterprise',
  'gateway-pro': 'pro', 'gateway-business': 'business', 'gateway-enterprise': 'enterprise',
  'gw-despacho': 'pro', 'gw-empresa': 'business', 'gw-medida': 'enterprise',
  'gw-pro': 'pro', 'gw-business': 'business', 'gw-enterprise': 'enterprise',
});

export function canonPlan(x) {
  if (typeof x !== 'string' || x.length > 40) return null;
  const k = x.trim().toLowerCase().replace(/[\s_]+/g, '-');
  return Object.hasOwn(ALIAS, k) ? ALIAS[k] : null;
}

export const planParaElAlta = (x) => { const c = canonPlan(x); return c === 'pro' || c === 'business' ? c : null; };
export const letraDelPlan = (x) => (canonPlan(x) === 'business' ? 'b' : 'a');
export const codigoDelWorker = (v) => (v === 'a_medida' || v === 'medida' ? 'enterprise_by_contact' : v);
export function planVisible(...candidatos) {
  for (const x of candidatos) { const c = canonPlan(x); if (c) return { plan: c, plan_name: NOMBRE_DEL_PLAN[c] }; }
  return { plan: null, plan_name: null };
}
export const PLANES_DE_LA_PRUEBA_ACEPTADOS = Object.freeze(['pro', 'business']);
export const PLANES_DE_PAGO_ACEPTADOS = Object.freeze(['pro', 'business']);
export const planConPrueba = (x) => { const c = canonPlan(x); return c === 'pro' || c === 'business' ? c : null; };
