// Entorno local completo: la app, las funciones y la base real (Postgres en memoria), con login e IA de mentira.
//   npm run dev  ->  http://localhost:4173   (código de invitación: PRUEBA)
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { randomUUID } from 'node:crypto'; import { extname } from 'node:path'; import { base } from './base.test.mjs';
const PORT = +process.env.PORT || 4173, YO = 'http://localhost:' + PORT; process.env.RETRO_SB = YO + '/sb'; process.env.RETRO_IA = YO + '/ia';
const { db, como } = await base(); const us = new Map(), ses = new Map();
await db.exec(`insert into privado.invitaciones(hash) values (privado.hash('PRUEBA')); insert into privado.config values ('vapid_publica','BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8')`);
export const estado = { ia: null, caida: false };
const RETRO = { titulo: 'Las cajas y el Fitito', texto: 'El jueves llegaste tarde y Lucía ya dormía. El sábado, en cambio, armaste una casa de cajas con Tomi y te quedaste un rato más.\n\nLos dos ratos largos de la semana fueron en casa y sin plan. Quizá ahí haya una pista.', pregunta: '¿Qué te hizo quedarte un rato más?', propuesta: { gesto: 'solos', personas: ['lucia'], frase: 'un mate con Lucía, sin teléfonos', minima: true, en_dias: 1, momento: 'después de cenar', por_que: 'Hace quince días que no tienen un rato solos.' }, aprendizajes: ['En las semanas de cierre, las noches se te van en trabajo.'], frases: [{ gesto: 'jugar', frase: 'Armá otra casa de cajas con Tomi' }], apoyo: false };
const CONTAR = { marcas: [{ gesto: 'ver', dias_atras: 1, personas: ['juan', 'Marcos'], recuerdo: 'Fuimos a comer <b>pastas</b>' }, { gesto: 'jugar', dias_atras: 0, personas: ['tomi'], recuerdo: 'Se durmió encima mío' }], gente_nueva: [{ nombre: 'Marcos', tipo: 'amigos' }] };
const lee = async r => { let b = ''; for await (const c of r) b += c; try { return JSON.parse(b); } catch { return {}; } };
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const csp = JSON.parse(readFileSync('vercel.json')).headers[0].headers;
export const srv = http.createServer(async (q, r) => {
  const u = new URL(q.url, YO), j = (s, b) => { r.writeHead(s, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(b)); }, tk = (q.headers.authorization || '').replace('Bearer ', '');
  try {
    if (u.pathname.startsWith('/sb/') && estado.caida) return j(503, {});
    if (u.pathname === '/ia/v1/chat/completions') { const b = await lee(q); estado.pedido = b; if (estado.ia === 'mal') return j(500, {}); await new Promise(x => setTimeout(x, 400)); return j(200, { choices: [{ message: { content: '```json\n' + JSON.stringify(b.messages[0].content.startsWith('Convert') ? CONTAR : RETRO) + '\n```' } }] }); }
    const token = us => { const a = randomUUID(), f = randomUUID(); ses.set(a, us.id); ses.set(f, us.id); return j(200, { access_token: a, refresh_token: f, expires_in: 3600, user: us }); };
    if (u.pathname === '/sb/functions/v1/alta') { const b = await lee(q); if ((b.clave || '').length < 8) return j(400, { error: 'clave_corta' }); if (us.has(b.email)) return j(400, { error: 'existe' }); if (!(await como('service_role', null, 'select reservar_invitacion($1) r', [b.codigo]))[0].r) return j(403, { error: 'codigo' }); const n = { id: randomUUID(), email: b.email, clave: b.clave }; us.set(b.email, n); await db.query('insert into auth.users values ($1,$2)', [n.id, n.email]); await como('service_role', null, 'select sumar_miembro($1)', [n.id]); return j(200, { ok: true }); }
    if (u.pathname === '/sb/auth/v1/token') { const b = await lee(q); if (b.refresh_token) { const n = [...us.values()].find(x => x.id === ses.get(b.refresh_token)); return n ? token(n) : j(400, {}); } const n = us.get(b.email); return n && n.clave === b.password ? token(n) : j(400, {}); }
    if (u.pathname.startsWith('/sb/auth/')) return j(200, {});
    if (u.pathname.startsWith('/sb/rest/v1/rpc/')) { const f = u.pathname.split('/').pop().replace(/\W/g, ''), a = await lee(q), k = Object.keys(a).map(x => x.replace(/\W/g, '')), uid = ses.get(tk); if (tk && !uid) return j(401, {});
      try { const x = await como(uid ? 'authenticated' : 'anon', uid, `select ${f}(${k.map((n, i) => `${n} => $${i + 1}`).join(',')}) r`, k.map(n => typeof a[n] === 'object' ? JSON.stringify(a[n]) : a[n])); return j(200, x[0].r === '' ? null : x[0].r); } catch (e) { return j(/sin_acceso|permission/.test(e.message) ? 403 : 400, { message: e.message }); } }
    if (u.pathname.startsWith('/api/')) { const m = await import('../api/' + u.pathname.slice(5).replace(/\W/g, '') + '.js'); q.body = q.method === 'POST' ? await lee(q) : {}; r.status = s => { r.statusCode = s; return r; }; r.json = b => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(b)); }; return await m.default(q, r); }
    const f = 'public' + (u.pathname === '/' ? '/index.html' : u.pathname.replace(/\.\./g, '')); if (!existsSync(f)) return j(404, {});
    let b = readFileSync(f); if (f.endsWith('nube.js')) b = b.toString().replace('globalThis.RETRO_SB', `'${YO}/sb'`); r.writeHead(200, { 'Content-Type': TIPO[extname(f)] || 'text/plain', ...Object.fromEntries(csp.map(h => [h.key, h.value])) }); r.end(b);
  } catch (e) { console.error(u.pathname, e); if (!r.headersSent) j(500, {}); }
});
srv.listen(PORT, () => console.log(YO));
