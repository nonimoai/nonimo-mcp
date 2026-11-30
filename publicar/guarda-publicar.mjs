// prepublishOnly guard for @nonimo/mcp (not shipped: `files` leaves publicar/ out). See PUBLICAR.md.
// One way out, nothing else: GitHub Actions asking for provenance (the workflow sets NPM_CONFIG_PROVENANCE=true).
// The 0.1.0 went out once from a Mac without provenance (28-nov-2026); that door is closed.
const e = process.env;
const conProcedencia = [e.NPM_CONFIG_PROVENANCE, e.npm_config_provenance].includes('true');
const parar = (motivo) => { console.error(`@nonimo/mcp: publish stopped: ${motivo} See PUBLICAR.md.`); process.exit(1); };

if (e.GITHUB_ACTIONS !== 'true') parar('only the GitHub Actions workflow publishes (trusted publishing, with provenance).');
if (!conProcedencia) parar('GitHub Actions must publish with provenance (NPM_CONFIG_PROVENANCE=true).');
