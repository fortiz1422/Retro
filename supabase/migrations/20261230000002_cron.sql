-- Avisos: la base llama a la app una vez por hora. El secreto nace acá y nunca sale:
-- guardado en Vault para enviarlo, y como hash para comprobarlo.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

do $$
declare s text := privado.azar();
begin
  perform vault.create_secret(s, 'retro_avisos');
  insert into privado.config values ('secreto_avisos', privado.hash(s));
  insert into privado.config values ('sitio', 'https://retro-delta-six.vercel.app');
end $$;

create function privado.llamar_avisos() returns void language sql security definer set search_path = '' as $$
  select net.http_post(
    url := (select valor from privado.config where clave = 'sitio') || '/api/avisos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-retro-secreto', (select decrypted_secret from vault.decrypted_secrets where name = 'retro_avisos')),
    body := '{}'::jsonb, timeout_milliseconds := 30000) $$;
revoke execute on function privado.llamar_avisos() from public, anon, authenticated;

select cron.schedule('retro-avisos', '2 * * * *', 'select privado.llamar_avisos()');
