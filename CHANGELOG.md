# Changelog

## 0.2.0 (2026-11-30)

The open verifiers, the Nachweis specification, MCP client configs and `server.json` are 0.2.0. The live MCP server "Prokura Authority" at https://prokura.network/mcp reports the same version. This repository still has no git tag or GitHub release; create those from the notes in this file after they land on `main`.

- Nachweis specification published in our own words, with inclusion proofs (`merkle-proof/v1`, `merkle-checkpoint-proof/v1`) and key rotation (`serverKeys`).
- Ed25519 verification is strict and identical in Python and TypeScript (fixed vector corpus in `fixtures/ed25519-strict-vectors.json`).
- `@prokura/x402-guard`: checks every x402 payment against a Prokura mandate.
- MCP tool annotations documented with all five hints, matching `tools/list` on the live server. The live server exposes seven tools: `prokura_request_mandate`, `prokura_check`, `prokura_pay`, `prokura_evidence`, `prokura_mandate`, `store_catalog` and `store_quote`. `prokura_pay` is the destructive, open-world tool.
- `config/`: a Claude Code command and a README that says where each config goes.
- Versions: `server.json`, the Python package and the TypeScript package are 0.2.0. CI fails if the three drift apart.
- Official MCP Registry: [`network.prokura/authority` 0.2.0](https://registry.modelcontextprotocol.io/v0.1/servers/network.prokura%2Fauthority/versions/0.2.0) was published on 2026-11-30 (09:47 Europe/Berlin), status active, `isLatest` true. Version 0.1.0 remains listed and active.

Not in this release: the Python and TypeScript packages are not on PyPI or npm yet (install from this repository). The gate and the core service are not in this repository.

## 0.1.0

- Nachweis verifiers in Python and TypeScript, MCP examples and client configs.
