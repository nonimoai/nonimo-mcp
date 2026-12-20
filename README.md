# Nonimo Gateway connector for AI assistants

`@nonimo/mcp` connects your AI coding assistant to your **Nonimo Gateway**, so you can set up and run the Gateway
from the chat: start a trial, connect an app, check usage, get the monthly report for your DPO and manage your plan.

Nonimo Gateway sits between your app and its AI providers (OpenAI, Anthropic, Gemini, Mistral, Azure OpenAI).
It covers personal data before a request leaves your company and puts the real values back in the answer.
Learn more at [nonimo.ai](https://nonimo.ai) (Australia: [nonimo.com.au](https://nonimo.com.au)).

## Why you can trust it

- **Runs on your computer.** A local MCP server over stdio. It opens **no network port** and listens to nothing.
- **No dependencies.** Plain Node.js (20 or newer), nothing else is installed.
- **Your keys never reach the assistant.**
  - Gateway access key: in your project's `.env`, which must be git-ignored (the connector refuses a committed `.env`).
  - Panel key: in `~/.config/nonimo/gateways/`, readable only by you, never inside the project.
  - AI provider key: read by the variable's *name* and sent only to your own Gateway.
- **The account holder decides.** Every sensitive step (linking, keys, team access, billing) is confirmed by the
  account holder on a Nonimo page or by an email link, never by the assistant alone.
- **Verifiable builds.** Every version on npm is published by GitHub Actions from this repository with
  [npm provenance](https://docs.npmjs.com/generating-provenance-statements). The Claude Desktop extension (`.mcpb`)
  on each release has its SHA-256 and a signed build attestation.
- **The source is here to read.** What you install from npm is the code in this repository.

## What the assistant sees, and what it doesn't

| The assistant sees | The assistant never sees |
|---|---|
| Whether your Gateway is set up and working | Your Gateway, panel or AI provider keys |
| Usage and spend in totals | The text of your requests or answers |
| Names of the files you choose to import, and counts | The content of those files |
| Counts of what was covered in a test file | The test file's text or the result |

Files you choose to import or test are read on your computer and, after your yes, sent only to **your own Gateway**.

## Install

Always pin the exact version.

```bash
# Claude Code
claude mcp add nonimo -- npx -y @nonimo/mcp@0.2.12
# Codex CLI
codex mcp add nonimo -- npx -y @nonimo/mcp@0.2.12
# Gemini CLI
gemini mcp add nonimo npx -y @nonimo/mcp@0.2.12
```

- **Cursor, VS Code with GitHub Copilot, Windsurf, Antigravity, Mistral Vibe**: one line each in [`llms.txt`](llms.txt),
  or the install buttons on [nonimo.ai](https://nonimo.ai).
- **Claude Desktop**: download `nonimo.mcpb` from the [latest release](https://github.com/nonimoai/nonimo-mcp/releases)
  and double-click it.
- **Any other assistant** that runs local MCP servers: command `npx`, arguments `-y @nonimo/mcp@0.2.12`.

Then ask your assistant: *"Protect my app with Nonimo."*

## Verify what you install

```bash
npm audit signatures            # checks the npm signature and provenance
gh attestation verify nonimo-0.2.12.mcpb -R nonimoai/nonimo-mcp
```

## Licence

Source available, not open source: you may read and audit the code and run the published package with your own
Nonimo Gateway. See [LICENSE](LICENSE).

## Security

Found a vulnerability? Please report it privately. See [SECURITY.md](SECURITY.md).

## Support

hello@nonimo.ai · [nonimo.ai](https://nonimo.ai)

Nonimo is a trading name of Llevant Group Pty Ltd.
