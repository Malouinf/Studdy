import { createClient } from "npm:@supabase/supabase-js@2.117.2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
Deno.serve(async (req) => {
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply(405, { error: "POST required" });
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer "))
      return reply(401, { error: "Authentication required" });
    const url = Deno.env.get("SUPABASE_URL")!;
    const client = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    });
    const { data: identity, error: identityError } = await client.auth.getUser(
      authorization.slice(7),
    );
    if (identityError || !identity.user)
      return reply(401, { error: "Invalid session" });
    const body = await req.json();
    if (
      typeof body.user_id !== "string" ||
      typeof body.confirm_email !== "string"
    )
      return reply(400, { error: "Missing confirmation" });
    const { error: guardError } = await client.rpc("oemp_dev", {
      action: "delete_check",
      payload: { user_id: body.user_id },
    });
    if (guardError)
      return reply(403, {
        error:
          "Administrator access required; admin accounts cannot be deleted here",
      });
    const service = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const { data: target, error: targetError } =
      await service.auth.admin.getUserById(body.user_id);
    if (
      targetError ||
      !target.user ||
      target.user.email?.toLowerCase() !==
        body.confirm_email.trim().toLowerCase()
    )
      return reply(400, { error: "Confirmation does not match account" });
    const { error } = await service.auth.admin.deleteUser(body.user_id, true);
    if (error) return reply(400, { error: "Account could not be deleted" });
    return reply(200, { deleted: true });
  } catch {
    return reply(400, { error: "Invalid request" });
  }
});
