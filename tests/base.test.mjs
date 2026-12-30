// La base de verdad (Postgres en memoria) con las migraciones tal cual van a producción.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { PGlite } from '@electric-sql/pglite';
const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b', C = '00000000-0000-0000-0000-00000000000c';
export async function base() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
   create table auth.users(id uuid primary key, email text);
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
   grant usage on schema auth, public to anon, authenticated, service_role; grant execute on function auth.uid() to public;`);
  for (const f of readdirSync('supabase/migrations').sort().filter(f => !f.includes('cron'))) await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'));
  await db.exec(`insert into auth.users values ('${A}','a'),('${B}','b'),('${C}','c'); insert into privado.miembros(user_id) values ('${A}'),('${B}');
   insert into privado.config values ('secreto_avisos', privado.hash('s3'));`);
  const como = async (rol, uid, sql, p = []) => { await db.exec(`set role ${rol}; select set_config('request.jwt.claim.sub','${uid || ''}',false);`); try { return (await db.query(sql, p)).rows; } finally { await db.exec('reset role'); } };
  return { db, como };
}
const it = (tipo, id, datos, mod, borrado) => ({ tipo, id, datos, mod, borrado });
const sync = async (como, u, desde, c) => (await como('authenticated', u, 'select sync($1,$2) r', [desde, JSON.stringify(c)]))[0].r;
test('sincroniza, gana lo último y nadie ve lo ajeno', async () => {
  const { como } = await base();
  let r = await sync(como, A, 0, [it('marca', 'm1', { g: 'x' }, 10), it('gesto', 'x', { n: 'Leer' }, 10)]); assert.equal(r.items.length, 2);
  const rev = r.rev; r = await sync(como, A, rev, []); assert.equal(r.items.length, 0);
  r = await sync(como, A, rev, [it('gesto', 'x', { n: 'viejo' }, 5)]); assert.equal(r.items.length, 0);
  r = await sync(como, A, rev, [it('gesto', 'x', { n: 'Leer más' }, 20), it('marca', 'm1', {}, 21, true)]); assert.equal(r.items.length, 2); assert.ok(r.items.find(i => i.borrado));
  assert.equal((await sync(como, A, 0, [])).items.length, 1);
  assert.equal((await sync(como, B, 0, [])).items.length, 0);
  assert.equal((await como('authenticated', B, 'select * from items')).length, 0); assert.equal((await como('authenticated', A, 'select * from items')).length, 2);
});
test('sin permiso no se entra', async () => {
  const { como } = await base(); const no = p => assert.rejects(p);
  await no(sync(como, C, 0, [])); await no(como('anon', null, 'select * from items')); await no(como('anon', null, 'select sync(0,$1)', ['[]']));
  await no(como('authenticated', A, `insert into items(user_id,tipo,id,mod) values ('${B}','marca','z',1)`)); await no(como('authenticated', A, `update items set datos='{}'`));
  await no(como('authenticated', A, 'select * from privado.config')); await no(como('authenticated', A, `select reservar_invitacion('x')`)); await no(como('anon', null, `select sumar_miembro('${C}')`));
  await no(como('anon', null, `select avisos_pendientes('mal')`)); await no(sync(como, A, 0, [it('otro', 'z', {}, 1)])); await no(sync(como, A, 0, [it('diario', 'z', { t: 'x'.repeat(17000) }, 1)]));
});
test('invitación de un solo uso', async () => {
  const { como } = await base(); const c = (await como('authenticated', A, 'select crear_invitacion() c'))[0].c; const usar = async () => (await como('service_role', null, 'select reservar_invitacion($1) r', [c.toLowerCase()]))[0].r;
  assert.equal(await usar(), true); assert.equal(await usar(), false); await como('service_role', null, 'select liberar_invitacion($1)', [c]); assert.equal(await usar(), true);
});
test('widget, tope de IA, avisos y baja', async () => {
  const { db, como } = await base(); await sync(como, A, 0, [it('gesto', 'x', { n: 'Leer' }, 1), it('diario', 'd', { t: 'privado' }, 1)]);
  const c = (await como('authenticated', A, `select crear_widget('America/Buenos_Aires', false) c`))[0].c; let w = (await como('anon', null, 'select widget_datos($1) r', [c]))[0].r;
  assert.equal(w.items.length, 1); assert.equal(w.nombres, false); assert.equal((await como('anon', null, `select widget_datos('nada') r`))[0].r, null);
  await como('authenticated', A, 'select cortar_widget()'); assert.equal((await como('anon', null, 'select widget_datos($1) r', [c]))[0].r, null);
  for (let i = 0; i < 8; i++) assert.equal((await como('authenticated', A, `select usar_ia('retro') r`))[0].r, true); assert.equal((await como('authenticated', A, `select usar_ia('retro') r`))[0].r, false);
  await assert.rejects(como('authenticated', A, `select suscribir('https://malo.com/x','a','b','UTC',1)`));
  await como('authenticated', A, `select suscribir('https://web.push.apple.com/x','a','b','UTC', extract(hour from now() at time zone 'UTC')::int)`);
  const p = async () => (await como('anon', null, `select avisos_pendientes('s3') r`))[0].r; assert.equal((await p()).lista.length, 1); assert.equal((await p()).lista.length, 0);
  await como('anon', null, `select guardar_vapid('s3','pub','priv')`); await como('anon', null, `select guardar_vapid('s3','otra','otra')`); assert.equal((await p()).publica, 'pub');
  await como('authenticated', A, 'select borrar_cuenta()'); assert.equal((await db.query('select * from items')).rows.length, 0); assert.equal((await db.query('select * from privado.avisos')).rows.length, 0);
});
