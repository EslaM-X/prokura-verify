"""Merge Python + TS results, compare with expected and with the corpus's recorded rows; write RESULTS.md."""
import json, collections, os
O = lambda f: os.path.join(os.environ["OUT_DIR"], f)
D = json.load(open(O("cases.json"))); P = json.load(open(O("results-python.json"))); T = json.load(open(O("results-typescript.json")))
v = lambda b: "accept" if b else "reject"
rows, div, pyts = [], [], []
cnt = collections.defaultdict(lambda: collections.Counter())
for c in D["cases"]:
    p, t = P["cases"][c["id"]], T["cases"][c["id"]]
    grp = "corpus vectors.json" if c["source"] == "corpus/vectors.json" else ("corpus payment-vectors.json PA-*" if c["source"].startswith("corpus/pay") else "extra (not in corpus)")
    for impl, r in (("py", p), ("ts", t)):
        cnt[grp][f"{impl}:{'match' if v(r['prokura']) == c['expect'] else 'DIVERGE'}"] += 1
        cnt[grp][f"{impl}-rawlib-accepts"] += r["raw"]
        if v(r["prokura"]) != c["expect"]: div.append((c["id"], impl, v(r["prokura"]), c["expect"]))
    if p["prokura"] != t["prokura"]: pyts.append(c["id"])
    rows.append(f"| {c['id']} | {c.get('shape')} | {c['expect']} | {v(p['prokura'])} | {v(t['prokura'])} | {v(p['raw'])} | {v(t['raw'])} | "
                + (f"pyca-44.0.3={v(c['corpusRows'].get('pyca-44.0.3'))}, node={v(c['corpusRows'].get('node-crypto(OpenSSL3.5.8)'))}" if c.get("corpusRows") else c.get("corpusExpected", c.get("note", ""))) + " |")
md = [f"# Correctover corpus vs prokura-verify\n",
      f"- corpus `DSHCorrectover/verifier-divergence-corpus` @ `{D['corpusHead']}` (manifest.sha256 OK)",
      f"- verifier `prokura-network/prokura-verify` @ `{D['verifierHead']}` (unmodified)",
      f"- Python path: `prokura_verify.ed25519_ok` on {P['lib']}, Python {P['python']}",
      f"- TypeScript path: `ed25519Ok` on {T['lib']}, Node {T['node']}\n",
      "## Counts\n"]
for g, c in cnt.items(): md.append(f"- **{g}**: " + ", ".join(f"{k}={n}" for k, n in sorted(c.items())))
md += [f"\n- divergences from expected (prokura wrapper): **{len(div)}** {div}", f"- Python vs TypeScript disagreements: **{len(pyts)}** {pyts}\n", "## End-to-end (merkle-root/v1 signed by small-order did:key)\n"]
for k in D["e2e"]: md.append(f"- {k['id']}: python verify_root={P['e2e'][k['id']]}, ts verifyRoot={T['e2e'][k['id']]}")
md += ["\n## Per case\n", "| case | shape | expected | prokura py | prokura ts | raw pyca | raw node:crypto | corpus reference |", "|---|---|---|---|---|---|---|---|"] + rows
open(O("RESULTS.md"), "w").write("\n".join(md) + "\n")
json.dump({"divergences": div, "py_vs_ts": pyts, "counts": cnt}, open(O("summary.json"), "w"), indent=1)
print("\n".join(md[md.index("## Counts\n"):md.index("\n## Per case\n")]))
raise SystemExit(1 if div or pyts else 0)
