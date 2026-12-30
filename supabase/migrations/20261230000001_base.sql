-- Retro: datos por persona, local primero. Cada cosa (gesto, marca, retro...) es un ítem.
-- El cliente sincroniza con sync(): gana la última modificación, ítem por ítem.

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table privado.miembros (
  user_id uuid primary key references auth.users on delete cascade,
  creado timestamptz not null default now()
);

create table privado.invitaciones (
  hash text primary key,
  creada_por uuid references auth.users on delete set null,
  creada timestamptz not null default now(),
  vence timestamptz not null default now() + interval '14 days',
  usada_en timestamptz
);

create table privado.uso_ia (
  user_id uuid not null references auth.users on delete cascade,
  dia date not null default current_date,
  tipo text not null,
  n int not null default 0,
  primary key (user_id, dia, tipo)
);

create table privado.widgets (
  hash text primary key,
  user_id uuid not null references auth.users on delete cascade,
  nombres boolean not null default true,
  tz text not null,
  creado timestamptz not null default now(),
  usado timestamptz
);
create index on privado.widgets (user_id);

create table privado.avisos (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  tz text not null,
  hora int not null check (hora between 0 and 23),
  ultimo date,
  creado timestamptz not null default now()
);
create index on privado.avisos (user_id);

create table privado.config (clave text primary key, valor text not null);

create sequence privado.rev;

create table public.items (
  user_id uuid not null references auth.users on delete cascade,
  tipo text not null check (tipo in ('ajuste','persona','gesto','marca','salto','diario','memoria','plan','retro')),
  id text not null check (length(id) between 1 and 80),
  datos jsonb not null default '{}'::jsonb check (octet_length(datos::text) <= 16000),
  mod bigint not null,
  borrado boolean not null default false,
  rev bigint not null default nextval('privado.rev'),
  primary key (user_id, tipo, id)
);
create index items_rev on public.items (user_id, rev);
alter table public.items enable row level security;
create policy "cada quien lee lo suyo" on public.items for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.items from anon, authenticated;
grant select on public.items to authenticated;

-- ---------- quién puede usar la app
create function privado.exige_miembro() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or not exists (select 1 from privado.miembros m where m.user_id = u) then
    raise exception 'sin_acceso' using errcode = '42501';
  end if;
  return u;
end $$;

create function privado.hash(t text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

create function privado.azar() returns text language sql volatile set search_path = '' as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') $$;

-- ---------- sincronizar
create function public.sync(p_desde bigint, p_cambios jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.exige_miembro(); r jsonb; tope bigint; ahora bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if jsonb_typeof(p_cambios) <> 'array' or jsonb_array_length(p_cambios) > 500 then raise exception 'cambios_invalidos'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 7));
  if (select count(*) from public.items i where i.user_id = u) + jsonb_array_length(p_cambios) > 60000 then raise exception 'limite'; end if;
  insert into public.items as i (user_id, tipo, id, datos, mod, borrado)
  select u, x.tipo, x.id, case when x.borrado then '{}'::jsonb else coalesce(x.datos, '{}'::jsonb) end,
         least(x.mod, ahora + 60000), coalesce(x.borrado, false)
  from (select distinct on (c->>'tipo', c->>'id') c->>'tipo' tipo, c->>'id' id, c->'datos' datos, (c->>'mod')::bigint mod, (c->>'borrado')::boolean borrado
        from jsonb_array_elements(p_cambios) c order by c->>'tipo', c->>'id', (c->>'mod')::bigint desc) x
  on conflict (user_id, tipo, id) do update
    set datos = excluded.datos, mod = excluded.mod, borrado = excluded.borrado, rev = nextval('privado.rev')
    where excluded.mod >= i.mod;
  select coalesce(max(rev), p_desde) into tope from public.items i where i.user_id = u;
  select coalesce(jsonb_agg(jsonb_build_object('tipo', i.tipo, 'id', i.id, 'datos', i.datos, 'mod', i.mod, 'borrado', i.borrado) order by i.rev), '[]'::jsonb)
    into r from public.items i where i.user_id = u and i.rev > p_desde and (p_desde > 0 or not i.borrado);
  return jsonb_build_object('rev', tope, 'items', r);
end $$;

