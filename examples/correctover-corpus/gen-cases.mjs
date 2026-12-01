// Builds cases.json from the Correctover corpus (bytes untouched) + a few clearly-labelled extra cases.
// Only local math; no network. Uses @noble/curves from the corpus's own lockfile for point checks.
import fs from 'node:fs';
import { createHash, generateKeyPairSync, sign as nodeSign } from 'node:crypto';
const CORPUS = process.env.CORPUS_DIR;
const OUT = process.env.OUT_DIR;
const { ed25519 } = await import(CORPUS + '/node_modules/@noble/curves/ed25519.js');

const C = CORPUS + '/';
const V = JSON.parse(fs.readFileSync(C + 'vectors.json', 'utf8'));
const R = JSON.parse(fs.readFileSync(C + 'rows.json', 'utf8'));
const PV = JSON.parse(fs.readFileSync(C + 'payment-vectors.json', 'utf8'));
const L = ed25519.Point.CURVE().n;
const hex = (b) => Buffer.from(b).toString('hex');
const leInt = (b) => { let n = 0n; for (let i = b.length - 1; i >= 0; i--) n = (n << 8n) | BigInt(b[i]); return n; };
const leBytes = (n, len) => { const o = Buffer.alloc(len); for (let i = 0; i < len; i++) { o[i] = Number(n & 0xffn); n >>= 8n; } return o; };
const kOf = (Rb, Ab, M) => leInt(createHash('sha512').update(Buffer.concat([Rb, Ab, M])).digest()) % L;

const cases = [];
// 1. corpus vectors x 2 signature shapes
V.vectors.forEach((v, i) => {
  const row = R[i];
  if (row.encoding !== v.encoding_hex) throw new Error('rows/vectors misaligned at ' + i);
  const msg = v.message_variant_hex || V.base_message_hex;
  const ref = Object.fromEntries(Object.entries(row).filter(([k, x]) => typeof x === 'boolean' && k !== 'math_eq_rsb' && !k.endsWith(':ZERO')));
  const refZ = Object.fromEntries(Object.entries(row).filter(([k, x]) => typeof x === 'boolean' && k.endsWith(':ZERO')).map(([k, x]) => [k.replace(':ZERO', ''), x]));
  const base = { source: 'corpus/vectors.json', index: i, cls: v.cls, order: v.order, pub: v.encoding_hex, msg };
  cases.push({ ...base, id: `V${String(i).padStart(2, '0')}-${v.cls}-${v.encoding_hex.slice(0, 8)}-RSB`, shape: 'R=S*G forgery', sig: v.sig_rsb_hex, expect: 'reject', corpusRows: ref });
  cases.push({ ...base, id: `V${String(i).padStart(2, '0')}-${v.cls}-${v.encoding_hex.slice(0, 8)}-ZERO`, shape: 'all-zero signature', sig: V.sig_zero_hex, expect: 'reject', corpusRows: refZ });
});
// 2. payment-action vectors PA-001..004 (same bytes; expected 'verification-failed')
for (const p of PV.payment_vectors) {
  cases.push({ source: 'corpus/payment-vectors.json', id: p.id, cls: p.vector_cls_ref, pub: p.encoding_hex, msg: p.message_variant_hex || V.base_message_hex, sig: p.sig_rsb_hex, shape: 'R=S*G forgery', expect: 'reject', corpusExpected: p.expected_outcome });
}
// 3. extras (NOT from the corpus; labelled as such)
const S = leInt(Buffer.from(V.vectors[0].sig_rsb_hex, 'hex').subarray(32));
const Rb = Buffer.from(ed25519.Point.BASE.multiply(S).toBytes());
const sig0 = Buffer.concat([Rb, leBytes(S, 32)]);
const baseM = Buffer.from(V.base_message_hex, 'hex');
//  3a. x=0 with sign bit set (non-canonical, y < p, so a "y >= p" check alone does not catch it)
for (const [name, enc, ord] of [['identity-signbit', '0100000000000000000000000000000000000000000000000000000000000080', 1n], ['order2-signbit', 'ecffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', 2n], ['identity-noncanon-signbit', 'eeffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', 1n]]) {
  const Ab = Buffer.from(enc, 'hex');
  let M = baseM, n = 0;
  while (kOf(Rb, Ab, M) % ord !== 0n) { M = Buffer.concat([baseM, Buffer.from('#' + n++)]); }
  cases.push({ source: 'extra', id: `X-${name}-RSB`, cls: name, pub: enc, msg: hex(M), sig: hex(sig0), shape: 'R=S*G forgery', expect: 'reject', note: name.includes('noncanon') ? 'non-canonical: y = p+1 (>= p) and sign bit 1' : 'non-canonical: x=0 but sign bit 1 (RFC 8032 5.1.3 step 4 says decoding fails)' });
}
//  3b. control + malleability with a fresh throwaway key
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const pubRaw = publicKey.export({ format: 'der', type: 'spki' }).subarray(12);
const m = Buffer.from('prokura correctover control message');
const good = nodeSign(null, m, privateKey);
const mal = Buffer.concat([good.subarray(0, 32), leBytes(leInt(good.subarray(32)) + L, 32)]);
cases.push({ source: 'extra', id: 'X-valid-control', cls: 'prime-order', pub: hex(pubRaw), msg: hex(m), sig: hex(good), shape: 'genuine signature', expect: 'accept' });
cases.push({ source: 'extra', id: 'X-malleable-S-plus-L', cls: 'prime-order', pub: hex(pubRaw), msg: hex(m), sig: hex(mal), shape: 'S+L malleated copy of the control', expect: 'reject', note: 'RFC 8032 5.1.7: S must be < L' });
cases.push({ source: 'extra', id: 'X-wrong-message', cls: 'prime-order', pub: hex(pubRaw), msg: hex(Buffer.from('prokura correctover control messagE')), sig: hex(good), shape: 'genuine sig, altered message', expect: 'reject' });

// end-to-end: a merkle-root/v1 doc "signed" by the order-1 key (any message works for A = identity)
const b58 = (buf) => { const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; let n = BigInt('0x' + hex(buf)), s = ''; while (n > 0n) { s = A[Number(n % 58n)] + s; n /= 58n; } for (const b of buf) { if (b === 0) s = '1' + s; else break; } return s; };
const didOf = (h) => 'did:key:z' + b58(Buffer.concat([Buffer.from([0xed, 0x01]), Buffer.from(h, 'hex')]));
const e2e = [...V.vectors.filter(v => v.order === 1).map(v => [v.cls, v.encoding_hex]), ['identity-signbit (extra)', '0100000000000000000000000000000000000000000000000000000000000080']].map(([cls, enc]) => ({ id: `E2E-root-${cls}-${enc.slice(0, 8)}..${enc.slice(-2)}`, server: didOf(enc), pub: enc, sig: hex(sig0) }));
fs.writeFileSync(OUT + '/cases.json', JSON.stringify({ corpusHead: process.env.CORPUS_SHA, verifierHead: process.env.VERIFY_SHA, cases, e2e }, null, 1));
console.log('cases', cases.length, 'e2e', e2e.length);
