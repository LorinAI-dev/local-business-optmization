// supabase/functions/voucher-check/index.ts
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type CheckPayload = { code: string };

function maskLast4(phone?: string | null) {
  if (!phone) return null;
  return phone.slice(-4);
}
function isExpired(ts?: string | null) {
  if (!ts) return false;
  return new Date() > new Date(ts);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: CORS });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = Deno.env.toObject();
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: "Missing service env" }), {
        status: 500, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const body = (await req.json()) as Partial<CheckPayload>;
    const code = body?.code?.trim().toUpperCase();
    if (!code) {
      return new Response(JSON.stringify({ error: "code is required" }), {
        status: 400, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // Fetch voucher + user
    const { data: v, error: vErr } = await supabase
      .from("vouchers")
      .select("id, status, expires_at, user_id, code")
      .eq("code", code)
      .single();

    if (vErr || !v) {
      return new Response(JSON.stringify({ status: "available" /* unknown code */ }), {
        status: 200, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const { data: u } = await supabase
      .from("users")
      .select("name, phone")
      .eq("id", v.user_id)
      .single();

    // Map to friendly status for UI
    let uiStatus: "issued" | "redeemed" | "expired" | "available" = "available";
    if (v.status === "issued") uiStatus = isExpired(v.expires_at) ? "expired" : "issued";
    if (v.status === "redeemed") uiStatus = "redeemed";
    if (v.status === "expired") uiStatus = "expired";

    return new Response(
      JSON.stringify({
        ok: true,
        status: uiStatus,
        userName: u?.name ?? null,
        phoneLastFour: maskLast4(u?.phone),
        expiresAt: v.expires_at ?? null,
      }),
      { status: 200, headers: { ...CORS, "Content-Type": "application/json" } }
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
