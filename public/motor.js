// El motor de Retro: todo lo que decide la app, en funciones puras.
// Lo usan el navegador, el widget, los avisos y la IA, para que todos digan lo mismo.
export const DIM = { yo: 'Vos', pareja: 'Pareja', papa: 'Hijos', familia: 'Familia', amigos: 'Amigos' };
export const DK = Object.keys(DIM);
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const MOM = ['a la mañana', 'en el viaje', 'al volver a casa', 'después de cenar'];
export const FEEL = ['Mal', 'Regular', 'Bien', 'Muy bien'];
export const PESO = ['Trabajo', 'Sueño', 'Plata', 'Salud', 'Nada en especial'];
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
export const baja = s => s ? s[0].toLowerCase() + s.slice(1) : '';
export const junta = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(a.at(-1)) ? ' e ' : ' y ') + a.at(-1);

// El día empieza a las 4: lo que anotás a la una de la mañana todavía es de hoy.
export const CORTE = 4;
export function diaDe(ms, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ms - CORTE * 36e5).map(x => [x.type, x.value]));
  return Math.floor(Date.UTC(p.year, p.month - 1, p.day) / 864e5);
}
export const dow = n => (n + 3) % 7, lun = n => n - dow(n);
export const fecha = (n, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(n * 864e5).toLocaleDateString('es-AR', { ...o, timeZone: 'UTC' });
export const corta = n => { const d = new Date(n * 864e5); return d.getUTCDate() + '/' + (d.getUTCMonth() + 1); };
export const rango = w => `${corta(w)} al ${corta(w + 6)}`;
export const hace = (u, t) => u < 0 ? 'todavía nada' : t === u ? 'hoy' : t - u === 1 ? 'ayer' : 'hace ' + (t - u) + ' días';

// Gestos que la app sabe nombrar. {n}: con quién.
const V = (...a) => a;
export const TIPOS = {
  agua: { n: 'Tomar agua', d: 'yo', x: 1, p: 1, c: 'Al sentarme a trabajar', m: 'Un vaso ahora', v: V('Un vaso de agua. Lo demás espera.', 'Tomá agua antes del próximo mail.', 'Pará un minuto. Agua.'), f: 'Tomaste agua.' },
  entrenar: { n: 'Entrenar', d: 'yo', x: 3, p: 7, c: 'Antes de bañarme', m: 'Diez minutos de caminata', v: V('Hoy, el cuerpo primero.', 'Movete un rato. La cabeza lo agradece.', 'Ponete las zapatillas. Nada más.', 'Media hora que es solo tuya.'), f: 'Entrenaste.' },
  leer: { n: 'Leer un rato', d: 'yo', x: 4, p: 7, c: 'Antes de dormir', m: 'Una página', v: V('Unas páginas antes de dormir.', 'El libro te está esperando.', 'Diez minutos sin pantalla.'), f: 'Leíste un rato.' },
  dormir: { n: 'Acostarme a horario', d: 'yo', x: 5, p: 7, c: 'Cuando termino de cenar', m: 'Dejar el teléfono lejos', v: V('Hoy, apagá temprano.', 'Mañana empieza esta noche.', 'El día ya dio lo que tenía.'), f: 'Te acostaste a horario.' },
  caminar: { n: 'Salir a caminar', d: 'yo', x: 3, p: 7, c: 'Después de almorzar', m: 'Una vuelta a la manzana', v: V('Salí a dar una vuelta.', 'Aire, veinte minutos.', 'Caminá sin apuro ni destino.'), f: 'Saliste a caminar.' },
  propio: { n: 'Un rato para mí', d: 'yo', x: 1, p: 7, c: 'El sábado a la tarde', m: 'Quince minutos de algo que me gusta', v: V('Un rato tuyo, sin culpa.', 'Hacé algo solo porque te gusta.', 'Hoy también contás vos.'), f: 'Tuviste tu rato.' },
  solos: { n: 'Un rato a solas con {n}', d: 'pareja', x: 1, p: 7, c: 'Cuando la casa se calma', m: 'Un mate juntos, sin teléfonos', v: V('Esta noche, ustedes dos.', 'Un rato con {n}, sin hablar de pendientes.', 'Preguntale a {n} cómo está. De verdad.', 'Algo rico y {n}. Con eso alcanza.'), f: 'Tuvieron su rato.' },
  gracias: { n: 'Agradecerle algo a {n}', d: 'pareja', x: 2, p: 7, c: 'Antes de dormir', m: 'Un mensaje de una línea', v: V('Decile gracias a {n} por algo concreto.', 'Algo que hizo {n} merece un gracias.', '¿Qué hizo {n} hoy por vos? Decíselo.'), f: 'Se lo agradeciste.' },
  jugar: { n: 'Jugar con {n} sin teléfono', d: 'papa', x: 4, p: 7, c: 'Al volver a casa', m: 'Un cuento', v: V('Tirate al piso a jugar con {n}.', 'Dejá el teléfono. El juego lo elige {n}.', 'Diez minutos de {n} y nada más.', 'Preguntale a {n} a qué jugamos.'), f: 'Jugaron juntos.' },
  teamo: { n: 'Decirle te amo a {n}', d: 'papa', x: 1, p: 1, c: 'Al apagar la luz', m: 'Un abrazo largo', v: V('Decile te amo a {n}.', 'Antes de que se duerma, decíselo.', 'Dos palabras para {n}.', 'Que {n} se duerma sabiéndolo.'), f: 'Se lo dijiste.' },
  fam: { n: 'Llamar o visitar a la familia', d: 'familia', x: 1, p: 7, c: 'El domingo después de almorzar', m: 'Un audio', con: 1, v: V('Llamá a {n}, sin motivo.', 'Un audio a {n}. Dos minutos.', 'Caé de visita. {n} se va a alegrar.', '¿Cómo andará {n}? Preguntale.'), f: 'Estuviste con {n}.' },
  escribir: { n: 'Escribirle a un amigo', d: 'amigos', x: 2, p: 30, c: 'En el viaje', m: 'Mandarle una foto vieja', con: 1, v: V('Escribile a {n}.', 'Un “me acordé de vos” a {n}.', '¿Qué será de {n}? Averigualo.', 'Mandale a {n} esa foto vieja.'), f: 'Le escribiste a {n}.' },
  ver: { n: 'Verme con un amigo', d: 'amigos', x: 1, p: 30, c: 'El primer finde del mes', m: 'Proponer una fecha', con: 1, v: V('Ponele fecha a algo con {n}.', '{n}, una mesa, una noche.', 'Proponele un día a {n}. Uno concreto.'), f: 'Te viste con {n}.' },
};
export const gesto = (k, id, q = [], nombres = '') => { const { v, f, con, n, ...r } = TIPOS[k]; const m = n.replace('{n}', nombres); return { id, k, ...r, n: m, n0: m, ...(q.length ? { q } : {}) }; };

// Un primer tablero corto a partir de la gente que elegiste.
export function propuesta(ps, propios = []) {
  const de = d => ps.filter(p => p.d === d), r = [];
  for (const k of propios) if (TIPOS[k]) r.push(gesto(k, k));
  const par = de('pareja'), hij = de('papa');
  if (par.length) { const q = par.map(p => p.id), n = junta(par.map(p => p.n)); r.push(gesto('solos', 'solos', q, n), gesto('gracias', 'gracias', q, n)); }
  if (hij.length) { const q = hij.map(p => p.id), n = junta(hij.map(p => p.n)); r.push(gesto('jugar', 'jugar', q, n), gesto('teamo', 'teamo', q, n)); }
  if (de('familia').length) r.push(gesto('fam', 'fam'));
  if (de('amigos').length) r.push(gesto('escribir', 'escribir'), gesto('ver', 'ver'));
  return r;
}

// Cuando alguien escribe que la está pasando muy mal, no hay frases ingeniosas ni tareas: siempre lo mismo, con o sin IA.
export const alarma = s => /suicid|matarme|quitarme la vida|(no (quiero|tengo ganas de|vale la pena)( seguir)? vivi(r|endo))|sin m[ií] estar[ií]an|mejor sin m[ií]|hacerme daño|lastimarme|(me quiero|quisiera|ganas de) morir(me)?\b(?! de )|desaparecer para siempre|no le (encuentro|veo) (el )?sentido a (nada|la vida|vivir)/i.test(s || '');
export const CUIDADO = { ti: 'Gracias por contarlo', tx: 'Lo que escribiste suena muy pesado para llevarlo en soledad. Esta semana no hay nada que cumplir acá.\n\n¿Hay alguien de confianza a quien puedas escribirle ahora y contarle cómo estás?', q: '', ap: [], pr: null, fr: {}, apoyo: true, ia: true };

export const vacio = t => ({ yo: { start: t, tono: 'ladrillo' }, ps: [], gs: [], marks: [], saltos: [], dia: [], mem: [], planes: [], closes: [] });

export function motor(leer, dia) {
  const S = new Proxy({}, { get: (_, k) => leer()[k] }), hoy = dia;
  const G = id => S.gs.find(g => g.id === id), P = id => S.ps.find(p => p.id === id), gente = d => S.ps.filter(p => p.d === d);
  const activos = () => S.gs.filter(g => !g.off), cada = g => g.p / g.x;
  const ult = (g, t = hoy()) => S.marks.reduce((a, m) => m.g === g.id && m.d <= t && m.d > a ? m.d : a, -1);
  const who = m => { if (m.w?.length) return m.w.filter(P); const g = G(m.g); if (!g) return []; if (g.q?.length) return g.q.filter(P); const a = gente(g.d); return a.length === 1 ? [a[0].id] : []; };
  const nombres = ids => junta(ids.map(i => P(i)?.n).filter(Boolean));
  const cas = (m, k) => k.startsWith('p:') ? who(m).includes(k.slice(2)) : G(m.g)?.d === k;
  const ultK = (k, t = hoy(), g) => S.marks.reduce((a, m) => m.d <= t && m.d > a && (!g || m.g === g) && cas(m, k) ? m.d : a, -1);
  const nom = k => k.startsWith('p:') ? P(k.slice(2))?.n : DIM[k];
  const claves = () => [...(S.gs.some(g => g.d === 'yo') ? ['yo'] : []), ...DK.slice(1).flatMap(d => gente(d).length ? gente(d).map(p => 'p:' + p.id) : S.gs.some(g => g.d === d) ? [d] : [])];
  const enSem = (g, w) => S.marks.filter(m => m.g === g.id && m.d >= w && m.d < w + 7).length;
  const hecho = (g, t = hoy()) => S.marks.find(m => m.g === g.id && m.d === t);
  const luz = (g, t) => { const u = ult(g, t); if (u < 0) return 0; const c = cada(g), e = t - u; return e <= c ? 1 : Math.max(0, 1 - (e - c) / (c * 1.5)); };
  const luzD = (d, t) => { const a = activos().filter(g => g.d === d); return a.length ? a.reduce((s, g) => s + luz(g, t), 0) / a.length : 0; };
  const patron = g => { if (g.p === 1) return -1; const c = Array(7).fill(0), a = S.marks.filter(m => m.g === g.id && m.d > hoy() - 60 && m.d < hoy()); a.forEach(m => c[dow(m.d)]++); const x = Math.max(...c); return a.length >= 5 && x >= 3 && x / a.length >= .4 ? c.indexOf(x) : -1; };
  const salto = (g, t = hoy()) => S.saltos.some(s => s.g === g.id && s.d === t);
  // Cuánto pide lugar: días desde la última vez sobre el ritmo que elegiste, y un empujón si hoy es su día.
  const urg = g => { const u = ult(g), b = u < 0 ? Math.max(.85, (hoy() - S.yo.start) / cada(g) + .5) : (hoy() - u) / cada(g); return b * (patron(g) === dow(hoy()) ? 1.3 : 1); };
  const elegida = g => TIPOS[g.k]?.con || (!g.q?.length && ['amigos', 'familia'].includes(g.d)) ? gente(g.d).map(p => [p, ultK('p:' + p.id, hoy(), g.id), ultK('p:' + p.id)]).sort((a, b) => a[1] - b[1] || a[2] - b[2])[0]?.[0] || null : null;
  const plan = () => S.planes.find(p => !p.r && G(p.g)) || null;
  const planHoy = () => { const p = plan(); return p && p.d === hoy() ? p : null; };
  const planVencido = () => { const p = plan(); return p && p.d < hoy() ? p : null; };
  const planHecho = p => S.marks.some(m => m.g === p.g && m.d >= p.d && m.d <= hoy());
  function sugeridas(n = 3) {
    const pl = planHoy(), c = activos().filter(g => !hecho(g) && !salto(g) && urg(g) >= .8 && g.id !== pl?.g).sort((a, b) => urg(b) - urg(a)), r = [];
    for (const g of c) if (r.length < n && !r.some(x => x.d === g.d)) r.push(g);
    for (const g of c) if (r.length < n && !r.includes(g)) r.push(g);
    return r;
  }
  const conN = (s, n) => s.replaceAll('{n}', n);
  function voz(g) {
    const t = TIPOS[g.k], e = elegida(g), n = e ? e.n : nombres(g.q || []), ult7 = S.closes.at(-1)?.fr;
    if (g.v) return g.v;
    if (ult7 && S.closes.at(-1).w + 13 >= hoy() && ult7[g.id] && hoy() % 2 && !e) return ult7[g.id];
    if (!t || g.n0 !== g.n) return cap(g.n) + '.';
    const ops = t.v.filter(v => n || !v.includes('{n}'));
    return ops.length ? conN(ops[(hoy() + S.gs.indexOf(g)) % ops.length], n) : cap(g.n) + '.';
  }
  const fue = (g, m) => { const t = TIPOS[g.k], n = nombres(who(m)); return t && g.n0 === g.n && (n || !t.f.includes('{n}')) ? conN(t.f, n) : 'Pasó: ' + baja(g.n) + '.'; };
  const ritmo = g => g.p === 1 ? 'Todos los días' : (g.x === 1 ? 'Una vez' : g.x + ' veces') + (g.p === 7 ? ' por semana' : ' por mes');
  const estado = g => { const u = ult(g); return g.d === 'yo' && g.p === 7 ? `${enSem(g, lun(hoy()))} de ${g.x} esta semana` : cap(hace(u, hoy())); };
  // Si lo que pasa de verdad está lejos de lo que pusiste, ofrece acomodarlo. Nunca reta.
  function ajuste() {
    const t = hoy(), v = Math.min(28, t - S.yo.start);
    for (const g of activos()) {
      if (g.no && t - g.no < 30) continue;
      const sal = S.saltos.filter(s => s.g === g.id && s.d > t - 14).length, n = S.marks.filter(m => m.g === g.id && m.d > t - v).length;
      if (sal >= 4 && sal > n) return { g, pausa: 1, sal };
      if (v < 14 || n < 2) continue;
      if (n / v * g.p >= .6 * g.x) continue;
      const s7 = n / v * 7, p = s7 >= .8 ? 7 : 30, x = Math.max(1, Math.round(n / v * p));
      if (p === g.p && x >= g.x) continue;
      return { g, x, p };
    }
    return null;
  }
  function vuelve() {
    const t = hoy(), a = S.marks.filter(m => m.s && t - m.d >= 6); if (!a.length) return null;
    const m = a.find(m => t - m.d === 365) || a.find(m => Math.abs(t - m.d - 30) < 2) || a.find(m => t - m.d === 7) || a[t % a.length];
    return { m, h: cap(hace(m.d, t)), q: nombres(who(m)) };
  }
  function pista() {
    const c = S.closes.filter(x => x.f != null), b = c.filter(x => x.f > 1), m = c.filter(x => x.f < 2);
    if (c.length < 4 || b.length < 2 || !m.length) return null;
    const av = (a, d) => a.reduce((s, x) => s + luzD(d, x.w + 6), 0) / a.length, k = DK.map(d => [d, av(b, d) - av(m, d)]).sort((a, b) => b[1] - a[1])[0];
    return k[1] < .15 ? null : { d: k[0], n: c.length };
  }
  const objetivo = () => { const t = hoy(), w = lun(t); return dow(t) < 2 && S.yo.start < w && !S.closes.some(c => c.w === w - 7) ? w - 7 : w; };
  const tocaRetro = () => { const w = objetivo(), t = hoy(); return !S.closes.some(c => c.w === w) && (w < lun(t) || dow(t) >= 5) && t - S.yo.start >= 2; };
  const cuando = p => `${p.d === hoy() ? 'hoy' : p.d === hoy() + 1 ? 'mañana' : DIAS[dow(p.d)]} ${p.mom}`;
  const queEs = p => { const g = G(p.g); return p.t || (p.min && g.m ? g.m : g.n); };

  // Versión simple, sin IA.
  function regla(c) {
    if (alarma(c.n) || S.dia.some(x => x.d >= c.w && x.d <= c.w + 6 && alarma(x.t))) return { ...CUIDADO };
    const e = Math.min(c.w + 6, hoy()), sal = g => c.va?.[g.id] === 2, ds = DK.filter(d => activos().some(g => g.d === d && !sal(g)));
    const l = ds.map(d => [d, luzD(d, e)]).sort((a, b) => a[1] - b[1]);
    if (!l.length) return { ti: 'Una semana anotada', tx: 'Ya queda en tu historia.', q: '', ap: [], pr: null, ia: false };
    const [d, v] = l[0], g = activos().filter(x => x.d === d && !sal(x)).sort((a, b) => luz(a, e) - luz(b, e))[0], el = elegida(g);
    const quien = d === 'yo' ? 'vos' : el ? el.n : junta(gente(d).map(p => p.n)) || baja(DIM[d]);
    return { ti: v > .85 ? 'Hubo lugar para todo' : `Quedó poco lugar para ${quien}`, tx: `Fue una semana ${baja(FEEL[c.f])}${c.p.includes('Trabajo') ? ' y pesó el trabajo' : ''}. ${v > .85 ? 'Lo que te importa tuvo su momento.' : c.f < 2 ? 'Alcanza con algo chico para volver a acercarte.' : '¿Le hacés un lugar en estos días?'}`,
      q: '', ap: [], ia: false, pr: { g: g.id, min: c.f < 2, w: el ? [el.id] : g.q || [], d: hoy() + 1, mom: MOM[3] } };
  }

  // Un aviso por día como mucho, y solo si dice algo.
  function aviso() {
    const pl = planHoy(), n = new Set(S.marks.filter(m => m.d === hoy()).map(m => m.g)).size;
    if (pl && !planHecho(pl)) return { t: 'Hoy lo habías pensado', b: cap(queEs(pl)) + '.', u: '/#hoy' };
    if (tocaRetro()) return { t: '¿Cómo fue tu semana?', b: 'Tu retro lleva dos minutos.', u: '/#retro' };
    if (n >= 3) return null;
    const g = sugeridas(1)[0]; if (!g) return null;
    const v = vuelve(); if (v && hoy() % 5 === 0) return { t: v.h + (v.q ? ', con ' + v.q : ''), b: `“${v.m.s}”`, u: '/#hoy' };
    return { t: n ? '¿Algo más de hoy?' : '¿Qué pasó hoy?', b: voz(g), u: '/#hoy' };
  }
  function widget(ver = true) {
    const n = new Set(S.marks.filter(m => m.d === hoy()).map(m => m.g)).size, pl = planHoy(), w = lun(hoy());
    const dias = [0, 1, 2, 3, 4, 5, 6].map(i => w + i > hoy() ? -1 : new Set(S.marks.filter(m => m.d === w + i).map(m => m.g)).size);
    let de = '', frase = 'Por hoy está bien.', g = null;
    if (pl && !planHecho(pl)) { g = G(pl.g); de = 'Lo planeaste'; frase = cap(queEs(pl)) + '.'; }
    else if (tocaRetro()) { de = 'Tu retro'; frase = '¿Cómo fue tu semana?'; }
    else if ((g = sugeridas(1)[0])) { const e = elegida(g), k = e ? 'p:' + e.id : null; de = (e ? e.n + ', ' : g.d === 'yo' ? '' : nombres(g.q || []) + ', ') + baja(e ? hace(ultK(k), hoy()) : estado(g)); frase = voz(g); }
    if (!ver && g) { de = DIM[g.d]; frase = g.d === 'yo' ? 'Un rato para vos.' : 'Hay alguien esperando un rato tuyo.'; }
    return { de: cap(de.replace(/^, /, '')), frase, n, dias };
  }
  return { S, G, P, gente, activos, ult, who, nombres, cas, ultK, nom, claves, enSem, hecho, luz, luzD, patron, salto, urg, elegida, plan, planHoy, planVencido, planHecho, sugeridas, voz, fue, ritmo, estado, ajuste, vuelve, pista, objetivo, tocaRetro, cuando, queEs, regla, aviso, widget };
}

// ---------- estado <-> ítems de la base
const MAPA = { persona: 'ps', gesto: 'gs', marca: 'marks', salto: 'saltos', diario: 'dia', memoria: 'mem', plan: 'planes', retro: 'closes' };
const orden = { ps: (a, b) => (a.o ?? 0) - (b.o ?? 0), gs: (a, b) => (a.o ?? 0) - (b.o ?? 0), closes: (a, b) => a.w - b.w };
export function aItems(S) {
  const r = new Map([['ajuste|yo', S.yo]]);
  for (const [tipo, k] of Object.entries(MAPA)) S[k].forEach((x, i) => { const { id, ...d } = x; if (orden[k] && k !== 'closes') d.o = i; r.set(tipo + '|' + (id ?? x.w), d); });
  return r;
}
export function deItems(items, t) {
  const S = vacio(t);
  for (const { tipo, id, datos } of items) {
    if (tipo === 'ajuste') { if (id === 'yo') S.yo = { ...S.yo, ...datos }; continue; }
    const k = MAPA[tipo]; if (k) S[k].push({ ...datos, id });
  }
  for (const k in orden) S[k].sort(orden[k]);
  return S;
}
