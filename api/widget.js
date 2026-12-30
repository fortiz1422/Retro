// Solo lectura: la línea del día para la pantalla de bloqueo. Nunca incluye diario ni memoria.
import { rpc, responde } from './_lib/comun.js';
import { arma } from './_lib/textos.js';
import { deItems, diaDe } from '../public/motor.js';
export default async function (req, res) {
  const c = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!/^[0-9a-f]{64}$/.test(c)) return responde(res, 401, { error: 'codigo' });
  try {
    const d = await rpc('widget_datos', { p_codigo: c }); if (!d) return responde(res, 401, { error: 'codigo' });
    const t = diaDe(Date.now(), d.tz); responde(res, 200, arma(deItems(d.items, t), t).widget(d.nombres));
  } catch { responde(res, 503, { error: 'servidor' }); }
}
