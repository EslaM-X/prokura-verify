# Changelog

## 0.2.0 (2026-11-29)

- Nachweis specification published in our own words, with inclusion proofs (`merkle-proof/v1`, `merkle-checkpoint-proof/v1`) and key rotation (`serverKeys`).
- Ed25519 verification is strict and identical in Python and TypeScript (fixed vector corpus in `fixtures/ed25519-strict-vectors.json`).
- `@prokura/x402-guard`: checks every x402 payment against a Prokura mandate.
- MCP tool annotations documented with all five hints, matching `tools/list` on the live server.
- `config/`: a Claude Code command and a README that says where each config goes.
- Versions: `server.json`, the Python package and the TypeScript package are 0.2.0.

## 0.1.0

- Nachweis verifiers in Python and TypeScript, MCP examples and client configs.
