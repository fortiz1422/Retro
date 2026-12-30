import { permiso, pregunta, responde } from './_lib/comun.js';
import { pedidoRetro, validaRetro } from './_lib/textos.js';
export const config = { maxDuration: 60 };
export default async function (req, res) {
  if (!(await permiso(req, res, 'retro'))) return;
  const { S, t, w } = req.body;
  if (!S?.gs || !S.ps || !S.closes?.some(c => c.w === w) || !Number.isInteger(t)) return responde(res, 400, { error: 'datos' });
  try { const r = validaRetro(await pregunta(req, ['google/gemini-2.5-flash', 'google/gemini-2.5-flash-lite'], pedidoRetro(S, t, w), 5000, 2500), S, t); r ? responde(res, 200, r) : responde(res, 502, { error: 'ia' }); }
  catch { responde(res, 502, { error: 'ia' }); }
}
