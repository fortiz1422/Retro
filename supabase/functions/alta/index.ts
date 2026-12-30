// Alta por invitación. Crea la cuenta ya confirmada: así no depende de un mail que abre otro navegador.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const api = (path: string, body: unknown) => fetch(URL_ + path, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "metodo" });
  const { codigo, email, clave } = await req.json().catch(() => ({}));
  if (typeof codigo !== "string" || codigo.length > 40 || typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email) || email.length > 200) return json(400, { error: "datos" });
  if (typeof clave !== "string" || clave.length < 8 || clave.length > 72) return json(400, { error: "clave_corta" });
  const r = await api("/rest/v1/rpc/reservar_invitacion", { p_codigo: codigo });
  if (!r.ok) return json(500, { error: "servidor" });
  if ((await r.json()) !== true) return json(403, { error: "codigo" });
  try {
    const c = await api("/auth/v1/admin/users", { email: email.trim().toLowerCase(), password: clave, email_confirm: true });
    const u = await c.json();
    if (!c.ok) {
      await api("/rest/v1/rpc/liberar_invitacion", { p_codigo: codigo });
      const k = u.error_code ?? u.code;
      return json(400, { error: k === "email_exists" ? "existe" : k === "weak_password" ? "clave_corta" : "datos" });
    }
    const m = await api("/rest/v1/rpc/sumar_miembro", { p_user: u.id });
    if (!m.ok) throw new Error("miembro");
    return json(200, { ok: true });
  } catch (_) {
    await api("/rest/v1/rpc/liberar_invitacion", { p_codigo: codigo });
    return json(500, { error: "servidor" });
  }
});
