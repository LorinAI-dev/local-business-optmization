// src/components/admin/OtpSecurityTab.tsx

import React from "react";

const OtpSecurityTab: React.FC = () => {
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">OTP & security</h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
          <h3 className="text-sm font-semibold mb-2">
            OTP usage (last 7 / 30 days)
          </h3>
          <p className="text-sm text-gray-500">
            You can plug a dedicated function or Supabase query here to show how
            many OTPs were requested vs successfully verified over time.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
          <h3 className="text-sm font-semibold mb-2">Suspicious activity</h3>
          <p className="text-sm text-gray-500">
            For example: phones with unusually high OTP request counts, or users
            redeeming an abnormal number of vouchers in a short window.
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
        <h3 className="text-sm font-semibold mb-2">Raw OTP requests</h3>
        <p className="text-sm text-gray-500 mb-2">
          A table here could show the most recent OTP requests (phone, created
          at, expires at, attempts, verified) to assist debugging.
        </p>
        <div className="border border-dashed border-gray-300 rounded-xl p-4 text-sm text-gray-400">
          Hook this to the <code>otp_requests</code> table in Supabase for
          detailed OTP logs and abuse detection.
        </div>
      </div>
    </div>
  );
};

export default OtpSecurityTab;
