// Guarda primero en el teléfono y sincroniza después. Sin conexión, la app funciona igual.
import { aItems, deItems } from './motor.js';
const SB = globalThis.RETRO_SB || 'https://avwufwgbojikywiulcpr.supabase.co', PK = 'sb_publishable_o9sq9bKq8PU1MGjuCt_Arw_m4BUc5Ny';
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const pone = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
const E = c => Object.assign(new Error(c), { code: c });

let ses = lee('retro.sesion', null), D = lee('retro.datos', null) || { base: {}, pend: [], rev: 0 }, pend = new Set(D.pend), alCambio = () => {}, reloj = 0, enCurso = null;
export const nube = { estado: ses ? 'al dia' : 'sin cuenta', ultima: 0 };
export const cuenta = () => ses?.user || null;
export const pendientes = () => pend.size;
export const escucha = f => { alCambio = f; };
const fija = e => { if (nube.estado !== e) { nube.estado = e; alCambio('estado'); } };
const persiste = () => pone('retro.datos', { ...D, pend: [...pend] });

export function carga(t) {
  const it = Object.entries(D.base).filter(([, v]) => !v.b).map(([k, v]) => { const i = k.indexOf('|'); return { tipo: k.slice(0, i), id: k.slice(i + 1), datos: JSON.parse(v.j) }; });
  return deItems(it, t);
}
export const hayDatos = () => Object.values(D.base).some(v => !v.b);
export function guarda(S) {
  const hoy = aItems(S), ahora = Date.now(); let n = 0;
  for (const [k, d] of hoy) { const j = canon(d), v = D.base[k]; if (!v || v.b || v.j !== j) { D.base[k] = { j, mod: Math.max(ahora, (v?.mod || 0) + 1) }; pend.add(k); n++; } }
  for (const k in D.base) if (!D.base[k].b && !hoy.has(k)) { D.base[k] = { b: 1, mod: Math.max(ahora, D.base[k].mod + 1) }; pend.add(k); n++; }
  if (!n) return true;
  const ok = persiste(); if (ses) { clearTimeout(reloj); reloj = setTimeout(sincroniza, 900); } return ok;
}

