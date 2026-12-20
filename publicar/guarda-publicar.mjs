const e = process.env;
const conProcedencia = [e.NPM_CONFIG_PROVENANCE, e.npm_config_provenance].includes('true');
const parar = (motivo) => { console.error(`@nonimo/mcp: publish stopped: ${motivo}`); process.exit(1); };

if (e.GITHUB_ACTIONS !== 'true') parar('only the GitHub Actions workflow publishes (trusted publishing, with provenance).');
if (!conProcedencia) parar('GitHub Actions must publish with provenance (NPM_CONFIG_PROVENANCE=true).');
