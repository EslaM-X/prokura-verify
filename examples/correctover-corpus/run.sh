#!/usr/bin/env bash
# Replays the Correctover verifier-divergence corpus against both verifiers in this repository.
# Usage: examples/correctover-corpus/run.sh   (needs git, node >= 20, npm, python3 >= 3.9)
# Exit code 0 = every case matches its expected verdict and Python and TypeScript agree.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
CORPUS_URL="https://github.com/DSHCorrectover/verifier-divergence-corpus.git"
CORPUS_SHA="${CORPUS_SHA:-5a6731390a484396ad52e3aa5030ad4b46765dba}"
WORK="${WORK:-$(mktemp -d)}"
export CORPUS_DIR="$WORK/corpus" OUT_DIR="$WORK/out"
mkdir -p "$OUT_DIR"

if [ ! -d "$CORPUS_DIR/.git" ]; then git clone -q "$CORPUS_URL" "$CORPUS_DIR"; fi
git -C "$CORPUS_DIR" checkout -q "$CORPUS_SHA"
(cd "$CORPUS_DIR" && sha256sum -c --quiet manifest.sha256 && npm ci --silent --ignore-scripts)  # data + @noble/curves for point math only

if [ ! -d "$WORK/venv" ]; then python3 -m venv "$WORK/venv"; "$WORK/venv/bin/pip" -q install -e "$REPO/verifier/python"; fi
if [ ! -d "$REPO/verifier/typescript/node_modules" ]; then (cd "$REPO/verifier/typescript" && npm ci --silent); fi

export CORPUS_SHA VERIFY_SHA="$(git -C "$REPO" rev-parse HEAD)"
cd "$HERE"
node gen-cases.mjs
"$WORK/venv/bin/python" run_py.py
"$REPO/verifier/typescript/node_modules/.bin/tsx" run_ts.ts
"$WORK/venv/bin/python" compare.py
echo "Full table: $OUT_DIR/RESULTS.md"
