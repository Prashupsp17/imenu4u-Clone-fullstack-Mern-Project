"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, StatusBadge, Table, Td, btnOutline } from "@/components/ui/common";
import { adminApi } from "@/lib/api";
import { foodTypeLabel } from "@/lib/restaurantUtils";
import { useLoad } from "@/lib/useLoad";

export default function AdminRestaurantsPage() {
  const { data: restaurants, loading, error, reload } = useLoad(adminApi.listAdminRestaurants);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(id: string, isActive: boolean) {
    const res = await adminApi.setRestaurantActive(id, isActive);
    setMessage(res.message ?? null);
    reload();
  }

  return (
    <ClientStubPage
      title="Restaurants"
      description="Every restaurant with its owner. Switching one off hides it from customers."
    >
      {message ? <p className="mb-3 text-sm text-zinc-600">{message}</p> : null}
      <LoadState
        loading={loading}
        error={error}
        empty={!restaurants || restaurants.length === 0}
        emptyText="No restaurants yet. Owners create their own from the merchant login."
      >
        <Table head={["Restaurant", "City", "Owner", "Food types", "Status", ""]}>
          {(restaurants ?? []).map((r) => (
            <tr key={r._id}>
              <Td className="font-medium">{r.name}</Td>
              <Td>{r.city}</Td>
              <Td>
                {r.owner ? (
                  <>
                    <p>{r.owner.name}</p>
                    <p className="text-xs text-zinc-500">{r.owner.email}</p>
                  </>
                ) : (
                  "—"
                )}
              </Td>
              <Td className="text-xs">{r.foodTypes.map(foodTypeLabel).join(", ")}</Td>
              <Td>
                <StatusBadge status={r.isActive ? "active" : "inactive"} />
              </Td>
              <Td className="space-x-2 text-right">
                <Link href={`/admin/restaurants/${r._id}/edit`} className={btnOutline}>
                  Edit
                </Link>
                <button type="button" className={btnOutline} onClick={() => toggle(r._id, !r.isActive)}>
                  {r.isActive ? "Switch off" : "Switch on"}
                </button>
              </Td>
            </tr>
          ))}
        </Table>
      </LoadState>
    </ClientStubPage>
  );
}
