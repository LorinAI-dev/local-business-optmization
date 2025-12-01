// supabase/functions/claim-start/index.ts
// Deno + Supabase Edge Function
// - Create user in public.users (name, email, phone, dob, consent_sms, country)
// - Create OTP in public.otp_requests
// - Validate presence of qrToken
// - HARD RULE: if phone already exists, block (no update / no second registration)

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Payload = {
  name: string;
  email?: string;
  phone: string; // expected E.164: +3519xxxxxxx
  dob?: string;  // yyyy-mm-dd
  consent: boolean;
  qrToken?: string | null;
};

function maskPhone(raw: string) {
  // Simple mask: "+351 *** *** 123"
  const tail = raw.slice(-3);
  return `${raw.slice(0, 3)} *** *** ${tail}`;
}

function randomOtp(n = 6) {
  return Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
}

// Very simple country detection from E.164 prefix
// NOTE: Many territories are mapped to their "parent" ISO2 country for simplicity.
// Longest prefix wins (so sort by length desc).
function detectCountryFromE164(phone: string): string | null {
  const prefixToCountry: Record<string, string> = {
    // -------- Zone 1: NANP (North America & Caribbean) --------
    "+1": "US", // NANP: US, CA, many Caribbean countries. Treat as US or "NANP" if you prefer.

    // -------- Zone 2: Mostly Africa --------
    "+20": "EG", // Egypt
    "+211": "SS", // South Sudan
    "+212": "MA", // Morocco
    "+213": "DZ", // Algeria
    "+216": "TN", // Tunisia
    "+218": "LY", // Libya

    "+220": "GM", // Gambia
    "+221": "SN", // Senegal
    "+222": "MR", // Mauritania
    "+223": "ML", // Mali
    "+224": "GN", // Guinea
    "+225": "CI", // Côte d’Ivoire
    "+226": "BF", // Burkina Faso
    "+227": "NE", // Niger
    "+228": "TG", // Togo
    "+229": "BJ", // Benin

    "+230": "MU", // Mauritius
    "+231": "LR", // Liberia
    "+232": "SL", // Sierra Leone
    "+233": "GH", // Ghana
    "+234": "NG", // Nigeria
    "+235": "TD", // Chad
    "+236": "CF", // Central African Republic
    "+237": "CM", // Cameroon
    "+238": "CV", // Cape Verde
    "+239": "ST", // São Tomé and Príncipe

    "+240": "GQ", // Equatorial Guinea
    "+241": "GA", // Gabon
    "+242": "CG", // Congo
    "+243": "CD", // DR Congo
    "+244": "AO", // Angola
    "+245": "GW", // Guinea-Bissau
    "+246": "IO", // British Indian Ocean Territory
    "+247": "SH", // Ascension (Saint Helena)
    "+248": "SC", // Seychelles
    "+249": "SD", // Sudan

    "+250": "RW", // Rwanda
    "+251": "ET", // Ethiopia
    "+252": "SO", // Somalia
    "+253": "DJ", // Djibouti
    "+254": "KE", // Kenya
    "+255": "TZ", // Tanzania
    "+256": "UG", // Uganda
    "+257": "BI", // Burundi
    "+258": "MZ", // Mozambique
    "+260": "ZM", // Zambia

    "+261": "MG", // Madagascar
    "+262": "RE", // Réunion/Mayotte (France overseas)
    "+263": "ZW", // Zimbabwe
    "+264": "NA", // Namibia
    "+265": "MW", // Malawi
    "+266": "LS", // Lesotho
    "+267": "BW", // Botswana
    "+268": "SZ", // Eswatini
    "+269": "KM", // Comoros

    "+27": "ZA", // South Africa

    "+290": "SH", // Saint Helena
    "+291": "ER", // Eritrea
    "+297": "AW", // Aruba
    "+298": "FO", // Faroe Islands
    "+299": "GL", // Greenland

    // -------- Zones 3 & 4: Europe --------
    "+30": "GR", // Greece
    "+31": "NL", // Netherlands
    "+32": "BE", // Belgium
    "+33": "FR", // France
    "+34": "ES", // Spain

    "+350": "GI", // Gibraltar
    "+351": "PT", // Portugal
    "+352": "LU", // Luxembourg
    "+353": "IE", // Ireland
    "+354": "IS", // Iceland
    "+355": "AL", // Albania
    "+356": "MT", // Malta
    "+357": "CY", // Cyprus
    "+358": "FI", // Finland
    "+359": "BG", // Bulgaria

    "+36": "HU", // Hungary
    "+370": "LT", // Lithuania
    "+371": "LV", // Latvia
    "+372": "EE", // Estonia
    "+373": "MD", // Moldova
    "+374": "AM", // Armenia
    "+375": "BY", // Belarus
    "+376": "AD", // Andorra
    "+377": "MC", // Monaco
    "+378": "SM", // San Marino
    "+379": "VA", // Vatican
    "+380": "UA", // Ukraine
    "+381": "RS", // Serbia
    "+382": "ME", // Montenegro
    "+383": "XK", // Kosovo
    "+385": "HR", // Croatia
    "+386": "SI", // Slovenia
    "+387": "BA", // Bosnia and Herzegovina
    "+389": "MK", // North Macedonia

    "+39": "IT", // Italy

    "+40": "RO", // Romania
    "+41": "CH", // Switzerland
    "+420": "CZ", // Czechia
    "+421": "SK", // Slovakia
    "+423": "LI", // Liechtenstein

    // -------- Zone 5: Americas (non-NANP) --------
    "+500": "FK", // Falkland Islands
    "+501": "BZ", // Belize
    "+502": "GT", // Guatemala
    "+503": "SV", // El Salvador
    "+504": "HN", // Honduras
    "+505": "NI", // Nicaragua
    "+506": "CR", // Costa Rica
    "+507": "PA", // Panama
    "+508": "PM", // Saint Pierre and Miquelon
    "+509": "HT", // Haiti

    "+51": "PE", // Peru
    "+52": "MX", // Mexico
    "+53": "CU", // Cuba
    "+54": "AR", // Argentina
    "+55": "BR", // Brazil
    "+56": "CL", // Chile
    "+57": "CO", // Colombia
    "+58": "VE", // Venezuela

    // -------- Zone 6: SE Asia & Oceania --------
    "+60": "MY", // Malaysia
    "+61": "AU", // Australia
    "+62": "ID", // Indonesia
    "+63": "PH", // Philippines
    "+64": "NZ", // New Zealand
    "+65": "SG", // Singapore
    "+66": "TH", // Thailand

    "+670": "TL", // Timor-Leste
    "+672": "AQ", // AU external/Antarctic
    "+673": "BN", // Brunei
    "+674": "NR", // Nauru
    "+675": "PG", // Papua New Guinea
    "+676": "TO", // Tonga
    "+677": "SB", // Solomon Islands
    "+678": "VU", // Vanuatu
    "+679": "FJ", // Fiji
    "+680": "PW", // Palau
    "+681": "WF", // Wallis and Futuna
    "+682": "CK", // Cook Islands
    "+683": "NU", // Niue
    "+685": "WS", // Samoa
    "+686": "KI", // Kiribati
    "+687": "NC", // New Caledonia
    "+688": "TV", // Tuvalu
    "+689": "PF", // French Polynesia
    "+690": "TK", // Tokelau
    "+691": "FM", // Micronesia
    "+692": "MH", // Marshall Islands

    // -------- Zone 7 --------
    "+7": "RU", // Russia / Kazakhstan (you can special-case if needed)

    // -------- Zone 8: East Asia --------
    "+81": "JP", // Japan
    "+82": "KR", // South Korea
    "+84": "VN", // Vietnam
    "+850": "KP", // North Korea
    "+852": "HK", // Hong Kong
    "+853": "MO", // Macao
    "+855": "KH", // Cambodia
    "+856": "LA", // Laos
    "+86": "CN", // China

    // -------- Zone 9: Middle East / South Asia --------
    "+90": "TR", // Türkiye
    "+91": "IN", // India
    "+92": "PK", // Pakistan
    "+93": "AF", // Afghanistan
    "+94": "LK", // Sri Lanka
    "+95": "MM", // Myanmar
    "+960": "MV", // Maldives
    "+961": "LB", // Lebanon
    "+962": "JO", // Jordan
    "+963": "SY", // Syria
    "+964": "IQ", // Iraq
    "+965": "KW", // Kuwait
    "+966": "SA", // Saudi Arabia
    "+967": "YE", // Yemen
    "+968": "OM", // Oman
    "+970": "PS", // Palestine
    "+971": "AE", // UAE
    "+972": "IL", // Israel
    "+973": "BH", // Bahrain
    "+974": "QA", // Qatar
    "+975": "BT", // Bhutan
    "+976": "MN", // Mongolia
    "+977": "NP", // Nepal
    "+98": "IR",  // Iran
    "+992": "TJ", // Tajikistan
    "+993": "TM", // Turkmenistan
    "+994": "AZ", // Azerbaijan
    "+995": "GE", // Georgia
    "+996": "KG", // Kyrgyzstan
    "+998": "UZ", // Uzbekistan
  };

  // Longest prefix wins
  const prefixes = Object.keys(prefixToCountry).sort(
    (a, b) => b.length - a.length
  );

  for (const prefix of prefixes) {
    if (phone.startsWith(prefix)) {
      return prefixToCountry[prefix];
    }
  }
  return null;
}


