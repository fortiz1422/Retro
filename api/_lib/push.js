// Web Push sin dependencias: VAPID (RFC 8292) y cifrado aes128gcm (RFC 8291).
import { webcrypto as c } from 'node:crypto';
const b64 = b => Buffer.from(b).toString('base64url'), de = s => new Uint8Array(Buffer.from(s, 'base64url')), u8 = s => new TextEncoder().encode(s);
const une = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
export async function claves() {
  const k = await c.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publica: b64(await c.subtle.exportKey('raw', k.publicKey)), privada: (await c.subtle.exportKey('jwk', k.privateKey)).d };
}
export async function firma(endpoint, publica, privada, sub) {
  const p = de(publica), key = await c.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33)), d: privada }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = b64(u8(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(u8(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub })));
  return `vapid t=${t}.${b64(await c.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, u8(t)))}, k=${publica}`;
}
const hkdf = async (sal, ikm, info, n) => new Uint8Array(await c.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await c.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
export async function cifra(texto, p256dh, auth, prueba) {
  const ua = de(p256dh), par = prueba?.par || await c.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), as = new Uint8Array(await c.subtle.exportKey('raw', par.publicKey)), sal = prueba?.sal || c.getRandomValues(new Uint8Array(16));
  const z = new Uint8Array(await c.subtle.deriveBits({ name: 'ECDH', public: await c.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(de(auth), z, une(u8('WebPush: info\0'), ua, as), 32);
  const cek = await hkdf(sal, ikm, u8('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sal, ikm, u8('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, await c.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), une(u8(texto), new Uint8Array([2]))));
  return une(sal, new Uint8Array([0, 0, 16, 0, as.length]), as, ct);
}
export async function manda(a, carga, publica, privada, sub) {
  const r = await fetch(a.endpoint, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: await firma(a.endpoint, publica, privada, sub), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '14400', Urgency: 'normal' }, body: await cifra(JSON.stringify(carga), a.p256dh, a.auth) });
  return r.status;
}
