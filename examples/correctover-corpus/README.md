# Correctover verifier-divergence corpus replay

Replays the third-party [Correctover verifier-divergence corpus](https://github.com/DSHCorrectover/verifier-divergence-corpus) (Guigui Wang / Correctover; code MIT, data CC0; DOI [10.5281/zenodo.24618874](https://doi.org/10.5281/zenodo.24618874)) against both verifiers in this repository, pinned to corpus commit [`5a6731390a484396ad52e3aa5030ad4b46765dba`](https://github.com/DSHCorrectover/verifier-divergence-corpus/tree/5a6731390a484396ad52e3aa5030ad4b46765dba). The corpus is cloned at run time and its `manifest.sha256` is checked. None of its files are copied here, and none of its scripts are run. Only its JSON vectors are read, and `@noble/curves` from its lockfile is used for point arithmetic when building cases.

```bash
examples/correctover-corpus/run.sh          # exit 0 = all cases as expected, Python and TypeScript agree
WORK=/tmp/cc examples/correctover-corpus/run.sh   # keep the clone, venv and results in /tmp/cc
```

What it checks, through the same functions the verifiers use (`prokura_verify.ed25519_ok`, `ed25519Ok`, plus `verify_root` / `verifyRoot` end to end):

- `vectors.json`: 11 small-order public keys (8 canonical, 3 non-canonical), each with the corpus's R = S·B forgery and its all-zero signature: 22 cases, all expected `reject`.
- `payment-vectors.json` PA-001 to PA-004: same bytes, expected `verification-failed`, which here means `reject`.
- Extra cases, not from the corpus and labelled `extra`: the non-canonical sign-bit encodings `0100…80`, `ecff…ff` and `eeff…ff`, a genuine signature as a control, its S + L copy, and a wrong message.
- End to end: a `merkle-root/v1` document "signed" by a small-order `did:key` must give `signature: FAIL`.

The table also shows what the raw libraries (pyca/cryptography, node:crypto) answer on the same bytes, for comparison.

Not covered: the corpus's PS-* and BV-* vectors are receipt-format and settlement rules (rule pointers, verifier pins, closed outcome vocabulary). prokura-verify checks integrity and signatures only and does not re-run the gate or check settlement, so they do not map onto it. The corpus has no key-metadata (`kid`, `validFrom`, `validUntil`, `status`) or revocation-record vectors.

Results depend on the library versions on your machine. The runner prints both.
