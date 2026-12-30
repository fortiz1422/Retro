// Lo llama la base cada hora. El secreto vive solo en la base; acá no hay claves guardadas.
import { rpc, responde } from './_lib/comun.js';
import { claves, manda } from './_lib/push.js';
import { arma } from './_lib/textos.js';
import { deItems, diaDe } from '../public/motor.js';
export default async function (req, res) {
  const s = req.headers['x-retro-secreto'];
  if (req.method !== 'POST' || typeof s !== 'string' || s.length < 32) return responde(res, 401, { error: 'sin_acceso' });
  const sitio = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host);
  try {
    let d = await rpc('avisos_pendientes', { p_secreto: s });
    if (!d.privada) { const k = await claves(); await rpc('guardar_vapid', { p_secreto: s, p_publica: k.publica, p_privada: k.privada }); }
    let ok = 0, nada = 0, mal = 0;
    for (const a of d.lista) {
      try {
        const t = diaDe(Date.now(), a.tz), S = deItems(a.items, t), v = arma(S, t).aviso();
        if (!v || !d.privada) { nada++; continue; }
        const st = await manda(a, { web_push: 8030, notification: { title: v.t, body: v.b, navigate: sitio + v.u, lang: 'es-AR', silent: false } }, d.publica, d.privada, sitio);
        if (st === 404 || st === 410) await rpc('baja_aviso', { p_secreto: s, p_endpoint: a.endpoint });
        st < 300 ? ok++ : mal++; if (st >= 300) console.error('push', st);
      } catch (e) { mal++; console.error('push', e.message); }
    }
    responde(res, 200, { ok, nada, mal });
  } catch (e) { responde(res, e.status === 401 || e.status === 403 ? 401 : 503, { error: 'servidor' }); }
}
