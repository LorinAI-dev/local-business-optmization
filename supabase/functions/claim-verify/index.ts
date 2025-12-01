// supabase/functions/claim-verify/index.ts
// Deno + Supabase Edge Function
// Flow:
// 1) Validate payload (qrToken, challengeId, otpCode)
// 2) Read OTP row and enforce (exists, not verified, not expired, attempts < 5)
// 3) Compare code, bump attempts, set verified on success
// 4) Resolve user by phone
// 5) Idempotency: if an unexpired 'issued' voucher already exists for this user, return it
// 6) Insert a voucher row (no campaigns, no claims) with 30-day expiry
// 7) Return voucher code

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type VerifyPayload = {
  qrToken: string;
  challengeId: string;  // id in public.otp_requests
  otpCode: string;      // 6-digit string
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function genVoucherCode(prefix = "COFFEE") {
  const n = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `${prefix}-${n}`;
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
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = Deno.env.toObject();
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: "Missing service env" }), {
        status: 500,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // ---- 1) Parse & validate input
    const body = (await req.json()) as Partial<VerifyPayload>;
    const { qrToken, challengeId, otpCode } = body ?? {};

    if (!qrToken) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired link (qrToken missing)" }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }
    if (!challengeId || !otpCode) {
      return new Response(
        JSON.stringify({ error: "challengeId and otpCode are required" }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    // ---- 2) Load OTP row
    const { data: otpRow, error: otpReadErr } = await supabase
      .from("otp_requests")
      .select("*")
      .eq("id", challengeId)
      .single();

    if (otpReadErr || !otpRow) {
      return new Response(JSON.stringify({ error: "OTP challenge not found" }), {
        status: 404,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // Security checks
    const now = new Date();
    const expiresAt = new Date(otpRow.expires_at);
    if (otpRow.verified) {
      return new Response(JSON.stringify({ error: "OTP already verified" }), {
        status: 400,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }
    if (now > expiresAt) {
      return new Response(JSON.stringify({ error: "OTP expired" }), {
        status: 400,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }
    if (typeof otpRow.attempts === "number" && otpRow.attempts >= 5) {
      return new Response(JSON.stringify({ error: "Too many attempts" }), {
        status: 429,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // ---- 3) Compare code; bump attempts; mark verified if OK
    const codeMatches = String(otpRow.code) === String(otpCode);
    const { error: updErr } = await supabase
      .from("otp_requests")
      .update({
        attempts: (otpRow.attempts ?? 0) + 1,
        verified: codeMatches ? true : otpRow.verified,
      })
      .eq("id", otpRow.id);

    if (updErr) {
      return new Response(
        JSON.stringify({ error: `otp update failed: ${updErr.message}` }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    if (!codeMatches) {
      return new Response(JSON.stringify({ error: "Invalid code" }), {
        status: 400,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // ---- 4) Resolve user by OTP phone
    const phoneE164 = otpRow.phone;
    const { data: user, error: userErr } = await supabase
      .from("users")
      .select("id, phone")
      .eq("phone", phoneE164)
      .single();

    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // ---- 5) Idempotency: return existing active voucher if present for this user
    const { data: existingVoucher } = await supabase
      .from("vouchers")
      .select("code, status, expires_at")
      .eq("user_id", user.id)
      .eq("status", "issued")
      .maybeSingle();

    if (existingVoucher && !isExpired(existingVoucher.expires_at)) {
      return new Response(
        JSON.stringify({ ok: true, voucherCode: existingVoucher.code }),
        { status: 200, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    // ---- 6) Insert a unique voucher with collision retry (no claims, no campaigns)
    const expiresAtIso = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString(); // 30 days
    let finalCode: string | null = null;
    let lastInsertErr: string | null = null;

    for (let i = 0; i < 5; i++) {
      const code = genVoucherCode();
      const { data: voucher, error: vErr } = await supabase
        .from("vouchers")
        .insert({
          code,
          user_id: user.id,
          status: "issued",
          issued_at: new Date().toISOString(),
          expires_at: expiresAtIso,
        })
        .select("code")
        .single();

      if (!vErr && voucher?.code) {
        finalCode = voucher.code;
        break;
      }
      lastInsertErr = vErr?.message ?? "Unknown error";
    }

    if (!finalCode) {
      return new Response(
        JSON.stringify({ error: `voucher insert failed: ${lastInsertErr}` }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ ok: true, voucherCode: finalCode }), {
      status: 200,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