const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // CORS preflight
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

    const body = (await req.json()) as Partial<Payload>;
    const { name, email, phone, dob, consent, qrToken } = body;

    // Basic validations
    if (!qrToken) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired link (qrToken missing)" }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }
    if (!name || !phone) {
      return new Response(
        JSON.stringify({ error: "Name and phone are required" }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }
    if (!consent) {
      return new Response(
        JSON.stringify({ error: "SMS consent required" }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    // Simple normalization
    const phoneE164 = phone.trim(); // Claim.tsx sends valid E.164
    const normalizedEmail =
      email && email.trim().length > 0 ? email.trim().toLowerCase() : null;
    const countryCode = detectCountryFromE164(phoneE164);

    // --- 1) EMAIL UNIQUENESS CHECK (business rule)
    if (normalizedEmail) {
      const { data: emailUser, error: emailErr } = await supabase
        .from("users")
        .select("id, phone")
        .eq("email", normalizedEmail)
        .maybeSingle();

      if (emailErr) {
        return new Response(
          JSON.stringify({ error: `email lookup failed: ${emailErr.message}` }),
          { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
        );
      }

      if (emailUser && emailUser.phone !== phoneE164) {
        return new Response(
          JSON.stringify({
            error:
              "This email is already associated with another phone number. Please use that phone or a different email.",
          }),
          { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
        );
      }
    }

    // --- 2) PHONE UNIQUENESS (HARD BLOCK)
    // If phone exists, DO NOT update or reuse. Just block.
    const { data: existingUser, error: existingErr } = await supabase
      .from("users")
      .select("id, name, email, phone, dob, consent_sms, sms_opt_out, country")
      .eq("phone", phoneE164)
      .maybeSingle();

    if (existingErr) {
      return new Response(
        JSON.stringify({ error: `phone lookup failed: ${existingErr.message}` }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    if (existingUser) {
      // 🚫 NEW BEHAVIOR:
      // Phone already in DB -> this phone cannot register again.
      return new Response(
        JSON.stringify({
          error:
            "This phone number is already registered. You cannot register again with this phone.",
        }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    // --- 2b) Create NEW user row (phone not in DB)
    let userRow: any = null;

    const { data: newUser, error: insertErr } = await supabase
      .from("users")
      .insert({
        name: name.trim(),
        email: normalizedEmail,
        phone: phoneE164,
        dob: dob ?? null,
        consent_sms: !!consent,
        sms_opt_out: false,
        country: countryCode,
      })
      .select()
      .single();

    if (insertErr) {
      const msg = insertErr.message || "";
      if (msg.includes("users_phone_key")) {
        return new Response(
          JSON.stringify({
            error:
              "This phone number is already registered. You cannot register again with this phone.",
          }),
          { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
        );
      }
      if (msg.includes("users_email_key")) {
        return new Response(
          JSON.stringify({
            error:
              "This email is already registered. Please use a different email or recover your existing account.",
          }),
          { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: `users insert failed: ${insertErr.message}` }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    userRow = newUser;

    // --- 3) Create OTP row
    const code = randomOtp(6);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // +5 min

    const { data: otpRow, error: otpErr } = await supabase
      .from("otp_requests")
      .insert({
        phone: phoneE164,
        code,
        expires_at: expiresAt,
        attempts: 0,
        verified: false,
      })
      .select()
      .single();

    if (otpErr) {
      return new Response(
        JSON.stringify({ error: `otp insert failed: ${otpErr.message}` }),
        { status: 400, headers: { ...CORS, "Content-Type": "application/json" } }
      );
    }

    // (Optional) Send `code` via SMS provider here

    return new Response(
      JSON.stringify({
        ok: true,
        challengeId: otpRow.id,
        maskedPhone: maskPhone(phoneE164),
        userId: userRow?.id ?? null,
      }),
      { status: 200, headers: { ...CORS, "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    const msg = e?.message ?? String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
