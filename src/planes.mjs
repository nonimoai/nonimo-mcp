// 0.2.3 · PLANES-CLAVES-R1 (Joaquín, 8-dic-2026): the Gateway plans are Pro / Business / Enterprise, the same words in every language.
// The old keys (despacho / empresa / medida, the letters a / b, office / company of 0.2.x) stay valid FOREVER as aliases, so an assistant
// that learnt the old words, an old link or an old Worker never breaks. Same table as nonimo-web `reportes/src/planes-gw-canon.js`.
//
// What goes OUT to Nonimo is always the form EVERY Worker understands (before and after R1): the old key at sign-up, the letter for pay.
// What goes to the ASSISTANT is the new key (`pro`), plus the name a person reads (`Pro`).

export const PLANES = Object.freeze(['pro', 'business', 'enterprise']);
const VIEJOS = Object.freeze(['despacho', 'empresa', 'medida']);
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

/** Any way of naming a plan → `pro` | `business` | `enterprise`, or `null`. Never throws, never reads the prototype. */
export function canonPlan(x) {
  if (typeof x !== 'string' || x.length > 40) return null;
  const k = x.trim().toLowerCase().replace(/[\s_]+/g, '-');
  return Object.hasOwn(ALIAS, k) ? ALIAS[k] : null;
}

/** The key every Worker accepts in `/v1/gwprueba` (old and R1): despacho / empresa. */
export const planParaElAlta = (x) => { const c = canonPlan(x); return c ? VIEJOS[PLANES.indexOf(c)] : null; };
/** The letter every Worker accepts in `/v1/gwagente pagar` and v5: a (Pro) / b (Business). */
export const letraDelPlan = (x) => (canonPlan(x) === 'business' ? 'b' : 'a');
/** What the assistant gets: `{plan, plan_name}`; both null when the server said something that is not a plan. */
export function planVisible(...candidatos) {
  for (const x of candidatos) { const c = canonPlan(x); if (c) return { plan: c, plan_name: NOMBRE_DEL_PLAN[c] }; }
  return { plan: null, plan_name: null };
}
/** The plan words the tools ACCEPT from the assistant: the new ones first, then the old ones (an assistant may still use them). */
export const PLANES_DE_LA_PRUEBA_ACEPTADOS = Object.freeze(['pro', 'business', 'despacho', 'empresa']);
export const PLANES_DE_PAGO_ACEPTADOS = Object.freeze(['pro', 'business', 'office', 'company']);
