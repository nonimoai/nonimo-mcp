# @nonimo/mcp — Nonimo Gateway connector for AI assistants

A local MCP server (stdio, no dependencies, no network listener). The assistant (Claude Code, Codex, Gemini CLI,
Cursor, GitHub Copilot in VS Code, Windsurf…) uses it to set up and run the customer's Nonimo Gateway from the project.

**Where keys go.** Access key → project `.env` (git-ignored; refused if `.env` is committed or a symlink). Panel key →
`~/.config/nonimo/gateways/<id>.json` (0600), never in the project. AI provider key → read by variable NAME and sent
only to the customer's own `https://<id>.gw.nonimo.ai`. No key goes back to the assistant; Nonimo sees nothing new.

**Tools.** `status`, `signup`, `activate`, `save_keys`, `set_provider_key`, `connect_project`, `test`, `usage`,
`dpo_report`, `manage`, plus the panel and account tools (`apps`: one access key per app). `install_keys` with `provider` and `variable` saves the Gateway keys and moves that provider key in one confirmation. Provider is a parameter: `openai`, `anthropic`, `gemini`, `azure-openai`, `mistral` (the last
three are chosen at `signup` with `provider`, Azure with `azure_resource` and an email link the person opens; the
connector checks what the Gateway serves and sends nothing otherwise).

**The account holder confirms ONCE, on the Nonimo page** (0.2.3): linking, the keys, a provider key, new access
keys and team access (0.2.5: provider changes have no code; the account holder confirms them from the one-time link Nonimo emails).
(0.2.7) Connecting has NO code: the "Your Gateway" page the person already has open shows a card (which assistant, which folder) and
they click "Yes, connect" once; if they closed it, Nonimo emails them a button to open it after about two minutes. The same card asks
for the AI provider key when the project does not have it. The connector opens no page for it and says so to the assistant. An older
Nonimo server, and the other sensitive steps, still use a 6-letter code that the assistant shows in the chat and the holder confirms.
One confirmation covers the whole setup (that folder, that provider and that key, for 45 minutes at most). **The connector never opens a window of its own.** Sign-up, payment and
cancellation are confirmed on their own pages (the email button, Paddle, the email links). Reading tools never ask.

**Plans** are Pro, Business and Enterprise (`pro`, `business`, `enterprise`).