async function auth(tipo, body) {
  let r; try { r = await fetch(`${SB}/auth/v1/token?grant_type=${tipo}`, { method: 'POST', headers: { apikey: PK, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw E('red'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw E(r.status === 429 ? 'mucho' : r.status >= 500 ? 'red' : 'credencial');
  return { access_token: j.access_token, refresh_token: j.refresh_token, vence: Date.now() + j.expires_in * 1000, user: { id: j.user.id, email: j.user.email } };
}
let refresco = null;
async function token(forzar) {
  ses = lee('retro.sesion', null); if (!ses) throw E('sesion');
  if (!forzar && ses.vence - Date.now() > 90000) return ses.access_token;
  const renueva = async () => { const v = lee('retro.sesion', ses); if (v && v.access_token !== ses.access_token && v.vence - Date.now() > 90000) { ses = v; return v.access_token; }
    try { ses = await auth('refresh_token', { refresh_token: ses.refresh_token }); pone('retro.sesion', ses); return ses.access_token; }
    catch (e) { if (e.code === 'credencial') { fija('vencida'); throw E('sesion'); } throw e; } };
  refresco ??= (navigator.locks ? navigator.locks.request('retro', renueva) : renueva()).finally(() => { refresco = null; });
  return refresco;
}
async function pide(url, body, otra) {
  const t = await token(otra); let r; try { r = await fetch(url, { method: 'POST', headers: { apikey: PK, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw E('red'); }
  if (r.status === 401 && !otra) return pide(url, body, true);
  const j = await r.text().then(x => x ? JSON.parse(x) : null).catch(() => null);
  if (!r.ok) throw E(j?.error || (/limite/.test(j?.message) ? 'limite' : r.status === 401 || r.status === 403 ? 'sesion' : 'servidor'));
  return j;
}
export const rpc = (fn, a = {}) => pide(`${SB}/rest/v1/rpc/${fn}`, a);
export const api = (fn, a) => pide('/api/' + fn, a);

export function sincroniza() { if (!ses || nube.estado === 'vencida') return Promise.resolve(); return enCurso ??= vuelta().finally(() => { enCurso = null; }); }
async function vuelta() {
  fija('sincronizando');
  try {
    for (let i = 0; i < 200; i++) {
      const ks = [...pend].slice(0, 300), env = ks.map(k => { const v = D.base[k], n = k.indexOf('|'); return { tipo: k.slice(0, n), id: k.slice(n + 1), mod: v.mod, ...(v.b ? { borrado: true } : { datos: JSON.parse(v.j) }) }; });
      const quien = ses.user.id, r = await rpc('sync', { p_desde: D.rev, p_cambios: env }); if (ses?.user.id !== quien) return;
      env.forEach((x, n) => { if (D.base[ks[n]].mod === x.mod) pend.delete(ks[n]); });
      let cambio = false;
      for (const x of r.items) { const k = x.tipo + '|' + x.id, v = D.base[k], j = canon(x.datos); if (pend.has(k) && v.mod > x.mod) continue; if (!v || !!v.b !== x.borrado || (!x.borrado && v.j !== j)) cambio = true; D.base[k] = x.borrado ? { b: 1, mod: x.mod } : { j, mod: x.mod }; }
      D.rev = r.rev; persiste(); nube.ultima = Date.now(); if (cambio) alCambio('datos'); if (!pend.size) break;
    }
    fija('al dia');
  } catch (e) { fija(e.code === 'sesion' ? 'vencida' : e.code === 'red' ? 'sin conexion' : 'error'); }
}
export async function entrar(email, clave) {
  const n = await auth('password', { email: email.trim().toLowerCase(), password: clave });
  if (D.user && D.user !== n.user.id) { D = { base: {}, pend: [], rev: 0 }; pend.clear(); }
  D.user = n.user.id; D.rev = 0; ses = n; pone('retro.sesion', n); nube.estado = 'al dia';
  // Lo que ya habías anotado sin cuenta sube; si la cuenta tenía algo más nuevo, gana lo más nuevo.
  for (const k in D.base) pend.add(k); persiste(); await sincroniza(); if (nube.estado !== 'al dia') throw E(nube.estado === 'vencida' ? 'sin_acceso' : 'red');
}
export async function crear(codigo, email, clave) {
  let r; try { r = await fetch(`${SB}/functions/v1/alta`, { method: 'POST', headers: { apikey: PK, 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, email, clave }) }); } catch { throw E('red'); }
  if (!r.ok) throw E((await r.json().catch(() => ({}))).error || 'servidor'); await entrar(email, clave);
}
export async function recupera(email) { const r = await fetch(`${SB}/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin)}`, { method: 'POST', headers: { apikey: PK, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim().toLowerCase() }) }).catch(() => { throw E('red'); }); if (!r.ok) throw E(r.status === 429 ? 'mucho' : 'servidor'); }
// El mail de recuperación vuelve con la sesión en la dirección. Devuelve true si había una.
export async function vuelveDelMail() {
  const q = new URLSearchParams(location.hash.slice(1)); if (q.get('type') !== 'recovery' || !q.get('access_token')) return false;
  history.replaceState(null, '', '/'); const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: PK, Authorization: 'Bearer ' + q.get('access_token') } }); if (!r.ok) return false; const u = await r.json();
  if (D.user && D.user !== u.id) { D = { base: {}, pend: [], rev: 0 }; pend.clear(); }
  D.user = u.id; ses = { access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), vence: Date.now() + (+q.get('expires_in') || 3600) * 1000, user: { id: u.id, email: u.email } }; pone('retro.sesion', ses); persiste(); nube.estado = 'al dia'; await sincroniza(); return true;
}
export function olvida() { ses = null; D = { base: {}, pend: [], rev: 0 }; pend.clear(); clearTimeout(reloj); pone('retro.sesion', null); pone('retro.datos', null); nube.estado = 'sin cuenta'; }
export async function salir() { try { await sincroniza(); } catch {} const t = ses?.access_token; olvida(); if (t) fetch(`${SB}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: PK, Authorization: 'Bearer ' + t } }).catch(() => {}); }
export async function cambiaClave(password) { const t = await token(); const r = await fetch(`${SB}/auth/v1/user`, { method: 'PUT', headers: { apikey: PK, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }).catch(() => { throw E('red'); }); if (!r.ok) throw E('servidor'); }
