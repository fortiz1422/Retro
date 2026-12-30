import { permiso, pregunta, responde } from './_lib/comun.js';
import { pedidoContar, validaContar } from './_lib/textos.js';
export default async function (req, res) {
  if (!(await permiso(req, res, 'contar'))) return;
  const { S, t, texto } = req.body;
  if (!S?.gs || !S.ps || !Number.isInteger(t) || typeof texto !== 'string' || !texto.trim() || texto.length > 1200) return responde(res, 400, { error: 'datos' });
  try { responde(res, 200, validaContar(await pregunta(req, ['google/gemini-2.5-flash', 'google/gemini-2.5-flash-lite'], pedidoContar(S, t, texto), 2500, 600), S, t)); }
  catch { responde(res, 502, { error: 'ia' }); }
}
