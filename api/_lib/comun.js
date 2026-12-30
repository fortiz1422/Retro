export const SB = 'https://avwufwgbojikywiulcpr.supabase.co', PK = 'sb_publishable_o9sq9bKq8PU1MGjuCt_Arw_m4BUc5Ny';
const base = () => process.env.RETRO_SB || SB;
export async function rpc(fn, args, token) {
  const r = await fetch(`${base()}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: PK, ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw Object.assign(new Error(fn + ' ' + r.status), { status: r.status });
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
export const responde = (res, status, b) => { res.setHeader('Cache-Control', 'no-store'); res.status(status).json(b); };

// Chequea sesión, invitación y tope diario antes de gastar un centavo.
export async function permiso(req, res, tipo) {
  if (req.method !== 'POST') { responde(res, 405, { error: 'metodo' }); return false; }
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) { responde(res, 401, { error: 'sesion' }); return false; }
  if (JSON.stringify(req.body || {}).length > 400000) { responde(res, 413, { error: 'largo' }); return false; }
  try { if (!(await rpc('usar_ia', { p_tipo: tipo }, token))) { responde(res, 429, { error: 'tope' }); return false; } }
  catch (e) { responde(res, e.status === 401 || e.status === 403 ? 401 : 503, { error: e.status === 401 || e.status === 403 ? 'sesion' : 'servidor' }); return false; }
  return true;
}

// Vercel AI Gateway con la identidad del propio deploy: no hay ninguna clave guardada.
export async function pregunta(req, modelos, mensajes, max, piensa) {
  const clave = req.headers['x-vercel-oidc-token'] || process.env.AI_GATEWAY_API_KEY; let ultimo;
  for (const model of modelos) {
    try {
      const r = await fetch((process.env.RETRO_IA || 'https://ai-gateway.vercel.sh') + '/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(25000), headers: { Authorization: 'Bearer ' + clave, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages: mensajes, max_tokens: max, temperature: 0.6, reasoning: { max_tokens: piensa }, providerOptions: { gateway: { disallowPromptTraining: true } } }) });
      if (!r.ok) { ultimo = `${model} ${r.status}`; console.error('ia', ultimo); continue; }
      const t = (await r.json()).choices?.[0]?.message?.content || '', j = leeJSON(t);
      if (j) return j; ultimo = model + ' sin json'; console.error('ia', ultimo);
    } catch (e) { ultimo = `${model} ${e.name}`; console.error('ia', ultimo); }
  }
  throw new Error(ultimo);
}
export function leeJSON(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; } }
export const txt = (x, n) => typeof x === 'string' ? x.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, n) : '';
