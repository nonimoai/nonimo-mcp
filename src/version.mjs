// The ONE place the version and the install line live (F19 part 2, ORQ-52). Every install line in this repo (llms.txt, README, the
// server's texts, `conectar`, the "Add to …" pages, the manifests) pins the 0.2.x line from here, never the moving «latest» tag
// (test/version.test.mjs checks every surface).
export const VERSION = '0.2.4';
/** The release line people install: `0.2` = any 0.2.x (fixes arrive, nothing breaking). */
export const LINEA = VERSION.split('.').slice(0, 2).join('.');
export const PAQUETE = `@nonimo/mcp@${LINEA}`;
export const NPX = `npx -y ${PAQUETE}`;