-- ---------- topes de uso de IA (protegen el crédito)
create function public.usar_ia(p_tipo text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.exige_miembro(); tope int := case p_tipo when 'retro' then 8 when 'contar' then 40 end; k int;
begin
  if tope is null then raise exception 'tipo_invalido'; end if;
  insert into privado.uso_ia as x (user_id, tipo, n) values (u, p_tipo, 1)
    on conflict (user_id, dia, tipo) do update set n = x.n + 1 returning n into k;
  return k <= tope;
end $$;

-- ---------- invitaciones
create function public.crear_invitacion() returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.exige_miembro(); c text := upper(substr(privado.azar(), 1, 12));
begin
  if (select count(*) from privado.invitaciones i where i.creada_por = u and i.creada > now() - interval '1 day') >= 5 then raise exception 'limite'; end if;
  insert into privado.invitaciones (hash, creada_por) values (privado.hash(c), u);
  return c;
end $$;

-- solo la función "alta" (service_role)
create function public.reservar_invitacion(p_codigo text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update privado.invitaciones set usada_en = now()
   where hash = privado.hash(upper(regexp_replace(p_codigo, '[^0-9A-Za-z]', '', 'g'))) and usada_en is null and vence > now();
  return found;
end $$;
create function public.liberar_invitacion(p_codigo text) returns void
language sql security definer set search_path = '' as $$
  update privado.invitaciones set usada_en = null where hash = privado.hash(upper(regexp_replace(p_codigo, '[^0-9A-Za-z]', '', 'g'))) $$;
create function public.sumar_miembro(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  insert into privado.miembros (user_id) values (p_user) on conflict do nothing $$;

-- ---------- widget: un código que solo lee, y se puede cortar
create function public.crear_widget(p_tz text, p_nombres boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.exige_miembro(); c text := privado.azar();
begin
  perform now() at time zone p_tz;
  delete from privado.widgets w where w.user_id = u;
  insert into privado.widgets (hash, user_id, nombres, tz) values (privado.hash(c), u, coalesce(p_nombres, true), p_tz);
  return c;
end $$;
create function public.cortar_widget() returns void
language plpgsql security definer set search_path = '' as $$
begin delete from privado.widgets w where w.user_id = privado.exige_miembro(); end $$;
create function privado.items_de(p_user uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('tipo', i.tipo, 'id', i.id, 'datos', i.datos)), '[]'::jsonb)
  from public.items i where i.user_id = p_user and not i.borrado and i.tipo <> 'diario' and i.tipo <> 'memoria' $$;
create function public.widget_datos(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w privado.widgets;
begin
  update privado.widgets x set usado = now() where x.hash = privado.hash(p_codigo) returning * into w;
  if not found then return null; end if;
  return jsonb_build_object('tz', w.tz, 'nombres', w.nombres, 'items', privado.items_de(w.user_id));
end $$;

-- ---------- avisos
create function public.clave_push() returns text language sql stable security definer set search_path = '' as $$
  select valor from privado.config where clave = 'vapid_publica' $$;
create function public.suscribir(p_endpoint text, p_p256dh text, p_auth text, p_tz text, p_hora int) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := privado.exige_miembro();
begin
  perform now() at time zone p_tz;
  if p_endpoint !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|googleapis\.com|mozilla\.com|notify\.windows\.com)/' or length(p_endpoint) > 1000 then raise exception 'endpoint_invalido'; end if;
  if (select count(*) from privado.avisos a where a.user_id = u and a.endpoint <> p_endpoint) >= 5 then
    delete from privado.avisos a where a.endpoint = (select b.endpoint from privado.avisos b where b.user_id = u order by b.creado limit 1);
  end if;
  insert into privado.avisos (endpoint, user_id, p256dh, auth, tz, hora) values (p_endpoint, u, p_p256dh, p_auth, p_tz, p_hora)
  on conflict (endpoint) do update set user_id = u, p256dh = excluded.p256dh, auth = excluded.auth, tz = excluded.tz, hora = excluded.hora;
end $$;
create function public.desuscribir(p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
begin delete from privado.avisos a where a.user_id = privado.exige_miembro() and a.endpoint = p_endpoint; end $$;

create function privado.exige_secreto(p text) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p is null or not exists (select 1 from privado.config c where c.clave = 'secreto_avisos' and c.valor = privado.hash(p)) then
    raise exception 'sin_acceso' using errcode = '42501';
  end if;
end $$;
create function public.avisos_pendientes(p_secreto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform privado.exige_secreto(p_secreto);
  with toca as (
    update privado.avisos a set ultimo = (now() at time zone a.tz)::date
     where a.hora = extract(hour from now() at time zone a.tz)::int and a.ultimo is distinct from (now() at time zone a.tz)::date
    returning a.*)
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', t.endpoint, 'p256dh', t.p256dh, 'auth', t.auth, 'tz', t.tz, 'items', privado.items_de(t.user_id))), '[]'::jsonb) into r from toca t;
  return jsonb_build_object('publica', (select valor from privado.config where clave = 'vapid_publica'),
    'privada', (select valor from privado.config where clave = 'vapid_privada'), 'lista', r);
end $$;
create function public.guardar_vapid(p_secreto text, p_publica text, p_privada text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exige_secreto(p_secreto);
  if exists (select 1 from privado.config where clave = 'vapid_privada') then return; end if;
  insert into privado.config values ('vapid_publica', p_publica), ('vapid_privada', p_privada);
end $$;
create function public.baja_aviso(p_secreto text, p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
begin perform privado.exige_secreto(p_secreto); delete from privado.avisos where endpoint = p_endpoint; end $$;

-- ---------- irse
create function public.borrar_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
begin delete from auth.users where id = privado.exige_miembro(); end $$;

-- ---------- permisos: nada queda abierto por defecto
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function public.sync(bigint, jsonb), public.usar_ia(text), public.crear_invitacion(), public.crear_widget(text, boolean),
  public.cortar_widget(), public.clave_push(), public.suscribir(text, text, text, text, int), public.desuscribir(text), public.borrar_cuenta() to authenticated;
grant execute on function public.widget_datos(text), public.avisos_pendientes(text), public.guardar_vapid(text, text, text), public.baja_aviso(text, text) to anon;
grant execute on function public.reservar_invitacion(text), public.liberar_invitacion(text), public.sumar_miembro(uuid) to service_role;
