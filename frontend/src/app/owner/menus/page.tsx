"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, Table, Td, btnDanger, btnOutline, btnPrimary } from "@/components/ui/common";
import { VegMark } from "@/components/restaurants/VegMark";
import { ownerCatalogApi } from "@/lib/api";
import { formatPrice } from "@/lib/restaurantUtils";
import { useLoad } from "@/lib/useLoad";

export default function OwnerMenusPage() {
  const { data: items, loading, error, reload } = useLoad(ownerCatalogApi.listMyMenuItems);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(id: string, isAvailable: boolean) {
    const res = await ownerCatalogApi.setMenuItemAvailability(id, isAvailable);
    setMessage(res.success ? null : (res.message ?? "Could not update"));
    reload();
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete "${name}"?`)) return;
    const res = await ownerCatalogApi.deleteMenuItem(id);
    setMessage(res.message ?? null);
    if (res.success) reload();
  }

  return (
    <ClientStubPage
      title="Menu items"
      description="Dishes customers can order. Switch a dish off when it is sold out."
      actions={
        <Link href="/owner/menus/new" className={btnPrimary}>
          Add menu item
        </Link>
      }
    >
      {message ? <p className="mb-3 text-sm text-zinc-600">{message}</p> : null}
      <LoadState
        loading={loading}
        error={error}
        empty={!items || items.length === 0}
        emptyText="No menu items yet. Add a category first, then add dishes."
      >
        <Table head={["Dish", "Category", "Price", "Available", ""]}>
          {(items ?? []).map((m) => (
            <tr key={m._id}>
              <Td>
                <span className="flex items-center gap-2 font-medium">
                  <VegMark isVeg={m.isVeg} />
                  {m.name}
                </span>
              </Td>
              <Td>{m.categoryName ?? "—"}</Td>
              <Td>{formatPrice(m.price)}</Td>
              <Td>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={m.isAvailable !== false}
                    onChange={(e) => toggle(m._id, e.target.checked)}
                  />
                  <span className="text-xs text-zinc-500">{m.isAvailable !== false ? "On" : "Off"}</span>
                </label>
              </Td>
              <Td className="space-x-2 text-right">
                <Link href={`/owner/menus/${m._id}/edit`} className={btnOutline}>
                  Edit
                </Link>
                <button type="button" className={btnDanger} onClick={() => remove(m._id, m.name)}>
                  Delete
                </button>
              </Td>
            </tr>
          ))}
        </Table>
      </LoadState>
    </ClientStubPage>
  );
}
