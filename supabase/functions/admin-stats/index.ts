// supabase/functions/admin-stats/index.ts

import { createClient } from "npm:@supabase/supabase-js@2";

// These must be configured in your Supabase Function environment
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // tighten in prod if you want
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

function formatDateKey(d: Date): string {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  try {
    const now = new Date();
    const nowIso = now.toISOString();

    // ===== BASIC KPIs =====

    // Users
    const {
      count: totalUsers,
      error: totalUsersError,
    } = await supabase.from("users").select("*", { count: "exact", head: true });

    if (totalUsersError) throw totalUsersError;

    const {
      count: activeSmsUsers,
      error: activeSmsUsersError,
    } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("consent_sms", true)
      .eq("sms_opt_out", false);

    if (activeSmsUsersError) throw activeSmsUsersError;

    // Vouchers (all-time)
    const {
      count: totalVouchersIssued,
      error: issuedError,
    } = await supabase
      .from("vouchers")
      .select("*", { count: "exact", head: true });

    if (issuedError) throw issuedError;

    const {
      count: activeVouchers,
      error: activeVouchersError,
    } = await supabase
      .from("vouchers")
      .select("*", { count: "exact", head: true })
      .eq("status", "issued")
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`);

    if (activeVouchersError) throw activeVouchersError;

    const {
      count: totalVouchersRedeemed,
      error: redeemedError,
    } = await supabase
      .from("vouchers")
      .select("*", { count: "exact", head: true })
      .eq("status", "redeemed");

    if (redeemedError) throw redeemedError;

    const overallRedemptionRate =
      totalVouchersIssued && totalVouchersIssued > 0
        ? ((totalVouchersRedeemed ?? 0) / totalVouchersIssued) * 100
        : 0;

    // OTP success rate (7 days)
    const sevenDaysAgo = new Date(
      now.getTime() - 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const {
      count: totalOtps7d,
      error: otpsError,
    } = await supabase
      .from("otp_requests")
      .select("*", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgo);

    if (otpsError) throw otpsError;

    const {
      count: verifiedOtps7d,
      error: verifiedOtpsError,
    } = await supabase
      .from("otp_requests")
      .select("*", { count: "exact", head: true })
      .eq("verified", true)
      .gte("created_at", sevenDaysAgo);

    if (verifiedOtpsError) throw verifiedOtpsError;

    const otpSuccessRate7d =
      totalOtps7d && totalOtps7d > 0
        ? ((verifiedOtps7d ?? 0) / totalOtps7d) * 100
        : 0;

    // ===== TIME WINDOW FOR TIMESERIES & FUNNEL =====
    const windowDays = 30;
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const fromDate = new Date(today);
    fromDate.setDate(today.getDate() - (windowDays - 1)); // inclusive
    const fromIso = fromDate.toISOString();

    // ===== USER GROWTH (timeseries) =====
    const { data: userRows, error: userRowsError } = await supabase
      .from("users")
      .select("created_at, country")
      .gte("created_at", fromIso);

    if (userRowsError) throw userRowsError;

    type UserAgg = {
      total: number;
      byCountry: Record<string, number>;
    };

    const userMap: Record<string, UserAgg> = {};

    for (let d = new Date(fromDate); d <= today; d.setDate(d.getDate() + 1)) {
      const key = formatDateKey(d);
      userMap[key] = { total: 0, byCountry: {} };
    }

    (userRows ?? []).forEach((row) => {
      const created = new Date(row.created_at as string);
      const key = formatDateKey(created);
      if (!userMap[key]) {
        userMap[key] = { total: 0, byCountry: {} };
      }
      const country =
        (row.country as string | null | undefined) || "Unknown";
      userMap[key].total += 1;
      userMap[key].byCountry[country] =
        (userMap[key].byCountry[country] ?? 0) + 1;
    });

    const userGrowthDaily = Object.entries(userMap)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, agg]) => {
        const base: Record<string, number | string> = {
          date,
          total: agg.total,
        };
        for (const [country, count] of Object.entries(agg.byCountry)) {
          base[country] = count;
        }
        return base;
      });

    // ===== VOUCHERS LIFECYCLE (timeseries + avg delay) =====
    const { data: voucherRows, error: voucherRowsError } = await supabase
      .from("vouchers")
      .select("issued_at, redeemed_at")
      .or(`issued_at.gte.${fromIso},redeemed_at.gte.${fromIso}`);

    if (voucherRowsError) throw voucherRowsError;

    type VoucherAgg = {
      issued: number;
      redeemed: number;
    };

    const voucherMap: Record<string, VoucherAgg> = {};

    for (let d = new Date(fromDate); d <= today; d.setDate(d.getDate() + 1)) {
      const key = formatDateKey(d);
      voucherMap[key] = { issued: 0, redeemed: 0 };
    }

    let redeemDelaySumDays = 0;
    let redeemDelayCount = 0;

    (voucherRows ?? []).forEach((row) => {
      const issuedAtStr = row.issued_at as string;
      const redeemedAtStr = row.redeemed_at as string | null;

      if (issuedAtStr) {
        const issuedDate = new Date(issuedAtStr);
        if (issuedDate >= fromDate && issuedDate <= today) {
          const key = formatDateKey(issuedDate);
          if (!voucherMap[key]) voucherMap[key] = { issued: 0, redeemed: 0 };
          voucherMap[key].issued += 1;
        }
      }

      if (redeemedAtStr) {
        const redeemedDate = new Date(redeemedAtStr);
        if (redeemedDate >= fromDate && redeemedDate <= today) {
          const key = formatDateKey(redeemedDate);
          if (!voucherMap[key]) voucherMap[key] = { issued: 0, redeemed: 0 };
          voucherMap[key].redeemed += 1;
        }

        if (issuedAtStr) {
          const issuedDate = new Date(issuedAtStr);
          const diffMs = redeemedDate.getTime() - issuedDate.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays >= 0) {
            redeemDelaySumDays += diffDays;
            redeemDelayCount += 1;
          }
        }
      }
    });

    const vouchersDaily = Object.entries(voucherMap)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, agg]) => ({
        date,
        issued: agg.issued,
        redeemed: agg.redeemed,
      }));

    const avgRedeemDelayDays =
      redeemDelayCount > 0 ? redeemDelaySumDays / redeemDelayCount : 0;

    // For funnel: total vouchers issued/redeemed in window
    let vouchersIssued30d = 0;
    let vouchersRedeemed30d = 0;
    Object.values(voucherMap).forEach((agg) => {
      vouchersIssued30d += agg.issued;
      vouchersRedeemed30d += agg.redeemed;
    });

    // ===== OTP USAGE & SUCCESS (timeseries) + funnel OTP sets =====
    const { data: otpRows, error: otpRowsError } = await supabase
      .from("otp_requests")
      .select("created_at, verified, phone")
      .gte("created_at", fromIso);

    if (otpRowsError) throw otpRowsError;

    type OtpAgg = {
      total: number;
      verified: number;
    };

    const otpMap: Record<string, OtpAgg> = {};
    for (let d = new Date(fromDate); d <= today; d.setDate(d.getDate() + 1)) {
      const key = formatDateKey(d);
      otpMap[key] = { total: 0, verified: 0 };
    }

    const phonesRequested = new Set<string>();
    const phonesVerified = new Set<string>();

    (otpRows ?? []).forEach((row) => {
      const created = new Date(row.created_at as string);
      const key = formatDateKey(created);
      if (!otpMap[key]) otpMap[key] = { total: 0, verified: 0 };
      otpMap[key].total += 1;
      if (row.verified === true) {
        otpMap[key].verified += 1;
      }

      const phone = (row.phone as string | null | undefined) ?? null;
      if (phone) {
        phonesRequested.add(phone);
        if (row.verified === true) {
          phonesVerified.add(phone);
        }
      }
    });

    const otpDaily = Object.entries(otpMap)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, agg]) => ({
        date,
        total: agg.total,
        verified: agg.verified,
        successRate:
          agg.total > 0 ? (agg.verified / agg.total) * 100 : 0,
      }));

    const funnelOtpPhonesRequested = phonesRequested.size;
    const funnelOtpPhonesVerified = phonesVerified.size;

    // ===== FUNNEL: USERS CREATED (window) =====
    const {
      count: usersCreated30d,
      error: usersCreated30dError,
    } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", fromIso);

    if (usersCreated30dError) throw usersCreated30dError;

    // ===== FUNNEL RATES =====
    const otpVerificationRateFunnel =
      funnelOtpPhonesRequested > 0
        ? (funnelOtpPhonesVerified / funnelOtpPhonesRequested) * 100
        : 0;

    const verifiedToVoucherIssuedRate =
      funnelOtpPhonesVerified > 0
        ? (vouchersIssued30d / funnelOtpPhonesVerified) * 100
        : 0;

    const voucherIssuedToRedeemedRate =
      vouchersIssued30d > 0
        ? (vouchersRedeemed30d / vouchersIssued30d) * 100
        : 0;

    // ===== VOUCHERS ANALYTICS: STATUS DISTRIBUTION =====
    const { data: allStatuses, error: allStatusesError } = await supabase
      .from("vouchers")
      .select("status");

    if (allStatusesError) throw allStatusesError;

    const statusCounts: Record<string, number> = {};
    (allStatuses ?? []).forEach((row) => {
      const s = String(row.status ?? "unknown");
      statusCounts[s] = (statusCounts[s] ?? 0) + 1;
    });

    const statusDistribution = Object.entries(statusCounts).map(
      ([status, count]) => ({ status, count }),
    );

    // ===== VOUCHERS ANALYTICS: UPCOMING EXPIRATIONS (next 7 days) =====
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in7Iso = in7Days.toISOString();

    const { data: upcomingRows, error: upcomingError } = await supabase
      .from("vouchers")
      .select("code, status, expires_at, users(name, email, phone)")
      .eq("status", "issued")
      .gte("expires_at", nowIso)
      .lte("expires_at", in7Iso)
      .order("expires_at", { ascending: true })
      .limit(100);

    if (upcomingError) throw upcomingError;

    const upcomingExpirations =
      (upcomingRows ?? []).map((row) => {
        const user = (row as any).users || {};
        return {
          code: row.code as string,
          status: row.status as string,
          expiresAt: row.expires_at as string | null,
          userName: (user.name as string | null) ?? null,
          userEmail: (user.email as string | null) ?? null,
          userPhone: (user.phone as string | null) ?? null,
        };
      }) ?? [];

    // ===== USER INSIGHTS & REDEMPTIONS OPS =====
    // User list
    const {
      data: userList,
      error: userListError,
    } = await supabase
      .from("users")
      .select("id, name, email, phone, country, created_at, consent_sms, sms_opt_out");

    if (userListError) throw userListError;

    // Vouchers per user (include metadata)
    const {
      data: voucherListForUsers,
      error: voucherListForUsersError,
    } = await supabase
      .from("vouchers")
      .select("user_id, code, status, issued_at, expires_at, redeemed_at, metadata");

    if (voucherListForUsersError) throw voucherListForUsersError;

    // Redemptions per user
    const {
      data: redemptionListForUsers,
      error: redemptionListForUsersError,
    } = await supabase
      .from("redemptions")
      .select("user_id, voucher_code, redeemed_at, staff_note");

    if (redemptionListForUsersError) throw redemptionListForUsersError;

    // OTPs (linked by phone)
    const {
      data: otpListAll,
      error: otpListAllError,
    } = await supabase
      .from("otp_requests")
      .select("phone, created_at, expires_at, verified, attempts");

    if (otpsListAllErrorCheck(otpListAllError)) throw otpListAllError;

    // Helper for OTP error (to keep previous line readable)
    function otpsListAllErrorCheck(err: Error | null) {
      return err;
    }

    // Build maps
    const userById: Record<string, any> = {};
    (userList ?? []).forEach((row) => {
      const uid = row.id as string;
      userById[uid] = row;
    });

    const vouchersByUserId: Record<string, any[]> = {};
    (voucherListForUsers ?? []).forEach((row) => {
      const uid = row.user_id as string | null;
      if (!uid) return;
      if (!vouchersByUserId[uid]) vouchersByUserId[uid] = [];
      vouchersByUserId[uid].push(row);
    });

    const redemptionsByUserId: Record<string, any[]> = {};
    const redemptionsByVoucherCode: Record<string, any[]> = {};
    const redemptionsLog: any[] = [];

    (redemptionListForUsers ?? []).forEach((row) => {
      const uid = row.user_id as string | null;
      const voucherCode = row.voucher_code as string | null;

      if (uid) {
        if (!redemptionsByUserId[uid]) redemptionsByUserId[uid] = [];
        redemptionsByUserId[uid].push(row);
      }

      if (voucherCode) {
        if (!redemptionsByVoucherCode[voucherCode])
          redemptionsByVoucherCode[voucherCode] = [];
        redemptionsByVoucherCode[voucherCode].push(row);
      }

      const user = uid ? userById[uid] : null;
      redemptionsLog.push({
        voucherCode,
        redeemedAt: row.redeemed_at as string | null,
        staffNote: row.staff_note as string | null,
        userId: uid,
        userName: user ? ((user.name as string | null) ?? null) : null,
        userPhone: user ? ((user.phone as string | null) ?? null) : null,
      });
    });

    const getTime = (s: string | null) =>
      s ? new Date(s).getTime() : 0;
    redemptionsLog.sort(
      (a, b) => getTime(b.redeemedAt) - getTime(a.redeemedAt),
    );

    const otpsByPhone: Record<string, any[]> = {};
    (otpListAll ?? []).forEach((row) => {
      const phone = row.phone as string | null;
      if (!phone) return;
      if (!otpsByPhone[phone]) otpsByPhone[phone] = [];
      otpsByPhone[phone].push(row);
    });

    // Voucher details map
    const voucherDetailsByCode: Record<string, any> = {};
    (voucherListForUsers ?? []).forEach((v) => {
      const code = v.code as string;
      const uid = v.user_id as string | null;
      const user = uid ? userById[uid] : null;
      const redemptions = redemptionsByVoucherCode[code] ?? [];

      let redemptionRow: any = null;
      if (redemptions.length > 0) {
        redemptionRow = redemptions
          .slice()
          .sort(
            (a, b) =>
              getTime(a.redeemed_at as string | null) -
              getTime(b.redeemed_at as string | null),
          )[redemptions.length - 1];
      }

      voucherDetailsByCode[code] = {
        code,
        status: v.status as string,
        issuedAt: v.issued_at as string | null,
        expiresAt: v.expires_at as string | null,
        redeemedAt: v.redeemed_at as string | null,
        metadata: v.metadata ?? null,
        user: user
          ? {
              id: user.id as string,
              name: (user.name as string | null) ?? null,
              email: (user.email as string | null) ?? null,
              phone: (user.phone as string | null) ?? null,
            }
          : null,
        redemption: redemptionRow
          ? {
              redeemedAt: redemptionRow.redeemed_at as string | null,
              staffNote: redemptionRow.staff_note as string | null,
            }
          : null,
      };
    });

    const detailsByUserId: Record<string, any> = {};
    const userSummaries =
      (userList ?? []).map((row) => {
        const uid = row.id as string;
        const phone = row.phone as string;
        const vouchers = vouchersByUserId[uid] ?? [];
        const redemptions = redemptionsByUserId[uid] ?? [];
        const otpsRaw = otpsByPhone[phone] ?? [];

        const vouchersShaped = vouchers.map((v) => ({
          code: v.code as string,
          status: v.status as string,
          issuedAt: v.issued_at as string | null,
          expiresAt: v.expires_at as string | null,
          redeemedAt: v.redeemed_at as string | null,
        }));

        const redemptionsShaped = redemptions.map((r) => ({
          voucherCode: r.voucher_code as string | null,
          redeemedAt: r.redeemed_at as string | null,
          staffNote: r.staff_note as string | null,
        }));

        const otpsShaped = otpsRaw
          .map((o) => ({
            createdAt: o.created_at as string,
            expiresAt: o.expires_at as string,
            verified: (o.verified as boolean) ?? false,
            attempts: (o.attempts as number | null) ?? null,
          }))
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() -
              new Date(a.createdAt).getTime(),
          )
          .slice(0, 50);

        detailsByUserId[uid] = {
          vouchers: vouchersShaped,
          redemptions: redemptionsShaped,
          otps: otpsShaped,
        };

        return {
          id: uid,
          name: row.name as string,
          email: (row.email as string | null) ?? null,
          phone,
          country: (row.country as string | null) ?? null,
          createdAt: row.created_at as string,
          consentSms: (row.consent_sms as boolean) ?? false,
          smsOptOut: (row.sms_opt_out as boolean) ?? false,
          vouchersCount: vouchersShaped.length,
          redemptionsCount: redemptionsShaped.length,
        };
      }) ?? [];

    // ===== Assemble final stats payload =====
    const stats = {
      // basic KPIs
      totalUsers: totalUsers ?? 0,
      activeVouchers: activeVouchers ?? 0,
      redeemedToday: 0,
      claimsToday: 0,
      deltas: {
        redeemedTodayPct: 0,
        claimsTodayPct: 0,
      },

      activeSmsUsers: activeSmsUsers ?? 0,
      totalVouchersIssued: totalVouchersIssued ?? 0,
      totalVouchersRedeemed: totalVouchersRedeemed ?? 0,
      overallRedemptionRate,
      otpSuccessRate7d,

      // time-series
      timeseries: {
        userGrowth: {
          daily: userGrowthDaily,
        },
        vouchersLifecycle: {
          daily: vouchersDaily,
          avgRedeemDelayDays,
        },
        otpUsage: {
          daily: otpDaily,
        },
      },

      // funnel (last 30 days)
      funnel: {
        windowDays,
        otpPhonesRequested: funnelOtpPhonesRequested,
        otpPhonesVerified: funnelOtpPhonesVerified,
        usersCreated: usersCreated30d ?? 0,
        vouchersIssued: vouchersIssued30d,
        vouchersRedeemed: vouchersRedeemed30d,
        rates: {
          otpVerification: otpVerificationRateFunnel,
          verifiedToVoucherIssued: verifiedToVoucherIssuedRate,
          voucherIssuedToRedeemed: voucherIssuedToRedeemedRate,
        },
      },

      // vouchers analytics
      vouchersAnalytics: {
        statusDistribution,
        upcomingExpirations,
      },

      // user insights
      userInsights: {
        users: userSummaries,
        detailsByUserId,
      },

      // redemptions operations & QA
      redemptionsOps: {
        log: redemptionsLog,
        voucherDetailsByCode,
      },
    };

    return jsonResponse({ ok: true, stats });
  } catch (err: any) {
    console.error("admin-stats error:", err);
    return jsonResponse({ ok: false, error: err?.message ?? String(err) }, 500);
  }
});
