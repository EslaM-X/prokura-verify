// Feed cases.json to prokura-verify's TypeScript signature path (ed25519Ok, used by verifyNachweis /
// verifyRoot / verifyProof) and, for reference, to raw node:crypto (same JWK import the verifier uses).
import fs from "node:fs";
import { createPublicKey, verify as edVerify } from "node:crypto";
import { ed25519Ok, verifyRoot, canonicalize } from "../../verifier/typescript/src/index.ts";

const b64 = (h: string) => Buffer.from(h, "hex").toString("base64url") + "==";
const raw = (pub: Buffer, sig: Buffer, msg: Buffer) => {
  try { return edVerify(null, msg, createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: pub.toString("base64url") }, format: "jwk" }), sig); }
  catch { return false; }
};
const D = JSON.parse(fs.readFileSync(process.env.OUT_DIR + "/cases.json", "utf8"));
const out: any = { impl: "typescript", lib: `node:crypto (OpenSSL ${process.versions.openssl})`, node: process.versions.node, cases: {}, e2e: {} };
for (const c of D.cases) {
  const pub = Buffer.from(c.pub, "hex"), sig = Buffer.from(c.sig, "hex"), msg = Buffer.from(c.msg, "hex");
  out.cases[c.id] = { prokura: ed25519Ok(pub, b64(c.sig), msg), raw: raw(pub, sig, msg) };
}
for (const e of D.e2e) {
  const doc: any = { format: "merkle-root/v1", date: "2026-12-01", root: "00".repeat(32), treeSize: 1, server: e.server };
  const body = Buffer.from(canonicalize(doc));
  doc.signature = b64(e.sig);
  const rep = verifyRoot(doc, { serverKey: e.server });
  out.e2e[e.id] = { prokura_verify_root: rep.signature, raw_lib_on_same_bytes: raw(Buffer.from(e.pub, "hex"), Buffer.from(e.sig, "hex"), body) };
}
fs.writeFileSync(process.env.OUT_DIR + "/results-typescript.json", JSON.stringify(out, null, 1));
console.log(out.lib, "done");
