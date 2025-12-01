// src/components/admin/UsersTab.tsx

import React from "react";

const UsersTab: React.FC = () => {
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Users</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </header>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm">
        <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3 items-center">
          <span className="text-sm font-medium text-gray-600">Filters:</span>
          <select className="px-2 py-1 text-sm border border-gray-300 rounded-lg">
            <option value="">All countries</option>
          </select>
          <select className="px-2 py-1 text-sm border border-gray-300 rounded-lg">
            <option value="">Any vouchers</option>
            <option value="has">Has vouchers</option>
            <option value="none">No vouchers</option>
          </select>
          <select className="px-2 py-1 text-sm border border-gray-300 rounded-lg">
            <option value="">Any redemptions</option>
            <option value="has">Has redemptions</option>
            <option value="none">No redemptions</option>
          </select>
        </div>

        {/* Placeholder table – wire to Supabase later */}
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Name
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Email
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Phone
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Country
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  Created at
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  SMS
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  # Vouchers
                </th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">
                  # Redemptions
                </th>
              </tr>
            </thead>
            <tbody>
              {/* For now a placeholder row */}
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={8}>
                  Connect this table to Supabase to list your users with
                  vouchers / redemptions counts.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UsersTab;
