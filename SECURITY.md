# Security policy

## Reporting a vulnerability

Please report security issues **privately**, never in a public issue:

- Email **hello@nonimo.ai** with the subject `Security`, or
- use **Report a vulnerability** in the Security tab of this repository.

Include what you found, how to reproduce it and the version you use (as pinned in
your assistant's MCP settings). Please do not include real personal data or real keys.

We confirm receipt within 2 working days and keep you informed until it is fixed. We will credit you, if you wish,
once a fix is published.

## Supported versions

Security fixes go into the latest published version. Pin the exact version you use and update when we publish a fix.

## What is in scope

- This connector (`@nonimo/mcp`) and the `.mcpb` extension built from this repository.
- For the Nonimo Gateway, the apps or the websites, write to the same address.

## How releases are protected

- Only GitHub Actions publishes to npm, using npm trusted publishing: no npm token exists anywhere.
- Every npm version carries npm provenance, linking it to the exact commit and workflow in this repository.
- The `.mcpb` extension carries a SHA-256 and a signed build attestation on its release.
