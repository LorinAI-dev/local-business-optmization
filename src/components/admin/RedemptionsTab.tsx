// src/components/admin/RedemptionsTab.tsx

import React from "react";

const RedemptionsTab: React.FC = () => {
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Redemptions</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search by voucher code or user..."
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </header>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm">
        <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3 items-center">
          <span className="text-sm font-medium text-gray-600">Filters:</span>
          <input
            type="date"
            className="px-2 py-1 text-sm border border-gray-300 rounded-lg"
          />
          <input
            type="date"
            className="px-2 py-1 text-sm border border-gray-300 rounded-lg"
          />
          <input
            type="text"
            placeholder="Staff note contains..."
            className="px-2 py-1 text-sm border border-gray-300 rounded-lg"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Redeemed at
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Voucher code
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  User
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Staff note
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={4}>
                  Connect this table to the <code>redemptions</code> table in
                  Supabase to see a chronological log of voucher usage.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RedemptionsTab;
