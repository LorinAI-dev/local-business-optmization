// src/pages/Admin.tsx (or wherever your admin page lives)

import React, { useEffect, useState } from "react";
import OverviewTab from "@/components/admin/OverviewTab";
import UsersTab from "@/components/admin/UsersTab";
import VouchersTab from "@/components/admin/VouchersTab";
import RedemptionsTab from "@/components/admin/RedemptionsTab";
import OtpSecurityTab from "@/components/admin/OtpSecurityTab";

type KPIResponse = {
  totalUsers: number;
  activeSmsUsers: number;
  totalVouchers: number;
  activeVouchers: number;
  redeemedVouchers: number;
  overallRedemptionRate: number;
  otpSuccessRate7d: number;
};

type UsersByDayPoint = {
  date: string; // YYYY-MM-DD
  count: number;
};

type VouchersByDayPoint = {
  date: string;
  issued: number;
  redeemed: number;
};

type DashboardResponse = {
  kpis: KPIResponse;
  timeseries: {
    usersByDay: UsersByDayPoint[];
    vouchersByDay: VouchersByDayPoint[];
  };
  meta: {
    generatedAt: string;
    window30dFrom: string;
    window7dFrom: string;
  };
};

type AdminTabId = "overview" | "users" | "vouchers" | "redemptions" | "otp";

const Admin: React.FC = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");

  const FUNCTION_URL =
    import.meta.env.VITE_SUPABASE_DASHBOARD_FUNCTION_URL ??
    "https://YOUR-PROJECT-REF.functions.supabase.co/dashboard";

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(FUNCTION_URL, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `Request failed with ${res.status}`);
        }

        const json = (await res.json()) as DashboardResponse;

        if (isMounted) {
          setData(json);
        }
      } catch (err: any) {
        console.error("Admin dashboard fetch error:", err);
        if (isMounted) {
          setError(err.message ?? "Unknown error");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, [FUNCTION_URL]);

  const renderActiveTab = () => {
    if (!data) return null;

    switch (activeTab) {
      case "overview":
        return (
          <OverviewTab
            usersByDay={data.timeseries.usersByDay}
            vouchersByDay={data.timeseries.vouchersByDay}
          />
        );
      case "users":
        return <UsersTab />;
      case "vouchers":
        return <VouchersTab />;
      case "redemptions":
        return <RedemptionsTab />;
      case "otp":
        return <OtpSecurityTab />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin h-8 w-8 rounded-full border-4 border-gray-300 border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-2">Admin</h1>
        <p className="text-red-600">Error: {error ?? "Failed to load data"}</p>
      </div>
    );
  }

  const { kpis, meta } = data;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <header className="flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Admin dashboard</h1>
          <p className="text-sm text-gray-500">
            Data generated at{" "}
            {new Date(meta.generatedAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
      </header>

      {/* KPI cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4">
        <KpiCard label="Total users" value={kpis.totalUsers} />
        <KpiCard label="Active SMS users" value={kpis.activeSmsUsers} />
        <KpiCard label="Total vouchers" value={kpis.totalVouchers} />
        <KpiCard label="Active vouchers" value={kpis.activeVouchers} />
        <KpiCard label="Redeemed vouchers" value={kpis.redeemedVouchers} />
        <KpiCard
          label="Overall redemption rate"
          value={`${kpis.overallRedemptionRate.toFixed(1)}%`}
        />
        <KpiCard
          label="OTP success (7d)"
          value={`${kpis.otpSuccessRate7d.toFixed(1)}%`}
        />
      </section>

      {/* Tabs */}
      <nav className="border-b border-gray-200">
        <ul className="flex flex-wrap gap-2">
          <AdminTabButton
            id="overview"
            label="Overview"
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
          <AdminTabButton
            id="users"
            label="Users"
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
          <AdminTabButton
            id="vouchers"
            label="Vouchers"
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
          <AdminTabButton
            id="redemptions"
            label="Redemptions"
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
          <AdminTabButton
            id="otp"
            label="OTP & security"
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
        </ul>
      </nav>

      {/* Active tab content */}
      <section>{renderActiveTab()}</section>
    </div>
  );
};

type KpiCardProps = {
  label: string;
  value: number | string;
};

const KpiCard: React.FC<KpiCardProps> = ({ label, value }) => (
  <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex flex-col gap-1">
    <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
      {label}
    </span>
    <span className="text-2xl font-semibold">{value}</span>
  </div>
);

type AdminTabButtonProps = {
  id: AdminTabId;
  label: string;
  activeTab: AdminTabId;
  setActiveTab: (tab: AdminTabId) => void;
};

const AdminTabButton: React.FC<AdminTabButtonProps> = ({
  id,
  label,
  activeTab,
  setActiveTab,
}) => {
  const isActive = activeTab === id;
  return (
    <li>
      <button
        type="button"
        onClick={() => setActiveTab(id)}
        className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
          isActive
            ? "border-blue-500 text-blue-600"
            : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
        }`}
      >
        {label}
      </button>
    </li>
  );
};

export default Admin;