**Finishing the setup** (0.2.3): `finish_connection` (a real test through the Gateway, then the provider key can leave the project),
`import_custom_terms` (the person's own confidential names, from a file or a folder they name, read on this computer; after their yes
they wait in the Gateway panel to be ticked one by one, or, with an older Gateway, names of two or more words go to its learned names:
the assistant sees file names and counts only), `custom_terms` (how many own names the Gateway learned and how many look suspicious, in
counts; removes from the chat only the names that look like a common or technical word, any other in the panel), `install_extension` (the browser extension for the
account holder, opened in the store with their line), `team` (invite a colleague with their work email: the account holder confirms with one button, no code), `open_panel` (the Gateway panel, already signed in), `change_provider_key`, `add_provider`,
`disconnect` (puts the app and its provider key back exactly as they were, then removes Nonimo's lines), `forget_gateway`.
`finish_connection` ends every connection with ONE numbered list of next options, in the person's language (src/final.mjs).

**Install.** `npx -y @nonimo/mcp@0.2.10` (one line per assistant in `llms.txt`; always the exact version, never `latest`). Published only from GitHub Actions, with npm provenance.
It is a plain MCP server over stdio, so any assistant that runs local MCP servers can use it; nothing in it depends on one assistant.
- Claude Code: `claude mcp add nonimo -- npx -y @nonimo/mcp@0.2.10`
- Claude Desktop: download the extension https://github.com/nonimoai/nonimo-mcp/releases/download/v0.2.10/nonimo.mcpb and
  double-click it (Claude Desktop installs it; the same connector, built by GitHub Actions from the release tag, with its sha256 and
  signed build provenance on the release page https://github.com/nonimoai/nonimo-mcp/releases/tag/v0.2.10).
- Codex CLI: `codex mcp add nonimo -- npx -y @nonimo/mcp@0.2.10`
- Gemini CLI: `gemini mcp add nonimo npx -y @nonimo/mcp@0.2.10`
- Google Antigravity: `agy mcp add nonimo -- npx -y @nonimo/mcp@0.2.10`, or for one project `.agents/mcp_config.json` →
  `{"mcpServers":{"nonimo":{"command":"npx","args":["-y","@nonimo/mcp@0.2.10"]}}}`
- Mistral Vibe: in `.vibe/config.toml` (or `~/.vibe/config.toml`):
  `[[mcp_servers]]` / `name = "nonimo"` / `transport = "stdio"` / `command = "npx"` / `args = ["-y", "@nonimo/mcp@0.2.10"]`
- Cursor: `.cursor/mcp.json` → `{"mcpServers":{"nonimo":{"command":"npx","args":["-y","@nonimo/mcp@0.2.10"]}}}`
- VS Code with GitHub Copilot: `.vscode/mcp.json` → `{"servers":{"nonimo":{"type":"stdio","command":"npx","args":["-y","@nonimo/mcp@0.2.10"]}}}`
- Windsurf: `~/.codeium/windsurf/mcp_config.json` → `{"mcpServers":{"nonimo":{"command":"npx","args":["-y","@nonimo/mcp@0.2.10"],"env":{"NONIMO_PROJECT_DIR":"/path/to/project"}}}}`
- Any other MCP client with local (stdio) servers: command `npx`, arguments `-y @nonimo/mcp@0.2.10`. If `status` shows the wrong
  project folder, add the environment variable `NONIMO_PROJECT_DIR=/path/to/project`.
- An agent that has a shell but no MCP: `npx -y @nonimo/mcp@0.2.10 conectar --gateway https://<id>.gw.nonimo.ai` (below).
- Chat apps that only take remote MCP servers by URL (ChatGPT, Claude.ai, Gemini, Mistral Le Chat) cannot run it: the person signs up
  on https://nonimo.ai or https://nonimo.com.au and connects the app later from a coding assistant.

**From the terminal, without installing the connector** (0.2.3): `npx -y @nonimo/mcp@0.2.10 conectar --gateway <https://<id>.gw.nonimo.ai or id>
[--proyecto <folder>]`. The same tools in the same order: one click by the account holder on the "Your Gateway" card (0.2.7, no code;
an older Nonimo server gives a 6-letter code instead), with the command run again until then (exit code 2 = still waiting; it says the
same sentence for the person every time), the keys into the project's `.env`, the provider key into the
Gateway, a test through the Gateway. It never edits the app: after the test passes it prints what to change; then
`npx -y @nonimo/mcp@0.2.10 conectar --terminar [--quitar-clave <VARIABLE>]`. Options: `--proveedor`, `--variable`, `--region eu|au|us`,
`--asistente`, `--esperar <seconds>`, `--json`. No key is ever printed.
(0.2.5) Each project gets its own app key in the Gateway, named after its folder (older Gateways: the main access key). If the
provider key is not in the project, the person pastes it in the same "Your Gateway" card (0.2.7, when the Nonimo server says the card
asks for it; otherwise it opens the person's Nonimo panel, signed in), it prints where to create the key and comes back at once (exit
code 2 = run it again: each run waits until one deadline, `--esperar`, 90 s by default, shared with the wait for the click). After 30 minutes in all: exit code 3, run it again only when the person says the key is saved. A reconnection rotates
the folder's app key instead of making another; `rotate_access_key` rotates that app; `disconnect` revokes it. Every sentence for the
person comes from `src/textos.mjs`.

**See what is masked in one of your files.** `npx -y @nonimo/mcp@0.2.10 probar --fichero <path>` (the tool `test_file`): one text file, about
4 KB of text, goes to the Gateway, and the result (what the AI provider would receive) opens on this computer. Nothing is sent to the AI
provider. With `--enviar` it is, masked, as the app would send it, and the result has the answer too. The assistant gets counts only, never
the text. `--mostrar` prints the result in your own terminal. The saved result is deleted on `disconnect` and `forget_gateway`, and when the
connector runs after 30 minutes. Names that stayed in view can then be added to the vocabulary (`--anadir todos`, or the ones
the person chooses): they wait in the dashboard until the person selects them and saves.

**Privacy questions.** The tool `privacy` and the MCP resource `nonimo://privacy` give the assistant the checked answers (where the names
are kept, deletion, GDPR, training, audit, languages), so it does not answer from memory.

**Tests.** `npm test` (a fake Gateway on 127.0.0.1; no network to Nonimo).

Env: `NONIMO_PROJECT_DIR`, `NONIMO_API` (`https://api.nonimo.ai`, `https://api-us.nonimo.ai`, `https://api.nonimo.com.au`; `https://api.nonimo.eu` still accepted),
`NONIMO_REGION` (`eu`, `au` or `us`), `NONIMO_CONFIG_DIR`.
