"use client";

import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState } from "@/components/ui/common";
import { adminApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function AdminDashboardPage() {
  const { data: stats, loading, error } = useLoad(adminApi.getAdminDashboard);

  const cards: { label: string; value: number | undefined }[] = [
    { label: "Restaurants", value: stats?.restaurants },
    { label: "Switched off", value: stats?.inactiveRestaurants },
    { label: "Owners", value: stats?.owners },
    { label: "Customers", value: stats?.customers },
    { label: "Cuisines", value: stats?.cuisines },
    { label: "Menu items", value: stats?.menuItems },
    { label: "All orders", value: stats?.orders },
    { label: "Orders today", value: stats?.ordersToday },
  ];

  return (
    <ClientStubPage title="Admin dashboard" description="Numbers across the whole platform.">
      <LoadState loading={loading} error={error} empty={!stats}>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
              <dt className="text-xs text-zinc-500">{c.label}</dt>
              <dd className="mt-1 text-2xl font-semibold">{c.value ?? 0}</dd>
            </div>
          ))}
        </dl>
      </LoadState>
    </ClientStubPage>
  );
}
