// The ONE place the version and the install line live (F19 part 2, ORQ-52). Every install line in this repo (llms.txt, README, the
// server's texts, `conectar`, the "Add to …" pages, the manifests) pins the EXACT version from here, never the moving «latest» tag
// (test/version.test.mjs checks every surface). (0.2.7, plan v2 H14) Exact, not the 0.2 line: the text the «Tu Gateway» page copies
// pins @nonimo/mcp@0.2.12, and every surface here says the same version that page and this package were tested together with.
export const VERSION = '0.2.12';
/** The release line (0.2 = nothing breaking within it). Install lines no longer use it (0.2.7): they pin VERSION. */
export const LINEA = VERSION.split('.').slice(0, 2).join('.');
export const PAQUETE = `@nonimo/mcp@${VERSION}`;
export const NPX = `npx -y ${PAQUETE}`;
