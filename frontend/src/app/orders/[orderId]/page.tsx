"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { RoleGate } from "@/components/auth/RoleGate";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { OrderDetailView } from "@/components/orders/OrderDetailView";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, btnDanger } from "@/components/ui/common";
import { ordersApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, loading, error, reload } = useLoad(() => ordersApi.getOrder(orderId), orderId);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function cancel() {
    if (!window.confirm("Cancel this order?")) return;
    setBusy(true);
    const res = await ordersApi.cancelOrder(orderId);
    setBusy(false);
    setMessage(res.message ?? null);
    reload();
  }

  return (
    <RoleGate allowed={["customer"]}>
      <CustomerHeader />
      <ClientStubPage
        title="Order details"
        actions={
          <Link href="/orders" className="text-sm text-blue-700 underline">
            ← All orders
          </Link>
        }
      >
        <LoadState loading={loading} error={error} empty={!order}>
          {order ? (
            <div className="space-y-4">
              <OrderDetailView order={order} />
              {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
              {order.status === "placed" ? (
                <button type="button" className={btnDanger} disabled={busy} onClick={cancel}>
                  Cancel order
                </button>
              ) : null}
            </div>
          ) : null}
        </LoadState>
      </ClientStubPage>
    </RoleGate>
  );
}
