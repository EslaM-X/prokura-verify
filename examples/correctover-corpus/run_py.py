"""Feed cases.json to prokura-verify's Python signature path (prokura_verify.ed25519_ok, used by
verify_nachweis / verify_root / verify_proof) and, for reference, to raw pyca/cryptography."""
import base64, json, os, sys
import cryptography
from cryptography.hazmat.backends.openssl import backend
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
import prokura_verify as pv

def b64(h): return base64.urlsafe_b64encode(bytes.fromhex(h)).decode()

def raw(pub, sig, msg):
    try:
        Ed25519PublicKey.from_public_bytes(pub).verify(sig, msg); return True
    except Exception:
        return False

D = json.load(open(os.path.join(os.environ["OUT_DIR"], "cases.json")))
out = {"impl": "python", "lib": f"cryptography {cryptography.__version__} ({backend.openssl_version_text()})",
       "python": sys.version.split()[0], "cases": {}, "e2e": {}}
for c in D["cases"]:
    pub, sig, msg = bytes.fromhex(c["pub"]), bytes.fromhex(c["sig"]), bytes.fromhex(c["msg"])
    out["cases"][c["id"]] = {"prokura": pv.ed25519_ok(pub, b64(c["sig"]), msg), "raw": raw(pub, sig, msg)}
for e in D["e2e"]:
    doc = {"format": "merkle-root/v1", "date": "2026-12-01", "root": "00" * 32, "treeSize": 1, "server": e["server"]}
    body = pv.canonicalize(doc).encode()
    doc["signature"] = b64(e["sig"])
    rep = pv.verify_root(doc, server_key=e["server"])
    out["e2e"][e["id"]] = {"prokura_verify_root": rep["signature"], "raw_lib_on_same_bytes": raw(bytes.fromhex(e["pub"]), bytes.fromhex(e["sig"]), body)}
json.dump(out, open(os.path.join(os.environ["OUT_DIR"], "results-python.json"), "w"), indent=1)
print(out["lib"], "done")
