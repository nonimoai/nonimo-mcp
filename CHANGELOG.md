# Changelog · @nonimo/mcp

## 0.2.6

- `change_provider_key` when the new key is not in the project and the Gateway already has the old one: it no longer takes the old
  key as the new one. It opens the panel and says where to replace it (Settings → AI providers → Replace key, the panel's own
  names, in the person's language); the assistant tests when the person says it is done.
- `set_provider_key` / `install_keys` / `change_provider_key` without the key in the project: a refused panel key
  (`panel_key_rejected`), a Gateway that does not answer (`gateway_unreachable`) and a provider the Gateway does not serve
  (`provider_not_served_by_this_gateway`, with how to add it: one email link to the account holder) are said at once, never waited
  for, and nothing is opened.
- README: Claude Desktop installs the extension from
  https://github.com/nonimoai/nonimo-mcp/releases/latest/download/nonimo.mcpb.

## 0.2.5

- Every project gets its own app key; the provider key goes in the person's panel, never in the chat; one guided wait for both the
  terminal (`conectar`) and the MCP tools; the 6-letter code says what it authorises; provider changes need only the account
  holder's email link.
