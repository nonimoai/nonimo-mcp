// 0.2.3 · PLANES-CLAVES-R1 (Joaquín, 8-dic-2026): the Gateway plans are Pro / Business / Enterprise, the same words in every language.
// The old keys (despacho / empresa / medida, the letters a / b, office / company of 0.2.x) stay valid as aliases (see WHY below), so an assistant
// that learnt the old words, an old link or an old Worker never breaks. Same table as nonimo-web `reportes/src/planes-gw-canon.js`.
//
// AG-12 (9-dic-2026, Joaquín: the new names inside too): what goes OUT to Nonimo is the new key (`pro` / `business`; the R1 Worker
// also still accepts the old ones from published 0.2.2) and the letter for pay. What goes to the ASSISTANT is the new key plus the
// name a person reads (`Pro`). The old words are only READ (this table): never sent, never shown, never in a tool description,
// an enum, the README or llms.txt (test/r1.test.mjs scans all of them; this file is the only one allowed to know them).
//
// WHY the old words are still read here (AG-12 / ORQ-52, 9-dic-2026): (1) the published @nonimo/mcp 0.2.2 taught assistants
// despacho/empresa/office/company, and an assistant may still pass them; (2) if the Worker is rolled back to 6bdb594e (the rollback
// point of the R1 window), its licences and answers carry despacho/empresa/medida again, and status/account must still read them.
// Remove the old entries of ALIAS when no 0.2.2 client and no licence with an old plan key remain.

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

/** Any way of naming a plan → `pro` | `business` | `enterprise`, or `null`. Never throws, never reads the prototype. */
export function canonPlan(x) {
  if (typeof x !== 'string' || x.length > 40) return null;
  const k = x.trim().toLowerCase().replace(/[\s_]+/g, '-');
  return Object.hasOwn(ALIAS, k) ? ALIAS[k] : null;
}

/** The key sent to `/v1/gwprueba`: pro / business (enterprise has no trial: null). */
export const planParaElAlta = (x) => { const c = canonPlan(x); return c === 'pro' || c === 'business' ? c : null; };
/** The letter every Worker accepts in `/v1/gwagente pagar` and v5: a (Pro) / b (Business). */
export const letraDelPlan = (x) => (canonPlan(x) === 'business' ? 'b' : 'a');
/** AG-12: a Worker answer code that still carries an old plan word → the one the assistant gets. */
export const codigoDelWorker = (v) => (v === 'a_medida' || v === 'medida' ? 'enterprise_by_contact' : v);
/** What the assistant gets: `{plan, plan_name}`; both null when the server said something that is not a plan. */
export function planVisible(...candidatos) {
  for (const x of candidatos) { const c = canonPlan(x); if (c) return { plan: c, plan_name: NOMBRE_DEL_PLAN[c] }; }
  return { plan: null, plan_name: null };
}
/** The plan words the tools OFFER (schemas, errors). An old word from an assistant is still understood through `canonPlan`. */
export const PLANES_DE_LA_PRUEBA_ACEPTADOS = Object.freeze(['pro', 'business']);
export const PLANES_DE_PAGO_ACEPTADOS = Object.freeze(['pro', 'business']);
/** Pro or Business, said in any known way (new key, old key, letter): the key, or null (Enterprise has no trial and no pay link). */
export const planConPrueba = (x) => { const c = canonPlan(x); return c === 'pro' || c === 'business' ? c : null; };
