// supabase/functions/vouchers-stats/index.ts
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type CountResp = { count: number; error?: string };

async function exactCount(
  supabase: ReturnType<typeof createClient>,
  from: string,
  filters: (q: any) => any
): Promise<CountResp> {
  let q = supabase.from(from).select("id", { count: "exact", head: true });
  q = filters(q);
  const { count, error } = await q;
  if (error) return { count: 0, error: error.message };
  return { count: count ?? 0 };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: CORS });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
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

    // 1) Counts
    const available = await exactCount(supabase, "vouchers", (q: any) => q); // total generated
    const issued = await exactCount(supabase, "vouchers", (q: any) => q.eq("status", "issued"));
    const redeemed = await exactCount(supabase, "vouchers", (q: any) => q.eq("status", "redeemed"));

    // 2) Recent 5 vouchers (join to users)
    const { data: recentVouchers, error: rvErr } = await supabase
      .from("vouchers")
      .select("code, status, issued_at, user_id")
      .order("issued_at", { ascending: false })
      .limit(5);

    if (rvErr) {
      return new Response(JSON.stringify({ error: rvErr.message }), {
        status: 400,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    let recent: Array<{
      code: string;
      status: string;
      issued_at: string | null;
      user: { name: string | null; phone: string | null } | null;
    }> = [];

    if (recentVouchers && recentVouchers.length > 0) {
      const userIds = Array.from(new Set(recentVouchers.map((v) => v.user_id).filter(Boolean)));
      let userMap = new Map<string, { name: string | null; phone: string | null }>();

      if (userIds.length > 0) {
        const { data: users, error: uErr } = await supabase
          .from("users")
          .select("id, name, phone")
          .in("id", userIds);

        if (!uErr && users) {
          users.forEach((u) => {
            userMap.set(u.id, { name: u.name ?? null, phone: u.phone ?? null });
          });
        }
      }

      recent = recentVouchers.map((v) => ({
        code: v.code,
        status: v.status,
        issued_at: v.issued_at ?? null,
        user: v.user_id ? userMap.get(v.user_id) ?? null : null,
      }));
    }

    return new Response(
      JSON.stringify({
        ok: true,
        stats: {
          available: available.count,
          issued: issued.count,
          redeemed: redeemed.count,
          recent,
        },
      }),
      { status: 200, headers: { ...CORS, "Content-Type": "application/json" } }
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
