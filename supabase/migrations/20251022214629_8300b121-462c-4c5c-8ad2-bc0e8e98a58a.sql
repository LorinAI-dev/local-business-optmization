-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum for voucher status
CREATE TYPE voucher_status AS ENUM ('available', 'issued', 'redeemed', 'expired');

-- Create enum for admin roles
CREATE TYPE admin_role AS ENUM ('admin', 'staff');

-- Users table
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT UNIQUE NOT NULL,
  dob DATE,
  consent_sms BOOLEAN DEFAULT TRUE,
  sms_opt_out BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Campaigns table
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  per_phone_limit INT DEFAULT 1,
  cooldown_days INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vouchers table
CREATE TABLE public.vouchers (
  code TEXT PRIMARY KEY,
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE,
  status voucher_status DEFAULT 'available',
  issued_to UUID REFERENCES public.users(id),
  issued_at TIMESTAMPTZ,
  redeemed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

-- Claims table (enforces one claim per phone per campaign)
CREATE TABLE public.claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(campaign_id, phone)
);

-- Redemptions table
CREATE TABLE public.redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  voucher_code TEXT REFERENCES public.vouchers(code),
  user_id UUID REFERENCES public.users(id),
  redeemed_at TIMESTAMPTZ DEFAULT NOW(),
  staff_note TEXT
);

-- Message logs table
CREATE TABLE public.message_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id UUID REFERENCES public.campaigns(id),
  message TEXT NOT NULL,
  target_count INT,
  sent_count INT DEFAULT 0,
  failed_count INT DEFAULT 0,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- OTP requests table
CREATE TABLE public.otp_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INT DEFAULT 0,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin users table (separate from auth.users for role management)
CREATE TABLE public.admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  role admin_role NOT NULL DEFAULT 'staff',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rate limit tracking table
CREATE TABLE public.rate_limits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  identifier TEXT NOT NULL,
  action TEXT NOT NULL,
  count INT DEFAULT 1,
  window_start TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(identifier, action, window_start)
);

-- Create indexes for performance
CREATE INDEX idx_vouchers_campaign_status ON public.vouchers(campaign_id, status);
CREATE INDEX idx_vouchers_issued_to ON public.vouchers(issued_to);
CREATE INDEX idx_claims_phone ON public.claims(phone);
CREATE INDEX idx_otp_phone ON public.otp_requests(phone);
CREATE INDEX idx_users_phone ON public.users(phone);
CREATE INDEX idx_users_dob ON public.users(dob);

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- RLS Policies

-- Users: admins can read all, users can read their own
CREATE POLICY "Admins can view all users" ON public.users
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Users can view their own data" ON public.users
  FOR SELECT USING (phone IN (
    SELECT phone FROM public.users WHERE id IN (
      SELECT issued_to FROM public.vouchers WHERE issued_to IS NOT NULL
    )
  ));

-- Campaigns: publicly readable, admin-only write
CREATE POLICY "Anyone can view active campaigns" ON public.campaigns
  FOR SELECT USING (
    (start_date IS NULL OR start_date <= CURRENT_DATE) AND
    (end_date IS NULL OR end_date >= CURRENT_DATE)
  );

CREATE POLICY "Admins can manage campaigns" ON public.campaigns
  FOR ALL USING (public.is_admin());

-- Vouchers: admins can read all, users can read their own issued vouchers
CREATE POLICY "Admins can view all vouchers" ON public.vouchers
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Users can view their issued vouchers" ON public.vouchers
  FOR SELECT USING (issued_to IN (
    SELECT id FROM public.users WHERE phone IN (
      SELECT phone FROM public.users WHERE id = issued_to
    )
  ));

CREATE POLICY "Admins can manage vouchers" ON public.vouchers
  FOR ALL USING (public.is_admin());

-- Claims: admin only
CREATE POLICY "Admins can view claims" ON public.claims
  FOR SELECT USING (public.is_admin());

-- Redemptions: admin only
CREATE POLICY "Admins can view redemptions" ON public.redemptions
  FOR ALL USING (public.is_admin());

-- Message logs: admin only
CREATE POLICY "Admins can view message logs" ON public.message_logs
  FOR ALL USING (public.is_admin());

-- OTP requests: service role only (no RLS policies needed, handled by edge functions)

-- Admin users: admin only
CREATE POLICY "Admins can view admin users" ON public.admin_users
  FOR SELECT USING (public.is_admin());

-- Rate limits: service role only

-- Insert seed campaign
INSERT INTO public.campaigns (name, start_date, end_date, per_phone_limit, cooldown_days)
VALUES ('Free Coffee Welcome', CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days', 1, 0);

-- Insert sample voucher codes
INSERT INTO public.vouchers (code, campaign_id, expires_at)
SELECT 
  'COFFEE-' || LPAD(gs::TEXT, 6, '0'),
  (SELECT id FROM public.campaigns WHERE name = 'Free Coffee Welcome'),
  CURRENT_DATE + INTERVAL '30 days'
FROM generate_series(1, 100) gs;