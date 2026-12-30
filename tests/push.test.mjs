import { test } from 'node:test'; import assert from 'node:assert/strict'; import { webcrypto as c } from 'node:crypto'; import { cifra, claves, firma } from '../api/_lib/push.js';
const de = s => new Uint8Array(Buffer.from(s, 'base64url'));
test('cifrado idéntico al ejemplo oficial (RFC 8291, apéndice A)', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', p = de(pub), b = x => Buffer.from(x).toString('base64url');
  const privateKey = await c.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b(p.slice(1, 33)), y: b(p.slice(33)), d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), publicKey = await c.subtle.importKey('raw', p, { name: 'ECDH', namedCurve: 'P-256' }, true, []);
  const r = await cifra('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', { par: { privateKey, publicKey }, sal: de('DGv6ra1nlYgDCS1FRnbzlw') });
  assert.equal(b(r), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('la firma VAPID valida', async () => {
  const k = await claves(), h = await firma('https://web.push.apple.com/abc', k.publica, k.privada, 'https://x.vercel.app'), t = h.match(/t=([^,]+)/)[1].split('.');
  const key = await c.subtle.importKey('raw', de(k.publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); assert.ok(await c.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, de(t[2]), new TextEncoder().encode(t[0] + '.' + t[1]))); assert.equal(JSON.parse(Buffer.from(t[1], 'base64url')).aud, 'https://web.push.apple.com');
});
