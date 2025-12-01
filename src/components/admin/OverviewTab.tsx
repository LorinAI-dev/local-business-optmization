// src/components/admin/OverviewTab.tsx

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";

type UsersByDayPoint = {
  date: string;
  count: number;
};

type VouchersByDayPoint = {
  date: string;
  issued: number;
  redeemed: number;
};

type OverviewTabProps = {
  usersByDay: UsersByDayPoint[];
  vouchersByDay: VouchersByDayPoint[];
};

const OverviewTab: React.FC<OverviewTabProps> = ({
  usersByDay,
  vouchersByDay,
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* New users chart */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
        <h2 className="text-lg font-semibold mb-2">New users (last 30 days)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={usersByDay}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickFormatter={(d) =>
                  new Date(d).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <YAxis allowDecimals={false} />
              <Tooltip
                labelFormatter={(d) =>
                  new Date(d).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="count"
                name="New users"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Vouchers issued vs redeemed */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
        <h2 className="text-lg font-semibold mb-2">
          Vouchers issued vs redeemed (last 30 days)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={vouchersByDay}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickFormatter={(d) =>
                  new Date(d).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <YAxis allowDecimals={false} />
              <Tooltip
                labelFormatter={(d) =>
                  new Date(d).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="issued"
                name="Issued"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="redeemed"
                name="Redeemed"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
