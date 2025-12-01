// supabase/functions/voucher-redeem/index.ts
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type RedeemPayload = {
  code: string;
  staff_note?: string | null;
};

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

    const body = (await req.json()) as Partial<RedeemPayload>;
    const code = body?.code?.trim().toUpperCase();
    const staff_note = body?.staff_note ?? null;

    if (!code) {
      return new Response(JSON.stringify({ error: "code is required" }), {
        status: 400, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // 1) Load voucher
    const { data: v, error: vErr } = await supabase
      .from("vouchers")
      .select("id, user_id, status, expires_at, code")
      .eq("code", code)
      .single();

    if (vErr || !v) {
      return new Response(JSON.stringify({ error: "Voucher not found" }), {
        status: 404, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    if (v.status !== "issued") {
      return new Response(JSON.stringify({ error: "Voucher is not redeemable" }), {
        status: 400, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    if (isExpired(v.expires_at)) {
      // Optionally mark expired
      await supabase.from("vouchers")
        .update({ status: "expired" })
        .eq("id", v.id);
      return new Response(JSON.stringify({ error: "Voucher expired" }), {
        status: 400, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // 2) Atomic guard: update only if still 'issued'
    const nowIso = new Date().toISOString();
    const { data: updated, error: uErr } = await supabase
      .from("vouchers")
      .update({ status: "redeemed", redeemed_at: nowIso })
      .eq("id", v.id)
      .eq("status", "issued") // prevents race: only one request can flip it
      .select("id, user_id")
      .single();

    if (uErr || !updated) {
      // If two baristas hit at once, the second will land here
      return new Response(JSON.stringify({ error: "Voucher already used" }), {
        status: 409, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // 3) Log in redemptions (links to voucher_id + user_id)
    await supabase.from("redemptions").insert({
      voucher_id: updated.id,
      user_id: updated.user_id,
      staff_note,
    });

    // 4) Return user identity for the receipt screen
    const { data: u } = await supabase
      .from("users")
      .select("name, phone")
      .eq("id", updated.user_id)
      .single();

    return new Response(JSON.stringify({
      ok: true,
      redeemedAt: nowIso,
      userName: u?.name ?? null,
      phone: u?.phone ?? null,
    }), { status: 200, headers: { ...CORS, "Content-Type": "application/json" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
