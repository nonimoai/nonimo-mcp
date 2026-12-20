export const VERSION = '0.2.12';
export const LINEA = VERSION.split('.').slice(0, 2).join('.');
export const PAQUETE = `@nonimo/mcp@${VERSION}`;
export const NPX = `npx -y ${PAQUETE}`;
