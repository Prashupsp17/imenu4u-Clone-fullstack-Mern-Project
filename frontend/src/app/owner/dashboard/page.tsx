"use client";

import Link from "next/link";
import { ScreenShell } from "@/components/ScreenShell";
import { LoadState } from "@/components/ui/common";
import { ownerRestaurantApi } from "@/lib/api";
import { formatPrice } from "@/lib/restaurantUtils";
import { useLoad } from "@/lib/useLoad";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
    </div>
  );
}

export default function OwnerDashboardPage() {
  const { data, loading, error } = useLoad(ownerRestaurantApi.getOwnerDashboard);

  return (
    <ScreenShell
      title={data?.restaurantName ? `${data.restaurantName}: dashboard` : "Dashboard"}
      description="A quick look at how your restaurant is doing."
    >
      <LoadState loading={loading} error={error} empty={!data}>
        {data && !data.hasRestaurant ? (
          <div className="space-y-3 text-sm">
            <p>You have not set up your restaurant yet.</p>
            <Link
              href="/owner/restaurant"
              className="inline-block rounded-lg bg-zinc-900 px-3 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Set up my restaurant
            </Link>
          </div>
        ) : data ? (
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat label="Orders today" value={data.ordersToday ?? 0} />
            <Stat label="Open orders" value={data.openOrders ?? 0} />
            <Stat label="All orders" value={data.totalOrders ?? 0} />
            <Stat label="Categories" value={data.categories ?? 0} />
            <Stat label="Menu items" value={data.menuItems ?? 0} />
            <Stat label="Revenue (completed)" value={formatPrice(data.revenue ?? 0)} />
          </dl>
        ) : null}
      </LoadState>
    </ScreenShell>
  );
}
