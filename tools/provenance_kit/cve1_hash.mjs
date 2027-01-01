/**
 * cve1_hash.mjs
 * Standalone zero-dependency Node.js 22 ESM implementation of Eidola's CVE/1
 * canonical value encoding and domain-separated SHA-256 content-addressing hash.
 *
 * Matches branches/10_eidola_bridge_and_bazaar_chips/cve1_canon.mjs byte-for-byte:
 *   null       -> 'z'
 *   false      -> 'f'
 *   true       -> 't'
 *   number     -> 'd' + 8-byte IEEE-754 binary64 big-endian
 *                 (-0.0 -> +0.0, every NaN -> 0x7ff8000000000000n)
 *   string     -> 's' + utf8_len + ':' + utf8_bytes
 *   Uint8Array -> 'x' + len + ':' + raw_bytes
 *   Array      -> 'l' + len + ';' + concat(enc(item))
 *   plain map  -> 'm' + len + ';' + concat('k' + k_utf8_len + ':' + k_utf8 + enc(val))
 *                 keys sorted STRICTLY ascending by raw UTF-8 byte sequence (Buffer.compare)
 *
 *   hashCVE1(v) = sha256("graphmap/cve1\0" || encodeCVE1(v)).hex
 */

import { createHash } from "node:crypto";

const DOMAIN = Buffer.from("graphmap/cve1\0", "utf8");
const CANON_NAN_BITS = 0x7ff8000000000000n;
const MAX_DEPTH = 512;

export class CanonError extends Error {
  constructor(msg) {
    super(msg);
    this.name = "CanonError";
  }
}

export function isPlainMap(v) {
  return (
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    !(v instanceof Uint8Array)
  );
}

function writeCVE1(chunks, v, depth) {
  if (depth > MAX_DEPTH) throw new CanonError("value nested too deeply (cycle?)");
  if (v === null) {
    chunks.push(Buffer.from("z", "ascii"));
    return;
  }
  if (v === undefined) {
    throw new CanonError("undefined is not a CVE/1 value");
  }
  const t = typeof v;
  if (t === "boolean") {
    chunks.push(Buffer.from(v ? "t" : "f", "ascii"));
    return;
  }
  if (t === "number") {
    const buf = Buffer.allocUnsafe(9);
    buf[0] = 0x64; // 'd'
    if (Number.isNaN(v)) {
      buf.writeBigUInt64BE(CANON_NAN_BITS, 1);
    } else {
      buf.writeDoubleBE(Object.is(v, -0) ? 0 : v, 1);
    }
    chunks.push(buf);
    return;
  }
  if (t === "string") {
    const u = Buffer.from(v, "utf8");
    chunks.push(Buffer.from(`s${u.length}:`, "ascii"));
    chunks.push(u);
    return;
  }
  if (v instanceof Uint8Array) {
    chunks.push(Buffer.from(`x${v.length}:`, "ascii"));
    chunks.push(Buffer.from(v.buffer, v.byteOffset, v.byteLength));
    return;
  }
  if (Array.isArray(v)) {
    chunks.push(Buffer.from(`l${v.length};`, "ascii"));
    for (let i = 0; i < v.length; i++) {
      writeCVE1(chunks, v[i], depth + 1);
    }
    return;
  }
  if (isPlainMap(v)) {
    const entries = Object.keys(v).map((k) => ({
      k,
      u: Buffer.from(k, "utf8"),
    }));
    // STRICT raw UTF-8 byte-sequence order (NOT UTF-16 JS sort)
    entries.sort((a, b) => Buffer.compare(a.u, b.u));
    for (let i = 1; i < entries.length; i++) {
      if (Buffer.compare(entries[i - 1].u, entries[i].u) === 0) {
        throw new CanonError(`duplicate map key: ${entries[i].k}`);
      }
    }
    chunks.push(Buffer.from(`m${entries.length};`, "ascii"));
    for (let i = 0; i < entries.length; i++) {
      const { k, u } = entries[i];
      const child = v[k];
      if (child === undefined) {
        throw new CanonError(`key ${k} maps to undefined`);
      }
      chunks.push(Buffer.from(`k${u.length}:`, "ascii"));
      chunks.push(u);
      writeCVE1(chunks, child, depth + 1);
    }
    return;
  }
  throw new CanonError(`unsupported CVE/1 value type: ${t}`);
}

export function encodeCVE1(val) {
  const chunks = [];
  writeCVE1(chunks, val, 0);
  return Buffer.concat(chunks);
}

export function hashCVE1(val) {
  const enc = encodeCVE1(val);
  return createHash("sha256").update(DOMAIN).update(enc).digest("hex");
}
