"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { OrderDetailView } from "@/components/orders/OrderDetailView";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, btnDanger, btnPrimary } from "@/components/ui/common";
import { ordersApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

const ACTION_LABEL: Record<string, string> = {
  accepted: "Accept order",
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Mark completed",
  cancelled: "Cancel order",
};

export default function OwnerOrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, loading, error, reload } = useLoad(() => ordersApi.getOwnerOrder(orderId), orderId);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function move(status: string) {
    setBusy(true);
    const res = await ordersApi.updateOrderStatus(orderId, status);
    setBusy(false);
    setMessage(res.message ?? null);
    reload();
  }

  return (
    <ClientStubPage
      title="Order details"
      actions={
        <Link href="/owner/orders" className="text-sm text-blue-700 underline">
          ← All orders
        </Link>
      }
    >
      <LoadState loading={loading} error={error} empty={!order}>
        {order ? (
          <div className="space-y-5">
            <OrderDetailView order={order} />
            {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
            {order.nextStatuses && order.nextStatuses.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {order.nextStatuses.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    className={s === "cancelled" ? btnDanger : btnPrimary}
                    onClick={() => move(s)}
                  >
                    {ACTION_LABEL[s] ?? s}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">No further actions for this order.</p>
            )}
          </div>
        ) : null}
      </LoadState>
    </ClientStubPage>
  );
}
