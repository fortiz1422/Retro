// Prueba de punta a punta de la IA en producción, con una semana inventada. Solo la base puede llamarla.
import { rpc, responde, pregunta } from './_lib/comun.js';
import { pedidoRetro, validaRetro, pedidoContar, validaContar } from './_lib/textos.js';
import { vacio, propuesta, lun, diaDe } from '../public/motor.js';
export const config = { maxDuration: 60 };
export default async function (req, res) {
  const s = req.headers['x-retro-secreto']; if (typeof s !== 'string' || s.length < 32) return responde(res, 401, { error: 'sin_acceso' });
  try { await rpc('baja_aviso', { p_secreto: s, p_endpoint: '-' }); } catch { return responde(res, 401, { error: 'sin_acceso' }); }
  const t = lun(diaDe(Date.now(), 'America/Buenos_Aires')) - 1, S = vacio(t - 30);
  S.ps = [{ id: 'lucia', n: 'Lucía', d: 'pareja' }, { id: 'tomi', n: 'Tomi', d: 'papa' }, { id: 'juan', n: 'Juan', d: 'amigos' }]; S.gs = propuesta(S.ps, ['entrenar']);
  for (const [g, k, m] of [['jugar', 1, 'Armamos una casa con cajas'], ['jugar', 3], ['jugar', 4], ['teamo', 0], ['teamo', 2], ['solos', 15, 'Vermú en la vereda'], ['entrenar', 5]]) S.marks.push({ id: g + k, g, d: t - k, ...(m ? { s: m } : {}) });
  S.dia = [{ id: 'd', d: t - 3, t: 'Llegué tarde y Lucía ya dormía.' }]; S.closes = [{ id: 'w', w: lun(t), f: 1, p: ['Trabajo'], n: 'Cierre de año', va: { solos: 1 } }];
  const r = {}, t0 = Date.now();
  try { r.contar = validaContar(await pregunta(req, ['google/gemini-2.5-flash', 'google/gemini-2.5-flash-lite'], pedidoContar(S, t, 'ayer cené con Juan y hoy le leí un cuento a Tomi'), 2500, 600), S, t); r.msContar = Date.now() - t0; } catch (e) { r.contar = e.message; }
  const t1 = Date.now(); try { r.retro = validaRetro(await pregunta(req, ['google/gemini-2.5-flash', 'google/gemini-2.5-flash-lite'], pedidoRetro(S, t, lun(t)), 5000, 2500), S, t); r.msRetro = Date.now() - t1; } catch (e) { r.retro = e.message; }
  responde(res, 200, r);
}
