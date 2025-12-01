// src/components/admin/VouchersTab.tsx

import React from "react";

const VouchersTab: React.FC = () => {
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Vouchers</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search by code or user..."
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </header>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm">
        <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3 items-center">
          <span className="text-sm font-medium text-gray-600">Filters:</span>
          <select className="px-2 py-1 text-sm border border-gray-300 rounded-lg">
            <option value="">All statuses</option>
            <option value="issued">Issued</option>
            <option value="redeemed">Redeemed</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select className="px-2 py-1 text-sm border border-gray-300 rounded-lg">
            <option value="">Any expiry</option>
            <option value="expiringSoon">Expiring soon</option>
            <option value="expired">Already expired</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Code
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  User
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Status
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Issued at
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Expires at
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Redeemed at
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={6}>
                  Connect this table to Supabase to list vouchers with their
                  owners and lifecycle timestamps.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VouchersTab;
