import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, errorCode: "SERVER_ERROR" }, 405);
  }

  let payload: { name?: unknown; email?: unknown; password?: unknown };
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ ok: false, errorCode: "SERVER_ERROR" }, 400);
  }

  const cleanName = String(payload?.name ?? "").trim().slice(0, 60);
  const cleanEmail = String(payload?.email ?? "").trim().toLowerCase().slice(0, 320);
  const pass = String(payload?.password ?? "");

  if (!cleanName) {
    return jsonResponse({ ok: false, errorCode: "NAME_REQUIRED" }, 400);
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    return jsonResponse({ ok: false, errorCode: "INVALID_EMAIL" }, 400);
  }
  if (pass.length < 6 || pass.length > 128) {
    return jsonResponse({ ok: false, errorCode: "PASSWORD_TOO_SHORT" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return jsonResponse({ ok: false, errorCode: "SERVER_ERROR" }, 500);
  }

  try {
    const authRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        email: cleanEmail,
        password: pass,
        email_confirm: true,
        user_metadata: { display_name: cleanName },
      }),
    });

    const authData = await authRes.json().catch(() => ({}));

    if (!authRes.ok) {
      const code = String(authData?.error_code || authData?.code || "").toLowerCase();
      const msg = String(authData?.msg || authData?.message || authData?.error || "").toLowerCase();

      if (
        code === "email_exists" ||
        code === "user_already_exists" ||
        msg.includes("already been registered") ||
        msg.includes("already registered") ||
        msg.includes("already exists")
      ) {
        return jsonResponse({ ok: false, errorCode: "EMAIL_EXISTS" }, 409);
      }
      if (code === "weak_password" || msg.includes("password should be at least")) {
        return jsonResponse({ ok: false, errorCode: "PASSWORD_TOO_SHORT" }, 400);
      }
      if (
        code === "email_address_invalid" ||
        code === "invalid_email" ||
        msg.includes("invalid email") ||
        msg.includes("unable to validate email")
      ) {
        return jsonResponse({ ok: false, errorCode: "INVALID_EMAIL" }, 400);
      }
      if (authRes.status === 429 || code.includes("rate_limit")) {
        return jsonResponse({ ok: false, errorCode: "TOO_MANY_REQUESTS" }, 429);
      }

      console.error("Admin createUser failed:", authRes.status, code, msg);
      return jsonResponse({ ok: false, errorCode: "SERVER_ERROR" }, 500);
    }

    return jsonResponse(
      {
        ok: true,
        userId: authData?.id || null,
        email: authData?.email || cleanEmail,
      },
      200
    );
  } catch (err) {
    console.error("register-account error:", err);
    return jsonResponse({ ok: false, errorCode: "SERVER_ERROR" }, 500);
  }
});
